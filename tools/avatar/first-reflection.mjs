// Compare a new process with two in-process repeats. Capture the frame in
// which the mirror first needs skin, eyes, hair and the suit on this route.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [before='.work/avatar/before-prime',after='.work/win/data',dest='review/doyun/first-reflection.json']=process.argv.slice(2);
function read(folder){
  const json=JSON.parse(readFileSync(resolve(folder,'doyun-retest.json'),'utf8'));
  const rows=json.records.filter(r=>r.type==='run');
  assert.equal(rows.length,3);
  const boot=json.records.find(r=>r.type==='boot');
  const out={exe:json.config.exe,flags:json.config.flags,readyMs:boot.ready,gpu:boot.gpu,render:boot.render,samples:[]};
  for(const r of rows){
    assert.ok(r.camera==='first'&&r.actor.enabled&&!r.glError&&!r.lost&&!r.hiddenCount&&r.elapsed===8);
    const {cpu,entry,raf}=r.spans[0];
    let time=0;
    const range=[];
    for(let j=0;j<raf.length;j++){
      time+=raf[j];
      if(time>=850&&time<1200)range.push({i:j+1,t:+time.toFixed(1),cpu:cpu[j],next:raf[j+1],gap:entry[j+1]});
    }
    const peak=rows=>Math.max(...rows);
    out.samples.push({n:r.run,frames:raf.length,worstMs:peak(raf),peakCpu:peak(cpu),range});
  }
  return out;
}
const baseline=read(before),fixed=read(after);
assert.deepEqual(baseline.flags,fixed.flags);
assert.deepEqual(baseline.render,fixed.render);
assert.equal(baseline.gpu,fixed.gpu);
assert.equal(fixed.exe,createHash('sha256').update(readFileSync('Cheongmyeong.exe')).digest('hex'));
assert.notEqual(baseline.exe,fixed.exe);
const summary={test:'EXE. The same 8s platform route three times in each build. First iteration after loading, followed by two repeats. Intervals are requestAnimationFrame times. CPU is JS frame submission time in ms. The following gap includes scheduling.',baseline,fixed};
writeFileSync(dest,JSON.stringify(summary,null,2)+'\n');
console.log('before/after',...[baseline,fixed].map(side=>[side.readyMs,side.samples.map(r=>[r.worstMs,r.peakCpu])]));
