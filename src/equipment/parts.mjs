import * as T from 'three';
import {detailHistory,projectedDiameter,screenLevel} from './screen.mjs';
import {continuousPaint,sealedFinish} from './opaque.mjs';
import {packLevels} from './packing.mjs';
import {splinter} from './window.mjs';
import {stencils} from './stencils.mjs';
import {tickets} from '../engine/terminal-print.mjs';
import {silk} from './printing.mjs';
import {equipmentModels as models} from './works.mjs';
import localLight from 'virtual:workshop';
import bark from '../shaders/bark.glsl';
import body from './finish.glsl';
import shipLight from '../shaders/ship-light.glsl';
import air from '../shaders/estuary-air.glsl';
const vertex=`
#ifdef STATION_BATCH
#include <batching_pars_vertex>
flat out vec4 mount;
#endif
uniform float tunedNumber;
#ifdef PIER_LIT
in vec2 visibility;
out vec2 occluders;
#endif
in vec4 alloy;
in float contact;
in vec2 stamp;
out vec3 P,N,local,localN;
out vec2 uv0;
out float wear,room;
flat out vec4 paint;
flat out int item;
void main(){
  #ifdef PIER_LIT
    occluders=visibility;
  #endif
  vec3 pt=position;
  if(abs(alloy.a-18.)<.5)pt.x+=.1343*clamp((tunedNumber-1015.)/33.,-1.,1.);
  #ifdef STATION_BATCH
    float address=getIndirectIndex(gl_DrawID);
    mat4 fittingFrame=getBatchingMatrix(address);
    // One flat varying instead of four per fitted vertex.
    mount=vec4(fittingFrame[3].xyz,address);
    mat3 t=mat3(fittingFrame);
    P=(fittingFrame*vec4(pt,1.)).xyz;
    N=t*(normal/vec3(dot(t[0],t[0]),dot(t[1],t[1]),dot(t[2],t[2])));
  #else
    P=(modelMatrix*vec4(pt,1.)).xyz;
    N=transpose(mat3(viewMatrix))*(normalMatrix*normal);
  #endif
  local=pt;localN=normal;
  wear=stamp.x;room=contact;uv0=uv;item=int(stamp.y+.5);paint=alloy;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const coating=bark+'\n'+body;
function paint(defines,table=false){
  return {
    name:'도장과 유리',defines,glslVersion:T.GLSL3,vertexShader:vertex,side:T.DoubleSide,
    fragmentShader:table?'#define TABLE\n'+coating:air+'\n'+(defines.ABOARD?shipLight:'')+'\n'+coating,
  };
}
// Use the same defines, vertex layout and batching mode as the eventual
// meshes. No textures or geometry uploads are needed to link the programs.
export function linkFittings(scene,geometry,multi){
  const variants=[{TRANSIT:1},{TRANSIT:1,SEALED_PARTS:1},{PIER_LIT:1},{PIER_LIT:1,SEALED_PARTS:1},{ABOARD:1},{ABOARD:1,SEALED_PARTS:1}];
  if(multi)variants.push({TRANSIT:1,STATION_BATCH:1},{TRANSIT:1,SEALED_PARTS:1,STATION_BATCH:1});
  const samples=variants.map(defines=>{
    const material=new T.ShaderMaterial(paint(defines));
    const mesh=defines.STATION_BATCH?new T.BatchedMesh(1,3,3,material):new T.Mesh(geometry,material);
    if(defines.STATION_BATCH)mesh.geometry.setAttribute('position',geometry.attributes.position)
      .setAttribute('normal',geometry.attributes.normal);
    scene.add(mesh);
    return mesh;
  });
  return ()=>{
    for(const mesh of samples){
      scene.remove(mesh);
      mesh.material.dispose();
      if(mesh.isBatchedMesh)mesh.dispose();
    }
  };
}
export function coatingMaterial(u,table=false,defines={}){
  return new T.ShaderMaterial({
    ...paint(defines,table),
    uniforms:{...u,artwork:{value:silk()},...(table?{}:{stencilSheet:{value:stencils(!!defines.TRANSIT)},ticketSheet:{value:tickets()}})}
  });
}
const library=new Map();
export function installEquipment(assembled){
  if(assembled)for(const [id,g] of Object.entries(assembled))partGeometry(id,()=>g);
}
export function partGeometry(name,generate=models[name]){
  const id=String(name);
  if(library.has(id))return library.get(id);
  const g=generate();
  const b64=localLight[id];
  if(!b64)throw Error('No lighting for '+name);
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
  if(bytes.length!==g.attributes.position.count)throw Error('Mismatched '+name);
  g.setAttribute('contact',new T.Uint8BufferAttribute(bytes,1,true));
  library.set(id,g);
  return g;
}

// Each distance changes only the indices. GPU attributes are never re-sent
// when moving the eye through a boundary or using the binoculars.
const showcase=new Set(['wipers','headlights','coupler','cabDoor','cabTrim','lostDoor','truck']);
const foreground=new Set(['cubicle','switchboard','settee','banister','noses','outerNosings']);
const levels=new Map();
function meshes(id){
  if(levels.has(id))return levels.get(id);
  const g=partGeometry(id);
  const row=[g];
  for(const {bytes:b64,size} of localLight.distance[id]){
    const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
    const index=size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
    const smaller=new T.BufferGeometry();
    smaller.name=g.name;smaller.attributes={...g.attributes};
    smaller.setIndex(new T.BufferAttribute(index,1));
    smaller.boundingBox=g.boundingBox;smaller.boundingSphere=g.boundingSphere;
    row.push(smaller);
  }
  g.userData.solid??=continuousPaint(g);
  packLevels(row);
  levels.set(id,row);
  return row;
}
const materials=new WeakMap();
export function equipment(u,parent,pier=false,override=null){
  if(!materials.has(u))materials.set(u,coatingMaterial(u,false,{TRANSIT:1}));
  const mat=override||materials.get(u),list=[];
  const opaque=!pier&&!override?sealedFinish(mat):null;
  const port=pier?coatingMaterial(u,false,{PIER_LIT:1}):null;
  const dryPier=port?sealedFinish(port):null;
  let offset=0;
  function add(id,pose,scale=1){
    let row=meshes(id),material=mat;
    if(pier&&row[0].userData.structural){
      const end=offset+row[0].attributes.position.count*2;
      const attr=new T.BufferAttribute(u.wharfLight.value.subarray(offset,end),2,true);
      if(end>u.wharfLight.value.length)throw Error('Missing lamp field for '+id);
      offset=end;
      row=row.map(g=>{
        const variant=new T.BufferGeometry();
        variant.attributes={...g.attributes,visibility:attr};
        variant.setIndex(g.index);variant.userData=g.userData;variant.name=g.name;
        variant.boundingSphere=g.boundingSphere;variant.boundingBox=g.boundingBox;
        return variant;
      });
      material=port;
    }
    // The guides stay put. Only the moving curtain enters the headbox.
    const solid=row[0].userData.solid?(material===port?dryPier:opaque):null;
    const mesh=new T.Mesh(row[0],solid||material);mesh.name=mesh.geometry.name;
    mesh.applyMatrix4(pose);mesh.scale.multiplyScalar(scale);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    parent.add(mesh);
    if(id==='locker')splinter(mesh,u,false);
    const c=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrix);
    const box=row[0].boundingBox.clone().applyMatrix4(mesh.matrix).expandByScalar(.006);
    // Use the nearest end for long beams, with a detail scale in metres.
    const feature=row[0].userData.structural?Math.min(showcase.has(id)?.621:.561,c.radius):c.radius;
    list.push({id,mesh,row,box,feature,solid,material,levels:new Int8Array(5).fill(-1),center:c.center,radius:c.radius});
    return mesh;
  }
  // The bounds used by portal, main and shadow passes are in world
  // coordinates, even while the shutter is being retracted.
  function relocate(mesh){
    const entry=list.find(x=>x.mesh===mesh);
    if(!entry)throw Error('Unknown moving equipment');
    const g=entry.row[0];
    entry.center.copy(g.boundingSphere.center).applyMatrix4(mesh.matrix);
    entry.box.copy(g.boundingBox).applyMatrix4(mesh.matrix).expandByScalar(.006);
  }
  const continuous=detailHistory(),world=new T.Vector3();
  function update(camera,height,matrix=null){
    const pass=u.passID.value,eco=u.economy?.value;
    const projection=camera.projectionMatrix.elements;
    const cornerCos=eco?1/Math.hypot(1,1/projection[0],1/projection[5]):1;
    if(!continuous(pass,camera,height))for(const entry of list)entry.levels[pass]=-1;
    for(const entry of list){
      const {mesh,row,center,radius,levels,feature}=entry;
      if(!mesh.visible)continue;
      if(entry.solid){
        const rising=entry.id==='curtainDoor'&&u.gateTravel.value>0;
        const immersed=pass===1&&entry.box.min.y<=u.waterY.value+.0001||
          pass===4&&entry.box.min.y<=2.0001;
        mesh.material=rising||immersed?entry.material:entry.solid;
      }
      const location=matrix?world.copy(center).applyMatrix4(matrix):center;
      // Only edges resolved in the actual target warrant a full set of
      // bevels. In the depth pass retain the shadow silhouette, and in
      // mirrors account for the filtered footprint at the receiver.
      const secondary=pass===2?.631:pass===1||pass===4?.526:pass===3?.516:1.;
      const distance=matrix?0:entry.box.distanceToPoint(camera.position);
      const factor=pier||matrix||pass===0&&showcase.has(entry.id)?1:row[0].userData.structural?.854:distance>2.8?.901:1;
      // In performance mode keep the same four meshes and print sheets.
      // A component smaller than one sample on a 540p lens can use the
      // heavier cut sooner in the mirror and the flashlight depth pass.
      const structure=row[0].userData.structural;
      const near=pass===0&&(!structure||pier||matrix||showcase.has(entry.id)||foreground.has(entry.id));
      const scale=eco&&!near?(pass===0?.705:pass===2?.546:.563):1;
      const pixels=height*secondary*factor*scale;
      let diameter=projectedDiameter(camera,pixels,location,feature,radius-feature);
      if(eco&&structure&&!matrix&&!pier&&!near&&radius>feature*1.5){
        // The sphere of a long counter can enclose a viewer standing
        // two metres in front of its opening. Its nearest box corner in
        // *view depth* is a tighter bound and still includes either end.
        const a=entry.box.min,b=entry.box.max,m=camera.matrixWorldInverse.elements;
        const depth=-m[14]-m[2]*(m[2]>0?b.x:a.x)-m[6]*(m[6]>0?b.y:a.y)-m[10]*(m[10]>0?b.z:a.z);
        // Every visible ray stays inside the cone through the four
        // frustum corners. An offscreen box corner cannot force LOD 0.
        const closest=Math.max(depth,cornerCos*distance);
        diameter=Math.min(diameter,pixels*Math.abs(projection[5])*feature/Math.max(.01,closest+feature));
      }
      const floor=eco&&structure&&pass!==0?1:0;
      const level=Math.max(floor,screenLevel(diameter,levels[pass]));
      levels[pass]=level;
      if(entry.depth){
        const pre=pass===0&&(level===0&&diameter>(eco?269:401)||level===1&&eco&&diameter>83)&&entry.seeds[level];
        if(pre)entry.depth.geometry=pre;
        entry.depth.visible=!!pre;
      }
      if(mesh.geometry!==row[level])mesh.geometry=row[level];
    }
  }
  return {add,update,relocate,list,get lightBytes(){return offset}};
}
