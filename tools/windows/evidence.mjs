import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {brief,distribution} from './stats.mjs';
import {readPresentation} from './present.mjs';
import {ranges} from '../../src/engine/course.mjs';
const read=f=>JSON.parse(readFileSync(f,'utf8').replace(/^\ufeff/,''));
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const root='.work/win',folder='review/performance',final=process.argv.includes('--final');
const data=label=>root+'/data/'+label;
const build=read(root+'/build.json');
const bake=read('assets/bake.json');
if(existsSync(folder+'/measurements.json'))assert.equal(build.sha256,read(folder+'/measurements.json').build.sha256,'Use optimization.mjs for 0.6.0. The 0.5.0 evidence is archived.');
assert.equal(digest('index.html'),build.html);
assert.equal(digest('Cheongmyeong.exe'),build.sha256);
const topics=['승강장','계단','선로 진입','침수 터널','열차와 손전등','복귀'];
const planned=[
 ['win-fhd','FHD 1차','1920 × 1080','RTX',true],
 ['win-fhd-repeat','FHD 2차','1920 × 1080','RTX',true],
 ['win-uhd','4K 전체 화면','3840 × 2160','RTX',true],
 ['win-default','기본 창','2087 × 1174','RTX',true],
 ['win-fhd-quiet','FHD 재검사','1920 × 1080','RTX',false],
 ['win-qhd','QHD','2560 × 1440','RTX',false],
 ['chrome-fhd','Chrome FHD','1920 × 1080','RTX',false],
 ['amd-default','내장 · 기본','1280 × 720','AMD',false],
 ['amd-economy','내장 · 성능','960 × 540','AMD',false],
 ['durable','연속 왕복','2087 × 1174','RTX',false]
];
const table={},archive={};
const fixed=x=>Math.round(x*10)/10;
function timeline(frames){
  let t=0;const bars=[];
  for(const delta of frames){
    const col=Math.floor(t/1000);
    (bars[col]??=[]).push(delta);t+=delta;
  }
  return bars.map(bucket=>{const d=distribution(bucket);return [fixed(d.fps),fixed(d.low),fixed(d.max),d.over50]});
}
function summarise(label,name,size,adapter,onscreen){
 const base=data(label),capture=read(base+'.json');
 const {config,records,issues}=capture,tests=records.filter(r=>r.type==='run');
 assert.deepEqual(issues,[]);
 assert.ok(records.some(r=>r.type==='end'),label+' incomplete');
 if(config.exe)assert.equal(config.exe,build.sha256);
 else assert.equal(config.html,build.html);
 assert.ok(tests.length>0);
 const boot=records.find(r=>r.type==='boot'),first=tests[0];
 assert.ok(boot.gpu.includes(adapter==='RTX'?'RTX 5080':'AMD Radeon'));
 const total=brief(records);
 const ui=first.displayed||null;
 if(label!=='durable')assert.ok(ui);
 for(const t of tests){
   assert.deepEqual(t.errors,[]);assert.ok(t.hidden===false&&!t.hiddenCount&&!t.glError&&!t.lost);
   assert.ok(t.far>68&&Math.abs(t.highest-4.42)<.005&&t.maxLag<.39);
   assert.ok(Math.hypot(...t.end)<.06&&t.litFrames>0);
   assert.ok(t.spans.length===6&&t.spans.every(s=>s.raf.length>0));
   assert.equal(t.render.join(' × '),size);
   if(ui){
     assert.equal(t.audio,'true');
     assert.equal(t.position,t.start);
     const result=brief([t]).all;
     assert.ok(Math.abs(+ui[0]-result.fps)<.11&&Math.abs(+ui[1]-result.low)<.11);
     assert.equal(+ui[2],result.over50);
   }else{
     assert.equal(t.audio,'running');assert.ok(t.audioSeconds>60);
     assert.ok(t.steps>=150&&t.wet>=12);
   }
 }
 const trace=onscreen?{}:undefined;
 const pm=onscreen?readPresentation(capture,base+'.csv',trace):undefined;
 if(onscreen){
   assert.ok(pm.reported,'display trace failed '+label);
   assert.equal(tests.length,1);
   assert.equal(pm.count,pm.dropped+pm.displayChanges);
   assert.ok(Math.abs(pm.displayRate-pm.timing.fps)<0.15);
   const b=[0];
   for(const segment of first.spans)b.push(b.at(-1)+segment.raf.reduce((a,n)=>a+n,0));
   const shown=trace.rows.filter(r=>!r[3]&&r[2]>0);
   const group=(a,z)=>distribution(shown.filter(r=>r[0]>=a&&r[0]<z).map(r=>r[2]));
   pm.segments=topics.map((_,i)=>group(b[i],i===topics.length-1?Infinity:b[i+1]));
   pm.timeline=Array.from({length:64},(_,i)=>{const d=group(i*1e3,i===63?Infinity:(i+1)*1e3);return [fixed(d.fps),fixed(d.low),fixed(d.max),d.over50]});
   assert.equal(pm.segments.reduce((s,t)=>s+t.over50,0),pm.timing.over50);
   assert.equal(pm.segments.reduce((s,t)=>s+t.frames,0),pm.timing.frames);
 }
 const mem=records.filter(r=>r.type==='memory'&&r.seen>0);
 const privateMB=mem.map(r=>fixed(r.bytes/1048576));
 const work=mem.map(r=>fixed(r.working/1048576));
 const cycles=tests.map(t=>brief([t]).all);
 const route=tests.map(t=>({seconds:fixed(t.wall/1000),wet:t.wet,steps:t.steps,audio:t.audio,
   lamp:t.litFrames,high:fixed(t.highest),far:fixed(t.far),offset:fixed(Math.hypot(...t.end)*100)}));
 const allFrames=tests.flatMap(r=>r.spans.flatMap(s=>s.raf));
 const sensors=existsSync(base+'-gpu.json')?read(base+'-gpu.json').filter(r=>r[0]>=first.startEpoch&&r[0]<=tests.at(-1).endEpoch):[];
 const p=sensors.map(r=>r[2]),u=sensors.map(r=>r[1]);
 const probes=tests.at(-1).mem;
 if(label==='durable'){
   assert.equal(boot.viewport.length,2);
   assert.ok(mem.length>50);
 }
 archive[label]={name,size,adapter,trace,frameMs:tests.map(t=>t.spans.map(s=>s.raf)),
   sensorColumns:['elapsedMs','gpuBusyPct','tempC','watts','clockMHz','vramMiB','memoryMHz','pstate'],
   sensors:sensors.map(([time,...v])=>[fixed(time-first.startEpoch),...v]),privateMB};
 return {name,size,adapter,ui,onscreen,launchMs:boot.wallFromLaunch,
   player:config.exe?'EXE':'Chrome',output:config.flags?.find(x=>x.startsWith('--width='))?.split('=')[1]||first.viewport[0],viewport:first.viewport,ratio:first.ratio,
   route,total:total.all,segments:total.by.map(([,s])=>s),cycles,
   timeline:timeline(allFrames),pm,geometry:probes,cycleShapes:tests.map(t=>t.mem),
   heapMB:tests.map(t=>t.heapMB??null),privateMB,memTimes:mem.map(m=>m.wallFromLaunch),
   peakWorkingMB:work.length?Math.max(...work):null,
   maxLag:total.worstLag,maxTemp:p.length?Math.max(...p):null,maxBusy:u.length?Math.max(...u):null,
   maxClock:sensors.length?Math.max(...sensors.map(x=>x[4])):null};
}
mkdirSync(folder,{recursive:true});
for(const row of planned){
 const label=row[0];
 if(!final&&(!existsSync(data(label)+'.json')||!read(data(label)+'.json').records.some(x=>x.type==='end')))continue;
 const result=summarise(...row);table[label]=result;
 console.log(label,result.total.fps,result.total.low,result.total.over50,result.pm?.timing?.fps||'',result.pm?.timing?.low||'');
}
const smoke=read(data('unpacked')+'.json');
assert.deepEqual(smoke.issues,[]);
assert.equal(smoke.config.exe,build.sha256);
const qa=smoke.records.find(r=>r.type==='smoke');
assert.equal(qa.bookmarks,15);
assert.equal(qa.start,'터널 안쪽');
assert.deepEqual(qa.changes.at(-1),[true,false]);
const zip='Cheongmyeong-Windows-x64.zip';
const res={
  machine:{os:'Windows 11 Home x64 10.0.26300',cpu:'AMD Ryzen 7 7800X3D',memoryGiB:32,
   graphics:[['GeForce RTX 5080','32.0.16.2101'],['AMD Radeon(TM) Graphics','32.0.21045.35002']],
   api:'ANGLE D3D11',refreshHz:144,output:'3840 × 2160',capture:'Intel PresentMon 2.6.1'},
  ranges,build,topics,table,zip,zipSha256:digest(folder+'/'+zip),
  source:{bake:bake.hash,sdk:build.sdk,runtime:smoke.records.find(r=>r.type==='runtime').version},
  check:{bookmarks:qa.bookmarks,changes:qa.changes,photos:qa.snapshots.length},final
};
for(const type of ['rtx','amd']){
  const id='cost-'+type;
  if(!final&&!existsSync(data(id)+'.json'))continue;
  const r=read(data(id)+'.json');
  assert.equal(r.html,build.html);
  assert.equal(r.poses.length,2);
  const costs=r.poses.map(pose=>{
    assert.equal(pose.rounds.length,8);
    assert.ok(pose.rounds.every(row=>Object.keys(row).length===4));
    return {sec:pose.sec,stats:pose.stats};
  });
  (res.lab??={})[type]={browser:r.browser,render:r.render,samples:r.samples,costs};
  (res.costObservations??={})[type]=r.poses.map(p=>p.rounds);
}
for(const test of ['unsupported','loss']){
  if(!final&&!existsSync(data(test)+'.json'))continue;
  const record=read(data(test)+'.json');
  assert.equal(record.html,build.html);
  assert.deepEqual(record.requests,[]);
  if(test==='unsupported'){
    assert.equal(record.exceptions.length,1);
    assert.ok(record.message.includes('그래픽 드라이버'));
  }else{
    assert.deepEqual(record.exceptions,[]);
    assert.ok(record.settingCleared&&record.settingRetained&&record.recovered);
  }
  res.check[test]=record;
}
if(existsSync(data('launch')+'.json')){
  const l=read(data('launch')+'.json');
  if(l.closed&&l.exitCode===0&&l.checks.includes('responsive')&&l.sha256===build.sha256)res.check.normal=l;
}
if(final){
  assert.equal(res.check.normal?.display,true);
  assert.ok(res.check.normal?.checks.includes('minimize/restore'));
  assert.equal(res.check.normal.before.mode,res.check.normal.after.mode);
  assert.ok(res.check.normal.before.meter>0&&res.check.normal.after.meter>0);
  assert.equal(res.check.normal.closed,true);
  assert.equal(res.check.normal.exitCode,0);
  assert.ok(readFileSync(folder+'/tests.tap','utf8').includes('# pass 60')&&readFileSync(folder+'/tests.tap','utf8').includes('# fail 0'));
  assert.ok(table.durable.cycles.length>=10);
  assert.ok(table.durable.total.seconds>=640&&table.durable.total.seconds<680);
  for(const profile of ['test-chrome','test-msedge']){
    const r=read(root+'/'+profile+'/check.json');
    assert.deepEqual(r.networkRequestsAndErrors,[]);assert.equal(r.stops.length,15);assert.ok(r.locked);
    res.check[profile]={version:r.browser,lock:r.locked,places:r.stops.length,errors:r.networkRequestsAndErrors};
  }
  const tunnel=read(root+'/chk-tunnel/tunnel-check.json');
  assert.deepEqual(tunnel.errors,[]);assert.equal(tunnel.hash,bake.hash);assert.equal(tunnel.movement.glError,0);
  res.check.tunnel={browser:tunnel.browser,movement:tunnel.movement,mobile:tunnel.mobile};
}
for(const name of ['platform','water','breaker','train','eco','water-eco'])copyFileSync(data('unpacked')+'-'+name+'.jpg',folder+'/'+name+'.jpg');
writeFileSync(folder+'/measurements.json',JSON.stringify(res,null,2)+'\n');
writeFileSync(folder+'/intervals.json.gz',gzipSync(JSON.stringify({topics,build:build.sha256,archive}),{level:7}));
