// Collect only game timings, engine metadata and comparison captures.
// Neither PIDs, absolute paths nor host timestamps belong in the public data.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,copyFileSync,existsSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {digest,unpack,previous} from './release-files.mjs';
import {inspectScene} from './scene-proof.mjs';
import {brief,distribution} from './stats.mjs';
import {readPresentation} from './present.mjs';
import {ranges,parts} from '../../src/engine/course.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\ufeff/,''));
const base=read('review/performance/measurements.json'),build=read('.work/win/build.json');
const root='.work/win/',dir='review/optimization/',bench='.work/opt/';
const zip='Cheongmyeong-Windows-x64.zip',zipSha256=digest(dir+zip);
const files={old:base.build,new:build};
assert.equal(digest('index.html'),build.html);
assert.equal(digest('Cheongmyeong.exe'),build.sha256);
const proof=inspectScene(previous().html,unpack(dir+zip,zipSha256,build).html);
assert.notEqual(base.build.sha256,build.sha256);
const output={proof,versions:['0.5.0','0.6.0'],files,zip,zipSha256,machine:base.machine,
  topics:base.topics,ranges,tests:{},lab:{},quality:{},route:{},views:[]};
const archive={builds:[base.build.sha256,build.sha256],parts,route:{}};
const sample=label=>read(root+'data/opt-'+label+'.json');
output.system=sample('system');
assert.equal(output.system.memoryGiB,base.machine.memoryGiB);
for(const [name,driver] of base.machine.graphics)assert.ok(output.system.displays.some(g=>g.model.includes(name)&&g.driver===driver));
function capture(key,version,graphics){
 const label=key+'-'+version;
 const {records,config,issues}=sample(label),tests=records.filter(r=>r.type==='run');
 const live=config.flags.includes('--task=live'),shown=config.flags.includes('--show');
 const meta=files[version],first=tests[0];
 assert.deepEqual(issues,[]);
 assert.equal(config.exe,meta.sha256);
 assert.ok(first&&records.at(-1).type==='end');
 assert.deepEqual(records.at(-1).errors,[]);
 assert.equal(shown,key.startsWith('display'));
 assert.equal(live,key!=='soak');
 assert.ok(first.gpu.includes(graphics));
 for(const r of tests){
  assert.ok(!r.hidden&&!r.hiddenCount&&!r.glError&&!r.lost);
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.parts,parts);
  assert.deepEqual(r.render,first.render);
  assert.equal(r.gpu,first.gpu);
  assert.ok(r.far>68&&r.highest>4.4&&r.maxLag<.39&&Math.hypot(...r.end)<.06);
  assert.ok(r.litFrames>0&&r.spans.length===6&&r.spans.every(s=>s.raf.length>0));
  if(live){
   assert.equal(r.start,r.position);assert.equal(r.audio,'true');
   const {fps,low,over50}=brief([r]).all;
   assert.ok(Math.abs(fps-Number(r.displayed[0]))<.11&&Math.abs(low-Number(r.displayed[1]))<.11);
   assert.equal(over50,Number(r.displayed[2]));
  }else{
   assert.equal(r.audio,'running');assert.ok(r.audioSeconds>60&&r.steps>=150&&r.wet>=12);
  }
 }
 const {all,by}=brief(records);
 const raw=archive.route[label]={frameMs:tests.map(r=>r.spans.map(s=>s.raf))};
 const memory=records.filter(r=>r.type==='memory'&&r.seen>0).map(r=>Math.round(r.bytes/1048576));
 const profile={render:first.render,screen:first.screen,viewport:first.viewport,scale:first.ratio,flags:config.flags,
  gpu:first.gpu,runtime:records.find(r=>r.type==='runtime').version,total:all,
  launchMs:[records.find(r=>r.type==='boot').wallFromLaunch],
  segments:by.map(r=>r[1]),cycles:tests.map(r=>brief([r]).all),
  passes:tests.map(r=>({lit:r.litFrames,high:r.highest,reach:r.far,offset:Math.hypot(...r.end),
    steps:r.steps,wet:r.wet,audio:r.audio,ui:r.displayed,resources:r.mem,heap:r.heapMB})),memory};
 const sensors=root+'data/opt-'+label+'-gpu.json';
 if(existsSync(sensors)){
  const records=read(sensors).filter(r=>r[0]>=first.startEpoch&&r[0]<tests.at(-1).endEpoch);
  raw.gpu={columns:['elapsedMs','utilization','temperature','watts','clocks','memoryMiB'],rows:records.map(([time,...cols])=>[Math.round(time-first.startEpoch),...cols.slice(0,5)])};
 }
 if(shown){
  assert.equal(tests.length,1);
  const trace=raw.trace={};
  const pm=profile.pm=readPresentation(sample(label),root+'data/opt-'+label+'.csv',trace);
  assert.ok(pm.reported&&pm.count===pm.dropped+pm.displayChanges,'insufficient PresentMon coverage');
  assert.ok(Math.abs(pm.timing.fps-pm.displayRate)<.15);
  const displayed=trace.rows.filter(row=>!row[3]&&row[2]>0);
  let t=0;
  pm.segments=first.spans.map((s,i)=>{
    const start=t;
    t+=s.raf.reduce((a,b)=>a+b,0);
    return distribution(displayed.filter(r=>r[0]>=start&&(i===5||r[0]<t)).map(r=>r[2]));
  });
  assert.equal(pm.segments.reduce((n,s)=>n+s.frames,0),pm.displayChanges);
  const mean=ns=>Math.round(100*ns.reduce((a,n)=>a+n,0)/ns.length)/100;
  pm.timeline=Array.from({length:64},(_,i)=>{
    const batch=trace.rows.filter(a=>a[0]>=i*1000&&(i===63||a[0]<(i+1)*1000));
    const visible=batch.filter(r=>!r[3]&&r[2]>0);
    const v=distribution(visible.map(r=>r[2]));
    return {fps:v.fps,max:v.max,frames:v.frames,over50:v.over50,submits:batch.length,gpuMs:mean(batch.map(r=>r[4]))};
  });
 }
 return profile;
}
const suite=[['display','RTX 5080'],['uhd','RTX 5080'],['eco','AMD Radeon'],['soak','RTX 5080']];
for(const [id,gpu] of suite){
 const group=output.route[id]={};
 for(const version of id==='soak'?['new']:['old','new'])group[version]=capture(id,version,gpu);
 if(group.old){
   for(const prop of ['render','viewport','scale','gpu','runtime','flags'])assert.deepEqual(group.old[prop],group.new[prop]);
 }
}
// Swap the run order for the second 4K pair. Pool the frame times
// rather than averaging percentiles or selecting the better pass.
for(const ver of ['old','new']){
 const row=output.route.uhd[ver],extra=capture('uhd-repeat',ver,'RTX 5080');
 for(const k of ['render','scale','gpu','viewport','runtime','flags'])assert.deepEqual(row[k],extra[k]);
 const runs=archive.route['uhd-'+ver].frameMs;
 runs.push(...archive.route['uhd-repeat-'+ver].frameMs);
 archive.route['uhd-'+ver].gpuSecond=archive.route['uhd-repeat-'+ver].gpu;
 delete archive.route['uhd-repeat-'+ver];
 row.separate=[row.segments,extra.segments];
 for(const k of ['passes','memory','cycles','launchMs'])row[k].push(...extra[k]);
 row.total=distribution(runs.flat(2));
 row.segments=parts.map((_,i)=>distribution(runs.flatMap(loop=>loop[i])));
}
const test=output.tests;
const smoke=sample('smoke');
assert.equal(smoke.config.exe,build.sha256);
assert.deepEqual(smoke.issues,[]);
const qa=smoke.records.find(r=>r.type==='smoke');
test.portable={bookmarks:qa.bookmarks,changes:qa.changes,start:qa.start,photos:qa.snapshots.length,quality:qa.quality,
 sizes:qa.snapshots.filter(r=>['auto','native','eco','restored'].includes(r.name)).map(r=>[r.name,r.width,r.height])};
