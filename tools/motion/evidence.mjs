// Recheck the local captures against the actual archive. Use the raw
// PresentMon records for display changes, keeping all large gaps visible.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readPresentation} from '../windows/present.mjs';
import {bounds} from './pivot.mjs';

const [out='review/motion',game='review/doyun',data='.work/win/data']=process.argv.slice(2);
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const report=name=>read(join(out,name+'.json'));
const clip=report('motion'),license=report('assets'),pivot=report('pivot');
const perf=report('performance'),initial=report('initial-performance');
const validation=read(join(game,'validation.json'));
const [base,final]=perf.versions,interim=initial.versions[1];
assert.deepEqual(base,initial.versions[0]);
assert.equal(new Set([base.exe,interim.exe,final.exe]).size,3);
assert.equal(final.exe,digest('Cheongmyeong.exe'));
assert.equal(final.html,digest('index.html'));
assert.equal(license.windows.sha256,final.exe);
assert.equal(license.html,final.html);
assert.equal(license.windows.zip,digest(join(game,'Cheongmyeong-Windows-x64.zip')));
assert.equal(validation.exe,final.exe);
assert.equal(validation.html,final.html);
assert.equal(validation.checks.release,license.windows.zip);
assert.equal(validation.checks.movie,digest(join(game,'Doyun.mp4')));
for(const [name,sha] of Object.entries(validation.checks.stills)){
  assert.equal(sha,digest(join(game,name+'.jpg')));
}
assert.equal(clip.video,digest(join(out,'Doyun-before-after.mp4')));
assert.equal(clip.input,digest('tools/motion/path.mjs'));
assert.equal(clip.before,base.html);
assert.equal(clip.after,final.html);
assert.equal(report('before').html,clip.before);
assert.equal(report('after').html,clip.after);
assert.equal(clip.stream.nb_frames,'1380');
assert.equal(clip.stream.avg_frame_rate,'60/1');
for(const hz of [30,60,120]){
  const {before,after}=clip.comparison[hz];
  assert.equal(after.length,5);
  for(const [i,s] of after.entries()){
    assert.equal(s.name,before[i].name);
    assert.ok(s.stanceFrames>0&&s.movingFrames>0);
    assert.equal(s.buriedFrames,0);
  }
}
function pivotSummary(entry,build){
  assert.equal(entry.html,build.html);
  const rows=[30,60,120,144].flatMap(hz=>{
    const test=entry.trials[hz];
    assert.equal(test.rows.length,25);
    assert.deepEqual(bounds(test.rows),test.summary);
    return test.rows;
  });
  return bounds(rows);
}
const turns={interim:pivotSummary(pivot.candidate,interim),final:pivotSummary(pivot.final,final)};
assert.equal(turns.final.floating+turns.final.buried,0);
assert.ok(turns.final.minContacts>0&&turns.final.driftMm<12);

