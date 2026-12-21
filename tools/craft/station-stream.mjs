import * as T from 'three';
import {gzipSync,gunzipSync} from 'node:zlib';
import {withoutCasters} from '../../src/engine/casters.mjs';
import {indexVertices} from '../../src/engine/sections.mjs';
import {splitMesh,joinMesh,encodeCorners,decodeCorners} from '../../src/engine/mesh-stream.mjs';

// Use only after checking the immutable light input. The baker still needs
// the original shell as a shadow proxy but none of its vertices are shipped.
export function stationStream(vertex,stride,casters){
  const raw=withoutCasters(new Float32Array(vertex.buffer,vertex.byteOffset,vertex.byteLength/4),stride,casters);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(raw,stride),3,0));
  const {attributes,indices}=indexVertices(g);
  const unique=attributes.position.data.array,vertices=unique.length/stride,corners=indices.length;
  const mesh=gzipSync(splitMesh(unique,stride),{level:6});
  const elements=gzipSync(encodeCorners(indices),{level:6});
  // Validate every corner, including UV charts, before packaging.
  const restored=joinMesh(gunzipSync(mesh),stride),bits=new Uint32Array(restored.buffer);
  const refs=decodeCorners(gunzipSync(elements),corners,vertices);
  const original=new Uint32Array(raw.buffer,raw.byteOffset,raw.length);
  for(let j=0;j<refs.length;j++){
    const start=refs[j]*stride;
    for(let i=0;i<stride;i++)if(bits[start+i]!==original[j*stride+i])throw Error('Lossy mesh packing at corner '+j);
  }
  return {raw,mesh,elements,vertices,corners};
}
