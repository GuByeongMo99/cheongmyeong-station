// Evaluate actual build-time index buffers, with the same visibility bake
// and the same sparse antenna fix as the shipping player uses.
import * as T from 'three';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {sha} from './io.mjs';
import {traceProfiles} from '../../src/equipment/foundry.mjs';
import {riverCuts} from './distant.mjs';
import {pilotBake} from './helm.mjs';
import {fromSeat} from '../../src/equipment/seated.mjs';
import {traceCuts} from './cable-index.mjs';
import {compareCuts} from './outline.mjs';
import {bakeContact,distanceMeshes} from '../equipment-light.mjs';
import {fittings} from './rigging.mjs';
import {equipmentModels,structures} from '../../src/equipment/works.mjs';
import {packLevels} from '../../src/equipment/packing.mjs';
import {verifyLevels} from './inspect.mjs';
const dir=process.argv[2]||'.work/craft';
mkdirSync(dir,{recursive:true});
const light=bakeContact(equipmentModels);
const meshes=await distanceMeshes(equipmentModels,light);
const report={ants:fittings(equipmentModels,meshes),rows:{},seated:{},shore:{}};
const pilot=pilotBake(equipmentModels),distant=await riverCuts(equipmentModels,meshes);
for(const [name,create]of Object.entries(equipmentModels)){
  const {g,runs}=traceProfiles(create),cutter=traceCuts(g,runs);
  const levels=[g,...meshes[name].map(({bytes,size})=>{
    const raw=Uint8Array.from(Buffer.from(bytes,'base64'));
    const ix=size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
    const o=new T.BufferGeometry();o.attributes=g.attributes;o.setIndex(new T.BufferAttribute(ix,1));return o;
  })];
  const bytes=()=>Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0);
  const initial=bytes();packLevels(levels);
  const rows=verifyLevels(levels,{strictlyDecreasing:true,required:['position','normal','alloy','uv','stamp']});
  if(rows.some(v=>v.degenerate))throw Error('Collapsed faces in '+name);
  const drift=rows.map(level=>Math.max(...['min','max'].flatMap(s=>level[s].map((q,i)=>Math.abs(rows[0][s][i]-q)))));
  const counts=levels.map(v=>{
    const tags=new Set(),q=v.index.array;
    for(const i of q)if(g.attributes.stamp.getY(i)>.5)tags.add(g.attributes.stamp.getY(i));
    return Array.from(tags);
  });
  const summary=rows.map(v=>v.triangles);
  console.log(name,summary.join('/'),'bad',rows.map(v=>v.degenerate).join('/'),'drift mm',Math.round(1000*Math.max(...drift)),
    'ink',counts.map(v=>v.length).join('/'));
  const indices=levels.map(v=>sha(new Uint8Array(v.index.array.buffer,v.index.array.byteOffset,v.index.array.byteLength)));
  const buffers=Object.fromEntries(Object.entries(g.attributes).map(([k,{array:a}])=>[k,sha(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))]));
  buffers.contact=sha(Buffer.from(light[name],'base64'));
  const continuity=cutter&&{
    links:cutter.chains.map(c=>c.length),runs:cutter.paths.length,
    checks:levels.map((o,level)=>cutter.assess(o.index.array,level))
  };
  if(continuity&&continuity.checks.some(row=>row.gaps.length||row.missing.length))
    throw Error('Missing support or disconnected chain for '+name);
  const outlines=compareCuts(levels);
  if(pilot[name]){
    const at=fromSeat(g,pilot[name]);
    const [st]=verifyLevels([at],{required:['position','normal','alloy','uv','stamp']});
    if(st.degenerate||st.triangles!==pilot[name].kept)throw Error('Invalid pilot view '+name);
    report.seated[name]={full:rows[0].triangles,visible:st.triangles,mask:sha(Buffer.from(pilot[name].data,'base64'))};
  }
  if(distant[name]){
    const {bytes,size}=distant[name],view=levels.at(-1);
    const data=Uint8Array.from(Buffer.from(bytes,'base64'));
    const reduced=new T.BufferGeometry();
    reduced.attributes=view.attributes;
    reduced.setIndex(new T.BufferAttribute(size===4?new Uint32Array(data.buffer):new Uint16Array(data.buffer),1));
    const [st]=verifyLevels([reduced],{required:['position','normal','alloy','uv','stamp']});
    const test=cutter?.assess(reduced.index.array,3);
    if(st.degenerate||test&&(test.missing.length||test.gaps.length))throw Error('Invalid distant index '+name);
    const [t]=compareCuts([view,reduced],128).results;
    report.shore[name]={far:rows[3].triangles,remote:st.triangles,mask:sha(data),coverage:t};
  }
  report.rows[name]={outlines,initial,packed:bytes(),boundsDrift:drift,marks:counts,rows,indices,buffers,continuity};
}
writeFileSync(join(dir,'equipment.json'),JSON.stringify(report,null,2));
