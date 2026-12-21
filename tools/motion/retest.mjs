// Compare exactly the same built-in route across two Windows executables.
// Keep both initial traces. Do not omit long frames or average away a stall.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {distribution} from '../../src/engine/frame-stats.mjs';

const [base='.work/motion/base',data='.work/win/data',out='review/motion']=process.argv.slice(2);
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const json=file=>JSON.parse(readFileSync(file,'utf8'));
const versions=[base,'.'].map(path=>({
  version:json(join(path,'package.json')).version,
  exe:digest(join(path,'Cheongmyeong.exe')),
  html:digest(join(path,'index.html'))
}));
assert.notEqual(versions[0].exe,versions[1].exe);
const notes={
  units:'Timings are in ms. FPS counts requestAnimationFrame callbacks, not measured display presentation.',
  order:'Original first/third traces retained separately. Then four fresh processes in A B B A order on the same first-person route.',
  simulation:'The built-in route prescribes speed. Keyboard cadence and foot sliding are checked separately in motion.json.',
  gaps:'RAF intervals over 1000/30 ms. Time at the start of the interval. CPU measures JS and draw submission, not GPU or OS scheduling.',
  clocks:'Entry tracks the actual time between callback starts, including scheduling. Audio is AudioContext time elapsed. A difference in these clocks does not by itself establish the cause of a pause.'
};
let reference;
function read(release,label,dir=data,third=false){
  const path=join(dir,label+'.json'),raw=json(path),version=versions[release];
  const task=third?'follow':'walk';
  assert.equal(raw.config.exe,version.exe);
  assert.deepEqual([...raw.config.flags].sort(),['--task='+task,'--width=1920','--duration=64','--runs=1','--quality=native'].sort());
  assert.deepEqual(raw.issues,[]);
  assert.ok(raw.records.some(r=>r.type==='end'&&!r.errors?.length));
  const runs=raw.records.filter(r=>r.type==='run');
  assert.equal(runs.length,1);
  const r=runs[0];
  assert.equal(r.camera,third?'third':'first');
  assert.ok(r.actor.enabled&&!r.glError&&!r.lost&&!r.hiddenCount&&!r.errors.length);
  assert.deepEqual(r.render,[1920,1080]);
  assert.ok(Math.abs(r.elapsed-64)<.01&&r.wet>0&&r.litFrames>0);
  const route={gpu:r.gpu,render:r.render,parts:r.parts,seconds:r.elapsed,steps:r.steps,wet:r.wet,end:r.end};
  if(!reference)reference=route;
  assert.deepEqual(route,reference,'route, device or graphics settings changed in '+label);
  const gaps=[],trace=[],stages={};
  for(const [j,span] of r.spans.entries()){
    const stage=r.parts[j],{raf,cpu,entry}=span;
    assert.equal(raf.length,cpu.length);assert.equal(raf.length,entry.length);
    stages[stage]=distribution(raf);
    for(const [i,d] of raf.entries()){
      trace.push({ms:d,cpu:cpu[i],entry:entry[i],stage});
    }
  }
  let elapsed=0;
  for(const [i,f] of trace.entries()){
    if(f.ms>1000/30)gaps.push({frame:i+1,timeMs:+elapsed.toFixed(1),...f,
      precedingCpu:trace[i-1]?.cpu??null,nextCpu:trace[i+1]?.cpu??null,
      precedingEntry:trace[i-1]?.entry??null,nextEntry:trace[i+1]?.entry??null});
    elapsed+=f.ms;
  }
  return {version:version.version,trace:label,sha256:digest(path),camera:r.camera,
    bootMs:raw.records.find(r=>r.type==='boot').ready,torchFrames:r.litFrames,
    wallMs:r.wall,audioMs:Math.round(r.audioSeconds*1000),entry:distribution(trace.map(f=>f.entry)),
    summary:distribution(trace.map(f=>f.ms)),gaps,stages};
}
const original=[read(0,'doyun-route',base),read(0,'doyun-follow',base,true),
  read(1,'doyun-route'),read(1,'doyun-follow',data,true)];
const repeats=[read(0,'motion-control'),read(1,'motion-candidate'),read(1,'motion-second'),read(0,'motion-controlb')];
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'performance.json'),JSON.stringify({notes,versions,route:reference,original,repeats},null,2)+'\n');
for(const r of [...original,...repeats]){
  const {fps,low,p95,max,over33}=r.summary;
  console.log(r.version,r.trace,{fps,low,p95,max,over33});
}
