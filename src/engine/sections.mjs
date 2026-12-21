import {PIERS,COLUMN,UP} from '../scene/plan.mjs';
import {faceSelection,stationDomain,visibleFaces} from './station-faces.mjs';
import {triangleAttribute} from './mesh-stream.mjs';
import * as T from 'three';

// Project a whole box onto the plane of the tunnel mouth. A perspective
// extremum is at a corner when the box is wholly beyond the plane. Test
// both ends against each side with padding for the polygonal arch. Never
// rely on the invert filling the passage under a reflected camera.
export function behindPortal(eye,box){
  const a=eye.z+50;
  if(a>=-.55&&a<=.2)return false;
  if(a>0?box.max.z>=-50.52:box.min.z<=-49.8)return false;
  const t0=a/(eye.z-box.min.z),t1=a/(eye.z-box.max.z);
  const left=box.min.x-eye.x,right=box.max.x-eye.x,bottom=box.min.y-eye.y;
  return eye.x+Math.max(t0*right,t1*right)<.076||eye.x+Math.min(t0*left,t1*left)>4.982||
         eye.y+Math.min(t0*bottom,t1*bottom)>3.874;
}

// A reflected ray starts below the track. Only its segment above the
// mirror plane can hit a drawable surface. At the portal, that ray may
// still be below the sill even though it hits the train beyond the pool.
// Extend only the lower bound to the reflected eye; side and crown tests
// are as tight as for the main camera and the flashlight.
export function seesBore(frustum,portal,eye,mirror){
  portal.min.y=mirror?Math.min(-1.41,eye.y-.025):-1.41;
  return frustum.intersectsBox(portal);
}

// Station chunks and instance cells are static, in world space. A long,
// flat strip of ballast has a loose bounding sphere. Test its actual bounds
// for each of the eye, shadow, probe and reflected cameras. Restore visibility
// after each pass so distance culling stays tied to the player's position.
// Project onto the middle landing. The outer half of the stair is never
// visible through a closed rolling shutter. Do not discard objects which
// meet the plane, even for a mirror underneath the platform.
export function hiddenByGate(eye,box,travel=1,reflected=false){
  const x=-15.766,dx=x-eye.x;
  if(dx<-.42?box.max.x>=-16.101:dx>.45?box.min.x<=-15.25:true)return false;
  if(travel===0&&eye.x>-15.25)return true;
  const lo=dx/(box.min.x-eye.x),hi=dx/(box.max.x-eye.x);
  const front=box.min.z-eye.z,back=box.max.z-eye.z;
  const base=box.max.y-eye.y,top=box.min.y-eye.y;
  return eye.z+Math.min(lo*front,hi*front)>-10.67||
    eye.z+Math.max(lo*back,hi*back)<-15.36||
    eye.y+Math.min(lo*top,hi*top)>7.629||
    !reflected&&eye.y+Math.max(lo*base,hi*base)<4.238;
}
// The first flight is enclosed on both sides until the slope meets
// the broken station roof at x=-8.26. Never use a lid here: the skylight
// above the steps really can be seen. Bound the opening laterally only.
export function behindLanding(eye,box){
  if(eye.x>=-8.424||eye.x< -16.07||eye.z< -15.17||eye.z> -10.86||eye.y<.2||eye.y>7.97)return false;
  if(box.min.x< -8.281)return false;
  const t=(-8.324-eye.x)/(box.max.x-eye.x);
  return eye.z+(box.min.z-eye.z)*t> -10.79||eye.z+(box.max.z-eye.z)*t< -15.24;
}
// Shadow of an opaque cross-section on a plane perpendicular to z.
// The full box must be past the plane. Its projections onto the two
// screen axes attain their extrema at a corner in a perspective view.
function inSlab(p,b,z,x0,x1,y0,y1){
  const dx=z-p.z;
  if(dx===0||(dx>0?z>=b.min.z-.011:z<=b.max.z+.011))return false;
  const a=dx/(b.min.z-p.z),c=dx/(b.max.z-p.z);
  let u=b.min.x-p.x,v=b.max.x-p.x;
  if(p.x+Math.min(a*u,c*u)<x0||p.x+Math.max(a*v,c*v)>x1)return false;
  u=b.min.y-p.y;v=b.max.y-p.y;
  return p.y+Math.min(a*u,c*u)>y0&&p.y+Math.max(a*v,c*v)<y1;
}

