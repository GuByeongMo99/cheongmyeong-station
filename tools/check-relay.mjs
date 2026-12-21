// Reproduce the summaries from the published intervals, without a dedicated
// GPU or any of the original trace locations on the test machine.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {brief,distribution} from './windows/stats.mjs';

// The root player and its payload advance with each release. Pin the
// archived experiment to the exact inputs recorded in its own manifest.
const archive='review/craft/0.7.0.zip';
const releaseFile=path=>['index.html','Cheongmyeong.exe','package.json'].includes(path)
  ?execFileSync('tar',['-xOf',archive,path],{maxBuffer:180*1024*1024,windowsHide:true}):read(path);
const sha=path=>createHash('sha256').update(releaseFile(path)).digest('hex');
const base='review/relay/',lab='review/workshop/';
const info=JSON.parse(read(base+'measurements.json'));
const bag=JSON.parse(gunzipSync(read(base+'intervals.json.gz')));
assert.equal(info.digest,sha(base+'intervals.json.gz'));
assert.equal(bag.version,JSON.parse(releaseFile('package.json')).version);
assert.equal(info.version,bag.version);
assert.deepEqual(bag.files,info.files);
for(const [path,hash] of Object.entries(info.files))assert.equal(sha(path),hash,path+' changed');
const hash=path=>info.files[path];
const test=bag.tests;
assert.equal(test.stops.count,18);
assert.equal(info.stations,test.stops.count);
assert.equal(test.normalLaunch.exitCode,0);assert.ok(test.normalLaunch.closed);
for(const id of ['free exploration','FPS button','minimize/restore','responsive'])assert.ok(test.normalLaunch.checks.includes(id));
assert.equal(test.torch.html,hash('index.html'));
assert.deepEqual(test.torch.issues,[]);
const {metrics,cycle,trip,restored}=test.torch.sample;
assert.deepEqual(metrics.fixed,{faces:0,decks:0,shadows:0});
assert.ok(metrics.rotate.shadows>0&&metrics.rotate.decks>0&&metrics.ceiling.decks===0);
for(const x of [cycle,trip,restored])assert.ok(x.max<5&&x.large===0);
assert.ok(test.tunnel.mobile.torch);
const tap=read(base+'tests.tap','utf8');
assert.match(tap,/# fail 0\s/);
assert.equal(+tap.match(/# pass (\d+)/)[1],info.nTests);
for(const key of ['game','album','voyage','touchVoyage','pier','touchPier','sunset','touchSunset']){
  const item=test[key];assert.equal(item.app,hash('index.html'));assert.deepEqual(item.errors,[]);
  if(item.events){assert.ok(item.events.length>=5);assert.equal(item.touch,key.startsWith('touch'))}
}
for(const key of ['story','resume']){
  const r=test[key].proof.at(-1);
  assert.ok(r.home&&r.ashore&&r.ticket);assert.equal(r.leg,5);
}
assert.equal(test.smoke.proof[0].bookmarks,18);
const comp=test.comparison;
assert.equal(new Set(comp.angles).size,16);
assert.equal(comp.layouts.length,9);
for(const [w,h,box] of comp.layouts){
  assert.equal(box.width,w);assert.ok(box.height<=h+1);assert.deepEqual(box.outside,[]);
}
for(const c of ['dial','drag','wheel','tap','swipe','pinch','marked-game','marked-studio','P / S','touch export'])assert.ok(comp.controls.includes(c),c);
const poses=k=>JSON.parse(read(lab+k+'/lenses.json'));
assert.deepEqual(poses('before'),poses('after'));
assert.deepEqual(Object.keys(poses('before').cameras).sort(),[...new Set(comp.angles)].sort());
for(const angle of new Set(comp.angles))for(const side of ['before','after'])assert.ok(hash(lab+side+'/'+angle+'.jpg'));
const film=JSON.parse(read(base+'film.json')),turns=JSON.parse(read(lab+'turns.json'));
assert.equal(film.source,hash('index.html'));
assert.equal(film.video,hash(base+'Cheongmyeong-Two-Lights.mp4'));
assert.equal(turns.source,hash(lab+'index.html'));
assert.equal(turns.video,hash(lab+'Cheongmyeong-Comparison.mp4'));
assert.equal(turns.cuts.length,8);assert.equal(+turns.meta.nb_frames,1080);
assert.equal(film.frames,2700);assert.equal(film.seconds,90);
assert.ok(film.audio.stereo>0&&film.audio.peak<1);
assert.equal(info.shots.length,23);
assert.deepEqual(info.shots,film.segments.map(s=>s.name));
for(const f of info.shots)assert.ok(hash(base+'shots/'+f+'.jpg'));
const round=x=>Math.round(x*100)/100;
assert.deepEqual(info.results.map(r=>r.id),['under','river','uhd','eco']);
for(const r of info.results){
  const {config,runs,trace,present}=bag.runs[r.id];
  assert.equal(config.exe,hash('Cheongmyeong.exe'));
  assert.equal(r.show,config.flags.includes('--show'));
  assert.equal(runs.length,1);
  const row=runs[0],{all,by,gpu,render}=brief(runs);
  assert.equal(gpu,r.gpu);assert.deepEqual(render,r.render);
  assert.deepEqual(all,r.all);assert.deepEqual(by,r.by);
  assert.ok(all.seconds>=63.9);assert.equal(row.glError,0);assert.ok(!row.hiddenCount&&!row.lost);
  assert.deepEqual(row.errors,[]);
  if(r.id==='river'){
    assert.ok(row.home&&row.leg===5&&row.horned===2&&row.reflected>0);
    assert.ok(all.seconds>85);
  }else assert.ok(row.litFrames>0&&row.end.length===2);
  assert.deepEqual(present,r.present);
  if(r.show){
    assert.equal(trace.columns[2],'displayedGapMs');
    assert.equal(trace.rows.length,present.count);
    assert.equal(trace.rows.filter(a=>a[3]).length,present.dropped);
    const displayed=trace.rows.filter(a=>!a[3]&&a[2]>0).map(a=>a[2]);
    assert.equal(displayed.length,present.displayChanges);
    assert.equal(round(displayed.length*1000/row.durationMs),present.displayRate);
    assert.deepEqual(distribution(displayed),present.timing);
    assert.deepEqual(distribution(trace.rows.map(a=>a[1])),present.submitted);
    const valid=present.chainCount===1&&present.coverage[0]>=0&&present.coverage[1]>=-120&&present.displayRate>0;
    assert.equal(present.reported,valid);
  }else assert.equal(present,null);
  console.log(r.id,all.frames,'frames',all.fps,'FPS',all.low,'low',present?.reported?present.displayRate+' displayed':'unmeasured');
}
assert.equal(bag.repeats.length,4);
assert.deepEqual(info.reruns.map(r=>r.generation),['before','after','after','before']);
for(const [i,r] of bag.repeats.entries()){
  const after=r.generation==='after',q=info.reruns[i];
  assert.equal(q.generation,r.generation);
  assert.equal(r.config.exe===hash('Cheongmyeong.exe'),after);
  if(!after)assert.equal(r.config.exe,bag.repeats[0].config.exe);
  assert.deepEqual(q.all,brief([r.run]).all);
  assert.ok(r.run.litFrames>0&&r.run.maxLag<.39&&q.all.seconds>=63.9);
  assert.deepEqual(r.run.render,[960,540]);
}
for(const key of ['rtx','ig']){
  const data=bag['views-'+key],summary=info.profiles[key];
  assert.equal(data.after.sha256,hash('index.html'));
  assert.notEqual(data.before.sha256,data.after.sha256);
  assert.equal(data.before.gpu,data.after.gpu);
  assert.equal(data.before.width,summary.width);
  assert.equal(data.after.height,summary.height);
  assert.equal(summary.views.length,24);
  for(const [j,side] of ['before','after'].entries()){
    const items=data[side];assert.ok(items.interleaved);
    let sum=0;
    for(const row of summary.views){
      const test=items.log[row[0]],clean=test.batches.slice(1).sort((a,b)=>a-b);
      assert.equal(clean.length,8);assert.equal(test.median,row[j+1]);
      assert.equal(test.median,(clean[3]+clean[4])*.5);sum+=test.median;
    }
    assert.equal(summary[side],sum/summary.views.length);
  }
}
const source=read('tools/relay-gallery.html','utf8'),embedded=JSON.stringify(info).replaceAll('<','\\u003c');
assert.equal(read(base+'index.html','utf8'),source.replace('/*DATA*/',()=>embedded));
console.log(info.nTests+' tests, '+Object.keys(info.files).length+' files, routes, saves, camera pairs and movies match.');
