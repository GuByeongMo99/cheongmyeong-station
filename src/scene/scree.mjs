import {triangleAttribute} from '../engine/mesh-stream.mjs';
import * as T from 'three';
import {seeded} from './kit.mjs';
import {roadbedContact} from './roadbed-contact.mjs';
import {ballastContact} from './bore-contact.mjs';
import {roofWear} from './roof-wear.mjs';
import {fracture} from './fracture.mjs';

// Reconstruct the actual top of the broken concrete from the same triangles
// that the baker saw. Grid axes are world x [-8,-2] and station s [6,12].
// R is a separate near-wall attenuation field in (s,y), G the top elevation,
// B local horizon visibility, A contact with the instanced stone fragments.
// Layer 1 holds distances to the three broken edges and local grain contact.
export function scree(maps,batch,small){
  const {geometry:g,meta}=maps;
  const size=small?288:576,k=size/6;
  const n=size*size;
  const data=new Uint8Array(n*28).fill(255);
  const height=new Float32Array(n),tiled=new Uint8Array(n),grade=new Float32Array(n);
  const point=triangleAttribute(g,'position'),label=triangleAttribute(g,'surfaceID');
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<point.count;i+=3){
    const type=meta.materials[label.getX(i)];
    if(type!=='rubble'&&type!=='aggregate'&&type!=='tileShard')continue;
    a.fromBufferAttribute(point,i);b.fromBufferAttribute(point,i+1);c.fromBufferAttribute(point,i+2);
    if(Math.max(a.y,b.y,c.y)>1.65||Math.min(a.y,b.y,c.y)<-.13)continue;
    const j0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)+8)*k));
    const j1=Math.min(size,Math.ceil((Math.max(a.x,b.x,c.x)+8)*k));
    const l0=Math.max(0,Math.floor((-Math.max(a.z,b.z,c.z)-6)*k));
    const l1=Math.min(size,Math.ceil((-Math.min(a.z,b.z,c.z)-6)*k));
    b.sub(a);c.sub(a);
    const normal=v.crossVectors(b,c);
    if(normal.y<1e-8)continue;
    const inverse=1/normal.y;
    const up=normal.normalize().y;
    for(let l=l0;l<l1;l++){
      const z=-(l+.5)/k-6-a.z;
      for(let j=j0;j<j1;j++){
        const x=(j+.5)/k-8-a.x;
        const u=(c.x*z-c.z*x)*inverse,w=(b.z*x-b.x*z)*inverse;
        if(u<0||w<0||u+w>1)continue;
        const h=a.y+b.y*u+c.y*w,t=l*size+j;
        if(h<=height[t])continue;
        height[t]=h;tiled[t]=type==='tileShard'?1:0;
        grade[t]=up;
      }
    }
  }
  const dirs=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
  const shells=dirs.map(([x,y])=>[.026,.061,.144,.257,.452].map(d=>[Math.round(k*x*d)+size*Math.round(k*y*d),d]));
  for(let i=0;i<n;i++){
    const h=height[i];
    data[4*i+1]=Math.round(255*Math.min(1,h/1.65));
    if(h<=.001)continue;
    let hidden=0;
    for(const taps of shells){
      let up=0;
      for(const [offset,r] of taps){
        const delta=height[i+offset]-h-.012;
        if(delta>0)up=Math.max(up,delta/Math.sqrt(r*r+delta*delta)*(.99-.53*r));
      }
      hidden+=up;
    }
    data[4*i+2]=Math.round(255*Math.max(.13,1-hidden*.176));
  }
  function attenuate(ch,x,y,rx,ry,weight){
    const x0=Math.max(0,Math.floor(x-rx)),x1=Math.min(size,Math.ceil(x+rx));
    const y0=Math.max(0,Math.floor(y-ry)),y1=Math.min(size,Math.ceil(y+ry));
    for(let row=y0;row<y1;row++)for(let j=x0;j<x1;j++){
      const rr=((j+.5-x)/rx)**2+((row+.5-y)/ry)**2;
      if(rr>=1)continue;
      const off=4*(row*size+j)+ch;
      data[off]=Math.max(15,Math.round(data[off]*(1-weight*(1-rr)*(1-rr))));
    }
  }
  // Chips prefer voids and flat ledges. Their height and short contact
  // imprint come from the same sample. Keep the glazed pieces mostly clear.
  const rand=seeded(829671),r=(lo=0,hi=1)=>lo+(hi-lo)*rand();
  const candidates=[];
  for(let i=0;i<n;i++)if(height[i]>.014&&grade[i]>.457&&i%size>k*1.59&&(i/size)<k*4.57)candidates.push(i);
  const points=small?1619:3174;
  for(let j=0;j<points&&candidates.length;j++){
    const i=candidates[Math.floor(r()*candidates.length)];
    const x=(i%size+.5)/k-8,s=(Math.floor(i/size)+.5)/k+6;
    const h=height[i];
    if(tiled[i]&&r()<.91||s<7.16&&x< -5.146)continue;
    const dry=r()<.141;
    const trapped=1-data[4*i+2]/255;
    const width=(.013+.082*r()**2)*(.7+.74*trapped)*(tiled[i]?.54:1);
    const thick=width*r(.23,.71);
    const depth=width*r(.63,1.21);
    const strength=r(.64,1.67);
    const col=dry?[.36,.322,.257]:[.156,.123,.081];
    batch.item(dry?'CHIP':r()<.52?'GRIT':'PLASTER',x,h+thick*.193,s,width,thick,depth,
      col.map(v=>v*strength),r(-.53,.56),r(-3.14,3.14),r(-.51,.31));
    attenuate(3,(x+8)*k,(s-6)*k,k*width*1.18,k*depth*1.23,.78);
  }
  // A diffuse contact falloff estimated from the projected area and actual
  // separation of each leaf from the wall. No RGB illumination is stored.
  const p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();
  batch.visit(['FERN','BLADE','IVY','STALK'],(name,m)=>{
    m.decompose(p,q,sc);
    if(name!=='STALK')p.set(0,.47,0).applyMatrix4(m);
    const distance=Math.abs(p.x+6.35);
    if(distance>.66||p.y>4.61||-p.z>9.2)return;
    const w=sc.x,d=sc.y;
    const fall=distance*.73+.016;
    const rx=fall+.438*w+.233*d,ry=fall+.251*w+.506*d;
    const opacity=Math.min(.78,w*d*.79/(rx*ry));
    attenuate(0,(-p.z-3.55)*k,(p.y+.246)*k,rx*k,ry*k,opacity);
  });
  fracture(maps,batch,size,data.subarray(n*4,n*8));
  roofWear(maps,batch,size,data.subarray(n*8,n*12));
  ballastContact(maps,batch,size,data.subarray(n*12,n*24));
  roadbedContact(batch,size,data.subarray(n*24));
  return contactTexture(data,size);
}
export function contactTexture(data,size){
  const map=new T.DataArrayTexture(data,size,size,7);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
