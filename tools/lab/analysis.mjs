// Recreate all displayed performance numbers from the stored paired blocks.
// No averaging different GPUs, render scales, workloads or effects.
import assert from 'node:assert/strict';
import {median,percentile,summarize,order} from './protocol.mjs';
import {displays,suites,unpack} from './design.mjs';
export const profiles={
 high:{title:'RTX 5080 · 1080p',gpu:'RTX 5080',display:'high',adapter:'fast',suite:'full',launches:4,pairs:4,n:24},
 eco:{title:'Radeon 내장 · 540p',gpu:'AMD Radeon',display:'eco',adapter:'low',suite:'full',launches:3,pairs:4,n:12},
 midFast:{title:'RTX 5080 · 720p',gpu:'RTX 5080',display:'mid',adapter:'fast',suite:'common',launches:3,pairs:4,n:12},
 midLow:{title:'Radeon 내장 · 720p',gpu:'AMD Radeon',display:'mid',adapter:'low',suite:'common',launches:3,pairs:4,n:12}
};
export const qualityIndices=[0,1,6,11];
const finite=x=>Number.isFinite(x);
function metrics(row,n,r,profile){
  const {id,pairs,quality}=row,{m,method}=unpack(id),d=displays[profile.display];
  assert.equal(pairs.length,profile.pairs);
  for(const [j,pair] of pairs.entries()){
    assert.equal(pair.order,order(j,r));
    for(const [sample,mask] of [[pair.A,m.off],[pair.B,m.also]]){
      assert.equal(sample.frames,n);
      assert.equal(sample.mask,mask);
      assert.ok(sample.elapsed>0&&finite(sample.elapsed));
      assert.equal(sample.ms,sample.elapsed/n);
      assert.ok(sample.counts.calls>=n&&sample.counts.tris>=n);
      assert.equal(sample.counts.cube,0,'probe warmup leaked into timing');
      assert.ok(Object.values(sample.counts).every(x=>x>=0&&finite(x)));
      assert.ok(sample.counts.area<=sample.counts.target);
    }
    if(method==='control')assert.deepEqual(pair.A.counts,pair.B.counts);
  }
  assert.deepEqual(quality.map(x=>x.i),qualityIndices);
  for(const q of quality){
    assert.equal(q.pixels,d.width*d.height);
    assert.ok(q.brightness>1&&q.brightness<254);
    assert.ok(q.peak>=0&&q.peak<=255&&q.mae>=0&&q.mae<=q.peak);
    assert.ok(q.changed>=q.over20&&q.changed<=100&&q.over20>=0);
  }
}
export function peakFrame(frames){
  return frames.reduce((a,b)=>b.over20>a.over20||b.over20===a.over20&&b.mae>a.mae?b:a);
}
export function summarizeProfile(name,runs){
  const p=profiles[name],first=runs[0];
  assert.equal(runs.length,p.launches);
  const d=displays[p.display];
  for(const [i,b] of runs.entries()){
    assert.ok(b.finished&&b.info.gpu.includes(p.gpu)&&b.info.multi);
    assert.equal(b.display,p.display);assert.equal(b.adapter,p.adapter);
    assert.equal(b.n,p.n);assert.equal(b.round,i);assert.equal(b.repeats,p.pairs);
    assert.equal(b.game,b.info.sha);assert.deepEqual(b.info,first.info);
    for(const k of ['game','html','version'])assert.equal(b[k],first[k]);
    assert.equal(b.layout.w,d.width);assert.equal(b.layout.h,d.height);assert.equal(b.layout.mode,d.mode);
    assert.ok(Date.parse(b.end)>Date.parse(b.start));
    assert.deepEqual(b.cases,suites[p.suite]);assert.deepEqual(b.rows.map(row=>row.id),i%2?b.cases.toReversed():b.cases);
    for(const row of b.rows)metrics(row,p.n,i,p);
  }
  const select=id=>runs.map(r=>r.rows.find(row=>row.id===id));
  const controls=first.cases.filter(id=>id.startsWith('control/')).flatMap(id=>select(id));
  const noise=controls.flatMap(row=>row.pairs.map(pair=>Math.abs(100*(pair.A.ms-pair.B.ms)/pair.A.ms)));
  // Empirical guardrail, not a confidence interval or a significance test.
  const floor=Math.max(2,percentile(noise,.90));
  const rows=first.cases.map(id=>{
    const cases=select(id),all=cases.flatMap(x=>x.pairs),s=summarize(all),{method}=unpack(id);
    const q=cases.flatMap(x=>x.quality),peak=peakFrame(q),repeats=cases.map(x=>summarize(x.pairs).pct);
    const sign=Math.sign(s.pct);
    const votes=all.filter(x=>Math.sign(x.A.ms-x.B.ms)===sign).length;
    const clear=Math.abs(s.pct)>=floor&&votes>=s.samples*.75&&s.ab*sign>0&&s.ba*sign>0&&repeats.every(x=>x*sign>0);
    const verdict=method==='control'?'control':!clear?'mixed':sign>0?'win':'cost';
    return {id,...s,verdict,repeats,percentages:all.map(p=>100*(p.A.ms-p.B.ms)/p.A.ms),quality:{
      frame:peak.i,over20:peak.over20,mae:median(q.map(x=>x.mae)),maxMAE:Math.max(...q.map(x=>x.mae)),
      peak:Math.max(...q.map(x=>x.peak)),captures:q.length,changed:Math.max(...q.map(x=>x.changed))}};
  });
  const samples=rows.reduce((n,r)=>n+r.samples,0);
  return {id:name,...p,layout:first.layout,info:first.info,version:first.version,started:first.start,finished:runs.at(-1).end,rows,samples,
    frames:2*samples*p.n,controls:noise.length,floor,noise:percentile(noise,.90),maxNoise:Math.max(...noise),screens:runs.length*first.cases.length*qualityIndices.length};
}
export function totals(profiles){
  const p=Object.values(profiles),sum=fn=>p.reduce((n,t)=>n+fn(t),0);
  return {configurations:sum(t=>t.rows.length),pairs:sum(t=>t.samples),frames:sum(t=>t.frames),screens:sum(t=>t.screens),launches:sum(t=>t.launches)};
}
export function analyze(data){
  const items={};
  for(const key of Object.keys(profiles))items[key]=summarizeProfile(key,data[key]);
  const first=data.high[0],runs=Object.values(data).flat();
  for(const r of runs){
    assert.equal(first.html,r.html);assert.equal(first.game,r.game);assert.equal(first.info.core,r.info.core);assert.equal(r.info.protocol,first.info.protocol);
  }
  const schedule=runs.toSorted((a,b)=>Date.parse(a.start)-Date.parse(b.start));
  for(let i=1;i<schedule.length;i++)assert.ok(Date.parse(schedule[i].start)>=Date.parse(schedule[i-1].end),'GPU sessions overlapped');
  return {profiles:items,totals:totals(items),game:first.game,core:first.info.core,protocol:first.info.protocol,snapshot:first.html};
}
