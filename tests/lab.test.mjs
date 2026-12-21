import test from 'node:test';
import {inspectReceipt} from '../tools/lab/receipt.mjs';
import assert from 'node:assert/strict';
import {summarize,order,median,percentile,intervalStats,difference} from '../tools/lab/protocol.mjs';
import {bits,methods,scenes,suites,unpack} from '../tools/lab/design.mjs';
import {pathFor} from '../tools/lab/motion.mjs';
import {citySheet,cityStats} from '../tools/lab/frames.mjs';

test('the baseline disables only the selected strategy; geometry-only arms agree on multi-draw',()=>{
  assert.equal(new Set(Object.values(bits)).size,Object.keys(bits).length);
  for(const [name,bit] of Object.entries(bits)){
    assert.equal(bit&(bit-1),0);
    assert.equal(methods[name].off,bit);assert.equal(methods[name].also,0);
  }
  assert.equal(methods.isolated.off^methods.isolated.also,bits.lod);
  assert.equal(methods.isolated.also,bits.batch);
  assert.equal(methods.control.off,methods.control.also);
  assert.equal(methods.route.off&bits.history,0);
  assert.equal(methods.stable.off&(bits.opaque|bits.lod|bits.pier),0);
  for(const values of Object.values(suites)){
    assert.equal(new Set(values).size,values.length);
    for(const id of values)assert.deepEqual(unpack(id).id,id);
  }
  assert.equal(suites.full.length,60);
  for(const id of suites.common)assert.ok(suites.full.includes(id));
});
test('pair order reverses on alternate pairs and browser starts',()=>{
  const seq=run=>[0,1,2,3].map(i=>order(i,run)).join('');
  assert.equal(seq(0),'ABBAABBA');assert.equal(seq(1),'BAABBAAB');
  assert.equal(median([100,1,2,4]),3);
  assert.equal(percentile([100,1,2,4],.75),4);
  assert.throws(()=>median([]));assert.throws(()=>summarize([{A:{ms:0}}]));
});
test('time savings are paired; the ratio of medians is a different statistic',()=>{
  const rows=[[1,1],[5,2],[100,90],[70,35]];
  const score=summarize(rows.map(([a,b],i)=>({order:order(i),A:{ms:a,frames:2,counts:{calls:10}},B:{ms:b,frames:2,counts:{calls:6}}})));
  assert.equal(score.a,37.5);assert.equal(score.b,18.5);
  assert.equal(score.pct,30);assert.notEqual(score.pct,100*(score.a-score.b)/score.a);
  assert.equal(score.ab,5);assert.equal(score.ba,55);assert.equal(score.delta,6.5);
  assert.equal(score.wins,3);assert.equal(score.A.calls,5);assert.equal(score.B.calls,3);
});
test('callback FPS uses wall duration; long intervals remain in the tail',()=>{
  const intervals=intervalStats([10,10,10,70]);
  assert.equal(intervals.fps,40);assert.equal(intervals.p95,70);assert.equal(intervals.stalls,1);
  assert.throws(()=>intervalStats([0,2]));assert.throws(()=>intervalStats([]));
});
test('the threshold is strict in RGB, ignores alpha and never compares a rescaled image',()=>{
  const a=Uint8Array.from([3,9,90,0,7,8,10,0]),b=Uint8Array.from([23,9,90,255,7,29,10,255]);
  const q=difference(a,b);assert.equal(q.pixels,2);assert.equal(q.over20,50);assert.equal(q.peak,21);assert.equal(q.mae,41/6);
  assert.equal(difference(a,a).changed,0);assert.throws(()=>difference(a,b.subarray(0,4)));
});
test('a held eye advances the world clock; the city moves laterally 22 mm per step',()=>{
  const poses={whiteout:{p:[0,1,0],look:[0,1,-2]},blocks:{p:[0,1,0],look:[0,1,-2]}};
  const hold=pathFor('hold',poses),walk=pathFor('skyline',poses);
  assert.deepEqual(hold(11).p,hold(0).p);assert.notEqual(hold(0).t,hold(11).t);
  assert.equal(walk(1).p[0],.022);assert.ok(Math.abs(walk(40).p[0]-.88)<1e-9);
  assert.deepEqual(walk(0).look,poses.blocks.look);
  assert.equal(scenes.skyline[2],.022);
});
test('the city strip reproduces a two-step reversal and distinguishes a monotone edge',()=>{
  const layout={w:2,h:1,cols:2,rows:2,count:3};
  const rgb=x=>[x,x,x,255];
  const frames=[[0,0],[12,12],[0,24]].map(row=>Buffer.from(row.flatMap(rgb)));
  const stats=cityStats(citySheet(frames,layout),layout);
  assert.deepEqual(stats.changes,[2,2]);assert.deepEqual(stats.reversals,[1]);assert.equal(stats.blink,50);assert.equal(stats.changed,100);
});
test('the interactive receipt rejects incomplete pairs, double counting and forged frame summaries',()=>{
  const sig='0'.repeat(64),dt=Array(90).fill(10);
  const q={pixels:960*540,brightness:29,mae:0,peak:0,over20:0,changed:0};
  const arm={mask:0,elapsed:144,frames:12,ms:12,counts:{calls:12,tris:36,cube:0}};
  const data={finished:true,start:'2026-12-21T00:00:00Z',end:'2026-12-21T00:00:12Z',display:'eco',
    layout:{display:'eco',mode:'eco',w:960,h:540},core:sig,sha:sig,protocol:sig,ids:['control/walk'],repeats:2,n:12,gpu:'test',
    rows:[{id:'control/walk',pairs:['AB','BA'].map(order=>({order,A:arm,B:arm})),
      quality:[0,1,6,11].map(i=>({...q,i})),pace:[...'ABBA'].map(letter=>({letter,dt,...intervalStats(dt)}))}]};
  const s=inspectReceipt(data);assert.equal(s.rows[0].pace.B.fps,100);
  assert.equal(s.rows[0].pace.A.frames,180);assert.equal(s.noise,0);
  for(const change of [
    d=>d.finished=false,d=>d.rows[0].pairs.pop(),d=>d.rows[0].pairs[1].order='AB',d=>d.rows[0].pace[1].fps=500,
    d=>d.rows[0].quality[1].over20=117,d=>d.rows[0].pairs[1].B.elapsed=Infinity,d=>d.ids.push(d.ids[0])
  ]){
    const copy=structuredClone(data);change(copy);assert.throws(()=>inspectReceipt(copy));
  }
});
