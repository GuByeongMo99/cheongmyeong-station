import * as T from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import {behindLanding} from '../src/engine/sections.mjs';
import {seeded} from '../src/scene/kit.mjs';
import {stationDomain,domains,faceSelection,visibleFaces} from '../src/engine/station-faces.mjs';

test('any face visible from a corner of the station eye, beam or mirror domain survives unchanged',()=>{
  const r=seeded(9361),raw=[],index=[];
  // Include a disjoint index prefix and suffix, as in the baked mesh.
  for(let j=0;j<1804;j++){
    const v=new T.Vector3(-7+12*r(),r()*5.81-1.33,r()*77-66);
    raw.push(...v.toArray(),v.x+r()-.5,v.y+r()-.5,v.z+r()-.5,v.x+r()-.5,v.y+r()-.5,v.z+r()-.5);
    index.push(3*j,3*j+2,3*j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(raw,3));
  g.setIndex(index);g.setDrawRange(6,index.length-12);g.computeBoundingBox();g.computeBoundingSphere();
  assert.ok(faceSelection(g)>0);
  assert.equal(visibleFaces(g,-1),g);assert.equal(visibleFaces(g,999),g);
  assert.ok(domains.length<=16);
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),eye=a.clone();
  for(const [j,zone]of domains.entries()){
    const view=visibleFaces(g,j);
    assert.notEqual(view,g);assert.equal(view.attributes.position,g.attributes.position);
    assert.equal(view.boundingBox,g.boundingBox);assert.equal(view.boundingSphere,g.boundingSphere);
    let k=0;
    for(let i=6;i<index.length-6;i+=3){
      if(index[i]===view.index.array[k]){
        assert.equal(index[i+1],view.index.array[k+1]);assert.equal(index[i+2],view.index.array[k+2]);
        k+=3;continue;
      }
      a.fromBufferAttribute(g.attributes.position,index[i]);
      b.fromBufferAttribute(g.attributes.position,index[i+1]);
      c.fromBufferAttribute(g.attributes.position,index[i+2]);
      T.Triangle.getNormal(a,b,c,n);
      for(let s=0;s<8;s++){
        eye.set(zone[s&1],zone[2+(s>>1&1)],zone[4+(s>>2&1)]);
        assert.ok(stationDomain(eye)>=0);
        assert.ok(eye.sub(a).dot(n)<-.12999);
      }
    }
    assert.equal(view.index.count,k);
  }
  assert.equal(stationDomain(new T.Vector3(-14,4,-13.15)),8);
  assert.equal(stationDomain(new T.Vector3(-37,10,-12)),-1);
  assert.equal(stationDomain(new T.Vector3(1.2,-2.7,-48)),7);
});
test('the first stair flight only clips beyond an actual side wall and never closes the roof',()=>{
  const p=(x,y,z)=>new T.Vector3(x,y,z);
  const eye=p(-13.8,6.05,-12.8),box=new T.Box3();
  assert.equal(behindLanding(eye,box.set(p(-3,0,-7.9),p(.1,2,-5))),false);
  assert.equal(behindLanding(eye,box.set(p(-3,0,-7.4),p(.1,2,-5))),true);
  assert.equal(behindLanding(eye,box.set(p(-7,0,-15.8),p(.1,6,-14.8))),false);
  assert.equal(behindLanding(eye,box.set(p(-9,0,-7.1),p(.1,6,-4))),false);
  assert.equal(behindLanding(eye,box.set(p(-7,8,-12.35),p(.1,13,-10.93))),false);
  const r=seeded(10417);
  let hidden=0;
  for(let i=0;i<1500;i++){
    const e=p(-15.94+7*r(),.6+r()*6.4,-15.1+r()*4.15);
    const low=p(-9.6+12*r(),r()*2.46,-58+66*r());
    const high=low.clone().add(p(3*r(),4*r(),6*r()));
    if(!behindLanding(e,box.set(low,high)))continue;
    hidden++;
    for(const x of [low.x,high.x])for(const z of [low.z,high.z]){
      const t=(-8.324-e.x)/(x-e.x);
      const projected=e.z+t*(z-e.z);
      assert.ok(t>0&&t<1);
      assert.ok(projected< -15.24||projected> -10.79);
    }
  }
  assert.ok(hidden>850);
});
