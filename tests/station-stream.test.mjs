import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {encodeCorners,decodeCorners,splitMesh,joinMesh,triangleAttribute} from '../src/engine/mesh-stream.mjs';
import {stationSections} from '../src/engine/sections.mjs';
import {stationStream} from '../tools/craft/station-stream.mjs';
import {gunzipSync} from 'node:zlib';

test('station stream preserves signed zero, light coordinates and references well outside the post-transform cache',()=>{
  const bits=new Uint32Array([0,0x80000000,0x3f7fffff,0xffff,1,0x12345678,0x7f800000,0xff800000,0x3f7fffff]);
  const src=new Float32Array(bits.buffer);
  assert.deepEqual(new Uint32Array(joinMesh(splitMesh(src,3),3).buffer),bits);
  const n=25089,ids=Uint32Array.from({length:n+3},(_,i)=>i<n?i:[0,1965,n-1][i-n]);
  const bytes=encodeCorners(ids);
  assert.deepEqual(decodeCorners(bytes,ids.length,n),ids);
  assert.throws(()=>decodeCorners(bytes.subarray(0,-1),ids.length,n));
  assert.throws(()=>decodeCorners(bytes,ids.length,n+1));
  assert.throws(()=>decodeCorners(new Uint8Array([1,0,0]),3,2));
  assert.throws(()=>encodeCorners([1,0,1]));
});

test('proxy removal and shared indices preserve complete triangles, material tags and spatial bounds',()=>{
  const solid=new T.MeshBasicMaterial(),liquid=new T.MeshBasicMaterial();
  const a=[-2,1,-9,1],b=[1,1,-10,1],c=[0,2,-9,1],d=[2,2,-9,1];
  const f=new Float32Array([a,b,c,a,d,c,c,b,d,...[a,b,d].map(p=>[...p.slice(0,3),7])].flat());
  const s=stationStream(Buffer.from(f.buffer),4,[[3,6]]);
  assert.equal(s.corners,9);
  assert.equal(s.vertices,7);
  const p=joinMesh(gunzipSync(s.mesh),4),refs=decodeCorners(gunzipSync(s.elements),9,7);
  const g=new T.BufferGeometry(),data=new T.InterleavedBuffer(p,4);
  g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
  g.setAttribute('surfaceID',new T.InterleavedBufferAttribute(data,1,3));
  g.setIndex(new T.BufferAttribute(refs,1));
  assert.equal(triangleAttribute(g,'position').getX(3),0);
  const groups=stationSections(g,7,solid,liquid).children;
  assert.equal(groups.length,2);
  assert.deepEqual(groups[0].geometry.index.array,refs);
  assert.equal(groups[0].geometry.drawRange.count,6);
  assert.equal(groups[0].geometry.boundingBox.max.x,2);
  assert.equal(groups[1].material,liquid);
  assert.equal(groups[1].geometry.drawRange.start,6);
});
