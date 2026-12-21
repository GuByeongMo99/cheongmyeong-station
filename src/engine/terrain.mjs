import * as T from 'three';
import {makeGround} from '../scene/ground.mjs';
import {flock} from '../scene/instances.mjs';
import {scatter} from '../scene/scatter.mjs';
import {growth} from '../scene/growth.mjs';
import {boreDebris} from '../scene/bore-debris.mjs';
import {scree,contactTexture} from '../scene/scree.mjs';

export function groundScene(maps,small){
  const ground=makeGround(small),items=flock();
  scatter(items,ground,small);
  growth(items,ground,small);
  boreDebris(items,small);
  const breachMap=scree(maps,items,small);
  return {ground,items,breachMap};
}

// The station itself stays on the main thread. Only position, face type
// and draw order matter to the fracture and ballast contact projections.
export function sampleSurface({geometry,meta}){
  const {position:p,surfaceID:type}=geometry.attributes;
  const samples=new Float32Array(4*p.count);
  for(let i=0,k=0;i<p.count;i++){
    samples[k++]=p.getX(i);samples[k++]=p.getY(i);samples[k++]=p.getZ(i);
    samples[k++]=type.getX(i);
  }
  return {samples,indices:geometry.index.array.slice(),materials:meta.materials};
}
export function terrainData({samples,indices,materials},buffers){
  const geometry=new T.BufferGeometry(),v=new T.InterleavedBuffer(samples,4);
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(v,3,0));
  geometry.setAttribute('surfaceID',new T.InterleavedBufferAttribute(v,1,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  const {ground,items,breachMap}=groundScene({geometry,meta:{materials}},false);
  const {field,w,h}=ground,{width,data}=breachMap.image;
  buffers.add(field.buffer);buffers.add(data.buffer);
  return {field,w,h,width,data,clusters:items.collect(buffers)};
}
export function terrainScene({field,w,h,width,data,clusters}){
  return {ground:{field,w,h},items:flock(clusters),breachMap:contactTexture(data,width)};
}
