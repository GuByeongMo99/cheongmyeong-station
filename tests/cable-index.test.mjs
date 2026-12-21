import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {workbench,traceProfiles} from '../src/equipment/foundry.mjs';
import {equipmentModels} from '../src/equipment/works.mjs';
import {traceCuts,soundPath} from '../tools/craft/cable-index.mjs';
import {guardOutline,compareCuts,selective} from '../tools/craft/outline.mjs';

function wire(){
  const k=workbench();
  k.fixture(()=>k.cord('nickel',[[0,0,0],[191,-30,56],[567,-449,101],[911,-18,12],[1171,0,0]],13,9,5));
  return k.finish('fuse lead');
}
test('profile capture never changes authored geometry, even when nested or interrupted',()=>{
  const a=wire(),b=traceProfiles(wire),outer=traceProfiles(()=>{
    assert.throws(()=>traceProfiles(()=>{wire();throw Error('cancel')}));
    assert.deepEqual(traceProfiles(wire).runs,b.runs);
    return wire();
  });
  assert.deepEqual(outer.runs,b.runs);
  assert.deepEqual(a.index.array,b.g.index.array);
  assert.deepEqual(b.runs.map(r=>r.kind),['cord','fixture']);
  assert.equal(b.runs[0].stride,b.runs[0].sides+1);
  assert.equal(b.runs[1].end,a.attributes.position.count);
  assert.deepEqual(a.attributes.position.array,b.g.attributes.position.array);
  assert.equal(traceCuts(a,[]),null);
  assert.throws(()=>traceCuts(a,[{start:0,end:1+a.attributes.position.count}]));
});
test('preserving the tips alone cannot pass a loop or the minimum section width',()=>{
  const {g,runs}=traceProfiles(wire);
  const test=traceCuts(g,runs),r=test.paths[0];
  assert.ok(soundPath(r,g.index.array));
  const end=(r.rows-1)*r.stride;
  assert.ok(!soundPath(r,[0,end,1,1,end+1,end],3));
  const straight=[0,end,end+1,0,end+1,1,1,end+1,end+2,1,end+2,2,2,end+2,0,0,end+2,end];
  assert.ok(!soundPath(r,straight,3),'do not straighten the hanging bend');
  const broken=Uint16Array.from([...g.index.array.slice(0,54),...g.index.array.slice(-54)]);
  for(const level of [1,2,3]){
    assert.ok(test.assess(broken,level).missing.length);
    const {index,repairs}=test.improve(broken,level);
    assert.ok(index instanceof Uint16Array);
    assert.ok(index.length<g.index.count);
    assert.ok(index.every(i=>i>=0&&i<g.attributes.position.count));
    assert.deepEqual(repairs,[0]);
    assert.deepEqual(test.assess(index,level),{missing:[],gaps:[]});
  }
});
test('the outside radius of the bent pit rail stays at its surveyed height',()=>{
  const {g,runs}=traceProfiles(equipmentModels.pitRail);
  const cuts=traceCuts(g,runs);
  const tube=cuts.paths[0];
  const ix=cuts.improve(new Uint16Array(),3).index;
  for(const key of ['getX','getY']){
    const full=[],far=[];
    for(let i=tube.start;i<tube.end;i++)full.push(g.attributes.position[key](i));
    for(const i of ix)if(i>=tube.start&&i<tube.end)far.push(g.attributes.position[key](i));
    assert.ok(far.length);
    if(key==='getY')assert.equal(Math.max(...far),Math.max(...full));
    else assert.equal(Math.min(...far),Math.min(...full));
  }
});
test('separate chains and hanging signs retain their own connected runs',()=>{
  for(const id of ['shortChain','safetyChain','closedNotice']){
    const {g,runs}=traceProfiles(equipmentModels[id]);
    const cuts=traceCuts(g,runs),empty=new Uint32Array();
    assert.ok(cuts.chains.length,id);
    assert.ok(cuts.assess(empty).gaps.length,id);
    for(const level of [1,2,3]){
      const {index}=cuts.improve(empty,level);
      assert.ok(index.length<g.index.count,id);
      assert.ok(index.every(i=>i<g.attributes.position.count),id);
      assert.deepEqual(cuts.assess(index,level),{missing:[],gaps:[]},id);
    }
  }
});
test('the outline guard brings back only the missing isolated component',()=>{
  const p=[],idx=[];
  function sheet(x,z,n,w){
    const start=p.length/3;
    for(let y=0;y<=n;y++)for(let j=0;j<=n;j++){
      p.push(x+w*j/n,w*y/n,z);
      if(j&&y){
        const b=start+y*(n+1)+j;
        idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
      }
    }
  }
  sheet(0,0,12,1);
  const left=idx.length,small=p.length/3;
  sheet(1.29,0,1,.13);
  sheet(.3,-.02,1,.09);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  const reduced=[Uint16Array.from([0,12,168,0,168,156])],eye=[[0,0,1]];
  const before=compareCuts([g,{index:{array:reduced[0]}}],128,eye);
  assert.ok(before.results[0].gap>=20);
  const guards=guardOutline(g,reduced,128,eye);
  const [fixed]=selective(g,reduced,guards);
  assert.equal(fixed.length,12);
  assert.deepEqual([...fixed.slice(-6)],idx.slice(left,left+6));
  assert.ok(fixed.every(i=>i<small+4));
  const after=compareCuts([g,{index:{array:fixed}}],128,eye);
  assert.equal(after.results[0].missing,0);
  assert.equal(after.results[0].extra,0);
})
