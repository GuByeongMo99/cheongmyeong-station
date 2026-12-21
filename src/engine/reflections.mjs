import * as T from 'three';
import {behindPortal} from './sections.mjs';
import {BORE,xyz} from '../scene/bore-plan.mjs';
import {WATER_Y} from '../scene/ground.mjs';
// Cube axes follow WebGL's samplerCube convention. Reuse the capture order
// from the Haemu pool. Reflect only finished, diffuse room content, never
// a partially overwritten probe or the active render target.
const axes=[
  [[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],
  [[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],
  [[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]
];
const probes={front:[-2.55,1.57,-2.12],shaft:[-2.03,1.67,-8.52],far:[-1.63,1.61,-17.1]};
const tunnelProbes={front:xyz(54.12,.04,.46),shaft:xyz(60.17,.57,.34),far:xyz(63.64,.38,.66)};
export function stableMirror(camera,eye,aim,level,tunnel,lamp){
  const zoom=Math.max(1,camera.zoom);
  // At a steep downward angle a nearby slab occupies much of the image.
  // Refresh the original mirror on inspection and while crouched there.
  if(zoom>1.24||camera.matrixWorld.elements[9]>.246||camera.position.y-level<1.177)return false;
  const d=camera.position;
  const distant=tunnel?d.z>-51.7:d.z< -19;
  const shift=(distant?.048:.034)/zoom;
  const spin=(lamp?.000044:.000061)/(zoom*zoom);
  return eye.distanceToSquared(d)<shift*shift&&Math.abs(aim.dot(camera.quaternion))>1.-spin;
}
const reflect=v=>{v.y*=-1;return v};
// Only the upward platform, tactile paving and flood shaders read mirrorMap.
// Split bounds into cells, including the tile lips and the curved banks of
// the flooded stretch. Conservative boxes avoid popping at the lens edge.
export function waterReceivers(geometry,defs){
  // The active cells also constrain the mirror draw and its culling planes.
  const p=geometry.getAttribute('position'),kind=geometry.getAttribute('surfaceID');
  const bounds=new T.Box3(),point=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const id=kind.getX(i);
    if(id===defs.PLATFORM||id===defs.TACTILE)bounds.expandByPoint(point.fromBufferAttribute(p,i));
  }
  const platform=[],flood=[];
  for(let z=bounds.min.z;z<bounds.max.z;z+=3){
    platform.push(new T.Box3(new T.Vector3(bounds.min.x-.015,WATER_Y-.05,z-.015),
      new T.Vector3(bounds.max.x+.015,WATER_Y+.05,Math.min(z+3,bounds.max.z)+.015)));
  }
  // The shader clips in (distance, cross-track) coordinates. Its most
  // permissive bank is inside [55,64.5] x [-2.2,2.2]. The arc has radius
  // 46 m, so 4 cm of padding also covers the chords between corners.
  for(let d=55;d<64.5;d++){
    const patch=new T.Box3();
    for(const s of [d,Math.min(64.5,d+1)])for(const w of [-2.2,2.2])
      patch.expandByPoint(point.set(...xyz(s,w,BORE.water)));
    flood.push(patch.expandByScalar(.04));
  }
  const vp=new T.Matrix4(),frustum=new T.Frustum();
  const active=[];
  function inView(camera,tunnel){
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    active.length=0;
    for(const box of tunnel?flood:platform){
      if(frustum.intersectsBox(box)&&(!tunnel||!behindPortal(camera.position,box)))active.push(box);
    }
    return active.length>0;
  }
  inView.boxes=active;
  return inView;
}
export function mirrorCamera(camera,other,level=WATER_Y){
  const forward=camera.getWorldDirection(new T.Vector3());
  const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  other.position.copy(camera.position);
  other.position.y=2*level-camera.position.y;
  other.up.copy(reflect(up));
  other.lookAt(reflect(forward).add(other.position));
  other.fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*1.112)*180/Math.PI;
  other.aspect=camera.aspect;other.zoom=camera.zoom;
  other.near=.025;other.far=camera.far+18;
  other.updateProjectionMatrix();other.updateMatrixWorld();
  return other;
}
// The reflected eye looks upward from below the water plane. No ray
// below the horizon can hit an object above it, even at the far corner
// after a roll. Keep two extra rows for rasterization and derivatives.
export function mirrorRows(camera,height){
  const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
  const slope=m[5]/p[5];
  if(slope>=-.00001)return height;
  const cutoff=(m[9]-Math.abs(m[1]/p[0]))/slope;
  return Math.min(height,Math.max(2,2+Math.ceil((cutoff+1)*.5*height)));
}
// Bound the useful part of a reflected frame, not the distant reflected
// objects. All rays start at a visible water receiver. At a clipping
// plane fall back to the entire disjoint tile so the bound can't invert.
// Extra area is retained for normal perturbations, tri-linear footprints,
// distortion near a footstep, and reprojection at a grazing angle.
export function waterScissor(boxes,tunnel,eye,vp,width,height,rect){
  const top=mirrorRows(eye,height);
  rect.set(0,0,width,top);
  if(!boxes?.length)return rect;
  let x0=1,y0=1,x1=-1,y1=-1;
  const m=vp.elements;
  for(const b of boxes)for(let i=0;i<8;i++){
    const x=i&1?b.min.x:b.max.x,y=i&2?b.min.y:b.max.y,z=i&4?b.min.z:b.max.z;
    const d=x*m[3]+y*m[7]+z*m[11]+m[15];
    if(d<=.06)return rect;
    const u=(x*m[0]+y*m[4]+z*m[8]+m[12])/d;
    const v=(x*m[1]+y*m[5]+z*m[9]+m[13])/d;
    x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v);
  }
  const f=Math.abs(eye.projectionMatrix.elements[5]);
  const pad=tunnel?Math.max(16,Math.ceil(height*(.066+.017*f))):Math.max(57,Math.ceil(height*(.118+.041*f)));
  const left=Math.max(0,Math.floor((x0+1)*width*.5)-pad);
  const bottom=Math.max(0,Math.floor((y0+1)*height*.5)-pad);
  const right=Math.min(width,Math.ceil((x1+1)*width*.5)+pad);
  const upper=Math.min(top,Math.ceil((y1+1)*height*.5)+pad);
  return right<=left||upper<=bottom?rect:rect.set(left,bottom,right-left,upper-bottom);
}
// A cropped frustum for draw submission only. Rasterized vertices still
// use the original VP, so the mirror UVs, view rays and pixel LOD agree.
export function scissorFrustum(rect,w,h,vp,result){
  const x=w/rect.z,y=h/rect.w;
  result.set(x,0,0,x-1.-2*rect.x/rect.z,0,y,0,y-1.-2*rect.y/rect.w,0,0,1,0,0,0,0,1);
  return result.multiply(vp);
}
export function reflections(renderer,scene,u,small,inView=()=>true){
  const resolution=small?128:256;
  const cam=new T.PerspectiveCamera(90,1,.045,125);
  const settings={type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true};
  u.useProbes={value:false};u.probeWeight={value:1};
  for(const [name,coords] of Object.entries(probes)){
    u[name+'Center']={value:new T.Vector3(...coords)};
    u[name+'Probe']={value:null};
  }
  // Keep both sides of the transfer. Only three samplers are bound at once.
  const rooms=[probes,tunnelProbes].map(centers=>({
    key:'',next:0,cubes:Object.entries(centers).map(([name,coords])=>({
      name,coords,map:new T.WebGLCubeRenderTarget(resolution,settings)
    }))
  }));
  const mirror=new T.PerspectiveCamera();
  const deck=new T.WebGLRenderTarget(8,8,settings);
  u.mirrorMap={value:null};u.mirrorVP={value:new T.Matrix4()};
  let faces=0,decks=0,lowDetail=false,hits=0,outside=0;
  const pose=new T.Matrix4(),lens=new T.Matrix4();
  let stamp='',strength=0,gain=0,capturedAt=-Infinity;
  const target=new T.Vector3();
  const eye=new T.Vector3(),aim=new T.Quaternion();
  let lastDeck='',skipped=false;
  const scissor=new T.Vector4(),region=new T.Vector4(),crop=new T.Matrix4();
  let drawn=0,available=0,reprojected=0;
  function capture(cull,room,key,budget){
    if(room.key!==key){room.key=key;room.next=0}
    if(room.next===18)return false;
    u.useProbes.value=false;
    u.passID.value=3;
    for(const {name} of room.cubes)u[name+'Probe'].value=null;
    let previous=-1;
    for(;room.next<18&&budget>0;room.next++,budget--){
      const j=Math.floor(room.next/6),i=room.next%6;
      const {coords,map}=room.cubes[j];
      if(j!==previous){
        cam.position.set(...coords);
        cull(cam,u.showLitter.value,true);
        previous=j;
      }
      const [dir,up]=axes[i];
      cam.up.set(...up);cam.lookAt(target.set(...dir).add(cam.position));
      cam.updateMatrixWorld();
      map.texture.mipmapsAutoUpdate=i===5;
      renderer.setRenderTarget(map,i);
      renderer.render(scene,cam);
      faces++;
    }
    renderer.setRenderTarget(null);
    return true;
  }
  function update(camera,cull=()=>{},resident){
    // The two water levels never share a foreground. Choose the one the
    // camera faces in the intervening dry track. Taper distant glints to
    // zero on the switch line rather than popping when a walker turns.
    const delta=-camera.position.z-37.5;
    const focus=delta+6.1*camera.matrixWorld.elements[10];
    const tunnel=focus>0;
    u.probeWeight.value=T.MathUtils.smoothstep(Math.abs(focus),0,5.5);
    const level=tunnel?BORE.water:WATER_Y;
    u.waterY.value=level;
    u.mirrorMap.value=null;
    if(!u.reflections.value||u.clayView.value||u.stage.value!==0){
      u.useProbes.value=false;return;
    }
    const key=u.layers.value.toArray().join('')+Number(u.wet.value)+Number(u.showLitter.value)+Number(lowDetail);
    const active=rooms[Number(tunnel)];
    const rebuilt=capture(cull,active,key,18);
    // Down the dark, dry length of track, warm one face per frame so
    // crossing into the next set of reflections doesn't stall walking.
    const warmed=!rebuilt&&Math.abs(delta)<13&&capture(cull,rooms[Number(!tunnel)],key,1);
    if(rebuilt||warmed)cull(camera,u.showLitter.value,true);
    for(const {name,coords,map} of active.cubes){
      u[name+'Center'].value.set(...coords);
      u[name+'Probe'].value=map.texture;
    }
    u.useProbes.value=true;
    if(!u.wet.value||camera.position.y<=level+.01)return;
    if(!inView(camera,tunnel)){outside++;return}
    // Ripples, droplets and Fresnel are applied by the main pass. The
    // reflected scene also depends on the pose of a visible seated man.
    const dynamic=(u.storyStep?.value??-1)+'/'+(u.gateTravel?.value??1)+'/'+(u.gridPower?.value??0)+'/'+(resident?.motion(1)??0);
    const token=key+Number(tunnel)+'/'+dynamic;
    const same=stamp===token&&!rebuilt&&strength===u.intensity.value&&gain===u.exposure.value&&lens.equals(camera.projectionMatrix);
    if(same&&pose.equals(camera.matrixWorld)){
      u.mirrorMap.value=deck.texture;hits++;return;
    }
    // The reflection texture is in world space. Away from the water it
    // can be reprojected once, unless the viewpoint, lens or lights jump.
    if(!lowDetail){
      // deckReflection traces each *current* eye ray to its hit in the
      // previous mirror. Permit only a single intervening image with an
      // unchanged lens and lighting. Use a smaller tolerance near the
      // pool's edge, where disocclusion of a bolt or rail is most likely.
      // After a pause, a time jump, or a new view at a frozen film
      // timestamp there is no continuous previous motion to re-use.
      const elapsed=u.seconds.value-capturedAt;
      if(elapsed>0&&elapsed<.045&&!skipped&&same&&stableMirror(camera,eye,aim,level,tunnel,u.lampOn.value)){
        u.mirrorMap.value=deck.texture;skipped=true;reprojected++;return;
      }
      eye.copy(camera.position);aim.copy(camera.quaternion);skipped=false;
    }else{
      const state=key+'/'+level+'/'+camera.zoom+'/'+u.lampOn.value+'/'+dynamic;
      const distant=tunnel?camera.position.z> -51.5:camera.position.z< -19;
      if(!skipped&&state===lastDeck&&!rebuilt&&eye.distanceToSquared(camera.position)<(distant?.081:.008)
        &&Math.abs(aim.dot(camera.quaternion))>.99925){
        u.mirrorMap.value=deck.texture;skipped=true;reprojected++;return;
      }
      lastDeck=state;eye.copy(camera.position);aim.copy(camera.quaternion);skipped=false;
    }
    mirrorCamera(camera,mirror,level);
    u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    u.passID.value=1;
    renderer.setRenderTarget(deck);
    const rect=waterScissor(inView.boxes,tunnel,mirror,u.mirrorVP.value,deck.width,deck.height,region);
    const restricted=rect.z<deck.width||rect.w<deck.height;
    available+=deck.width*deck.height;drawn+=rect.z*rect.w;
    mirror.userData.clipVP=restricted?scissorFrustum(rect,deck.width,deck.height,u.mirrorVP.value,crop):null;
    if(restricted){
      // Clear the entire previous projection before restricting the
      // drawing area. Mipmaps at grazing angles may sample the margin.
      renderer.setClearColor(0,1);renderer.clear();
      renderer.getScissor(scissor);
      const scale=1/renderer.getPixelRatio();
      renderer.setScissor(rect.x*scale,rect.y*scale,rect.z*scale,rect.w*scale);renderer.setScissorTest(true);
    }
    renderer.render(scene,mirror);
    if(restricted){renderer.setScissorTest(false);renderer.setScissor(scissor)}
    renderer.setRenderTarget(null);
    u.mirrorMap.value=deck.texture;
    pose.copy(camera.matrixWorld);lens.copy(camera.projectionMatrix);
    capturedAt=u.seconds.value;
    stamp=token;strength=u.intensity.value;gain=u.exposure.value;
    decks++;
  }
  function resize(width,height,eco=false){
    lowDetail=eco;lastDeck=stamp='';skipped=false;
    const ratio=eco?.51:Math.min(small?.56:.82,Math.sqrt((small?360000:1470000)/(width*height)));
    deck.setSize(Math.max(4,Math.round(width*ratio)),Math.max(4,Math.round(height*ratio)));
  }
  return {update,resize,mirror,deck,stats:()=>({faces,decks,hits,outside,drawn,available,reprojected})};
}
