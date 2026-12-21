import * as T from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crossingModel} from '../src/scene/crossing-model.mjs';
import {crossingDetail} from '../src/scene/crossing-detail.mjs';
import {sunsetCrossing,eveningFrame,EVENING_WINDOWS as windows,
  EVENING_WIDTH as width,EVENING_HEIGHT as height} from '../src/scene/crossing-sun.mjs';
import {seeded} from '../src/scene/kit.mjs';

const {right,up,light,bias,units}=eveningFrame;
const u=new T.Vector3(...right),v=new T.Vector3(...up),sun=new T.Vector3(...light);
test('sunset tiles cover independent parts of the crossing in an orthonormal basis',()=>{
  for(const axis of [u,v,sun])assert.ok(Math.abs(axis.length()-1)<1e-8);
  assert.ok(u.clone().cross(v).distanceTo(sun)<1e-8);
  for(const [i,[,,s,x,y,w,h]]of windows.entries()){
    assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height&&s>0);
    for(const [,,,a,b,c,d]of windows.slice(0,i))assert.ok(x+w<=a||a+c<=x||y+h<=b||b+d<=y);
  }
});

test('four independent corners of low sun geometry attenuate behind, never in front of the caster',()=>{
  const corners=[],expected=[];
  for(const [a,b,scale,x,y,w,h] of windows){
    for(const [i,j]of [[3,4],[w-4,4],[w-4,h-4],[3,h-4]]){
      const d=93.341+.058*j;
      const p=u.clone().multiplyScalar(a+(i+.5)/scale).addScaledVector(v,b+(j+.5)/scale).addScaledVector(sun,d);
      const g=new T.BufferGeometry();
      g.setFromPoints([[-1,-1],[1,-1],[1,1],[-1,1]].map(([m,n])=>p.clone().addScaledVector(u,m/scale).addScaledVector(v,n/scale)));
      g.setIndex([0,1,2,0,2,3]);g.computeBoundingBox();corners.push(g);
      expected.push([x+i+(y+j)*width,(d+bias)*units]);
    }
  }
  const depth=sunsetCrossing(corners);
  for(const [pixel,d]of expected){
    assert.ok(Math.abs(depth[pixel]-d)<=1.02);
    assert.equal(depth[pixel+2],0);
    assert.equal(depth[pixel-2],0);
  }
});

test('static sunset atlas agrees with independent casts through both spans, the traffic and the stranded ferry',()=>{
  const surfaces=[...crossingModel(),...crossingDetail()];
  const depth=sunsetCrossing(surfaces),rng=seeded(83431);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const scene=surfaces.map(g=>new T.Mesh(g,mat));
  const ray=new T.Raycaster(new T.Vector3(),sun.clone().negate());
  for(const [a,b,scale,x,y,w,h]of windows){
    let checked=0;
    for(let i=0;i<500&&checked<18;i++){
      const j=Math.floor(w*rng()),k=Math.floor(h*rng());
      const d=depth[x+j+(y+k)*width];
      if(d===0)continue;
      ray.ray.origin.copy(u).multiplyScalar(a+(j+.5)/scale).addScaledVector(v,b+(k+.5)/scale).addScaledVector(sun,360);
      const hit=ray.intersectObjects(scene,false)[0];
      assert.ok(hit);
      const error=Math.abs(d/units-bias-hit.point.dot(sun));
      assert.ok(error<=.009,'receiver depth delta '+error);
      checked++;
    }
    assert.equal(checked,18);
  }
});
