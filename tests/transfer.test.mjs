import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {joinMesh,splitMesh} from '../src/engine/mesh-stream.mjs';
import {sendGeometry,receiveGeometry} from '../src/engine/transfer.mjs';
import {sampleSurface} from '../src/engine/terrain.mjs';
import {assembleInBackground} from '../src/engine/assembly-queue.mjs';
import {flock} from '../src/scene/instances.mjs';

test('cache stripes carry every byte across multiple full rows and a partial tail',()=>{
  const stride=22;
  for(const size of [383,384,385,1227]){
    const bits=Uint32Array.from({length:size*stride},(_,i)=>Math.imul(i+7,0x91face41));
    const bytes=splitMesh(new Float32Array(bits.buffer),stride);
    assert.deepEqual(new Uint32Array(joinMesh(bytes,stride).buffer),bits);
  }
});

test('transferred equipment keeps half-float bit patterns, signed normals and nested vehicle bounds',()=>{
  const g=new T.BufferGeometry();
  g.name='양쪽 승강문';
  g.setAttribute('position',new T.Float32BufferAttribute([1,2,-3,4,0,7,-6,4,2],3));
  g.setAttribute('normal',new T.Int16BufferAttribute([-32767,0,0,0,32767,0,0,0,32767],3,true));
  g.setAttribute('stamp',new T.Float16BufferAttribute([0x8000,0x3f00,0x2111,0x4222,0,0x4000],2));
  const array=new T.Float16BufferAttribute(0,1);
  array.array=new Uint16Array([3,0x3c00,0x4000,0x4400,77]).subarray(1,4);
  array.count=3;
  g.setAttribute('rough',array);
  g.setIndex([0,2,1]);g.computeBoundingBox();g.computeBoundingSphere();
  const box=g.boundingBox.clone(),sphere=g.boundingSphere.clone();
  g.userData={lane:[{box:box.clone()}],structural:true};
  const buffers=new Set();
  const source=sendGeometry(g,buffers);
  const copy=receiveGeometry(structuredClone(source,{transfer:[...buffers]}));
  assert.equal(g.attributes.position.array.byteLength,0);
  assert.equal(copy.name,g.name);
  assert.equal(copy.attributes.normal.getX(0),-1);
  assert.equal(copy.attributes.stamp.getY(2),2);
  assert.deepEqual([...copy.attributes.rough.array],[0x3c00,0x4000,0x4400]);
  assert.ok(Object.is(copy.attributes.stamp.getX(0),-0));
  assert.equal(copy.attributes.rough.getX(2),4);
  assert.deepEqual([...copy.index.array],[0,2,1]);
  assert.ok(copy.boundingBox.equals(box)&&copy.boundingSphere.equals(sphere));
  assert.ok(copy.userData.lane[0].box.equals(box)&&copy.userData.structural);
  copy.addGroup(0,3,0);
  assert.throws(()=>sendGeometry(copy,new Set()),/complete indexed geometry/);
});

test('terrain samples keep shared vertices and original triangle order without detaching the station',()=>{
  const geometry=new T.BufferGeometry();
  const data=new T.InterleavedBuffer(new Float32Array([
    -2,1,-5,99,4,1,0,-11,0,7,-4,3,1,51,9,4,2,9,4,8
  ]),5);
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
  geometry.setAttribute('surfaceID',new T.InterleavedBufferAttribute(data,1,4));
  geometry.setIndex([0,1,2,0,2,3]);
  const msg=sampleSurface({geometry,meta:{materials:['a','b']}});
  const r=structuredClone(msg,{transfer:[msg.samples.buffer,msg.indices.buffer]});
  assert.deepEqual([...r.samples],[-2,1,-5,4,1,0,-11,7,-4,3,1,9,4,2,9,8]);
  assert.deepEqual(r.indices,geometry.index.array);
  assert.equal(geometry.attributes.position.getZ(1),-11);
});

test('terrain instances preserve cell ranges, colours and compact order across a worker round trip',()=>{
  const a=flock(),material=new T.MeshBasicMaterial();
  for(let i=0;i<29;i++)a.item(i%2?'BALLAST':'FERN',i*.24,-1.2+(i%7)*.178,59-i*.33,.07,.056,.084,[.2133,.2871,.229],.17*i,-.3,.02);
  const payload=a.collect(new Set());
  const b=flock(structuredClone(payload));
  const compare=batch=>{
    const {root,tally,instances,triangles}=batch.upload(material,false);
    return {tally,instances,triangles,cells:root.children.map(m=>({
      name:m.name,points:m.instanceMatrix.array,colors:m.instanceColor.array,water:m.userData.aboveWater,
      bounds:m.boundingSphere
    }))};
  };
  assert.deepEqual(compare(a),compare(b));
});

test('mobiles, constrained devices and missing workers use local constructors',()=>{
  const station=Promise.resolve(null);
  class Blocked{constructor(){throw Error('Policy prevented startup')}}
  for(const [small,concurrency,memory,Worker] of [[true,16,8,Blocked],[false,2,8,Blocked],[false,8,4,Blocked],[false,8,8,null]]){
    const platform={Worker,navigator:{hardwareConcurrency:concurrency,deviceMemory:memory}};
    assert.deepEqual(assembleInBackground('self.close()',small,station,platform),{});
  }
});

test('a rejected worker cannot erase successfully restored districts or delay their fallback',async()=>{
  let terminated=0,blocked=0;
  class Fake{
    constructor(url,{name}){
      if(!url.startsWith('blob:'))throw Error('Expected in-memory bundle');
      if(name.endsWith('fittings')){blocked++;throw Error('Simulated policy block')}
    }
    postMessage({tasks}){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute([0,1,1,0,1,0,1,0,0],3));geometry.setIndex([0,1,2]);
      const g=sendGeometry(geometry,new Set());
      if(tasks[0]==='city'){
        this.onerror({preventDefault(){blocked++}});
        this.onmessage({data:{city:{geometry:[g]}}});
      }else this.onmessage({data:{bridge:{geometry:[]},town:{geometry:[g]}}});
    }
    terminate(){terminated++}
  }
  const {kit,world,bed,completed}=assembleInBackground('self.close()',false,Promise.resolve({}),{
    navigator:{hardwareConcurrency:12,deviceMemory:8},Worker:Fake
  });
  const [a,b,c]=await Promise.all([kit,world,bed]);
  assert.deepEqual(a,{});assert.deepEqual(c,{});
  assert.ok(b.town.geometry[0].isBufferGeometry&&b.city===undefined);
  assert.deepEqual(completed,['bridge','town']);
  assert.equal(blocked,2);
  assert.equal(terminated,2);
});
