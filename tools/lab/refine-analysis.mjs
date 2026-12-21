import assert from 'node:assert/strict';
import {summarize,order,percentile} from './protocol.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const digest=f=>createHash('sha256').update(readFileSync('tools/lab/'+f+'.mjs')).digest('hex');
export function refinedResult(study,scans,images){
 const {runs,selected,points,views,materials}=study;
 assert.equal(study.script,digest('refine'));assert.equal(study.study,digest('refine-study'));
 assert.equal(study.focus,digest('focus'));assert.equal(study.baker,digest('refine-mesh'));
 assert.deepEqual(selected,scans[study.scan].rows[study.candidate]);
 assert.ok(runs.length>=2);assert.equal(study.display,'eco');
 const keys=[...'ABCD'],all=runs.flatMap(r=>r.blocks);
 for(const run of runs){
   assert.ok(Date.parse(run.end)>Date.parse(run.start));
   assert.equal(run.blocks.length,8);
   for(let i=0;i<4;i++)for(const k of keys)assert.equal(run.blocks.filter(x=>x.order[i]===k).length,2);
   for(const k of keys)for(const next of keys)if(k!==next)assert.equal(run.blocks.filter(b=>b.order.includes(k+next)).length,2);
 }
 for(const entry of all){
   assert.equal([...entry.order].sort().join(''),'ABCD');
   for(const k of keys){
     const item=entry[k];assert.equal(item.mask,k==='A'?128:0);
     assert.equal(item.frames,12);assert.equal(item.ms,item.elapsed/item.frames);
     assert.ok(item.elapsed>0&&item.counts.tris>0&&item.counts.cube===0);
   }
 }
 const pair=(a,b)=>summarize(all.map(x=>({A:x[a],B:x[b],order:x.order.indexOf(a)<x.order.indexOf(b)?'AB':'BA'})));
 const AB=pair('A','B'),AC=pair('A','C'),AD=pair('A','D'),CD=pair('C','D'),BD=pair('B','D');
 const peak={};
 for(const key of Object.keys(points)){
   const {frames,at,quality}=views[key];
   assert.equal(images[key].at,at);assert.ok(frames.includes(at));
   const q=peak[key]={};
   for(const l of 'BCD'){
     assert.deepEqual(quality[l].map(v=>v.i),frames);
     const show=quality[l].find(v=>v.i===at);
     assert.deepEqual(images[key].diff[l],show);
     q[l]=Math.max(...quality[l].map(v=>v.over20));
   }
 }
 assert.equal(Object.keys(views).length,5);
 const attempts=Object.values(scans).reduce((n,s)=>n+s.rows.length,0);
 return {AB,AC,AD,CD,BD,materials,peak,attempts,plan:selected.plan,views:images};
}

export function cycleStats(d){
 assert.equal(d.script,digest('repeat-cost'));
 assert.equal(d.runs.length,4);assert.equal(d.n,64);assert.equal(d.display,'eco');
 for(const [j,run] of d.runs.entries()){
   assert.equal(run.round,j);assert.equal(run.samples.length,8);
   assert.ok(Date.parse(run.end)>Date.parse(run.start));
   if(j>0)assert.ok(Date.parse(run.start)>Date.parse(d.runs[j-1].end));
   for(const [i,p] of run.samples.entries()){
     assert.deepEqual(p.sequence,(i+j)%2?['cost','same']:['same','cost']);
     for(const key of p.sequence){
       const row=p[key];assert.equal(row.order,order(i,j));
       assert.equal(row.A.mask,128);assert.equal(row.B.mask,0);
       for(const t of [row.A,row.B]){
         assert.equal(t.frames,d.n);assert.equal(t.ms,t.elapsed/t.frames);
         assert.ok(t.elapsed>0&&t.counts.calls>0&&t.counts.tris>0&&t.counts.cube===0);
       }
     }
     assert.deepEqual(p.same.A.counts,p.same.B.counts);
     assert.deepEqual(p.same.B.counts,p.cost.A.counts);
     assert.ok(p.cost.B.counts.tris>p.cost.A.counts.tris);
   }
 }
 const all=d.runs.flatMap(x=>x.samples);
 const cost=summarize(all.map(s=>s.cost)),same=summarize(all.map(s=>s.same));
 const noise=percentile(all.map(s=>Math.abs(100*(s.same.A.ms-s.same.B.ms)/s.same.A.ms)),.9);
 const repeats=d.runs.map(run=>summarize(run.samples.map(s=>s.cost)).pct);
 const sign=Math.sign(cost.pct);
 const votes=all.filter(x=>Math.sign(x.cost.A.ms-x.cost.B.ms)===sign).length;
 const consistent=Math.abs(cost.pct)>=Math.max(noise,2)&&votes>=.75*cost.samples&&cost.ab*sign>0&&cost.ba*sign>0&&repeats.every(x=>x*sign>0);
 return {cost,same,noise,repeats,votes,consistent};
}
