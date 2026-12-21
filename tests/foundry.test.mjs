import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {workbench} from '../src/equipment/foundry.mjs';
import {packLevels} from '../src/equipment/packing.mjs';

test('the workshop grows all streams together and crosses the ushort restart index safely',()=>{
  for(const count of [2048,2049,65535,65536,65537]){
    const a=workbench(),b=workbench();
    for(let i=0;i<count;i++){
      if(i===2047)a.markSection('inside');
      assert.equal(a.vertex('gun',i,0,0,0,1,0,1/3,i,7,i%97),i);
      if(i>1)a.ids.push(0,i-1,i);
      if(i===2020)b.vertex('rubber',3,0,0,1,0,0);
    }
    const g=a.finish('span');
    for(const x of Object.values(g.attributes))assert.equal(x.count,count);
    assert.equal(g.userData.features.inside,2047);
    assert.equal(g.index.array.constructor,count>65535?Uint32Array:Uint16Array);
    assert.equal(g.index.count,(count-2)*3);
    assert.equal(g.index.getX(g.index.count-1),count-1);
    const {position:p,stamp:s,uv}=g.attributes;
    assert.equal(p.getX(count-1),Math.fround((count-1)*.001));
    assert.equal(uv.getX(count-1),count-1);
    assert.equal(s.getY(count-1),(count-1)%97);
    assert.equal(s.getX(count-1),Math.fround(1/3));
    assert.equal(b.finish('nut').attributes.position.count,1);
  }
});

test('packed paint, UV and stencil bit patterns survive a second distance and repeated packing',()=>{
  const k=workbench();
  k.panel('gun',-19,74,2,55,84,8,6,1.33,[.24,.49,-.021]);
  k.plane('honey',0,0,3.3,15.73,16,112);
  const g=k.finish('test'),low=g.clone();
  const old={...g.attributes};
  const pair=[g,low];
  assert.equal(packLevels(pair),pair);
  for(const name of ['alloy','stamp','uv','normal']){
    const a=g.attributes[name],b=old[name];
    assert.equal(a,low.attributes[name]);
    assert.equal(a.count,b.count);
    const desired=name==='normal'?Int16Array.from(b.array,v=>Math.round(32767*v)):Uint16Array.from(b.array,T.DataUtils.toHalfFloat);
    assert.deepEqual(a.array,desired);
    assert.equal(a.normalized,name==='normal');
    assert.equal(a.itemSize,b.itemSize);
  }
  const tag=g.attributes.stamp;
  assert.ok(tag.isFloat16BufferAttribute);
  assert.equal(tag.getY(tag.count-1),112);
  assert.equal(g.attributes.position,old.position);
  assert.equal(packLevels(pair)[0].attributes.stamp,tag);
});
