import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {FOV} from '../src/scene/plan.mjs';
import {QUAY} from '../src/scene/quay-plan.mjs';
import {deck,SHORE} from '../src/scene/crossing-road.mjs';
import {skylineData} from '../src/scene/skyline-city.mjs';
import {basin,basins,facingRows} from '../src/scene/waterfront-faces.mjs';
import {clipSkyline} from '../src/scene/skyline-frustum.mjs';
import {SURF} from '../src/scene/skyline-mesh.mjs';

const large=skylineData(),small=skylineData(true);
const material=new T.MeshBasicMaterial();
const objects=data=>data.geometry.map(g=>new T.Mesh(g,material));
const V=(...args)=>new T.Vector3(...args);

test('districts fit 16-bit batches with finite vertices, outward normals and no collapsed faces',()=>{
  for(const data of [large,small]){
    let triangles=0,bytes=0;
    const a=V(),b=V(),c=V(),normal=V();
    assert.ok(data.geometry.length<=48);
    for(const g of data.geometry){
      const {position:p,orientation:n,cells:s}=g.attributes;
      const ix=g.index.array;
      assert.ok(ix instanceof Uint16Array);
      assert.ok(p.array.every(Number.isFinite));
      assert.equal(ix.length%3,0);
      triangles+=ix.length/3;
      bytes+=ix.byteLength+Object.values(g.attributes).reduce((total,k)=>total+k.array.byteLength,0);
      for(let i=0;i<p.count;i++){
        normal.fromBufferAttribute(n,i);
        assert.ok(Math.abs(normal.lengthSq()-1)<.02);
        assert.ok(s.getW(i)<=3);
        if(!g.name.startsWith('ridge/')&&Math.abs(p.getZ(i))<330)assert.ok(p.getX(i)<=-270);
      }
      for(let i=0;i<ix.length;i+=3){
        a.fromBufferAttribute(p,ix[i]);
        b.fromBufferAttribute(p,ix[i+1]);
        c.fromBufferAttribute(p,ix[i+2]);
        normal.fromBufferAttribute(n,ix[i]);
        const area=b.sub(a).cross(c.sub(a));
        assert.ok(area.lengthSq()>1e-12&&area.dot(normal)>0);
      }
    }
    assert.ok(triangles<=(data===large?300000:180000),triangles+' triangles');
    assert.ok(bytes<=11*1024*1024,bytes+' bytes of geometry');
  }
});

test('bridge asphalt, shoulder, rail and bottom flanges meet the far approach in world space',()=>{
  const seam=[];
  const shore=V(...SHORE);
  for(const g of large.geometry){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=V().fromBufferAttribute(p,i);
      if(a.distanceToSquared(shore)<86)seam.push(a);
    }
  }
  const match=(y,s)=>{
    const [d,h,across]=deck(-SHORE[0],y,s);
    const target=V(-d,h,-across);
    assert.ok(seam.some(a=>a.distanceTo(target)<.00005),target.toArray().join(', '));
  };
  for(const sign of [-1,1]){
    match(0,7.715*sign);
    match(-.48,8.1*sign);
    match(.701,8.1*sign);
    match(.846,.094*sign);
    for(const x of [-4.98,0,4.98])match(-1.9,x+1.29*sign);
  }
});

test('the signal housing is the first hit from the deck corners and the reflected eye',()=>{
  const target=V(...QUAY.beacon);
  for(const data of [large,small]){
    const meshes=objects(data);
    for(const x of [-33,-25])for(const z of [-4,-23])for(const y of [10.47,2*QUAY.tide-10.47]){
      const eye=V(x,y,z),ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target)+.3);
      const hit=ray.intersectObjects(meshes,false)[0];
      assert.ok(hit&&hit.point.distanceTo(target)<.3);
      assert.equal(hit.object.geometry.attributes.finishID.getW(hit.face.a),SURF.SIGNAL);
    }
  }
});

test('both detail levels keep the same windows, destination signs and projected shadows',()=>{
  function landmarks(data){
    const streets=[];
    const kinds=new Set([SURF.GLASS,SURF.MALL,SURF.FLATS,SURF.FACTORY,SURF.ENAMEL,SURF.DECK,SURF.SIGNAL]);
    const names=new Set();
    for(const g of data.geometry){
      const {position:p,finishID:k,cells:s}=g.attributes;
      for(let i=0;i<p.count;i++)if(kinds.has(k.getW(i))){
        streets.push(k.getW(i),p.getX(i),p.getY(i),p.getZ(i),s.getX(i),s.getY(i),s.getZ(i));
        if(k.getW(i)===SURF.ENAMEL&&s.getW(i)===0){
          assert.ok(!names.has(s.getZ(i)),'duplicate sign');
          names.add(s.getZ(i));
        }
      }
    }
    assert.ok(names.has(0)&&names.has(6)&&names.has(11));
    return streets;
  }
  assert.deepEqual(landmarks(small),landmarks(large));
  assert.deepEqual(small.shadow.data,large.shadow.data);
  const {data,width,height}=large.shadow;
  assert.equal(data.length,width*height*2);
  const [x,,z]=QUAY.beacon;
  const sample=(y,channel)=>{
    const u=Math.floor(-z+768-y*.25),v=Math.floor(-x-128-y*.63);
    return data[2*(u+v*width)+channel];
  };
  const roof=sample(0,1);
  assert.ok(roof>=40&&roof<=43);
  assert.equal(sample(roof,0),roof);
  assert.ok(sample(roof,1)<roof-10);
});

