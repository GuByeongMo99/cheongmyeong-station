import {BufferAttribute} from 'three';
import {MeshoptSimplifier as reducer} from 'three/addons/libs/meshopt_simplifier.module.js';
import {wharfParts,wharfSupplies} from '../../src/equipment/works.mjs';
import {eliminateFlat} from '../../src/equipment/packing.mjs';
import {traceProfiles} from '../../src/equipment/foundry.mjs';
import {traceCuts} from './cable-index.mjs';
import {compareCuts} from './outline.mjs';

// A voyage can start over 250 m from the pier. This is a separate
// *scene* batch, assembled from the fourth meshes. Do not alter the
// four public models, clearance map, the printed panels or the antenna.
// If a sweep loses too much area or a projecting tip, keep the original.
export async function riverCuts(models,distance){
  await reducer.ready;
  const ids=new Set(),add=id=>ids.add(id);
  wharfParts(add);wharfSupplies(add);
  const out={};
  for(const id of ids){
    if(!models[id]||!distance[id]||id==='harbour'||id.endsWith('Chain'))continue;
    const {g,runs}=traceProfiles(models[id]),{size,bytes}=distance[id][2];
    const support=traceCuts(g,runs);
    if(support?.chains.length)continue;
    const start=Uint8Array.from(Buffer.from(bytes,'base64'));
    const index=size===2?new Uint16Array(start.buffer):new Uint32Array(start.buffer);
    const p=g.attributes.position,st=g.attributes.stamp,ix=eliminateFlat(index,p.array);
    g.setIndex(new BufferAttribute(ix,1));
    const keep=new Uint8Array(p.count),zero=new Float32Array(p.count);
    for(let i=0;i<keep.length;i++)if(st.getY(i)>0)keep[i]=1;
    const target=Math.ceil(ix.length*.11/3)*3;
    const tries=[.041,.027,.017,.011].map(error=>{
      const reduced=reducer.simplifyWithAttributes(ix,p.array,3,zero,1,[0],keep,target,error,
        ['RegularizeLight','Prune','ErrorAbsolute'])[0];
      const adjusted=support?support.improve(reduced,3).index:reduced;
      return eliminateFlat(adjusted,p.array);
    });
    const stats=compareCuts([g,...tries.map(array=>({index:{array}}))],128).results;
    for(const [i,q]of stats.entries()){
      const a=tries[i];
      if(!a.length||q.missing/q.pixels>.004||q.extent>.119||q.excess>7||
        q.occupied/q.pixels<.876||q.occupied/q.pixels>1.146)continue;
      if(support?.assess(a,3).missing.length)continue;
      if(a.length<ix.length)out[id]={
        bytes:Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),
        size:a.BYTES_PER_ELEMENT
      };
      break;
    }
  }
  return out;
}
