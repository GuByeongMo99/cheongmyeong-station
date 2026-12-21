import * as T from 'three';

// Inclusive domains for the platform, rails, tunnel and tunnel mirror.
// If the actual lens (including flashlight and reflections) falls outside,
// use the unmodified index list. Visibility is a property of a whole box,
// independent of the current screen, its orientation, and frame rate.
export const domains=[
  [-7.6,5.31,-.67,2.43,-9.8,11.09],
  [-7.6,5.31,-.67,2.43,-23.2,-9.8],
  [-7.6,5.31,-.67,2.43,-37.6,-23.2],
  [-7.6,5.31,-.67,2.43,-47.56,-37.6],
  [-.49,5.31,-.87,1.67,-56.1,-47.56],
  [-4.21,5.31,-.87,1.67,-71.61,-56.1],
  [-7.73,5.51,-3.34,-.19,-23.3,11.1],
  [-4.38,5.46,-4.9,-.76,-71.89,-41.1],
  [-16.18,-7.38,1.35,7.976,-15.68,-10.35]
];
export function stationDomain({x,y,z}){
  for(let i=0;i<domains.length;i++){
    const [x0,x1,y0,y1,z0,z1]=domains[i];
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1&&z>=z0&&z<=z1)return i;
  }
  return -1;
}
const rows=new WeakMap();
export function visibleFaces(geometry,zone){
  return rows.get(geometry)?.[zone]||geometry;
}
// The maximum signed distance from an axis-aligned box to a triangle
// plane is at the support corner in the normal direction. Reject only
// triangles with a negative maximum plus 13 cm numerical margin. No
// reordering of surviving triangles, shared attributes or new draw calls.
export function faceSelection(g){
  const src=g.index.array,start=g.drawRange.start;
  const length=Math.min(g.drawRange.count,src.length-start);
  if(length<4200||rows.has(g))return 0;
  const p=g.attributes.position;
  const keep=new Uint16Array(length/3),totals=new Uint32Array(domains.length);
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone();
  for(let i=0;i<length;i+=3){
    a.fromBufferAttribute(p,src[start+i]);
    b.fromBufferAttribute(p,src[start+i+1]).sub(a);
    c.fromBufferAttribute(p,src[start+i+2]).sub(a);
    n.crossVectors(b,c);
    const {x,y,z}=n;
    const key=n.dot(a)-.13*(Math.abs(x)+Math.abs(y)+Math.abs(z));
    const ix=x>0?1:0,iy=y>0?3:2,iz=z>0?5:4;
    let mask=0;
    for(let j=0;j<domains.length;j++){
      const v=domains[j];
      if(x*v[ix]+y*v[iy]+z*v[iz]<key)continue;
      totals[j]+=3;
      mask|=1<<j;
    }
    keep[i/3]=mask;
  }
  let bytes=0;
  const choices=Array.from(totals,(size,j)=>{
    if(size>.838*length)return g;
    const index=new src.constructor(size),bit=1<<j;
    let k=0;
    for(let i=0;i<keep.length;i++){
      if((keep[i]&bit)===0)continue;
      const off=start+i*3;
      index[k++]=src[off];index[k++]=src[off+1];index[k++]=src[off+2];
    }
    const strip=new T.BufferGeometry();
    strip.name=g.name;strip.attributes={...g.attributes};strip.setIndex(new T.BufferAttribute(index,1));
    strip.boundingBox=g.boundingBox;strip.boundingSphere=g.boundingSphere;
    bytes+=index.byteLength;
    return strip;
  });
  rows.set(g,choices);
  return bytes;
}
