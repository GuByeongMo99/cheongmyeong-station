import * as T from 'three';

// Terrain, stems and tower faces are fixed. A back face cannot turn
// towards the viewer unless the eye crosses its plane. For each bank
// keep a triangle if *any* possible viewpoint in the cell can see it.
// Keep a generous margin around the plane for nearly edge-on surfaces.
// Only for FrontSide geometry with no vertex displacements.
export const basins=[
  [-26,-13,16,19],[-77, -20,51,102],[-165,-24,52,106],
  [-251,-84,56,44],[-253,7,58,87]
];
const halfY=14,midY=2;
export function basin({x,y,z}){
  if(Math.abs(y-midY)>halfY)return -1;
  for(let j=0;j<basins.length;j++){
    const [u,v,dx,dz]=basins[j];
    if(Math.abs(x-u)<=dx&&Math.abs(z-v)<=dz)return j;
  }
  return -1;
}

export function facingRows(g){
  if(g.index.count<9000)return null;
  const index=g.index.array,p=g.attributes.position.array;
  const a=new index.constructor(index.length),out=[];
  const n=index.length/3;
  const planes=new Float64Array(4*n);
  for(let i=0,j=0;i<index.length;i+=3,j+=4){
    const v=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const x=p[v],y=p[v+1],z=p[v+2];
    const d=p[b]-x,e=p[b+1]-y,f=p[b+2]-z,h=p[c]-x,m=p[c+1]-y,k=p[c+2]-z;
    const u=e*k-m*f,w=d*m-h*e,r=f*h-k*d;
    planes[j]=u;planes[j+1]=w;
    planes[j+2]=-u*x+(midY-y)*r-z*w+Math.abs(r)*halfY;
    planes[j+3]=.221*(Math.abs(u)+Math.abs(w)+Math.abs(r));
  }
  for(const [x,z,dx,dz] of basins){
    let size=0;
    for(let i=0,j=0;i<index.length;i+=3,j+=4){
      const u=planes[j],w=planes[j+1];
      if(u*x+w*z+Math.abs(u)*dx+Math.abs(w)*dz+planes[j+2]+planes[j+3]<0)continue;
      a[size++]=index[i];a[size++]=index[i+1];a[size++]=index[i+2];
    }
    if(size>.91*index.length){out.push(g);continue}
    const strip=new T.BufferGeometry();
    strip.name=g.name;strip.attributes={...g.attributes};
    strip.setIndex(new T.BufferAttribute(a.slice(0,size),1));
    strip.boundingBox=g.boundingBox;
    strip.boundingSphere=g.boundingSphere;
    out.push(strip);
  }
  return out;
}
