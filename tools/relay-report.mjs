// Final-player report. Regenerate only from logs for this exact build.
// Raw frame gaps are portable and contain no process IDs or user paths.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {brief} from './windows/stats.mjs';
import {readPresentation} from './windows/present.mjs';

const json=file=>JSON.parse(read(file,'utf8').replace(/^\ufeff/,''));
const sha=file=>createHash('sha256').update(read(file)).digest('hex');
const dir='review/relay/',log='.work/win/data/',temp='.work/relay/';
const batch=process.env.RELAY_BENCH||'cm8';
assert.match(batch,/^[a-zA-Z0-9_-]+$/);
const build=json('.work/win/build.json');
assert.equal(build.sha256,sha('Cheongmyeong.exe'));
assert.equal(build.html,sha('index.html'));
const want=JSON.parse(read('package.json'));
const assets=['index.html','Cheongmyeong.exe',dir+'Cheongmyeong-Windows-x64.zip',dir+'Cheongmyeong-Two-Lights.mp4',
   'review/workshop/index.html','review/workshop/Cheongmyeong-Comparison.mp4','review/workshop/before-props.zip',dir+'tests.tap'];
assets.push('review/workshop/poster.jpg','review/workshop/turns.json','review/workshop/before/lenses.json','review/workshop/after/lenses.json',dir+'shots/plates.json',dir+'film.json');
const lenses=json('review/workshop/before/lenses.json');
assert.deepEqual(lenses,json('review/workshop/after/lenses.json'));
assert.equal(Object.keys(lenses.cameras).length,16);
for(const key of Object.keys(lenses.cameras))for(const side of ['before','after'])assets.push('review/workshop/'+side+'/'+key+'.jpg');
const files=Object.fromEntries(assets.map(p=>[p,sha(p)]));
const film=json(dir+'film.json'),turns=json('review/workshop/turns.json'),plates=json(dir+'shots/plates.json');
assert.equal(files[assets[3]],film.video);assert.equal(files[assets[4]],turns.source);
assert.equal(files[assets[5]],turns.video);
assert.equal(plates.source,build.html);assert.equal(film.source,build.html);
for(const s of plates.segments)files[dir+'shots/'+s.name+'.jpg']=sha(dir+'shots/'+s.name+'.jpg');
const bag={version:want.version,files,tests:{},runs:{}};
function record(label,expected=build.sha256){
  const file=log+label;
  const data=json(file+'.json');
  assert.equal(data.config.exe,expected,label);
  assert.deepEqual(data.issues,[]);
  const last=data.records.at(-1);
  assert.equal(last.type,'end');assert.deepEqual(last.errors,[]);
  return data;
}
for(const key of ['smoke','story','resume']){
  const {records}=record('packed8-'+key);
  const {ready,firstComplete,viewport,render}=records.find(d=>d.type==='boot');
  const runtime=records.find(d=>d.type==='runtime').version;
  const proof=records.filter(d=>d.type==='checkpoint'||d.type==='smoke');
  if(key==='smoke')assert.ok(proof[0].bookmarks>=15);
  else assert.ok(proof.at(-1).home&&proof.at(-1).ticket&&proof.at(-1).ashore);
  bag.tests[key]={runtime,viewport,render,ready,firstComplete,proof};
}
for(const [name,folder,file] of [
  ['game','play8','walk'],['album','album8','album'],
  ['voyage','v8','voyage'],['touchVoyage','vt8','voyage'],['pier','pl8','landing'],['touchPier','plt8','landing'],
  ['sunset','cruise8','cruise'],['touchSunset','cruiset8','cruise']]){
  const info=json(temp+folder+'/'+file+'.json');
  assert.equal(info.app,build.html);assert.deepEqual(info.errors,[]);
  bag.tests[name]=info;
}
bag.tests.comparison=json(temp+'lab10/checks.json');
assert.ok(new Set(bag.tests.comparison.angles).size===16);
const lights=json(temp+'check8/check.json');
assert.deepEqual(lights.networkRequestsAndErrors,[]);
bag.tests.stops={browser:lights.browser,metrics:lights.metrics,count:lights.stops.length};
const tune=json('.work/opt/relay08-tuning.json');
assert.equal(tune.html,build.html);assert.deepEqual(tune.issues,[]);
bag.tests.torch=tune;
const bore=json(temp+'bore8/tunnel-check.json');
assert.deepEqual(bore.errors,[]);assert.equal(bore.hash,lights.hash);
assert.ok(bore.mobile?.torch);bag.tests.tunnel={mobile:bore.mobile,effects:bore.effects};
const start=json(log+'launch8.json');
assert.equal(start.sha256,build.sha256);
assert.ok(start.closed&&start.exitCode===0);
bag.tests.normalLaunch={checks:start.checks,closed:start.closed,exitCode:start.exitCode};
const suite=read(dir+'tests.tap','utf8');
assert.ok(suite.includes('# fail 0'));
const nTests=Number(suite.match(/# pass (\d+)/)[1]);assert.ok(nTests>=106);
const refs=[];
for(const [id,course,quality,width] of [
  ['under','지하역 왕복','기본',1920],
  ['river','강변과 항해','기본',1920],
  ['uhd','지하역 왕복','고화질',3840],
  ['eco','지하역 왕복','성능',960]
]){
  const data=record(batch+'-'+id),{records,config}=data,info=brief(records);
  const trace={},show=config.flags.includes('--show');
  assert.equal(info.render[0],width,id);
  const present=show?readPresentation(data,log+batch+'-'+id+'.csv',trace):null;
  const runs=records.filter(d=>d.type==='run').map(({type,gpu,screen,ratio,render,viewport,parts,spans,wall,elapsed,startEpoch,endEpoch,
    glError,lost,hiddenCount,errors,end,leg,home,horned,reflected,reused,litFrames,audio})=>{
      assert.ok(glError===0&&!lost&&!hiddenCount);assert.deepEqual(errors,[]);
      assert.equal(parts.length,spans.length);
      if(id==='river')assert.ok(home&&leg===5&&horned===2);
      assert.ok(endEpoch>startEpoch);
      return {type,gpu,screen,ratio,render,viewport,parts,spans,wall,elapsed,durationMs:endEpoch-startEpoch,glError,lost,hiddenCount,errors,end,leg,home,horned,reflected,reused,litFrames,audio};
  });
  bag.runs[id]={course,quality,label:batch+'-'+id,config,runs,trace,present};
  refs.push({id,course,quality,render:info.render,gpu:info.gpu,all:info.all,by:info.by,present,show});
}
const oldPlayer=sha(temp+'before-props/Cheongmyeong.exe');
assert.notEqual(oldPlayer,build.sha256);
const reruns=[];
bag.repeats=[];
for(const [label,generation] of [['propold1','before'],['propnew1','after'],['propnew2','after'],['propold2','before']]){
  const data=record(label,generation==='before'?oldPlayer:build.sha256);
  const {gpu,render,all}=brief(data.records);
  assert.match(gpu,/Radeon/i);assert.deepEqual(render,[960,540]);
  assert.ok(data.config.flags.includes('--integrated')&&!data.config.flags.includes('--show'));
  const q=data.records.find(r=>r.type==='run');
  assert.equal(q.glError,0);assert.ok(!q.lost&&!q.hiddenCount&&q.litFrames>0&&q.maxLag<.39);
  assert.deepEqual(q.errors,[]);assert.ok(all.seconds>=63.9);
  const {type,parts,spans,viewport,wall,maxLag,litFrames,end}=q;
  bag.repeats.push({label,generation,config:data.config,run:{type,gpu,render,parts,spans,viewport,wall,maxLag,litFrames,end}});
  reruns.push({generation,all});
}
const profiles={};
const previous=sha(temp+'before-props/index.html');
assert.notEqual(previous,build.html);
for(const chip of ['ig','rtx']){
  const before=json(temp+'same-'+chip+'-before.json');
  const after=json(temp+'same-'+chip+'-after.json');
  assert.equal(previous,before.sha256);
  assert.equal(build.html,after.sha256);
  for(const key of ['width','height','browser','n','gpu'])assert.equal(before[key],after[key]);
  assert.equal(Object.keys(after.log).length,24);assert.deepEqual(Object.keys(before.log),Object.keys(after.log));
  for(const row of [before,after])for(const data of Object.values(row.log)){
    assert.equal(row.interleaved,true);
    assert.equal(data.batches.length,9);assert.ok(data.batches.every(t=>t>0));
    const clean=data.batches.slice(1).sort((a,b)=>a-b);
    assert.equal((clean[3]+clean[4])*.5,data.median);
  }
  const choose=side=>Object.values(side.log).reduce((s,k)=>s+k.median,0)/24;
  profiles[chip]={width:after.width,height:after.height,
    before:choose(before),after:choose(after),views:Object.keys(before.log).map(id=>[id,before.log[id].median,after.log[id].median])};
  bag['views-'+chip]={before,after};
}
const proof='intervals.json.gz';
const packed=JSON.stringify(bag);
assert.ok(!/file:\/\/|[A-Za-z]:\\\\Users|[A-Za-z]:\/Users|ProcessId/i.test(packed));
write(dir+proof,gzipSync(packed,{level:9}));
const summary={version:bag.version,digest:sha(dir+proof),files,nTests,stations:lights.stops.length,
  shots:plates.segments.map(s=>s.name),seconds:film.seconds,runtime:bag.tests.story.runtime,results:refs,profiles,reruns};
write(dir+'measurements.json',JSON.stringify(summary,null,2)+'\n');
const view=read('tools/relay-gallery.html','utf8');
const data=JSON.stringify(summary).replaceAll('<','\\u003c');
write(dir+'index.html',view.replace('/*DATA*/',()=>data));
console.log(nTests+' tests, '+refs.length+' routes, '+summary.shots.length+' photographs');
for(const r of refs)console.log(r.id,r.all.fps,r.all.low,r.present?.reported?r.present.displayRate:'offscreen',r.all.over50);
