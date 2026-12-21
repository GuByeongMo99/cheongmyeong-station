// Recompute published statistics without depending on the private benchmark
// directory, the profiling functions or Three.js.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {digest,unpack,previous} from './release-files.mjs';
import {inspectScene} from './scene-proof.mjs';
const dir='review/optimization/';
const data=JSON.parse(readFileSync(dir+'measurements.json','utf8'));
const raw=JSON.parse(gunzipSync(readFileSync(dir+'intervals.json.gz')));
const archived=JSON.parse(readFileSync('review/performance/measurements.json','utf8'));
const {files,tests,route,quality,lab,views}=data;
assert.deepEqual(files.old,archived.build);
assert.deepEqual(raw.builds,[files.old.sha256,files.new.sha256]);
assert.notEqual(files.old.sha256,files.new.sha256);
assert.equal(digest('index.html'),files.new.html);
assert.equal(digest('Cheongmyeong.exe'),files.new.sha256);
const {game,html:embedded}=unpack(dir+data.zip,data.zipSha256,files.new);
assert.deepEqual(inspectScene(previous().html,embedded),data.proof);
assert.ok(data.proof.unique<data.proof.vertices&&data.proof.bytesAfter<data.proof.bytesBefore);
const pe=game.readUInt32LE(60);
assert.equal(game.toString('ascii',0,2),'MZ');
assert.equal(game.readUInt32LE(pe),0x4550);
assert.equal(game.readUInt16LE(pe+4),0x8664);
assert.equal(game.readUInt16LE(pe+24),0x20b);
assert.equal(game.readUInt16LE(pe+24+68),2);
assert.equal(game.readUInt32LE(pe+24+112+4*8+4),0);
assert.deepEqual(raw.parts,['platform','stairs','tracks','flood','torch','return']);
const sum=list=>list.reduce((a,b)=>a+b,0);
const near=(a,b,eps=.011)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=eps,a+' != '+b);
let frames=0,shown=0,cycles=0,pairs=0,pictures=0;
function validate(ds,r){
 assert.ok(ds.every(t=>Number.isFinite(t)&&t>0)&&ds.length);
 assert.equal(ds.length,r.frames);
 near(sum(ds)/1000,r.seconds);
 near(1000*ds.length/sum(ds),r.fps);
 const sorted=ds.slice().sort((a,b)=>b-a);
 const worst=sorted.slice(0,Math.ceil(ds.length/100));
 near(1000*worst.length/sum(worst),r.low);
 near(sorted[0],r.max);
 for(const p of [50,95,99])near(sorted[ds.length-Math.ceil(ds.length*(p/100))],r['p'+p]);
 for(const [k,limit] of [[16,1000/60],[33,1000/30],[50,50],[100,100]])assert.equal(ds.filter(t=>t>limit).length,r['over'+k]);
}
for(const [id,group] of Object.entries(route)){
 if(id!=='soak'){
  for(const k of ['render','gpu','flags','runtime','scale','viewport'])assert.deepEqual(group.old[k],group.new[k]);
 }
 for(const [ver,r] of Object.entries(group)){
  const row=raw.route[id+'-'+ver],a=row.frameMs;
  assert.equal(r.cycles.length,a.length);assert.equal(r.passes.length,a.length);
  assert.equal(r.segments.length,6);
  for(const [i,loop] of a.entries()){
   assert.equal(loop.length,6);cycles++;
   validate(loop.flat(),r.cycles[i]);
   const pass=r.passes[i];
   assert.ok(pass.lit>0&&pass.offset<.06&&pass.reach>68&&pass.high>4.4);
   if(id!=='soak'){
    near(+pass.ui[0],r.cycles[i].fps,.061);near(+pass.ui[1],r.cycles[i].low,.061);
    if(id==='uhd')for(const [s,part] of loop.entries())validate(part,r.separate[i][s]);
    assert.equal(+pass.ui[2],r.cycles[i].over50);
   }else assert.ok(pass.audio==='running'&&pass.wet>=12&&pass.steps>=150);
  }
  validate(a.flat(2),r.total);frames+=r.total.frames;
  for(let j=0;j<6;j++)validate(a.flatMap(z=>z[j]),r.segments[j]);
  if(!r.flags.includes('--show')){assert.ok(!row.trace&&!r.pm);continue}
  const pm=r.pm,{rows,columns}=row.trace;
  assert.ok(pm.reported&&pm.chainCount===1);
  assert.equal(rows.length,pm.count);
  assert.equal(columns[2],'displayedGapMs');assert.equal(columns[3],'dropped');
  const ok=rows.filter(t=>!t[3]&&t[2]>0);
  assert.equal(ok.length,pm.displayChanges);
  assert.equal(rows.length-ok.length,pm.dropped);
  validate(ok.map(t=>t[2]),pm.timing);shown+=ok.length;
  near(sum(rows.map(t=>t[4]))/rows.length,pm.gpuMs);
  assert.equal(pm.timeline.length,64);
  assert.equal(sum(pm.timeline.map(k=>k.submits)),rows.length);
  for(const [i,v] of pm.timeline.entries()){
   const block=rows.filter(row=>row[0]>=1000*i&&(i===63||row[0]<1000*(i+1)));
   const dt=block.filter(row=>!row[3]&&row[2]>0).map(row=>row[2]);
   assert.equal(v.frames,dt.length);assert.equal(v.submits,block.length);
   near(v.fps,1000*dt.length/sum(dt));near(v.max,Math.max(...dt));
   assert.equal(v.over50,dt.filter(n=>n>50).length);
   near(v.gpuMs,sum(block.map(t=>t[4]))/block.length);
  }
  let start=0;
  for(const [i,ds] of a[0].entries()){
   const end=i===5?Infinity:start+sum(ds);
   validate(ok.filter(t=>t[0]>=start&&t[0]<end).map(t=>t[2]),pm.segments[i]);
   start=end;
  }
 }
}
assert.ok(route.display.old.pm&&route.display.new.pm&&route.soak.new.cycles.length>=3);
assert.equal(route.uhd.new.cycles.length,2);assert.equal(route.uhd.old.cycles.length,2);
assert.deepEqual(route.uhd.new.render,[3840,2160]);assert.deepEqual(route.eco.new.render,[960,540]);
assert.deepEqual(route.display.new.render,[2087,1174]);
const median=a=>{assert.equal(a.length,8);a.sort((x,y)=>x-y);return (a[3]+a[4])/2};
for(const [key,expected] of [['rtx',14],['amd',7],['4k',6]]){
 const gpu=lab[key],image=quality[key];
 for(const b of [gpu,image]){
  assert.ok(b.finished);
  assert.deepEqual(b.issues,[]);
  assert.deepEqual(b.hashes,[files.old.html,files.new.html]);
  for(const d of b.devices){
   assert.equal(d.gpu,gpu.devices[0].gpu);
   assert.deepEqual(d.size,gpu.devices[0].size);
   assert.ok(d.gpu.includes(key==='amd'?'AMD Radeon':'RTX 5080'));
  }
 }
 assert.equal(gpu.sites.length,expected);
 for(const s of gpu.sites){
  assert.equal(s.valid,8);assert.equal(s.runs.length,8);pairs+=8;
  for(const method of ['gpu','wall']){
   const changes=s.runs.map(([a,b])=>100*(1-b[method]/a[method]));
   const r=s[method];
   for(const [index,name] of ['old','now'].entries()){
    near(median(s.runs.map(p=>p[index][method])),r[name],.000051);
   }
   near(median(changes),r.saved,.000051);
   assert.equal(changes.filter(d=>d>0).length,r.faster);
  }
  for(const [,tick] of s.runs){
   if(s.still)assert.ok(!tick.decks&&!tick.shadows);
   else assert.equal(tick.shadows,s.lamp?gpu.samples:0);
   if(s.name==='door')assert.equal(tick.decks,0);
  }
 }
 const all=image.sites.map(p=>p.stats),r=image.summary;
 assert.equal(all.length,key==='4k'?7:48);
 assert.equal(r.pairs,all.length);pictures+=all.length;
 assert.equal(all.filter(a=>a.max===0).length,r.identical);
 assert.equal(r.max,Math.max(...all.map(a=>a.max)));
 assert.equal(r.minSSIM,Math.min(...all.map(a=>a.ssim)));
 for(const k of ['pixels','over2','over8'])assert.equal(r[k],sum(all.map(a=>a[k])));
 assert.equal(r.pixels,image.devices[0].size.reduce((a,b)=>a*b)*all.length);
 assert.ok(all.every(a=>a.gray>3&&a.gray<248&&a.mean>=0));
}
assert.deepEqual(data.flood.hashes,lab['4k'].hashes);
assert.ok(data.flood.finished&&!data.flood.issues.length);
assert.deepEqual(data.flood.devices[1].size,[3840,2160]);
assert.equal(data.flood.sites.length,6);
for(const [i,s] of data.flood.sites.entries()){
 assert.equal(s.index,-30.5-i);assert.ok(!s.lamp&&s.valid===8);
 near(median(s.runs.map(([a,b])=>100*(1-b.gpu/a.gpu))),s.gpu.saved,.000051);
 near(median(s.runs.map(p=>p[0].gpu)),s.gpu.old,.000051);
 near(median(s.runs.map(p=>p[1].gpu)),s.gpu.now,.000051);
 pairs+=8;
}
const stable=quality.steady;
assert.deepEqual(stable.hashes,quality.amd.hashes);
assert.ok(stable.finished&&!stable.issues.length);
assert.equal(stable.sites.length,48);
assert.deepEqual(stable.devices[0].size,quality.amd.devices[0].size);
for(const [i,s] of stable.sites.entries()){
 assert.deepEqual(s.pose,quality.amd.sites[i].pose);
 assert.equal(s.name,quality.amd.sites[i].name);
 for(const t of ['initialMirror','settledMirror'])assert.equal(s[t==='initialMirror'?'firstAligned':'steadyAligned'],
  JSON.stringify(s.mirrors[0][t])===JSON.stringify(s.mirrors[1][t]));
}
const allSettled=stable.sites.map(s=>s.stats);
assert.equal(stable.summary.pairs,allSettled.length);
assert.equal(stable.summary.max,Math.max(...allSettled.map(r=>r.max)));
assert.equal(stable.summary.minSSIM,Math.min(...allSettled.map(r=>r.ssim)));
assert.equal(stable.summary.over8,sum(allSettled.map(r=>r.over8)));
pictures+=allSettled.length;
assert.equal(views.length,24);
assert.equal(new Set(views.map(v=>v.prefix)).size,24);
for(const v of views){
 assert.equal(v.max,quality[v.mode].sites.find(s=>s.name===v.id).stats.max);
 assert.deepEqual([v.width,v.height],quality[v.mode].devices[0].size);
 assert.deepEqual(v.hashes,['old','new'].map(k=>digest(dir+'views/'+v.prefix+'-'+k+'.jpg')));
}
const {metrics,water,restored,cycle,trip}=tests.cache.sample;
assert.equal(tests.cache.html,files.new.html);
assert.ok(water.large>100&&cycle.max<5&&trip.max<5&&restored.max<4);
assert.deepEqual(Object.values(metrics.fixed),[0,0,0]);
for(const k of ['move','rotate'])assert.ok(metrics[k].shadows===1&&metrics[k].decks===1);
assert.equal(metrics.ceiling.decks,0);assert.equal(metrics.zoom.decks,1);
assert.equal(tests.portable.bookmarks,15);
assert.deepEqual(tests.portable.changes.at(-1),[true,false]);
assert.ok(tests.normal.closed&&tests.normal.exitCode===0&&tests.normal.checks.includes('minimize/restore'));
assert.equal(tests.normal.sha256,files.new.sha256);
assert.equal(tests.tunnel.movement.glError,0);
assert.ok(tests.loss.recovered&&tests.loss.settingRetained&&tests.loss.settingCleared);
assert.equal(tests.unsupported.exceptions.length,1);
for(const browser of [tests.chrome,tests.msedge]){
 assert.ok(browser.lock&&browser.places===15&&!browser.errors.length);
 assert.equal(browser.light.length,16);
 assert.equal(browser.surface.length,4);
 assert.ok([...browser.light,...browser.surface].every(t=>!t.glError&&t.maximum<=1&&t.fraction<.001&&t.minimumChange>100));
 assert.ok(browser.checks.torch.spots>0&&browser.checks.torch.gain>0);
}
const tap=readFileSync(dir+'tests.tap','utf8');
assert.ok(tests.passed>=65&&tap.includes('# pass '+tests.passed)&&tap.includes('# fail 0'));

