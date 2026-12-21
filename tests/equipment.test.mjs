import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {models,mark} from '../src/equipment/workshop.mjs';
import {contact,distanceMeshes} from '../tools/equipment-light.mjs';
import {detailHistory,projectedDiameter,screenLevel} from '../src/equipment/screen.mjs';
import {frames} from '../tools/inspection/frames.mjs';

test('shared metre-scale equipment has finite positions, normals, paint and local artwork',()=>{
  const all=Object.keys(models);
  assert.ok(all.length>=10);
  assert.equal(new Set(Object.values(frames).flat().map(r=>r[0])).size,16);
  assert.equal(Object.keys(frames).length,8);
  const known=new Set([0,...Object.values(mark)]);
  for(const [name,make] of Object.entries(models)){
    const g=make(),{position,normal,stamp,alloy,uv}=g.attributes;
    assert.ok(g.name.length&&g.index.count>0&&g.index.count%3===0,name);
    for(const a of [position,normal,stamp,alloy,uv]){
      assert.equal(a.count,position.count);
      assert.ok(a.array.every(Number.isFinite),name);
    }
    const p=new T.Vector3();
    for(const j of new Set(g.index.array)){
      assert.ok(j>=0&&j<position.count,name);
      assert.ok(Math.abs(1-p.fromBufferAttribute(normal,j).lengthSq())<.0001,name);
      assert.ok(known.has(stamp.getY(j))&&stamp.getY(j)<=56,name);
    }
    assert.ok(g.boundingSphere.radius>.09&&g.boundingSphere.radius<.96,name);
    if(!['locker','link','station'].includes(name))assert.ok(Math.abs(g.boundingBox.min.y)<.003,name);
  }
});

test('reduced meshes retain printed faces, outlines, and tips of both aerials',async()=>{
  const lighting={};
  for(const [id,make] of Object.entries(models)){
    const g=make(),ao=contact(g,12,167);
    assert.equal(ao.length,g.attributes.position.count);
    assert.ok(ao.some(n=>n<98)&&ao.some(n=>n>200),id);
    lighting[id]=Buffer.from(ao).toString('base64');
  }
  const distance=await distanceMeshes(models,lighting);
  for(const [id,levels] of Object.entries(distance)){
    const g=models[id](),p=g.attributes.position,stamp=g.attributes.stamp;
    const seen=indices=>new Set(Array.from(indices,v=>stamp.getY(v)));
    const expect=seen(g.index.array);
    let prev=g.index.count;
    assert.equal(levels.length,3);
    for(const [i,{size,bytes,error}] of levels.entries()){
      const raw=Uint8Array.from(Buffer.from(bytes,'base64'));
      const a=size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
      assert.ok(a.length%3===0&&a.length>2&&a.length<prev,id+' '+i);
      assert.ok(error<=[.0051,.0161,.0371][i],id);
      assert.deepEqual(seen(a),expect,id+' ink on tier '+i);
      const box=new T.Box3(),v=new T.Vector3();
      for(const j of a){
        assert.ok(j<p.count);
        box.expandByPoint(v.fromBufferAttribute(p,j));
      }
      assert.ok(box.min.distanceTo(g.boundingBox.min)<.009,id+' min bounds');
      assert.ok(box.max.distanceTo(g.boundingBox.max)<.009,id+' max bounds');
      if(id==='receiver'||id==='harbour'){
        // Catch detached tip rings above a missing antenna tube.
        const from=id==='harbour'?.321:.289,heights=new Set();
        for(const j of a)if(p.getY(j)>from)heights.add(Math.floor(p.getY(j)*1000));
        assert.ok(Math.max(...heights)>=(id==='harbour'?663:514));
        assert.ok(heights.size>=3,id);
      }
      prev=a.length;
    }
  }
});

test('zoom, reflection resolution, and hysteresis select detail by projected size',()=>{
  const c=new T.PerspectiveCamera(50,16/9,.04,4500);
  const center=new T.Vector3(0,0,-11);
  c.updateMatrixWorld(true);
  const diameter=h=>projectedDiameter(c,h,center,.445);
  const pixels=diameter(1080);
  assert.equal(screenLevel(pixels),1);
  assert.equal(screenLevel(diameter(450)),2);
  assert.equal(screenLevel(81,1),1);
  assert.equal(screenLevel(81,2),2);
  assert.equal(screenLevel(27,2),2);
  assert.equal(screenLevel(21,2),3);
  c.zoom=4;c.updateProjectionMatrix();
  assert.ok(Math.abs(diameter(1080)-4*pixels)<1e-6);
  assert.equal(screenLevel(diameter(1080)),0);
});

test('a teleport, zoom or quality cycle discards history only for the lens that changed',()=>{
  const c=new T.PerspectiveCamera(52,16/9,.04,4500),kept=detailHistory();
  assert.ok(!kept(0,c,900));
  assert.ok(!kept(1,c,450));
  c.position.z-=.071;
  assert.ok(kept(0,c,900)&&kept(1,c,450));
  assert.ok(!kept(0,c,540)&&!kept(0,c,900));
  assert.ok(kept(1,c,450));
  c.zoom=4;c.updateProjectionMatrix();
  assert.ok(!kept(1,c,450)&&!kept(0,c,900));
  assert.ok(kept(0,c,900));
  c.position.x+=8;
  assert.ok(!kept(0,c,900));
  assert.ok(!kept(3,c,128)&&!kept(3,c,128));
});
