import * as T from 'three';

// Plain records with transferable storage. Do not use BufferGeometry.toJSON,
// which converts positions to boxed numbers, triples peak memory, and loses
// per-car Box3 prototypes and half float attribute types.
export function sendGeometry(g,buffers){
  const attributes={};
  if(g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||!g.index)
    throw Error('Expected complete indexed geometry');
  for(const [k,a]of Object.entries(g.attributes)){
    if(a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)throw Error('Unexpected vertex layout');
    const data=a.array;
    attributes[k]=[data,a.itemSize,a.normalized,!!a.isFloat16BufferAttribute];
    buffers.add(data.buffer);
  }
  const index=g.index.array;
  buffers.add(index.buffer);
  return {name:g.name,attributes,index,userData:g.userData,box:g.boundingBox,sphere:g.boundingSphere};
}
export function receiveGeometry({name,attributes,index,userData,box,sphere}){
  const g=new T.BufferGeometry();
  g.name=name;
  for(const [k,[data,width,norm,half]]of Object.entries(attributes)){
    const whole=data.byteOffset===0&&data.byteLength===data.buffer.byteLength;
    const a=half?new T.Float16BufferAttribute(whole?data.buffer:data,width,norm):new T.BufferAttribute(data,width,norm);
    g.setAttribute(k,a);
  }
  g.setIndex(new T.BufferAttribute(index,1));
  if(box)g.boundingBox=new T.Box3().copy(box);
  if(sphere)g.boundingSphere=new T.Sphere().copy(sphere);
  g.userData=userData;
  for(const car of userData.lane??[])car.box=new T.Box3().copy(car.box);
  return g;
}