const shaftLeft=COLUMN.x-COLUMN.size/2+.03,shaftRight=COLUMN.x+COLUMN.size/2-.03;
export function behindPier(eye,box){
  if(Math.min(eye.x,box.min.x)>shaftRight||Math.max(eye.x,box.max.x)<shaftLeft)return false;
  for(const s of PIERS)if(inSlab(eye,box,-s,shaftLeft,shaftRight,.262,4.64))return true;
  return false;
}
// Only the enclosed parts of the return walls count. Do not extend them
// across the breach, above the station soffit or below the landing.
const nearWall=-UP.near+.11,farWall=-UP.far-.11;
const inner=UP.landing+.054,under=UP.top-.057;
export function behindReturn(eye,box){
  if(eye.x>-6.71&&box.min.x>-6.71)return false;
  return inSlab(eye,box,farWall,inner,-6.719,.031,5.238)||
    inSlab(eye,box,nearWall,inner,-8.298,.031,5.238)||
    inSlab(eye,box,farWall,inner,under,.031,8.032)||
    inSlab(eye,box,nearWall,inner,under,.031,8.032);
}
export function clipCells(scene,station,detail,u,gear,resident){
  const parts=[...station.children,...detail.children],hidden=[],cut=[],counted=[],reduced=[];
  const vp=new T.Matrix4(),frustum=new T.Frustum();
  const upperOpening=new T.Box3(new T.Vector3(-16.21,4.28,-15.39),new T.Vector3(-15.12,8.39,-10.64));
  const boreOpening=new T.Box3(new T.Vector3(.076,-1.41,-50.52),new T.Vector3(4.982,3.874,-49.82));
  let bytes=0;
  const bounds=parts.map(mesh=>{
    if(!mesh.isInstancedMesh){
      if(mesh.material.side===T.FrontSide&&!mesh.userData.quay)bytes+=faceSelection(mesh.geometry);
      return mesh.geometry.boundingBox;
    }
    mesh.computeBoundingBox();
    // A compact instance can extend beyond the original mesh in eco mode.
    const {compactGeometry,normalGeometry}=mesh.userData;
    if(compactGeometry&&compactGeometry!==normalGeometry){
      const original=mesh.boundingBox.clone();
      mesh.geometry=compactGeometry;mesh.computeBoundingBox();
      mesh.boundingBox.union(original);mesh.geometry=normalGeometry;
    }
    return mesh.boundingBox.expandByScalar(.001);
  });
  station.userData.selectedBytes=bytes;
  scene.onBeforeRender=(renderer,current,camera)=>{
    const domain=stationDomain(camera.position);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(camera.userData.clipVP||vp);
    const pass=u.passID.value,mirror=pass===1,gate=u.gateTravel?.value??1;
    const level=u.passID.value===1?u.waterY.value:-Infinity;
    const n=detail.visible?parts.length:station.children.length;
    const exitOnly=camera.position.x< -16.21&&!frustum.intersectsBox(upperOpening);
    const flightHidden=camera.position.x> -15.12&&!frustum.intersectsBox(upperOpening);
    const onTrack=camera.position.z< -50.55;
    const disconnected=(onTrack||camera.position.z> -49.82)&&!seesBore(frustum,boreOpening,camera.position,u.passID.value===1);
    const blocked=box=>!frustum.intersectsBox(box)||
      behindPortal(camera.position,box)||behindLanding(camera.position,box)||
      hiddenByGate(camera.position,box,gate,mirror)||
      // A mirrored ray starts below the foot of the wall. Do not allow a
      // column whose base is cut by water to occlude the reflected scene.
      !mirror&&(behindReturn(camera.position,box)||behindPier(camera.position,box));
    resident?.select(camera,pass,blocked,renderer.getRenderTarget()?.height??renderer.domElement.height);
    if(gear){
      for(const {mesh,box} of gear.list){
        if(!mesh.visible)continue;
        if((box.max.x< -16.062?flightHidden:exitOnly&&box.min.x> -15.12)||box.max.y<level||
           (disconnected&&(onTrack?box.min.z> -49.8:box.max.z< -50.52))||
           blocked(box)){
          hidden.push(mesh);mesh.visible=false;
        }
      }
      gear.update(camera,renderer.getRenderTarget()?.height??renderer.domElement.height);
      gear.batch?.(pass,hidden);
    }
    for(let i=0;i<n;i++){
      const mesh=parts[i],box=bounds[i];
      if(mesh.visible&&(mesh.userData.clayOnly&&!u.clayView?.value||(exitOnly&&!mesh.userData.quay)||(flightHidden&&mesh.userData.flight)||box.max.y<level||
         (disconnected&&(onTrack?box.min.z> -49.8:box.max.z< -50.52))||blocked(box))){
        hidden.push(mesh);mesh.visible=false;
      }else if(mesh.visible&&mesh.isInstancedMesh&&pass!==0){
        const data=mesh.userData;
        // A 256 px probe, a shadow map and a blurred reflection all
        // resolve fewer sections across a stone or leaf than the main
        // multisampled eye. Keep full size, count and FOV on the eye.
        const thru=mirror&&level<-.5&&data.aboveWater<mesh.count;
        if(thru){
          counted.push(mesh,mesh.count);mesh.count=data.aboveWater;
          if(!mesh.count){hidden.push(mesh);mesh.visible=false;continue}
        }
        if(data.compactGeometry&&mesh.geometry!==data.compactGeometry){
          const d=box.distanceToPoint(camera.position)/(camera.zoom||1);
          const leaf=mesh.name==='FERN'||mesh.name==='BLADE'||mesh.name==='IVY';
          const near=pass===3?.6:leaf?(mirror?3.15:4.2):mesh.name==='GRIT'?1.8:mesh.name==='BALLAST'?5.3:4.2;
          if(d>near||mesh.geometry===data.cutGeometry){
            reduced.push(mesh,mesh.geometry);mesh.geometry=d>near?data.compactGeometry:data.normalGeometry;
          }
        }
      }
      if(mesh.visible&&domain>=0&&i<station.children.length){
        const choice=visibleFaces(mesh.geometry,domain);
        if(choice!==mesh.geometry){reduced.push(mesh,mesh.geometry);mesh.geometry=choice}
      }
      if(mesh.visible&&pass===0&&!mesh.userData.punched&&mesh.material.direct){
        cut.push(mesh,mesh.material);mesh.material=mesh.material.direct;
      }
      if(mesh.visible&&mesh.userData.cutMaterial&&box.min.y<level+.0002){
        // The water plane can split a stone. Its inside face is then
        // visible to the reflected eye underneath the receiving plane.
        cut.push(mesh,mesh.material);mesh.material=mesh.userData.cutMaterial;
      }
    }
  };
  scene.onAfterRender=()=>{
    for(const mesh of hidden)mesh.visible=true;
    hidden.length=0;
    for(let j=0;j<cut.length;j+=2)cut[j].material=cut[j+1];
    cut.length=0;
    for(let j=0;j<counted.length;j+=2)counted[j].count=counted[j+1];
    counted.length=0;
    for(let j=0;j<reduced.length;j+=2)reduced[j].geometry=reduced[j+1];
    reduced.length=0;
  };
}

