import * as T from 'three';

// Leave positions at their authored precision. A half-millimetre clearance
// matters on a latch. Pigment and normal data can be much smaller and stay
// shared across all four index sets, even when the camera changes lens.
export function eliminateFlat(index,pos){
  let write=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
    const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
    if(y*w===z*v&&z*u===x*w&&x*v===y*u)continue;
    index[write++]=index[i];index[write++]=index[i+1];index[write++]=index[i+2];
  }
  return write===index.length?index:index.slice(0,write);
}
export function packLevels(row){
  const attrs=row[0].attributes,position=attrs.position.array;
  if(attrs.stamp.isFloat16BufferAttribute){
    for(let k=1;k<row.length;k++){
      const g=row[k],data=eliminateFlat(g.index.array,position);
      if(data!==g.index.array)g.setIndex(new T.BufferAttribute(data,1));
    }
    return row;
  }
  // Map directly into the final GPU storage. TypedArray.from(iterable, fn)
  // creates an iterator, temporary boxed numbers and then another copy in
  // the Three.js constructors on this path. Keep half values as raw bits.
  const half=a=>{
    const s=a.array;
    const out=new T.Float16BufferAttribute(s.length,a.itemSize);
    const d=out.array;
    for(let i=0;i<s.length;i++)d[i]=T.DataUtils.toHalfFloat(s[i]);
    return out;
  };
  const source=attrs.normal.array;
  const normal=new T.Int16BufferAttribute(source.length,3,true);
  for(let i=0;i<source.length;i++)normal.array[i]=Math.round(source[i]*32767);
  const shared={normal,alloy:half(attrs.alloy),stamp:half(attrs.stamp),uv:half(attrs.uv)};
  for(const g of row){
    Object.assign(g.attributes,shared);
    const data=eliminateFlat(g.index.array,position);
    if(data!==g.index.array)g.setIndex(new T.BufferAttribute(data,1));
  }
  return row;
}