assert.equal(tests.portable.quality[0],tests.portable.quality[1]);
assert.deepEqual(tests.portable.sizes[2],['eco',960,540]);
if(data.early){
 assert.equal(data.early.build.html,files.new.html);
 assert.notEqual(data.early.build.sha256,files.new.sha256);
 for(const [id,r] of Object.entries(data.early.rows)){
  const group=raw.early[id];
  validate(group.flat(2),r.total);
  validate(group.flatMap(c=>c[3]),r.flood);
  validate(group.flatMap(c=>c[4]),r.torch);
 }
}
for(const set of Object.values(data.idle)){
 assert.equal(set.rows.length,8);
 assert.equal(set.columns[0],'utilization.gpu');
 assert.ok(set.rows.every(r=>r[0]>=0&&r[0]<=100&&r.every(Number.isFinite)));
}
const w=data.moving;
assert.ok(w.finished&&!w.issues.length&&w.samples===8&&w.sites.length===14);
assert.deepEqual(w.hashes,lab['4k'].hashes);
assert.deepEqual(w.devices[0].size,[3840,2160]);
assert.equal(w.devices[0].gpu,w.devices[1].gpu);
for(const [i,s] of w.sites.entries()){
 assert.equal(s.index,-30-i);
 assert.equal(s.lamp,i>=6);
 assert.equal(s.valid,8);pairs+=8;
 for(const [j,[a,b]] of s.runs.entries()){
  assert.deepEqual(a.pose,b.pose);assert.equal(a.tick,b.tick);assert.ok(a.lag<=.39&&b.lag<=.39);
  assert.equal(a.tick,(30+i)*64+(j+1)*8);
  assert.ok(a.gpu>0&&b.gpu>0);
  assert.equal(b.shadows,i>=6?8:0);
 }
}
for(const [id,cut] of [['water',w.sites.slice(0,6)],['lamp',w.sites.slice(6)]]){
 const m=w.totals[id],rows=cut.flatMap(t=>t.runs);
 assert.equal(m.groups,rows.length);
 assert.equal(m.frames,8*rows.length);
 assert.equal(m.lower,rows.filter(([a,b])=>b.gpu<a.gpu).length);
 near(sum(rows.map(a=>a[0].gpu))/rows.length,m.before,.00001);
 near(sum(rows.map(a=>a[1].gpu))/rows.length,m.after,.00001);
 near((m.before-m.after)*100/m.before,m.saved,.00001);
}

if(!process.argv.includes('--data-only')){
 const html=readFileSync(dir+'index.html','utf8');
 const payload=html.match(/<script id="data" type="application\/json">(.+?)<\/script>/);
 assert.ok(payload);assert.deepEqual(JSON.parse(payload[1]),data);
}
console.log('Verified 0.6.0, archived baseline, GPU samples, visual comparisons and frame intervals.',{cycles,frames,shown,pairs,pictures});