// The CPU bake needs consecutive triangles. Before packaging the station,
// adjacent triangles can share vertices on the GPU. Compare ALL
// bits (UV charts, IDs, normals, lamp addresses) so seams remain intact.
export function indexVertices(source){
  const attr=source.getAttribute('position'),stream=attr.data;
  if(!stream||!(stream.array instanceof Float32Array))throw Error('Expected an interleaved station mesh');
  const {array,stride}=stream,bits=new Uint32Array(array.buffer,array.byteOffset,array.length);
  const indices=new Uint32Array(attr.count);
  const slots=new Uint32Array(2**Math.ceil(Math.log2(1.5*attr.count)));
  const mask=slots.length-1;
  let count=0;
  for(let i=0;i<attr.count;i++){
    const start=i*stride;
    let key=0;
    for(let j=0;j<stride;j++)key=Math.imul(key^bits[start+j],16777619);
    key^=key>>>18;
    probe:for(;;key++){
      const slot=key&mask,candidate=slots[slot]-1;
      if(candidate<0){
        slots[slot]=i+1;
        indices[i]=count++;
        break;
      }
      const other=candidate*stride;
      for(let j=0;j<stride;j++)if(bits[start+j]!==bits[other+j])continue probe;
      indices[i]=indices[candidate];break;
    }
  }
  const out=new Float32Array(count*stride),raw=new Uint32Array(out.buffer);
  let written=0;
  for(let i=0;i<indices.length;i++){
    if(indices[i]!==written)continue;
    for(let j=0;j<stride;j++)raw[written*stride+j]=bits[i*stride+j];
    written++;
  }
  const baked=new T.InterleavedBuffer(out,stride),attributes={};
  for(const [name,a] of Object.entries(source.attributes)){
    if(a.data!==stream)throw Error('All station attributes must share the bake stream');
    attributes[name]=new T.InterleavedBufferAttribute(baked,a.itemSize,a.offset,a.normalized);
  }
  return {attributes,indices};
}

