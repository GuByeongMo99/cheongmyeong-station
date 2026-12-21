import * as T from 'three';

// For flat-shaded detail the last corner supplies the triangle normal
// (the WebGL 2 provoking vertex). Keep it verbatim, sharing the other two
// corners by position and UV. The triangle order and winding are unchanged.
// Smooth cylinders and hardware retain their original interpolation.
export function facets(source){
  if(!source||source.index)return source;
  const {position:p,normal:n,uv,itemType:id}=source.attributes;
  const corners=new Map(),index=[],key=i=>[p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)].join(',');
  for(let i=2;i<p.count;i+=3){
    for(let j=i-2;j<i;j++)if(n.getX(i)!==n.getX(j)||n.getY(i)!==n.getY(j)||n.getZ(i)!==n.getZ(j))
      throw Error('Smooth facet needs three independent normals');
    corners.set(key(i),i);
  }
  for(let i=0;i<p.count;i++){
    if(i%3===2){index.push(i);continue}
    const k=key(i);
    if(!corners.has(k))corners.set(k,i);
    index.push(corners.get(k));
  }
  const packed=new T.BufferGeometry();
  packed.setAttribute('position',p);packed.setAttribute('uv',uv);packed.setAttribute('normal',n);
  // The sign selects flat interpolation, with no extra attribute binding.
  packed.setAttribute('itemType',new T.BufferAttribute(id.array.map(t=>-t),1));
  packed.setIndex(index);
  return packed;
}
