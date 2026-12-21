import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {drive,torchAt,partAt,parts} from '../src/engine/course.mjs';
import {distribution} from '../src/engine/frame-stats.mjs';
import {raster} from '../src/engine/display.mjs';
import {compactSections} from '../src/engine/secondary.mjs';
import {stationIcon} from '../tools/windows/icon.mjs';
import {Walker,validFooting} from '../src/engine/navigation.mjs';
import {kit} from '../src/scene/kit.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {overhang} from '../src/scene/overhang.mjs';

test('a slow frame is weighted by its actual duration, with the slowest one percent averaged in ms',()=>{
  const d=distribution([...Array(198).fill(5),10,90]);
  assert.equal(d.frames,200);
  assert.equal(d.seconds,1.09);
  assert.equal(d.fps,183.49);
  assert.equal(d.p99,5);
  assert.equal(d.low,20);
  assert.equal(d.over50,1);
  assert.equal(d.over100,0);
  assert.equal(distribution([]),null);
  assert.throws(()=>distribution([1,NaN]));
});
test('actual pixels follow the selected setting, including 175% Windows desktop scaling',()=>{
  assert.deepEqual(raster(1920,1080,1),[1920,1080]);
  assert.deepEqual(raster(3840,2160,1),[2087,1174]);
  assert.deepEqual(raster(2194,1234,1.75,false,'native'),[3840,2160]);
  assert.deepEqual(raster(2560,1440,1,false,'native'),[2560,1440]);
  assert.deepEqual(raster(3840,2160,1,false,'eco'),[960,540]);
  assert.deepEqual(raster(3840,2160,1,false,'native'),[3840,2160]);
  const [x,y]=raster(412,844,3,true);assert.ok(x*y<1027000);
  assert.deepEqual(raster(0,0,1),[1,1]);
});
test('the 64 s benchmark returns through both stairs, through the water and around the cab without crossing a wall',()=>{
  const k=kit();structure(k);railway(k);fittings(k);overhang(k);
  for(const hz of [15,30,60,144]){
    const w=new Walker(k.blocks);
    let worst=0,top=0,far=0,water=0,steps=0,lamp=0;
    const seen=new Set();
    for(let i=1;i<=hz*64;i++){
      const t=i/hz;
      const e=drive(w,t,1/hz,(x,y,z)=>{steps++;if(y< -1.21&&z< -56&&z> -64)water++});
      if(i%hz===0)assert.ok(validFooting(w.x,w.z,w.floor,w.blocks));
      worst=Math.max(worst,e);top=Math.max(top,w.floor);far=Math.max(far,-w.z);
      seen.add(parts[partAt(t)]);
      if(torchAt(t))lamp++;
    }
    assert.ok(worst<.32&&Math.hypot(w.x,w.z)<.05);
    assert.ok(far>68.2&&top===4.42);
    assert.ok(steps>135&&water>10);
    assert.equal(lamp,hz*8);
    assert.deepEqual([...seen],parts);
  }
});
test('secondary geometry preserves grouping, full indices and the primary view when quality changes back',()=>{
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(Array(27).fill(0),3));
  geo.setAttribute('surfaceID',new T.Float32BufferAttribute([1,1,1,3,3,3,2,2,2],1));
  geo.setIndex([0,1,2,3,4,5,6,7,8]);geo.setDrawRange(3,6);geo.computeBoundingBox();geo.computeBoundingSphere();
  const main=new T.MeshBasicMaterial(),aux=new T.MeshBasicMaterial(),mesh=new T.Mesh(geo,main);
  const apply=compactSections([mesh],{LEAF:3},aux);
  apply(true);
  assert.equal(mesh.material,aux);
  assert.deepEqual([...mesh.geometry.index.array],[6,7,8]);
  assert.equal(mesh.geometry.attributes.position,geo.attributes.position);
  apply(false,{position:new T.Vector3(33,0,0),zoom:1});assert.equal(mesh.geometry.index.count,3);
  apply(false,{position:new T.Vector3(33,0,0),zoom:4});assert.equal(mesh.geometry,geo);
  apply(true);apply(false);
  assert.equal(mesh.material,main);assert.equal(geo.index.count,9);
  assert.deepEqual(geo.drawRange,{start:3,count:6});
});
test('the application icon contains valid 32-bit sizes for task bar, Explorer and high DPI displays',()=>{
  const b=stationIcon(),n=b.readUInt16LE(4);
  assert.equal(b.readUInt16LE(2),1);assert.ok(n>=6);
  let end=6+16*n;
  for(let i=0;i<n;i++){
    const at=6+16*i,w=b[at]||256;
    assert.equal(b.readUInt32LE(at+12),end);
    assert.equal(b.readUInt32LE(end+4),w);assert.equal(b.readUInt32LE(end+8),w*2);
    assert.equal(b.readUInt16LE(end+14),32);
    end+=b.readUInt32LE(at+8);
  }
  assert.equal(end,b.length);
});
