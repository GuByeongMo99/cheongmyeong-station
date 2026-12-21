// A short 12-frame block on the discrete GPU lasted only a few milliseconds.
// Check a longer complete lateral cycle, plus an interleaved B/B control.
import {launch,file,save,digest} from './driver.mjs';
import {installFocus} from './focus.mjs';
import {installRefine} from './refine.mjs';
import {refinedPlan} from './refine-spec.mjs';
import {summarize} from './protocol.mjs';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tag='cycles']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(tag))throw Error('Bad tag');
const path='.work/lab/'+tag+'.json';
if(existsSync(path))throw Error('Use another name');
const result={file:digest(file),script:digest('tools/lab/repeat-cost.mjs'),plan:refinedPlan,n:64,display:'eco',runs:[]};
for(let round=0;round<4;round++){
 const {page,browser,info,check}=await launch(false,file,undefined,[installFocus,installRefine]);
 try{
   assert.match(info.gpu,/RTX 5080/);
   const run={round,info,start:new Date().toISOString(),samples:[]};
   await page.evaluate(async plan=>{
     const maps=JSON.parse(document.getElementById('trim-index').textContent);
     await cmRefine.load('chosen',maps,plan.limit);
     cmFocus.plan={against:'shipped',pass:-1};
     cmBench.resize('eco');
     for(const key of [null,'chosen']){
       cmRefine.active=key;
       cmBench.prime('lod/camp',64);cmBench.pair('lod/camp',64,0);
     }
   },refinedPlan);
   for(let i=0;i<8;i++){
     const sample=await page.evaluate(({round,i})=>{
       const sequence=(round+i)%2?['cost','same']:['same','cost'],pair={sequence};
       for(const k of sequence){
         cmRefine.active=k==='cost'?'chosen':null;
         pair[k]=cmBench.pair('lod/camp',64,i,round);
       }
       cmBench.check();return pair;
     },{i,round});
     check();assert.deepEqual(sample.same.A.counts,sample.same.B.counts);
     run.samples.push(sample);
   }
   run.end=new Date().toISOString();result.runs.push(run);
   const s=summarize(run.samples.map(x=>x.cost));console.log('round',round,s.a.toFixed(4),s.b.toFixed(4),s.pct.toFixed(1),s.wins);
 }finally{await browser.close()}
}
save(path,result);