const round=n=>Math.round(n*100)/100;
function display(label,build,camera){
  const path=join(data,label),meta=read(path+'.json'),raw={},view=report(label);
  assert.equal(view.exe,build.exe);
  assert.equal(view.player,digest(path+'.json'));
  assert.equal(view.present,digest(path+'.csv'));
  assert.equal(meta.config.exe,build.exe);
  assert.equal(view.camera,camera);
  assert.deepEqual(view.resolution,[1920,1080]);
  assert.ok(view.flags.includes('--quality=native')&&view.flags.includes('--duration=64'));
  assert.equal(view.steps,169);
  assert.equal(view.wet,18);
  assert.ok(view.torchFrames>0);
  const shown=readPresentation(meta,path+'.csv',raw);
  assert.deepEqual(shown,view.shown);
  assert.ok(shown.reported&&shown.displayChanges+shown.dropped===shown.count);
  const track=meta.records.find(r=>r.type==='run'),duration=track.endEpoch-track.startEpoch;
  const gaps=[];
  for(const [elapsed,,gap,drop,,,latency] of raw.rows){
    if(drop||gap<=0)continue;
    // The timestamp in the trace is the SUBMISSION time. If the prior
    // display change was before the start marker, report this separately.
    const end=elapsed+latency,start=end-gap;
    gaps.push({startMs:round(start),endMs:round(end),gapMs:gap,edge:start<0?'start':end>=duration?'end':null});
  }
  assert.equal(gaps.length,shown.displayChanges);
  const inner=gaps.filter(g=>g.edge===null);
  assert.ok(inner.length>0);
  const max=list=>round(Math.max(...list.map(g=>g.gapMs)));
  assert.ok(Math.abs(max(gaps)-shown.timing.max)<.02);
  return {label,camera,exe:view.exe,displayRate:shown.displayRate,p95Ms:shown.timing.p95,
    dropped:shown.dropped,submitted:shown.count,maxMs:shown.timing.max,withinRunMaxMs:max(inner),
    over33ms:gaps.filter(g=>g.gapMs>1000/30),averageGpuMs:shown.gpuMs};
}
const presentation=[
  display('motion-visible-walk',interim,'first'),
  display('motion-visible-follow',interim,'third'),
  display('motion-visible-control',base,'third'),
  display('motion-visible-again',interim,'third'),
  display('motion-final-walk',final,'first'),
  display('motion-final-follow',final,'third')
];
// Compare the clock of separate player processes without storing calendar
// times or other processes. RAF timestamps can straddle a scheduling delay,
// so count each callback-entry gap once. Keep every event in its group.
const events=[];
const runs=['doyun-route','doyun-follow',...perf.repeats.map(r=>r.trace),'motion-final-walk','motion-final-follow'];
for(const [i,label] of runs.entries()){
  const path=join(data,label+'.json'),meta=read(path);
  const expected=[...perf.original.slice(2),...perf.repeats][i];
  if(expected)assert.equal(expected.sha256,digest(path));
  const run=meta.records.find(r=>r.type==='run');
  const start=run.endEpoch-run.wall;
  let at=0;
  for(const duration of run.spans.flatMap(span=>span.entry)){
    if(duration>1000/30)events.push({label,epoch:start+at,routeMs:round(at),entryGapMs:duration});
    at+=duration;
  }
  assert.ok(Math.abs(at-run.wall)<5);
}
const clusters=[];
let previous=-Infinity,anchor=-Infinity;
for(const {epoch,...gap} of events.sort((a,b)=>a.epoch-b.epoch)){
  if(epoch-previous>2000){
    clusters.push({sinceFirstSec:round((epoch-events[0].epoch)/1000),
      sincePriorGroupSec:clusters.length?round((epoch-anchor)/1000):null,gaps:[]});
    anchor=epoch;
  }
  clusters.at(-1).gaps.push(gap);
  previous=epoch;
}
const evidence={
  builds:{base,interim,final},zip:license.windows.zip,comparison:clip.video,
  turns,route:perf.route,
  entryTiming:{runs,clusters,
    rule:'Intervals between callback entries over 1000/30 ms in the eight recent runs. Group starts within 2 seconds of the preceding gap. Times relative to the first gap. Periodicity is exploratory, not a cause.'},
  note:'PresentMon msBetweenDisplayChange on a single GPU. maxMs includes start and end edges. withinRunMaxMs includes only complete intervals inside the measured route. All gaps over 1000/30 ms are listed, including edges.',
  presentation,checksums:Object.fromEntries(['initial-performance','performance','motion','assets','pivot'].map(name=>[name,digest(join(out,name+'.json'))]))
};
writeFileSync(join(out,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');
console.table(presentation.map(({label,displayRate,p95Ms,dropped,maxMs,withinRunMaxMs,over33ms})=>({
  label,displayRate,p95Ms,dropped,maxMs,withinRunMaxMs,over33ms:over33ms.length
})));
console.log('Verified the game, archive, recordings and both display traces for the release.',final.exe);
