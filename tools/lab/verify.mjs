// Recompute the evidence from the published files without .work or a GPU.
// Optional --decode verifies each exact raw frame, crop and motion metric.
import {readFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {read,projection,render,listing,digest,csv,exportedNotes} from './bundle.mjs';
import {home,sha,decode,cityStats} from './frames.mjs';
import {difference} from './protocol.mjs';
import {details} from './refine-mesh.mjs';
const raw=read(home+'/evidence.json');
const facts=projection(raw),{pictures,totals,profiles,parity}=facts;
const manifest=read(home+'/manifest.json');
assert.deepEqual(listing(raw),manifest);
if(raw.visible)assert.deepEqual(read(home+'/visible-tab.json'),raw.visible);
if(raw.demo)assert.deepEqual(read(home+'/visible-refined.json'),raw.demo);
if(raw.single){
  assert.deepEqual(read(home+'/visible-methods.json'),raw.single);
  const row=id=>facts.single.rows.find(r=>r.id===id);
  assert.equal(row('isolated/platform').A.calls,row('isolated/platform').B.calls);
  assert.ok(row('isolated/platform').A.tris>row('isolated/platform').B.tris);
  assert.ok(row('batch/platform').A.calls>row('batch/platform').B.calls);
  assert.ok(row('depth/camp').A.calls<row('depth/camp').B.calls);
  assert.ok(row('shadow/hold').A.shadows>row('shadow/hold').B.shadows);
  assert.equal(row('shadow/walk').A.shadows,row('shadow/walk').B.shadows);
  assert.ok(row('reflection/hold').A.mirrors>row('reflection/hold').B.mirrors);
  assert.ok(raw.visible.multi&&raw.single.multi);
  for(const run of [facts.visible,facts.single,facts.demo].filter(Boolean)){
    console.log('Visible Chrome',run.rows.length,'cases,',run.rows.length*run.repeats,'pairs,',run.rows[0].pace.A.frames+run.rows[0].pace.B.frames,'callbacks, paused:',run.paused);
  }
}
assert.equal(readFileSync(home+'/optimization.md','utf8'),exportedNotes());
assert.equal(readFileSync(home+'/measurements.csv','utf8'),csv(facts));
assert.equal(digest(home+'/experiment.md'),digest('tools/lab/experiment.md'));
assert.equal(readFileSync(home+'/index.html','utf8'),await render(facts));
for(const [k,t] of Object.entries(profiles)){
 const r=id=>t.rows.find(row=>row.id===id);
 assert.ok(r('shadow/hold').A.shadows>0&&r('shadow/hold').B.shadows===0);
 assert.ok(r('shadow/walk').A.shadows===r('shadow/walk').B.shadows);
 assert.ok(r('reflection/hold').A.mirrors>0&&r('reflection/hold').B.mirrors===0);
 assert.ok(r('isolated/platform').A.tris>r('isolated/platform').B.tris);
 // Eco adds an early-depth submission for some medium-detail geometry.
 // Both arms have multi-draw disabled even when that changes the call count.
 if(t.layout.mode==='native')assert.equal(r('isolated/platform').A.calls,r('isolated/platform').B.calls);
 for(const run of raw.runs[k])for(const pair of run.rows.find(x=>x.id==='isolated/platform').pairs){
   assert.equal(pair.A.mask&64,64);assert.equal(pair.B.mask&64,64);
 }
 assert.ok(r('batch/platform').A.calls>r('batch/platform').B.calls);
 assert.ok(r('area/walk').A.area>r('area/walk').B.area);
 assert.ok(r('visibility/platform').A.tris>r('visibility/platform').B.tris);
 assert.ok(r('depth/camp').A.calls<r('depth/camp').B.calls);
 assert.equal(t.info.sha,manifest.game);
 console.log(k,t.rows.length,'cases',t.samples,'pairs','control P90',t.noise.toFixed(2)+'%');
}
for(const [k,test] of Object.entries(parity)){
 const q=Object.values(test.rows).flatMap(r=>r.errors);
 console.log('Release audit',k,'exact RGBA',Object.values(test.rows).reduce((n,r)=>n+r.same,0)+'/'+q.length,'max RGB gap',Math.max(...q.map(d=>d.peak)),'outliers',q.reduce((n,d)=>n+Math.round(d.over20*d.pixels/100),0));
}
const seen=new Set(),verify=process.argv.includes('--decode');
const use=key=>{
 const item=pictures.assets[key];assert.ok(item);assert.equal(item.raw.slice(0,20),key);
 if(!seen.has(key)){
  const name=home+'/frames/'+item.file;assert.equal(sha(readFileSync(name)),item.sha);
  assert.equal(item.file,key+'.webp');assert.equal(statSync(name).size,item.bytes);seen.add(key);
 }
 return item;
};
const cache=new Map();
function get(key){
 if(cache.has(key))return cache.get(key);
 const pixels=decode(pictures.assets[key]);
 if(cache.size>14)cache.delete(cache.keys().next().value);
 cache.set(key,pixels);return pixels;
}
for(const [profile,tab] of Object.entries(pictures.tabs)){
 for(const shot of Object.values(tab.shots)){
   use(shot.A);use(shot.B);
   if(verify)assert.deepEqual(difference(get(shot.A),get(shot.B)),shot.d);
 }
 if(tab.city){
   assert.equal(tab.city.crop.count,41);
   assert.equal(tab.city.crop.stepMM,22);
   for(const x of Object.values(tab.city.pair)){
     const {shot,...stats}=x;use(shot);
     if(verify)assert.deepEqual(cityStats(get(shot),tab.city.crop),stats);
   }
 }
 console.log('Checked displayed pairs',profile,Object.keys(tab.shots).length);
}
const extra=pictures.focus;
for(const key of Object.values(extra.keys))use(key);
if(verify)for(const k of ['B','C']){
  assert.deepEqual(difference(get(extra.keys.A),get(extra.keys[k])),extra.pixels['A'+k]);
}
for(const key of ['AB','AC'])assert.deepEqual(extra[key].map(t=>t.i),extra.indices);
for(const photo of Object.values(pictures.refined)){
  for(const key of Object.values(photo.keys))use(key);
  if(verify)for(const letter of 'BCD'){
    const ref=get(photo.keys.A),test=get(photo.keys[letter]);
    assert.deepEqual({i:photo.at,...difference(ref,test)},photo.diff[letter]);
  }
}
const source=readFileSync(home+'/bench.html','utf8');
const start='<script id="trim-index" type="application/json">',pos=source.indexOf(start)+start.length;
assert.ok(pos>=start.length);
const kit=JSON.parse(source.slice(pos,source.indexOf('</script>',pos)));
assert.deepEqual(details(kit),raw.scrutiny.selected.index);
let length=0;
for(const [key,item] of Object.entries(kit)){
 const index=Buffer.from(item.faces,'base64'),depth=Buffer.from(item.seed,'base64');
 assert.equal(sha(index),item.hash);assert.equal(sha(depth),item.seedHash);
 assert.equal(index.length,item.size*3*item.reduced);assert.equal(depth.length,item.size*3*item.depthFaces);
 length+=index.length+depth.length;
}
assert.equal(length,facts.refined.materials);
console.log('Refinement',facts.refined.attempts,'pilot variants,',facts.refined.CD.samples,'four-way sets,',length,'extra index bytes');
assert.equal(seen.size,Object.keys(pictures.assets).length);
console.log('Verified',totals,manifest.files.length,'files,',seen.size,'lossless images',verify?'decoded':'hashed');
