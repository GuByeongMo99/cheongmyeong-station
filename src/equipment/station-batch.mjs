import * as T from 'three';

// Remap the sparse distance indices. The close model keeps its original
// packed attributes. A reduced model copies only vertices it actually uses.
// Half floats are raw bit strings during remapping; no second quantisation.
export function tightMesh(source){
  const map=new Int32Array(source.attributes.position.count);
  const indices=source.index.array;
  let size=0;
  for(let i=0;i<indices.length;i++){
    const slot=indices[i];if(map[slot]===0)map[slot]=++size;
  }
  const g=new T.BufferGeometry();
  const src=Object.entries(source.attributes);
  for(const [name,a] of src){
    const A=a.array.constructor,d=a.itemSize;
    const data=new A(size*d),s=a.array;
    for(let i=0;i<map.length;i++){
      const to=map[i];
      if(to===0)continue;
      const j=(to-1)*d;
      for(let t=0;t<d;t++)data[j+t]=s[i*d+t];
    }
    g.setAttribute(name,new T.BufferAttribute(data,d,a.normalized));
  }
  const index=size>65534?new Uint32Array(indices.length):new Uint16Array(indices.length);
  for(let i=0;i<indices.length;i++)index[i]=map[indices[i]]-1;
  g.setIndex(new T.BufferAttribute(index,1));
  g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere;
  return g;
}

// Separate opaque surfaces from any with a perforation or a cutout. The
// two multi-draw lists share the same station lights and textures.
// The shutter and interactive meshes keep independent draw calls.
// The close level can be much larger than
// all three of the other levels combined, so do not duplicate it here.
export function stationBatch(gear,parent,renderer,terrace){
  if(!renderer?.extensions.has('WEBGL_multi_draw'))return;
  const standalone=new Set(['curtainDoor','receiver','locker','link','station']);
  const skip=new Set(terrace);
  const entries=gear.list.filter(e=>!skip.has(e)&&!standalone.has(e.id)&&!e.mesh.children.length);
  if(!entries.length)return;
  const batches=[entries.filter(e=>!e.solid),entries.filter(e=>e.solid)]
    .filter(group=>group.length).map(group=>batch(group,parent));
  gear.batch=(pass,hidden)=>{
    for(const b of batches)b.update(pass,hidden);
  };
  return batches[0].carrier;
}
function batch(entries,parent){
  const bins=new Map();
  let vertices=0,count=0;
  for(const entry of entries){
    if(bins.has(entry.id))continue;
    const parts=entry.row.slice(1).map(source=>{
      const g=tightMesh(source);
      vertices+=g.attributes.position.count;
      count+=g.index.count;
      return g;
    });
    bins.set(entry.id,parts);
  }
  const original=entries[0].material||entries[0].mesh.material,solid=entries[0].solid;
  const material=new T.ShaderMaterial({
    name:'역사 설비',glslVersion:T.GLSL3,side:original.side,
    defines:{...original.defines,STATION_BATCH:1},
    uniforms:original.uniforms,vertexShader:original.vertexShader,fragmentShader:original.fragmentShader
  });
  const dry=solid?new T.ShaderMaterial({
    name:'역사 설비 · 불투명',glslVersion:T.GLSL3,side:original.side,
    defines:{...solid.defines,STATION_BATCH:1},uniforms:solid.uniforms,
    vertexShader:solid.vertexShader,fragmentShader:solid.fragmentShader
  }):material;
  const carrier=new T.BatchedMesh(entries.length,vertices,count,dry);
  carrier.name='역사 설비';carrier.matrixAutoUpdate=false;
  // Each visible entry has already passed its cell and portal checks.
  carrier.frustumCulled=carrier.perObjectFrustumCulled=carrier.sortObjects=false;
  const ids=new Map();
  for(const [id,parts] of bins)ids.set(id,parts.map(p=>carrier.addGeometry(p)));
  for(const [name,a] of Object.entries(entries[0].row[0].attributes)){
    if(!a.isFloat16BufferAttribute)continue;
    const data=carrier.geometry.attributes[name];
    const half=new T.Float16BufferAttribute(0,a.itemSize,a.normalized);
    half.array=data.array;half.count=data.count;
    carrier.geometry.setAttribute(name,half);
  }
  parent.add(carrier);
  const pieces=entries.map(entry=>{
    const levels=ids.get(entry.id);
    const instance=carrier.addInstance(levels[0]);
    carrier.setMatrixAt(instance,entry.mesh.matrix);
    return {entry,levels,instance,previous:1};
  });
  function update(pass,hidden){
    carrier.material=dry;
    let count=0;
    for(const p of pieces){
      const {entry:e,levels,instance}=p;
      const level=e.levels[pass],visible=e.mesh.visible&&level>0&&!e.depth?.visible;
      carrier.setVisibleAt(instance,visible);
      if(!visible)continue;
      // An otherwise opaque hose may dip under the reflecting surface.
      // Clip in the full shader if even one visible part crosses it.
      if(solid&&pass===1&&e.box.min.y<=original.uniforms.waterY.value+.0001)carrier.material=material;
      if(p.previous!==level){
        carrier.setGeometryIdAt(instance,levels[level-1]);
        p.previous=level;
      }
      hidden.push(e.mesh);e.mesh.visible=false;count++;
    }
    carrier.visible=count>0;
  }
  return {carrier,update};
}
