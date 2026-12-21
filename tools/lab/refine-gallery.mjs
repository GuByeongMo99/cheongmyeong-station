import {readFileSync} from 'node:fs';
import {encode} from './frames.mjs';
import {difference} from './protocol.mjs';
import {read,save} from './driver.mjs';
import {refinedResult} from './refine-analysis.mjs';
import assert from 'node:assert/strict';
const [tag='field',run='fitted-low']=process.argv.slice(2);
const path='.work/lab/'+tag+'/pictures.json',book=read(path);
const dir='.work/lab/'+run+'/';
const study=read(dir+'records.json');
const scans=Object.fromEntries(['trim','lock','ao','enhanced'].map(id=>[id,read('.work/lab/'+id+'-scan.json')]));
const result={};
for(const [name,{at}] of Object.entries(study.views)){
 const keys={},diff={},fixture=readFileSync(dir+name+'-A.rgba');
 for(const k of 'ABCD'){
   const rgba=readFileSync(dir+name+'-'+k+'.rgba');
   if(k!=='A')diff[k]={i:at,...difference(fixture,rgba)};
   keys[k]=encode(rgba,960,540,book.assets);
 }
 result[name]={at,keys,diff};
}
const facts=refinedResult(study,scans,result);
book.refined=result;save(path,book);
console.log(facts.attempts,'plans',facts.peak);
for(const k of ['AB','AC','AD','BD','CD']){
 const p=facts[k];console.log(k,...[p.a,p.b,p.delta,p.pct,p.A.tris,p.B.tris].map(i=>i.toFixed(3)),p.wins,p.samples);
}
