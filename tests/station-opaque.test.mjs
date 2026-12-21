import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {COLUMN,PIERS,UP} from '../src/scene/plan.mjs';
import {seeded} from '../src/scene/kit.mjs';
import {stationSections,clipCells,behindReturn,behindPier} from '../src/engine/sections.mjs';

// Distinguish solid room surfaces, clay markings, and actual holes. The
// cut through a tactile panel can be smaller than a whole triangle.
test('opaque lighting leaves cut strips, perforations, water and clay masks intact',()=>{
  const ids={PLATFORM:0,FLOOD:1,JOINT:2,WETMARK:3,BENCH:4,TACTILE:5};
  const V=[],I=[];
  const tri=(id,z,y=1,t=1.1,k=1.2)=>{
    V.push(-.28,y,z,.28,t,z,0,k,z-.4);
    I.push(id,id,id);
  };
  tri(0,-8);tri(1,-8);tri(2,-4);tri(3,-26);tri(4,-19);
  tri(5,-4,.015,.0175,.018);tri(5,-28,.02,.03,.04);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(V,3));
  g.setAttribute('surfaceID',new T.Float32BufferAttribute(I,1));
  const water=new T.MeshBasicMaterial(),base=new T.MeshBasicMaterial();
  base.direct=new T.MeshBasicMaterial();
  const parts=stationSections(g,ids.FLOOD,base,water,null,ids);
  const flags=new Set(),world=new T.Scene(),pieces=new T.Group(),eye=new T.PerspectiveCamera(80,1,.01,112);
  eye.position.set(0,1.51,0);eye.updateMatrixWorld();
  const passID={value:0},clayView={value:false};
  world.add(parts,pieces);
  clipCells(world,parts,pieces,{passID,clayView,waterY:{value:-1.22}});
  for(const stage of [0,1,2,3,0])for(const clay of [false,true]){
    clayView.value=clay;passID.value=stage;
    world.onBeforeRender(null,world,eye);
    let count=0;
    for(const m of parts.children){
      const {index,drawRange:{start,count:n}}=m.geometry;
      for(let i=start;i<start+n;i+=3){
        count++;
        const j=index.getX(i),id=I[j],a=V[3*j+2];
        const mark=id===2||id===3,cut=id===4||id===5&&a===-4;
        assert.equal(m.visible,clay||!mark);
        assert.equal(!!m.userData.clayOnly,mark);
        if(id===1)assert.equal(m.material,water);
        else if(stage!==0||cut)assert.equal(m.material,base);
        else if(m.visible&&!mark&&id===0)assert.equal(m.material,base.direct);
        flags.add(id);
      }
    }
    assert.equal(count,7);
    world.onAfterRender();
    for(const m of parts.children){
      assert.ok(m.visible);
      assert.notEqual(m.material,base.direct);
    }
  }
  assert.equal(flags.size,6);
});

// Compare the box rejection to an independent segment/solid intersection
// for random corners, without using the rejection's plane calculation.
test('each rejected sight line crosses a solid column or an enclosed stair wall',()=>{
  const point=(x,y,z)=>new T.Vector3(x,y,z);
  const {size,x}=COLUMN,w=.5*size;
  const piers=PIERS.map(s=>new T.Box3(point(x-w,.24,-s-w),point(x+w,4.67,-s+w)));
  const walls=[];
  for(const [s,end]of [[UP.near-.11,-8.26],[UP.far+.11,-6.67]]){
    walls.push(new T.Box3(point(UP.landing,0,-s-.11),point(end,5.27,-s+.11)));
    walls.push(new T.Box3(point(UP.landing,0,-s-.11),point(UP.top,8.06,-s+.11)));
  }
  const rnd=seeded(7702),eye=point(0,0,0),target=eye.clone(),span=eye.clone();
  const box=new T.Box3(),at=eye.clone(),direction=eye.clone(),ray=new T.Ray(),hit=eye.clone();
  for(const [fn,solids] of [[behindPier,piers],[behindReturn,walls]]){
    let cases=0;
    for(let j=0;j<3500;j++){
      eye.set(rnd()*17-10,rnd()*10-3,10-rnd()*61);
      const slab=solids[j%solids.length];
      for(const k of ['x','y','z'])at[k]=slab.min[k]+(.05+.9*rnd())*(slab.max[k]-slab.min[k]);
      target.copy(at).sub(eye).multiplyScalar(1.3+3*rnd()).add(eye);
      span.set(.03+rnd()*2.8,.01+rnd()*3,.04+rnd()*1.88);
      box.setFromCenterAndSize(target,span);
      if(!fn(eye,box))continue;
      cases++;
      for(let c=0;c<9;c++){
        if(c===8)at.copy(target);
        else at.set((c&1?box.min:box.max).x,(c&2?box.min:box.max).y,(c&4?box.min:box.max).z);
        const d=at.distanceTo(eye);
        ray.set(eye,direction.subVectors(at,eye).normalize());
        assert.ok(solids.some(b=>b.containsPoint(eye)||ray.intersectBox(b,hit)&&hit.distanceTo(eye)<d));
      }
    }
    assert.ok(cases>=40);
  }
});

test('a footprint blocked from the platform remains available to the water camera',()=>{
  const geo=new T.BoxGeometry(.25,.25,.25);
  geo.translate(COLUMN.x,1.63,-7);geo.computeBoundingBox();
  const piece=new T.Mesh(geo),group=new T.Group(),scene=new T.Scene();
  const parts=new T.Group();
  group.add(piece);scene.add(group,parts);
  const eye=new T.PerspectiveCamera(57,1.8,.037,110);
  const passID={value:0},u={passID,waterY:{value:0}};
  clipCells(scene,group,parts,u);
  for(const id of [0,1,2,0]){
    const mirror=id===1;
    eye.position.set(COLUMN.x,mirror?-.36:1.63,0);
    eye.lookAt(COLUMN.x,1.63,-7);eye.updateMatrixWorld();
    passID.value=id;
    // At a shallow angle the projection on the midplane is inside the
    // shaft for a normal eye. Test a mirror that would also be rejected.
    assert.ok(behindPier(eye.position,geo.boundingBox));
    scene.onBeforeRender(null,scene,eye);
    assert.equal(piece.visible,mirror);
    scene.onAfterRender();
    assert.ok(piece.visible);
  }
});