test('the watershed surrounds the camera with uninterrupted relief in both detail levels',()=>{
  for(const data of [large,small]){
    const ridges=objects(data).filter(m=>m.geometry.name.startsWith('ridge/'));
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      const ray=new T.Raycaster(V(-31,10.47,-13),V(Math.cos(a),.011,Math.sin(a)).normalize(),0,4500);
      const hit=ray.intersectObjects(ridges,false)[0];
      assert.ok(hit&&hit.distance>850&&hit.distance<4300,'ridge gap at '+i*10+' degrees');
    }
  }
});

test('radial culling preserves every in-frame vertex for wide, narrow and mirrored views',()=>{
  const meshes=objects(large),cull=clipSkyline(meshes);
  const camera=new T.PerspectiveCamera(49.54,16/9,.35,4500);
  const clip=new T.Frustum(),vp=new T.Matrix4(),point=V();
  function check(eye,look,zoom,aspect){
    camera.position.set(...eye);
    camera.lookAt(...look);
    camera.zoom=zoom;camera.aspect=aspect;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    cull(camera);
    for(const {geometry:g,visible} of meshes){
      if(visible||!clip.intersectsBox(g.boundingBox))continue;
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++)if(clip.containsPoint(point.fromBufferAttribute(p,i))){
        assert.fail('missing vertex '+i+' in '+g.name);
      }
    }
    return meshes.filter(m=>m.visible).length;
  }
  const eye=[-31,10.47,-13];
  const wide=check(eye,[-420,49,-13],1,16/9);
  const zoomed=check(eye,QUAY.beacon,4,16/9);
  assert.ok(wide<=22&&zoomed<wide&&zoomed>=3);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const target=[500*Math.cos(a)-31,i%2?82:24,500*Math.sin(a)-13];
    check(eye,target,i%3?4:1,i%2?9/16:32/9);
    check([-32.42,2*QUAY.tide-10.47,-20.12],target,i%2?1:4,16/9);
  }
});

test('oblique look across the cargo pier sees the mill end wall behind the exposed slabs',()=>{
  const cam=new T.PerspectiveCamera(FOV,16/9,.1,2500);
  cam.zoom=1.174;cam.updateProjectionMatrix();
  cam.position.set(-266.19,4.657,-206.49);
  cam.lookAt(-277.617,6.18,-198.94);cam.updateMatrixWorld();
  const r=new T.Raycaster();
  for(const data of [large,small]){
    const meshes=objects(data);
    for(const [x,y] of [[.253,.319],[.26,.241]]){
      r.setFromCamera({x:2*x-1,y:1-2*y},cam);
      const [hit]=r.intersectObjects(meshes);
      assert.ok(hit&&hit.point.distanceTo(cam.position)<100);
      assert.ok(hit.point.x>-324&&hit.point.x< -322&&hit.face.normal.z<-.9);
    }
  }
});

// An exact back-face optimisation, not a screen area or distance LOD.
// All eight corners of a convex eye volume bound every possible camera
// (including its reflection) in that volume.
test('each discarded city triangle faces away from every corner of the lens basin',()=>{
  const a=V(),b=V(),c=V(),n=V(),q=V();
  assert.equal(basin(V(-35,44,-13)),-1);
  assert.equal(basin(V(-27,-7,-19)),0);
  for(let i=0;i<basins.length;i++){
    const [x,z]=basins[i];assert.equal(basin(V(x,3,z)),i);
  }
  let saved=0,extra=0;
  for(const g of large.geometry){
    const rows=facingRows(g);
    if(!rows)continue;
    const p=g.attributes.position,ref=g.index.array;
    for(let k=0;k<basins.length;k++){
      const [x,z,w,d]=basins[k];
      const current=rows[k];
      if(g===current)continue;
      assert.equal(current.attributes.position,p);
      const index=current.index.array;
      if(!k)saved+=(ref.length-index.length)/3;
      extra+=index.byteLength;
      let j=0;
      for(let i=0;i<ref.length;i+=3){
        if(ref[i]===index[j]&&ref[i+1]===index[j+1]&&ref[i+2]===index[j+2]){j+=3;continue}
        a.fromBufferAttribute(p,ref[i]);b.fromBufferAttribute(p,ref[i+1]);c.fromBufferAttribute(p,ref[i+2]);
        n.crossVectors(b.sub(a),c.sub(a));
        for(let e=0;e<8;e++){
          q.set(x+(e&1?w:-w),e&2?16:-12,z+(e&4?d:-d));
          assert.ok(n.dot(q.sub(a))<0,'exposed face '+g.name);
        }
      }
      assert.equal(j,index.length);
    }
  }
  assert.ok(extra<7*1024*1024);
  assert.ok(saved>63000);
});
