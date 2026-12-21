import {readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const out=resolve(process.argv[2]||'review/doyun'),f=name=>resolve(out,name);
const load=file=>JSON.parse(readFileSync(file,'utf8'));
const write=(file,data)=>writeFileSync(f(file),JSON.stringify(data,null,2)+'\n');
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const exe=hash('Cheongmyeong.exe'),html=hash('index.html');
const proof={exe,html,windows:{},checks:{}};
const sr=load('.work/win/build.json');
assert.equal(sr.html,html);assert.equal(sr.sha256,exe);
const perf=load(f('performance.json')),movie=load(f('Doyun.json')),qa=load(f('verification.json'));
const warmup=load(f('first-reflection.json'));
const startup=load(f('startup.json'));
assert.equal(startup.html,html);
for(const state of [startup.fresh,startup.saved]){
  assert.deepEqual(state.firstModes,['title']);
  assert.deepEqual(state.unexpected,[]);
  assert.ok(state.firstFrames>=24&&state.warm>0&&state.titleDraws>0);
  assert.equal(state.warmCanvas,0);
  assert.equal(state.titleActor,0);
}
assert.ok(startup.fresh.third>0&&startup.fresh.portrait>0);
assert.equal(perf.exe.sha256,exe);
assert.equal(warmup.fixed.exe,exe);
assert.notEqual(warmup.baseline.exe,exe);
for(const h of [perf.source,movie.source,qa.html])assert.equal(h,html);
assert.equal(hash(f('Doyun.mp4')),movie.video);
assert.equal(movie.streams[0].nb_frames,'840');assert.equal(movie.streams[1].channels,2);
assert.equal(movie.marks[0].view,'first');assert.equal(movie.marks[0].triangles,0);
assert.ok(!qa.errors.length&&qa.checkpoint.stage===3&&qa.checkpoint.found===1);
const views=load(f('views.json'));
for(const n of ['title','first','story'])assert.ok(!views[n].stats.visible&&!views[n].stats.shown);
assert.equal(views.title.stats.enabled,false);
assert.equal(views.title.stats.shadows,0);
assert.equal(views.title.stats.low,0);
assert.equal(views.title.stats.receiver,false);
assert.equal(views.title.view,'title');
assert.equal(views.first.view,'first');
assert.equal(views.story.view,'first');
assert.equal(views.play.view,'third');
assert.ok(views['carry-fps'].stats.holding&&views.packet.stats.receiver);
assert.ok(views.hand.stats.lit&&views.hand.stats.first);
assert.deepEqual([views.steer.view,views.boat.view],['helm','boat']);
proof.checks={title:views.title.stats,entry:views.story.stats,story:qa.checkpoint,
  shotCount:qa.screens.length,windowsSize:sr.size,release:hash(f('Cheongmyeong-Windows-x64.zip')),movie:movie.video};
proof.checks.stills=Object.fromEntries(Object.keys(views).map(k=>[k,hash(f(k+'.jpg'))]));
proof.checks.warmup=warmup.fixed.samples.map(r=>r.worstMs);
proof.checks.startup={fresh:startup.fresh,saved:startup.saved};
const storyPath='.work/avatar/release-follow/walk.json';
if(existsSync(storyPath)){
  const play=load(storyPath);
  if(play.app===html){
    assert.deepEqual(play.errors,[]);
    assert.ok(play.captures.includes('follow')&&play.captures.includes('onboard'));
    assert.equal(play.status.at(-1)[1],'validated');
    proof.checks.thirdPersonStory=play.status.map(([seconds,event])=>({seconds,event}));
  }
}
for(const name of ['smoke','route','follow','retest','story','resume']){
  const file='.work/win/data/doyun-'+name+'.json';
  const data=load(file);
  assert.equal(data.config.exe,exe);assert.deepEqual(data.issues,[]);
  const events=data.records;
  assert.ok(events.find(r=>r.type==='end'&&!r.errors?.length));
  const checks=events.filter(r=>r.type==='checkpoint');
  const runs=events.filter(r=>r.type==='run');
  const brief=proof.windows[name]={settings:data.config.flags,ready:events.find(r=>r.type==='boot').ready};
  if(name==='smoke'){
    const smoke=events.find(r=>r.type==='smoke');
    assert.ok(smoke.bookmarks===18&&events.find(r=>r.type==='survivor').saveUnchanged);
    brief.smoke=smoke;
  }
  if(['story','resume'].includes(name)){
    assert.equal(checks.at(-1).stage,7);
    assert.ok(checks.at(-1).home&&checks.at(-1).ticket&&checks.at(-1).ashore);
    brief.milestones=checks;
  }
  if(['route','follow','retest'].includes(name)){
    assert.ok(runs.length);brief.records=[];
    for(const r of runs){
      assert.ok(r.actor.enabled&&!r.glError&&!r.lost&&!r.hiddenCount&&r.errors.length===0);
      const frames=r.spans.flatMap(s=>s.raf);
      let time=0;
      const slow=[];frames.forEach(dt=>{time+=dt;if(dt>33)slow.push({t:+(time/1000).toFixed(3),ms:dt})});
      const avg=list=>list.reduce((a,b)=>a+b,0)/list.length;
      const data=frames.slice().sort((a,b)=>a-b);
      const round=x=>Math.round(100*x)/100;
      brief.records.push({camera:r.camera,size:r.render,gpu:r.gpu,frames:data.length,duration:r.elapsed,steps:r.steps,wetSteps:r.wet,torch:r.litFrames,
        fps:round(1000/avg(data)),low1:round(1000/avg(data.slice(-Math.ceil(data.length/100)))),p95:data[Math.ceil(data.length*.95)-1],
        max:data.at(-1),over50:data.filter(t=>t>50).length,above33:slow});
      if(name!=='retest'){
        assert.ok(r.elapsed>63.98&&r.wet&&r.litFrames);assert.deepEqual(r.render,[1920,1080]);
        assert.equal(r.camera,name==='follow'?'third':'first');
      }
    }
    copyFileSync(file,f(name==='route'?'walk.json':name+'.json'));
  }
}
const archive=readFileSync('.work/win/standalone.txt','utf8').trim();
assert.ok(existsSync(archive));assert.equal(hash(archive),exe);
write('validation.json',proof);
console.log('Verified same build across executable, archive, benchmarks, video, controls and stills.');
console.log(proof.windows.route.records,proof.windows.follow.records);
