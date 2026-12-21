// Optional client-side adapter for precomputed intermediate index buffers.
// Only the main camera may select these meshes. Stock glass, geometry
// attributes, material programs, shadow and reflection passes are preserved.
export function installRefine(){
 if(globalThis.cmReady)throw Error('Need a fresh renderer');
 const source=globalThis.cmSource,create=source.study;
 const probe=globalThis.cmRefine={active:null,variants:{},version:1};
 source.study=async(...args)=>{
   const v=await create(...args),gear=v.props.gear;
   const {update,batch}=gear;
   const affected=[];
   probe.load=async(key,maps,limit)=>{
     const lookup=new Map(),items=[];
     const byKey=new Map(gear.list.map(e=>[e.id,e]));
     const pack=async(name,item)=>{
       const sample=byKey.get(name);
       if(!sample)throw Error('Missing '+name);
       const g=sample.row[0],Geometry=sample.row[1].constructor,Index=sample.row[1].index.constructor;
       const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',g.attributes.position.array));
       const stamp=Array.from(digest,k=>k.toString(16).padStart(2,'0')).join('');
       if(stamp!==item.origin||item.vertices!==g.attributes.position.count)throw Error('Wrong vertex buffer '+name);
       function build(bytes,seed){
         const bits=Uint8Array.fromBase64(bytes),idx=item.size===2?new Uint16Array(bits.buffer):new Uint32Array(bits.buffer);
         if(idx.some(i=>i>=item.vertices))throw Error('Invalid index '+name);
         const geo=new Geometry();
         geo.attributes=seed?{position:g.attributes.position}:{...g.attributes};
         geo.setIndex(new Index(idx,1));
         geo.boundingBox=g.boundingBox;geo.boundingSphere=g.boundingSphere;
         return geo;
       }
       lookup.set(name,{surface:build(item.faces,false),seed:item.depthFaces>=12?build(item.seed,true):null});
     };
     for(const [name,item] of Object.entries(maps))await pack(name,item);
     for(const e of gear.list)if(lookup.has(e.id))items.push({e,...lookup.get(e.id),old:-1});
     probe.variants[key]={items,limit};
     return items.length;
   };
   gear.update=(camera,h,world=null)=>{
     affected.length=0;update(camera,h,world);
     const swap=probe.variants[probe.active];
     if(!swap||v.uniforms.passID.value!==0||globalThis.__cmOff&128)return;
     for(let i=0;i<swap.items.length;i++){
       const o=swap.items[i],e=o.e;
       if(!e.mesh.visible||e.levels[0]<1||e.box.distanceToPoint(camera.position)>swap.limit)continue;
       e.mesh.geometry=o.surface;
       if(e.depth?.visible){e.depth.visible=!!o.seed;if(o.seed)e.depth.geometry=o.seed}
       if(batch){o.old=e.levels[0];e.levels[0]=0;affected.push(o)}
     }
   };
   // These surfaces have their own index list. Do not also submit the
   // stock batched mesh. Restore the ordinary LOD history for next time.
   if(batch)gear.batch=(pass,hidden)=>{
     try{return batch(pass,hidden)}
     finally{for(const o of affected)o.e.levels[0]=o.old;affected.length=0}
   };
   return v;
 };
}
