import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sha} from './release-files.mjs';
import {indexVertices,stationSections} from '../../src/engine/sections.mjs';
import {solidDepth} from '../../src/engine/occlusion.mjs';

// Inspect the same embedded payloads the player decodes. Do not use an
// HTML parser that copies all base64 strings into a second DOM.
function assets(bytes){
 const token='<script type="application/octet-stream" id="asset-';
 let off=0;
 const out=new Map();
 while((off=bytes.indexOf(token,off))>=0){
  const id=off+token.length,head=bytes.indexOf('">',id);
  const end=bytes.indexOf('</script>',head);
  assert.ok(head>id&&head<id+128&&end>head);
  const key=bytes.toString('ascii',id,head);
  assert.ok(!out.has(key));
  out.set(key,bytes.subarray(head+2,end));
  off=end+9;
 }
 return out;
}
export function inspectScene(before,after){
 const a=assets(before),b=assets(after);
 assert.deepEqual([...a.keys()],[...b.keys()]);
 for(const [name,block] of a)assert.ok(b.get(name).equals(block),name+' payload changed');
 for(const key of ['mesh','light','volume'])assert.ok(b.has(key));
 const source=gunzipSync(Buffer.from(b.get('mesh').toString('ascii'),'base64'));
 const {stride,vertices,materials}=JSON.parse(readFileSync('assets/bake.json'));
 assert.equal(vertices*stride*4,source.length);
 const defs=Object.fromEntries(materials.map((s,i)=>[s.toUpperCase(),i]));
 const g=new T.BufferGeometry();
 const buffer=new T.InterleavedBuffer(new Float32Array(source.buffer,source.byteOffset,vertices*stride),stride);
 g.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
 g.setAttribute('surfaceID',new T.InterleavedBufferAttribute(buffer,1,19));
 const compressed=indexVertices(g);
 const remap=compressed.indices;
 const bits=new Uint32Array(source.buffer,source.byteOffset,vertices*stride);
 const result=compressed.attributes.position.data.array,newBits=new Uint32Array(result.buffer,result.byteOffset,result.length);
 // Recreate the unindexed data and audit every word of every vertex, including seams.
 for(let i=0;i<vertices;i++)for(let j=0;j<stride;j++){
  if(bits[i*stride+j]!==newBits[remap[i]*stride+j])throw Error('vertex attribute changed at '+i+' lane '+j);
 }
 const solid=new T.MeshBasicMaterial(),liquid=solid.clone();
 const old=stationSections(g,defs.FLOOD,solid,liquid),now=stationSections(g,defs.FLOOD,solid,liquid,compressed);
 const prev=old.children[0].geometry.index.array,next=now.children[0].geometry.index.array;
 assert.equal(prev.length,next.length);
 for(let i=0;i<prev.length;i++)if(remap[prev[i]]!==next[i])throw Error('index order changed');
 const occluders=solidDepth(g,defs,{passID:{value:0},waterY:{value:0}});
 const depth=occluders.geometry.getAttribute('position').array;
 return {blocks:b.size,mesh:sha(source),vertices,stride,unique:result.length/stride,
  triangles:prev.length/3,verifiedWords:bits.length,
  bytesBefore:source.length+prev.byteLength,bytesAfter:result.byteLength+next.byteLength+depth.byteLength,
  depthTriangles:depth.length/9,depthBytes:depth.byteLength};
}