assert.equal(qa.quality[0],qa.quality[1]);
assert.deepEqual(test.portable.sizes[2],['eco',960,540]);
assert.equal(qa.bookmarks,15);assert.equal(qa.start,'터널 안쪽');
assert.deepEqual(qa.changes.at(-1),[true,false]);
test.normal=sample('launch');
assert.equal(test.normal.sha256,build.sha256);
assert.ok(test.normal.checks.includes('minimize/restore')&&test.normal.exitCode===0&&test.normal.closed);
assert.equal(test.normal.before.mode,test.normal.after.mode);
for(const key of ['loss','unsupported']){
 const r=test[key]=sample(key);
 assert.equal(r.html,build.html);
 assert.deepEqual(r.requests,[]);
}
for(const channel of ['chrome','msedge']){
 const r=read(root+'opt-'+channel+'/check.json');
 test[channel]={version:r.browser,lock:r.locked,places:r.stops.length,errors:r.networkRequestsAndErrors,
   light:r.metrics.repeat,surface:r.surfaces.changes,checks:{torch:r.surfaces.torch,water:r.surfaces.movement,steps:r.surfaces.footsteps,reflection:r.surfaces.reflection}};
 assert.ok(r.locked&&r.stops.length===15);
 assert.deepEqual(r.networkRequestsAndErrors,[]);
}
const tunnel=read(root+'opt-tunnel/tunnel-check.json');
assert.deepEqual(tunnel.errors,[]);
assert.equal(tunnel.hash,read('assets/bake.json').hash);
test.tunnel={browser:tunnel.browser,movement:tunnel.movement,mobile:tunnel.mobile};
test.cache=read(bench+'final-tuning.json');
assert.equal(test.cache.html,build.html);
const tap=readFileSync(dir+'tests.tap','utf8');
assert.ok(tap.includes('# fail 0'));
test.passed=Number(tap.match(/# pass (\d+)/)[1]);
assert.ok(test.passed>=65);

function loadPair(id,pictures=false){
 const record=read(bench+'final-'+id+'/comparison.json');
 assert.deepEqual(record.hashes,[files.old.html,files.new.html]);
 assert.ok(record.finished);
 assert.deepEqual(record.issues,[]);
 assert.equal(record.devices[0].gpu,record.devices[1].gpu);
 assert.deepEqual(record.devices[0].size,record.devices[1].size);
 if(pictures){
  const all=record.sites.map(r=>r.stats);
  record.summary={
   identical:all.filter(r=>r.max===0).length,
   pairs:all.length,max:Math.max(...all.map(r=>r.max)),pixels:all.reduce((n,s)=>n+s.pixels,0),
   minSSIM:Math.min(...all.map(r=>r.ssim)),over2:all.reduce((n,s)=>n+s.over2,0),
   over8:all.reduce((n,s)=>n+s.over8,0)
  };
 }else{
  assert.equal(record.pairs,8);
  assert.ok(record.sites.every(r=>r.valid===8&&r.gpu));
 }
 return record;
}
for(const [id,picture] of [['rtx','images'],['amd','eco-images'],['4k','4k-images']]){
 output.lab[id]=loadPair(id);
 output.quality[id]=loadPair(picture,true);
 assert.deepEqual(output.lab[id].devices[0].size,output.quality[id].devices[0].size);
}
output.quality.steady=loadPair('eco-steady',true);
output.flood=loadPair('4k-flood');

// Keep the earlier measurements as a separate diagnostic set. Their probe
// expected the default quality on entry. The game HTML did not change.
const preliminary='.work/opt/before-qa/';
if(existsSync(preliminary+'build.json')){
 const initial=read(preliminary+'build.json');
 assert.equal(initial.html,build.html);
 const rows=archive.early={};
 const history=output.early={build:initial,rows:{}};
 for(const id of ['uhd','eco']){
  for(const version of ['old','new']){
   const key=id+'-'+version;
   const files=id==='eco'?[key]:[key,'uhd-repeat-'+version];
   const records=files.flatMap(f=>{
     const raw=read(preliminary+'opt-'+f+'.json');
     assert.equal(raw.config.exe,version==='new'?initial.sha256:base.build.sha256);
     assert.deepEqual(raw.issues,[]);
     return raw.records;
   });
   const {all,by}=brief(records);
   rows[key]=records.filter(r=>r.type==='run').map(r=>r.spans.map(a=>a.raf));
   history.rows[key]={total:all,flood:by[3][1],torch:by[4][1]};
  }
 }
}
output.idle={};
for(const k of ['precheck','first','middle','last','screen','after']){
 if(existsSync(root+'data/opt-idle-'+k+'.json'))output.idle[k]=sample('idle-'+k);
}
output.moving=loadPair('4k-walk');
const compareWalk=(from,to)=>{
 const list=output.moving.sites.slice(from,to).flatMap(s=>s.runs);
 const avg=i=>list.reduce((n,p)=>n+p[i].gpu,0)/list.length;
 return {before:avg(0),after:avg(1),saved:100*(1-avg(1)/avg(0)),groups:list.length,frames:list.length*output.moving.samples,
  lower:list.filter(r=>r[1].gpu<r[0].gpu).length};
};
output.moving.totals={water:compareWalk(0,6),lamp:compareWalk(6,14)};

const views=[
 ['torch-13','침수 선로'],['torch-14','열차 정면'],['walk-41.25','옆문 통로'],
 ['torch-7','승강장 물웅덩이'],['torch-6','무너진 벽'],['view-0','승강장 전경']
];
mkdirSync(dir+'views',{recursive:true});
for(const [mode,collection] of [['rtx','images'],['4k','4k-images'],['amd','eco-images'],['steady','eco-steady']])for(const [id,label] of views){
 const shot=output.quality[mode].sites.find(t=>t.name===id);
 const [width,height]=output.quality[mode].devices[0].size;
 const prefix=mode==='rtx'?id:mode+'-'+id;
 assert.ok(shot);
 const hashes=['old','new'].map(suffix=>{
   const file=prefix+'-'+suffix+'.jpg';
   copyFileSync(bench+'final-'+collection+'/'+id+'-'+suffix+'.jpg',dir+'views/'+file);
   return digest(dir+'views/'+file);
 });
 output.views.push({id,label,mode,width,height,prefix,hashes,max:shot.stats.max});
}
const data=JSON.stringify(output);
assert.ok(!data.includes('Users\\')&&!data.includes('.work/')&&!data.includes('startEpoch'));
writeFileSync(dir+'measurements.json',JSON.stringify(output,null,2)+'\n');
writeFileSync(dir+'intervals.json.gz',gzipSync(JSON.stringify(archive),{level:8}));
for(const [id,group] of Object.entries(output.route)){
 console.log(id,Object.values(group).map(r=>[r.total.fps,r.total.low,r.pm?.timing.fps,r.pm?.timing.low]));
}
for(const [id,q] of Object.entries(output.quality))console.log(id,q.summary);
