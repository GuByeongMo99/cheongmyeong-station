// Verify a published run using only files beside the game. Independently
// compute timings with the longest intervals first, without importing game code.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {previous} from './release-files.mjs';
const dir='review/performance/';
const preview=process.argv.includes('--preview');
const data=JSON.parse(readFileSync(dir+'measurements.json','utf8'));
const raw=JSON.parse(gunzipSync(readFileSync(dir+'intervals.json.gz')).toString('utf8'));
const {table,build,topics,check}=data;
assert.equal(raw.build,build.sha256);
const {game}=previous();
assert.deepEqual(topics,raw.topics);
assert.equal(topics.length,6);
assert.equal(game.length,build.size);
assert.equal(game.toString('ascii',0,2),'MZ');
const pe=game.readUInt32LE(60);
assert.equal(game.readUInt32LE(pe),0x4550);
assert.equal(game.readUInt16LE(pe+4),0x8664);
assert.equal(game.readUInt16LE(pe+24),0x20b);
assert.equal(game.readUInt16LE(pe+24+68),2);
assert.equal(game.readUInt32LE(pe+24+112+4*8+4),0,'expected unsigned test build');
const approx=(a,b,eps=.011)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<eps,a+' vs '+b);
let games=0,frames=0,traces=0,shown=0;
function verify(intervals,result,display=false){
 const ms=intervals.reduce((n,x)=>n+x,0);
 assert.ok(intervals.length>0&&intervals.every(v=>Number.isFinite(v)&&v>0));
 const sorted=[...intervals].sort((a,b)=>b-a);
 const target=Math.ceil(intervals.length/100);
 const tail=sorted.slice(0,target);
 const fps=1000*intervals.length/ms,low=1000*target/tail.reduce((a,b)=>a+b,0);
 assert.equal(intervals.length,result.frames);
 approx(ms/1000,result.seconds);
 approx(fps,result.fps);
 approx(low,result.low);
 approx(sorted[0],result.max);
 assert.equal(intervals.filter(v=>v>50).length,result.over50);
 assert.equal(intervals.filter(v=>v>100).length,result.over100);
 if(display)shown+=intervals.length;
}
assert.deepEqual(Object.keys(table),Object.keys(raw.archive));
for(const [id,t] of Object.entries(table)){
 const block=raw.archive[id];
 const loops=block.frameMs;
 assert.equal(loops.length,t.cycles.length);
 assert.equal(block.size,t.size);
 assert.equal(block.adapter,t.adapter);
 assert.ok(loops.every(loop=>loop.length===topics.length));
 for(const [i,loop] of loops.entries()){
   verify(loop.flat(),t.cycles[i]);
   assert.ok(t.route[i].offset<=6&&t.route[i].far>68&&t.route[i].high>=4.4);
   assert.ok(t.route[i].lamp>0);
   games++;frames+=loop.flat().length;
 }
 verify(loops.flat(2),t.total);
 for(let s=0;s<topics.length;s++)verify(loops.flatMap(loop=>loop[s]),t.segments[s]);
 if(t.ui){
   approx(+t.ui[0],t.total.fps,.06);
   approx(+t.ui[1],t.total.low,.06);
   assert.equal(+t.ui[2],t.total.over50);
 }
 if(!t.onscreen){assert.ok(!block.trace&&!t.pm);continue}
 traces++;
 assert.equal(block.trace.rows.length,t.pm.count);
 assert.equal(t.pm.count,t.pm.displayChanges+t.pm.dropped);
 const col=k=>{const i=block.trace.columns.indexOf(k);assert.ok(i>=0);return i};
 const time=col('elapsedMs'),gap=col('displayedGapMs'),drop=col('dropped');
 const shownRows=block.trace.rows.filter(row=>row[drop]===0);
 assert.equal(shownRows.length,t.pm.displayChanges);
 verify(shownRows.map(row=>row[gap]),t.pm.timing,true);
 assert.equal(t.pm.timeline.length,64);
 const cuts=loops[0].map(part=>part.reduce((s,x)=>s+x,0));
 let from=0;
 for(const [i,length] of cuts.entries()){
   const until=i===cuts.length-1?Infinity:from+length;
   verify(shownRows.filter(r=>r[time]>=from&&r[time]<until).map(r=>r[gap]),t.pm.segments[i]);
   from=until;
 }
 assert.equal(t.pm.timeline.reduce((n,b)=>n+b[3],0),t.pm.timing.over50);
}
assert.equal(traces,preview&&!table['win-default']?3:4);
assert.equal(check.bookmarks,15);
assert.deepEqual(check.changes.at(-1),[true,false]);
if(!preview){
 assert.equal(data.final,true);
 assert.equal(Object.keys(table).length,10);
 assert.ok(table.durable.cycles.length>=10);
 assert.ok(table.durable.privateMB.length>80);
 assert.ok(table.durable.route.every(r=>r.steps>=150&&r.wet>=12&&r.audio==='running'));
 assert.ok(check.normal?.checks.includes('minimize/restore'));
 assert.ok(check['test-chrome']?.lock&&check['test-msedge']?.lock);
 assert.equal(check.tunnel.movement.glError,0);
 assert.equal(check.normal.before.mode,check.normal.after.mode);
 assert.ok(check.loss.recovered&&check.loss.settingCleared&&check.loss.settingRetained);
 assert.equal(check.unsupported.exceptions.length,1);
 for(const key of ['rtx','amd']){
   const obs=data.costObservations[key];
   for(const [j,p] of data.lab[key].costs.entries()){
     const group=obs[j];
     const mid=v=>{assert.equal(v.length,8);v.sort((x,y)=>x-y);return (v[3]+v[4])/2};
     for(const type of ['base','unlit','noReflection','noDebris']){
       const s=p.stats[type];
       approx(mid(group.map(g=>g[type].ms)),s.ms);
       approx(mid(group.map(g=>100*(g.base.ms-g[type].ms)/g.base.ms)),s.savedPct,.051);
       assert.equal(group.filter(g=>g[type].ms<g.base.ms).length,s.lower);
     }
   }
 }
 const report=readFileSync(dir+'index.html','utf8');
 const start=report.indexOf('const measurements=');
 assert.ok(start>0);
 const line=report.slice(start+'const measurements='.length).split(/\r?\n/,1)[0];
 assert.equal(line.at(-1),';');
 const parsed=JSON.parse(line.slice(0,-1));
 assert.deepEqual(parsed,data);
 const tests=readFileSync(dir+'tests.tap','utf8');
 assert.ok(/# pass 60\b/.test(tests)&&/# fail 0\b/.test(tests));
 for(const jpg of ['platform','breaker','water','water-eco','train','eco'])assert.ok(existsSync(dir+jpg+'.jpg'));
}
console.log('Verified x64 Windows GUI, embedded scene, checksums and timings.',{games,frames,traces,shown});
