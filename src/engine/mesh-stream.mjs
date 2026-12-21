// All light-map seams, normals and signed probe addresses must survive bit
// for bit. Keep a separate byte lane for each field. Nearby vertices tend
// to agree in their high bytes even along a smoothly curved profile.
export function splitMesh(array,stride){
  const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
  const out=new Uint8Array(bytes.length),pitch=stride*4;
  let d=0;
  for(let j=0;j<pitch;j++){
    let previous=0;
    for(let i=j;i<bytes.length;i+=pitch){
      out[d++]=bytes[i]-previous;
      previous=bytes[i];
    }
  }
  return out;
}
export function joinMesh(buffer,stride){
  const src=new Uint8Array(buffer),out=new Uint8Array(src.length),pitch=stride*4;
  if(!pitch||out.length%pitch)throw Error('Unexpected vertex block size');
  const size=out.length/pitch,carry=new Uint8Array(pitch);
  // Each compressed lane is contiguous. Decode a short stripe at a time
  // so that normal and colour bytes reuse cache lines opened for XYZ.
  for(let start=0;start<size;start+=384){
    const stop=Math.min(size,start+384);
    for(let j=0;j<pitch;j++){
      let previous=carry[j],d=j*size+start;
      for(let i=start*pitch+j;i<stop*pitch;i+=pitch)out[i]=previous=(previous+src[d++])&255;
      carry[j]=previous;
    }
  }
  return new Float32Array(out.buffer);
}

// First use is the next free index (code zero). Reuse counts backwards from
// the head, so most triangles require three bytes before DEFLATE.
export function encodeCorners(indices){
  const out=new Uint8Array(indices.length*5);
  let next=0,j=0;
  for(let i=0;i<indices.length;i++){
    let v=next-indices[i];
    if(v<0)throw Error('Unordered station vertex');
    if(!v)next++;
    while(v>=128){out[j++]=(v&127)|128;v>>>=7}
    out[j++]=v;
  }
  return out.subarray(0,j);
}
export function decodeCorners(buffer,count,vertices){
  const bytes=new Uint8Array(buffer),indices=new Uint32Array(count);
  let j=0,next=0;
  for(let i=0;i<count;i++){
    let v=0,shift=0,b;
    do{
      if(j>=bytes.length||shift>28)throw Error('Invalid station index block');
      b=bytes[j++];
      if(shift===28&&b>7)throw Error('Station index overflow');
      v|=(b&127)<<shift;shift+=7;
    }while(b>=128);
    if(v>next)throw Error('Invalid station back reference');
    indices[i]=next-v;
    if(!v)next++;
  }
  if(j!==bytes.length||next!==vertices||count%3)throw Error('Mismatched station index block');
  return indices;
}

// CPU consumers (exposed aggregate, solid depth, spatial cells) can still
// visit the original triangle stream without materialising any duplicates.
export function triangleAttribute(geometry,name){
  const a=geometry.getAttribute(name),index=geometry.index?.array;
  if(!index)return a;
  return {count:index.length,getX:i=>a.getX(index[i]),getY:i=>a.getY(index[i]),getZ:i=>a.getZ(index[i])};
}
