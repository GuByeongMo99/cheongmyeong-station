// Compact a working copy of the bake stream after validating its hash.
export function withoutCasters(source,stride,ranges=[]){
  if(!ranges.length)return source;
  let start=0,write=0;
  for(const [a,b] of ranges){
    if(!(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a%3===0&&b%3===0&&a>=start&&b>a&&b*stride<=source.length))
      throw Error('Invalid equipment caster range');
    if(write!==start)source.copyWithin(write*stride,start*stride,a*stride);
    write+=a-start;start=b;
  }
  source.copyWithin(write*stride,start*stride);
  return source.subarray(0,source.length-(start-write)*stride);
}