// Partition triangles once. A culled section costs no vertex work in the main
// view, the water mirror, the flashlight shadow and each probe face. Bounds
// must include ALL three corners, especially where long rails cross a cut.
export function stationSections(source,waterID,solid,liquid,shared,defs){
  const p=triangleAttribute(source,'position'),k=triangleAttribute(source,'surfaceID');
  const water='water',span='span',mapped=Array.isArray(solid);
  const groups=new Map(),pick=new Uint16Array(p.count/3),v=new T.Vector3();
  for(let i=0;i<p.count;i+=3){
    const a=p.getZ(i),b=p.getZ(i+1),c=p.getZ(i+2);
    const kind=k.getX(i);
    const zone=defs&&kind>=defs.QUAYSTONE&&kind<=defs.QUAYLETTER;
    const upper=zone&&Math.max(p.getX(i),p.getX(i+1),p.getX(i+2))<=-16.062;
    const flight=upper&&Math.min(p.getX(i),p.getX(i+1),p.getX(i+2))>=-25.245&&
      Math.min(a,b,c)>=-15.61&&Math.max(a,b,c)<=-10.43;
    const material=kind===waterID?liquid:mapped?solid[kind]:solid;
    const plants=defs&&(kind===defs.LEAF||kind===defs.BRANCH);
    let id;
    if(kind===waterID)id=water;
    // Calibration lines exist in the grey model only. Keep them out
    // of the stone chunks, which can then use the solid pixel shader.
    else if(defs&&(kind===defs.JOINT||kind===defs.WETMARK))id='clay';
    else if(plants){
      // Split dense crowns along all three axes. Assign by centroid, but
      // cull with the complete triangle bounds below (including branches).
      const x=Math.floor((p.getX(i)+p.getX(i+1)+p.getX(i+2))/8.25);
      const y=Math.floor((p.getY(i)+p.getY(i+1)+p.getY(i+2))/5.75);
      id='crown '+Math.floor(-(a+b+c)/7.5)+' '+y+' '+x;
    }else if(zone)id=flight?'terrace stairs':upper?'terrace '+Math.floor(-(a+b+c)/27):'shutter';
    else id=Math.max(a,b,c)-Math.min(a,b,c)>10?span:Math.floor(-(a+b+c)/18);
    const key=mapped&&id!==water?id+'/'+material.id:id;
    let section=groups.get(key);
    if(!section){
      section={id,material,slot:groups.size,bounds:new T.Box3(),count:0};
      groups.set(key,section);
    }
    // Keep the tested material for an entire section if a single point
    // of its strips may cross the torn-out area beside the first column.
    if(defs&&(kind===defs.BENCH||kind===defs.TACTILE&&
        Math.max(a,b,c)>-4.45&&Math.min(a,b,c)<1.95&&Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))>.0176))section.punched=true;
    section.count+=3;pick[i/3]=section.slot;
    for(let j=i;j<i+3;j++)section.bounds.expandByPoint(v.fromBufferAttribute(p,j));
  }
  if(!groups.has(water))throw Error('Track flood geometry is missing');
  const root=new T.Group(),table=[...groups.values()];
  const indices=new Uint32Array(p.count),index=new T.BufferAttribute(indices,1);
  let offset=0;
  for(const section of table){
    const {id,bounds,count}=section,geom=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(shared?.attributes||source.attributes))geom.setAttribute(name,attr);
    geom.setIndex(index);
    geom.setDrawRange(offset,count);
    geom.boundingBox=bounds;
    geom.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const part=new T.Mesh(geom,section.material);
    part.userData.clayOnly=id==='clay';
    part.userData.punched=section.punched;
    part.name='station '+id;
    part.userData.flight=id==='terrace stairs';
    part.userData.terrace=String(id).startsWith('terrace ');
    part.userData.quay=part.userData.terrace||id==='shutter';
    root.add(part);
    section.next=offset;
    offset+=count;
  }
  for(let i=0;i<p.count;i+=3){
    const s=table[pick[i/3]];
    for(let j=i;j<i+3;j++)indices[s.next++]=shared?shared.indices[j]:source.index?source.index.array[j]:j;
  }
  return root;
}
