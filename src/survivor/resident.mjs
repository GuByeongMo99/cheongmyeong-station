import * as T from 'three';
import vertexShader from './person.vert.glsl';
import fragment from './person.frag.glsl';
import emergency from '../shaders/reserve.glsl';
import {detailLevel} from './seat.mjs';
import {skeleton} from './pose.mjs';
import {fringeLight} from './shade.mjs';
import {bodyShadow} from './cast.mjs';

const types={Int16Array,Int8Array,Uint8Array,Uint16Array};
async function unpack(compressed){
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer=await new Response(stream).arrayBuffer();
  const n=new DataView(buffer).getUint32(0,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n)));
  if(meta.version!==2)throw Error('Unsupported actor mesh');
  const offset=(n+7)&~3;
  const tex=await Promise.all(meta.tex.map(async ([at,len],i)=>{
    const image=await createImageBitmap(new Blob([new Uint8Array(buffer,offset+at,len)]),
      {premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const t=new T.Texture(image);
    t.flipY=false;t.anisotropy=i===4?4:6;t.needsUpdate=true;
    if(i===0||i===3)t.colorSpace=T.SRGBColorSpace;
    return t;
  }));
  const parts=meta.parts.map(({role,side,attributes,count,levels})=>{
    const attrs={};
    for(const [key,[at,len,channels,type]] of Object.entries(attributes)){
      const ArrayType=types[type];
      const values=new ArrayType(buffer,offset+at,len/ArrayType.BYTES_PER_ELEMENT);
      if(values.length!==count*channels)throw Error('Corrupt actor attribute');
      attrs[key]=new T.BufferAttribute(values,channels,key!=='position'&&!key.startsWith('move'));
    }
    // All levels reference the same garment, expression and eyelid buffers.
    const geometry=levels.map(span=>{
      if(!span)return null;
      const Type=count<65536?Uint16Array:Uint32Array;
      const indices=new Type(buffer,offset+span[0],span[1]/Type.BYTES_PER_ELEMENT);
      const g=new T.BufferGeometry();
      for(const [k,v] of Object.entries(attrs))g.setAttribute(k,v);
      g.setIndex(new T.BufferAttribute(indices,1));
      // Positions are integer local units. Use physical bounds for sorting.
      g.boundingSphere=role==='suit'?new T.Sphere(new T.Vector3(0,.94,0),1.23):
        new T.Sphere(new T.Vector3(0,1.6,.054),.744);
      return g;
    });
    return {role,side,geometry};
  });
  return {parts,tex};
}
export function prepareResident(bytes){return unpack(bytes)}

function packRadio({row,material}){
  // The bench model includes a loop resting horizontally on the seat.
  // Leave that loop tucked inside the pack. The enclosure, dial, grille,
  // antenna, wear, lettering and hardware keep their original GPU buffers.
  const clipped=new Map();
  function level(tier,held){
    const i=Math.min(row.length-1,held?1:Math.max(2,tier));
    if(clipped.has(i))return clipped.get(i);
    const source=row[i],p=source.attributes.position,ix=source.index.array;
    const next=ix.slice();let n=0;
    for(let j=0;j<ix.length;j+=3){
      if(p.getX(ix[j])>.078&&p.getY(ix[j])<.213)continue;
      next[n++]=ix[j];next[n++]=ix[j+1];next[n++]=ix[j+2];
    }
    const g=new T.BufferGeometry();
    g.attributes={...source.attributes};g.setIndex(new T.BufferAttribute(next.subarray(0,n),1));
    g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere;
    clipped.set(i,g);return g;
  }
  const mesh=new T.Mesh(level(2,false),material);
  mesh.name='여울의 수신기';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
  const mount=new T.Matrix4().makeRotationFromEuler(new T.Euler(.041,Math.PI+.28,.082,'YXZ'))
    .setPosition(-.112,1.046,-.391);
  const grip=new T.Matrix4().makeRotationFromEuler(new T.Euler(.261,Math.PI+.247,-.082,'YXZ'));
  const hand=new T.Vector3();
  function place(rig,held){
    if(held){
      hand.set(.290,.822,.036).applyMatrix4(rig.bones[14]);
      mesh.matrix.copy(grip).setPosition(hand.x-.089,hand.y-.065,hand.z+.088);
    }else mesh.matrix.multiplyMatrices(rig.bones[2],mount);
    mesh.matrixWorldNeedsUpdate=true;
  }
  return {mesh,place,level};
}


function badge(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=240;
  const c=canvas.getContext('2d');
  c.fillStyle='#333a34';c.fillRect(0,0,512,240);
  c.strokeStyle='#a59570';c.lineWidth=4;c.setLineDash([8,5]);c.strokeRect(8,8,496,224);
  c.textBaseline='middle';c.textAlign='center';
  c.fillStyle='#da8447';c.fillRect(40,43,19,76);c.fillRect(74,43,19,76);
  c.fillStyle='#ede2b8';c.font='bold 86px "Malgun Gothic", sans-serif';
  c.fillText('청 명 역',293,81);
  c.fillStyle='#d9c496';c.font='bold 51px "Malgun Gothic", sans-serif';
  c.fillText('시 설 반    /    07',256,176);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
export function playerModel({tex,parts},u,defines,small,receiver){
  const root=new T.Group();
  root.name='한도윤 · 청명역 시설반';
  const carried=packRadio(receiver);
  root.add(carried.mesh);
  const rig=skeleton(),center=new T.Vector3();
  const {gaze,emotion,say,cloth}=rig.face;
  const keyDir=new T.Vector3(),habitat=new T.Vector2(1,1);
  const uniforms={...u,turn:{value:rig.turn},socket:{value:rig.socket},joints:{value:rig.bones},
    emotion:{value:emotion},say:{value:say},cloth:{value:cloth},gaze:{value:gaze},insignia:{value:badge()},
    studyPortrait:{value:false},eyeView:{value:false},piloting:{value:false},keyDir:{value:keyDir},habitat:{value:habitat}};
  ['faceAlbedo','skinMask','poreNormal','irises','strands'].forEach((name,i)=>uniforms[name]={value:tex[i]});
  const shade=fringeLight(uniforms,parts,small,root,center);
  const cast=bodyShadow(uniforms,parts,small,root);
  const source=fragment.replace('void main(){','uniform float seconds;\n'+emergency+'\nvoid main(){');
  for(const part of parts){
    const {role,geometry,side}=part;
    const hair=role==='locks',soft=role==='stubble'||role==='fibres';
    const material=new T.ShaderMaterial({
      defines:{[role.toUpperCase()]:1,ROW_X:defines.ROW_X,ROW_FIRST:defines.ROW_FIRST,ROW_PITCH:defines.ROW_PITCH},
      uniforms:{...uniforms,sideOfFace:{value:side}},
      name:'생존자 '+role,vertexShader,fragmentShader:source,glslVersion:T.GLSL3,
      side:soft||hair||role==='suit'||role==='mouth'?T.DoubleSide:T.FrontSide,
      transparent:soft,depthWrite:!soft,alphaToCoverage:hair,forceSinglePass:true
    });
    const obj=new T.Mesh(geometry[0],material);
    obj.name=role;obj.frustumCulled=false;obj.matrixAutoUpdate=false;
    if(soft)obj.renderOrder=1;
    part.obj=obj;root.add(obj);
  }
  const bounds=new T.Box3(),span=new T.Vector3(.93,1.15,.96);
  let current=-1,forced=-1,shown=0,enabled=false,first=false,main=false,display=false;
  let revision=0,reflected=false,stamp=-1,lit=false,aboard=false,low=0;
  let takeAt=-Infinity,holding=false,raise=0,aimTime=-1;
  const counters=[0,0,0,0,0],last=new T.Vector3(Infinity,0,0);
  const boxCenter=new T.Vector3(),{smoothstep,clamp}=T.MathUtils;
  const light=new T.Vector3(.544,.657,-.914).normalize();
  const duskLight=new T.Vector3(-.76,.39,.46).normalize();
  function animate(w,t,options){
    enabled=true;
    first=options.first;lit=options.lit;display=!!options.display;aboard=!!options.boat;
    // Moving the right arm between the belt and the eye is continuous even
    // if F is pressed a second time before the gesture finishes.
    const dt=t-aimTime;
    raise=aimTime<0||dt<0||dt>.36||aboard||display?Number(lit):
      clamp(raise+(lit?1:-1)*dt/.238,0,1);
    aimTime=t;
    const elapsed=t-takeAt;
    holding=elapsed>=0&&elapsed<1.487&&u.storyStep.value===1;
    options.raise=smoothstep(raise,0,1);
    options.taking=holding?smoothstep(elapsed,0,.334)*(1-smoothstep(elapsed,1.031,1.487)):0;
    const motion=rig.pose(root,w,t,options);
    carried.place(rig,holding);
    low=motion.low;
    center.copy(rig.head).applyMatrix4(root.matrixWorld);
    boxCenter.copy(root.position);boxCenter.y+=.83-.24*low;
    bounds.setFromCenterAndSize(boxCenter,span).expandByScalar(.552);
    uniforms.eyeView.value=first;uniforms.studyPortrait.value=display;uniforms.piloting.value=aboard;
    const {x,z}=root.position;
    const outside=smoothstep(-x,14.9,26.7);
    const shaft=Math.max(0,1-Math.abs(z+60)/5.23);
    const tunnel=smoothstep(-z,44,52)*(1-shaft*.88);
    const dim=smoothstep(-z,19,36)*(1-outside);
    keyDir.copy(light);
    if(u.dusk.value>0)keyDir.copy(duskLight);
    else if(!display)keyDir.lerp(u.sun.value,.26+outside*.64).normalize();
    const faint=tunnel*(lit?.43:.57);
    habitat.set((1-.23*dim)*(1-faint)-.19*outside,(1-.17*dim)*(1-.31*tunnel)-.11*outside);
    if(display){
      keyDir.set(.66,.68,-.931).normalize();
      habitat.set(1.041,.68);
    }
    const changing=raise>0&&raise<1||holding||w.rig.gain>.06||low>.01&&low<.99;
    if(t<stamp||stamp<0||t-stamp>(changing?.024:.102)||last.distanceToSquared(root.position)>.00089){
      revision++;stamp=t;last.copy(root.position);
    }
    // Contact shadow uniforms are shared by the platform, shingle, steps and pier.
    u.actorGround.value.set(x,root.position.y,z,1-.22*low);
    for(let i=0;i<2;i++){
      u.soles.value[i].copy(rig.boots[i]);
      const foot=rig.sides[i];
      u.soleHeight.value.setComponent(i,Math.min(foot.heel.y,foot.toe.y));
      u.stance.value.setComponent(i,(.74+.26*foot.load)*(1-.94*foot.clearance));
    }
  }
  function select(camera,pass,blocked,height){
    const direct=pass===0;
    const on=enabled&&(direct||pass===1||pass===4)&&
      (direct||!blocked?.(bounds))&&(!first||!direct||aboard||lit||holding||raise>0||camera.rotation.x<-.31);
    root.visible=on;
    if(direct){main=on;shown=0}
    if(pass===1)reflected=false;
    if(!on)return;
    const distance=Math.max(.22,center.distanceTo(camera.position));
    const pixels=.119*height*camera.projectionMatrix.elements[5]/distance;
    if(pass===1)reflected=pixels>25;
    const tier=!direct?Math.max(2,detailLevel(pixels)):
      forced>=0?forced:first?1:display&&distance<1.065?0:detailLevel(pixels,current);
    const radio=carried.mesh;
    radio.visible=!display&&u.storyStep.value>0&&(!first||holding||!direct)&&tier<3;
    if(radio.visible){
      radio.geometry=carried.level(tier,holding);
      if(direct)shown+=radio.geometry.index.count/3;
    }
    if(direct){current=tier;counters[0]++}else counters[pass]++;
    const clay=u.clayView.value;
    for(const {obj,role,geometry} of parts){
      // Face and cloth occupy very different pixel footprints over the shoulder.
      const index=role==='suit'&&direct&&forced<0&&tier===2&&distance<3.2?1:tier;
      const g=geometry[index];
      obj.visible=!!g&&(!direct||!first||role==='suit')&&
        !(clay&&(role==='locks'||role==='stubble'||role==='fibres'));
      if(!obj.visible)continue;
      obj.geometry=g;
      if(direct)shown+=g.index.count/3;
    }
  }
  function hide(){
    enabled=lit=main=reflected=root.visible=false;
    u.actorGround.value.w=0;
    shown=0;shade.reset();
  }
  function prime(renderer,camera){
    // The first live puddle can show the player even when he is behind
    // the eye. Force the first texture uploads against the existing 1px
    // loading target, never against the displayed canvas. The cast only
    // needs the coarse body and the first walking frame needs suit LOD 1.
    const pass=u.passID.value;
    root.position.set(-1.6,0,-6.1);root.updateMatrixWorld(true);
    center.set(-1.6,1.63,-6.1);
    camera.position.set(-1.6,1.63,-3.42);
    camera.lookAt(center);camera.updateMatrixWorld(true);
    enabled=true;
    cast.update(renderer,u,true,-2);
    for(const p of [1,0]){
      u.passID.value=p;
      select(camera,p,null,1080);
      renderer.render(root,camera);
    }
    u.passID.value=pass;cast.params.castAmount.value=0;
    current=-1;counters.fill(0);hide();
  }
  return {root,select,animate,shade,cast,hide,prime,rig,get revision(){return revision},
    reset(){hide();rig.reset();current=forced=stamp=aimTime=-1;takeAt=-Infinity;holding=false},
    take(time){takeAt=time},
    get enabled(){return enabled},get isRiver(){return u.dusk.value>0},
    get beam(){return enabled&&lit?rig:null},
    motion:pass=>pass===1&&reflected?revision:0,
    force(i=-1){forced=i;current=-1},
    get active(){return main&&(display||holding||raise>0&&raise<1)},
    stats:()=>({tier:current,visible:main,first,enabled,lit,raise,holding,receiver:enabled&&carried.mesh.visible,
      shown,low,shadows:shade.draws,casts:cast.draws,counters:[...counters],
      root:root.position.toArray(),head:center.toArray(),boots:rig.boots.map(b=>b.toArray())})};
}
