import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {kit} from '../src/scene/kit.mjs';
import {BORE,local,xyz,point,yaw,boreWater} from '../src/scene/bore-plan.mjs';
import {boreUtilities} from '../src/scene/bore-utility.mjs';
import {validFooting} from '../src/engine/navigation.mjs';
import {coplanar} from '../tools/overlap.mjs';

const k=kit();
boreUtilities(k,point,yaw);
const meshes=k.parts.map(({g,m,kind})=>{
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial());
  mesh.matrixWorld.copy(m);mesh.name=kind;
  return mesh;
});
const v=(d,u,y)=>new T.Vector3(...xyz(d,u,y));
const walk=(d,u)=>{
  const [x,s]=point(d,u);
  return validFooting(x,-s,BORE.bed,k.blocks);
};
const cast=(p,q)=>new T.Raycaster(p,q.clone().sub(p).normalize()).intersectObjects(meshes,false);

test('utility meshes have no overlapping front faces or degenerate triangles',()=>{
  assert.deepEqual(coplanar(k.parts,1e-7),[]);
  let triangles=0;
  for(const {g,m} of k.parts){
    const p=g.attributes.position,ix=g.index?.array;
    const vertices=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m));
    for(let i=0;i<(ix?.length??p.count);i+=3){
      const [a,b,c]=[i,i+1,i+2].map(j=>vertices[ix?ix[j]:j]);
      assert.ok(new T.Triangle(a,b,c).getArea()>1e-9);
      triangles++;
    }
  }
  assert.ok(triangles<=26000);
});

test('the broken elbow has a hollow bore and its lowest tooth is directly above the water',()=>{
  const mouth=v(58.6,1.785,.517);
  const origin=mouth.clone();origin.y=.13;
  const opening=cast(origin,mouth)[0];
  assert.equal(opening.object.name,'boreInsulator');
  assert.ok(opening.point.y>mouth.y+.17);
  let tip;
  for(const {g,m,kind} of k.parts){
    if(kind!=='borePipe')continue;
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const vertex=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m);
      if(!tip||vertex.y<tip.y)tip=vertex;
    }
  }
  assert.ok(tip.distanceTo(v(58.6,1.732,.517))<.00001);
  assert.ok(boreWater(...local(tip.x,-tip.z))>0);
  const below=tip.clone();below.y-=.001;
  assert.equal(cast(below,tip.clone().setY(BORE.bed)).length,0);
});

test('the open door leaves both fuse cartridges and the painted warning visible at eye level',()=>{
  const eye=v(53.76,-.24,.41);
  const basis=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw(54.31)+Math.PI*.5);
  function face(x,y,z){
    const target=new T.Vector3(x,y,z).applyQuaternion(basis).add(v(54.31,-2.289,.392));
    return cast(eye,target)[0];
  }
  const sign=face(-.298,.123,.32);
  assert.equal(sign.object.name,'boreHazard');
  assert.ok(sign.object.geometry.attributes.surfaceUV);
  for(const x of [.014,.178])assert.equal(face(x,.329,.254).object.name,'boreCeramic');
  assert.notEqual(face(.342,.329,.254).object.name,'boreCeramic');
});

test('the capsule clears the rails and floor cable, and stops at the door, hanging cables and split return',()=>{
  // The left shoulder reaches the fallen slabs around d=60.6. Equipment
  // must not steal any clearance beyond the solid bank in the track plan.
  for(let d=50.32;d<61;d+=.07){
    for(const u of [-1,-.5,0,1]){
      const [x,s]=point(d,u);
      assert.equal(walk(d,u),validFooting(x,-s,BORE.bed,[]),'utility occlusion at '+d+' / '+u);
      if(u> -1||d<60.55)assert.ok(walk(d,u));
    }
  }
  assert.equal(walk(60.96,-1),false);
  assert.equal(walk(60.96,-.5),true);
  for(const [d,u] of [[54.62,-1.39],[54.31,-1.94],[54.53,-1.53],[55.88,1.816],[58.6,1.732]])
    assert.equal(walk(d,u),false);
  assert.ok(walk(56.15,-1.18));
  assert.ok(walk(53.76,-.24));
  assert.ok(walk(57.24,.115));
});
