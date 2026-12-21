import * as T from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seeded} from '../src/scene/kit.mjs';
import {clipStrip,sliceStrip} from '../src/scene/visible-range.mjs';
import {crossingDetail,crossingVisibility} from '../src/scene/crossing-detail.mjs';

function scatter(wide=false){
  const p=[],ix=[],r=seeded(172337);
  for(let i=0;i<1719;i++){
    const x=-310*r(),y=-4+19*r(),z=92*r()-42;
    const dx=i%97===0?117:r()*8;
    p.push(x,y,z,x+dx,y+.7,z+1,x+1,y+2,z-.3);
    const a=i*3;
    ix.push(a+2,a,a+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(wide?new T.Uint32BufferAttribute(ix,1):new T.Uint16BufferAttribute(ix,1));
  return g;
}
test('a static range is a stable permutation of complete triangles using the same index buffer',()=>{
  const p=new T.Vector3();
  for(const wide of [false,true])for(const origin of [null,[-196,-17]]){
    const g=scatter(wide),idx=g.index.array,positions=g.attributes.position;
    const cells=sliceStrip(g,4,8,7,origin),seen=new Set();
    assert.ok(cells.length>90);assert.equal(cells[0].from,0);assert.equal(cells.at(-1).to,idx.length);
    assert.equal(g.index.array,idx);
    for(const [j,cell]of cells.entries()){
      if(j)assert.equal(cell.from,cells[j-1].to);
      let previous=-1;
      for(let i=cell.from;i<cell.to;i+=3){
        const a=idx[i+1];
        assert.equal(idx[i],a+2);assert.equal(idx[i+2],a+1);
        assert.ok(a>previous);assert.equal(a%3,0);previous=a;seen.add(a);
        for(let k=0;k<3;k++)assert.ok(cell.box.containsPoint(p.fromBufferAttribute(positions,idx[i+k])));
      }
    }
    assert.equal(seen.size,idx.length/3);
  }
});
test('every triangle with a visible point survives clipping and an empty view cannot poison the next pass',()=>{
  const g=scatter(),cells=sliceStrip(g);
  const eye=new T.PerspectiveCamera(44,1.74,.113,1700),vp=new T.Matrix4(),frustum=new T.Frustum();
  const v=new T.Vector3(),t=new T.Vector3(),r=seeded(88443);
  let hits=0,cut=0;
  for(let j=0;j<78;j++){
    eye.position.set(-3-r()*245,j%2?-2:11,-104+211*r());
    eye.lookAt(-295*r(),2,-43+91*r());eye.zoom=[1,1.5,4][j%3];
    eye.updateProjectionMatrix();eye.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    const visible=clipStrip(frustum,g,cells);
    const {start,count}=g.drawRange;
    assert.equal(visible,count>0);assert.equal(start%3,0);assert.equal(count%3,0);
    if(count<g.index.count)cut++;
    for(let i=0;i<g.index.count;i+=3){
      let show=false;t.set(0,0,0);
      for(let k=0;k<3;k++){
        v.fromBufferAttribute(g.attributes.position,g.index.array[i+k]);
        t.add(v);
        if(frustum.containsPoint(v))show=true;
      }
      if(show||frustum.containsPoint(t.multiplyScalar(1/3))){
        assert.ok(i>=start&&i<start+count);hits++;
      }
    }
  }
  assert.ok(hits>900&&cut>16);
  const none={intersectsBox:()=>false},all={intersectsBox:()=>true};
  assert.equal(clipStrip(none,g,cells),false);
  assert.equal(g.drawRange.count,0);
  assert.equal(clipStrip(all,g,cells),true);
  assert.deepEqual(g.drawRange,{start:0,count:g.index.count});
});
test('partial buffers and material groups retain their range and face order',()=>{
  const g=scatter(),copy=g.index.array.slice();
  g.setDrawRange(9,18);
  assert.equal(sliceStrip(g),null);
  assert.ok(clipStrip(null,g,null));
  assert.deepEqual(g.drawRange,{start:9,count:18});
  g.setDrawRange(0,Infinity);g.addGroup(0,33,1);
  assert.equal(sliceStrip(g),null);
  assert.deepEqual(g.index.array,copy);
});
test('the two eyes can drop complete cars independently while sharing the original eight traffic batches',()=>{
  const group=new T.Group(),passID={value:0},material=new T.MeshBasicMaterial();
  const traffic=crossingDetail().filter(g=>g.userData.lane);
  assert.equal(traffic.length,8);
  assert.deepEqual(traffic.flatMap(g=>g.userData.lane.map(c=>c.id)),Array.from({length:20},(_,i)=>i));
  for(const g of traffic)group.add(new T.Mesh(g,material));
  const clip=crossingVisibility(group,{passID});
  let entire=0,trimmed=0;
  const eye=new T.PerspectiveCamera(49,16/9,.132,4500);
  for(const m of group.children){
    const g=m.geometry,lane=g.userData.lane;
    assert.equal(lane[0].from,0);assert.equal(lane.at(-1).to,g.index.count);
    for(const car of lane){
      const target=car.box.getCenter(new T.Vector3());
      eye.position.copy(target).add(new T.Vector3(.75,2,4));
      eye.lookAt(target);eye.zoom=2.86;eye.updateProjectionMatrix();eye.updateMatrixWorld();
      passID.value=0;clip(eye,1040);
      const {start,count}=g.drawRange;
      assert.ok(m.visible&&start<=car.from&&start+count>=car.to);
      assert.ok(lane.some(c=>c.from===start)&&lane.some(c=>c.to===start+count));
      if(count<g.index.count)trimmed++;
      passID.value=4;clip(eye,35);
      if(!m.visible)entire++;
      passID.value=0;clip(eye,1040);
      assert.ok(m.visible);assert.deepEqual(g.drawRange,{start,count});
    }
  }
  assert.ok(trimmed>8&&entire>8);
});
