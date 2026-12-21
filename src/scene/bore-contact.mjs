import {triangleAttribute} from '../engine/mesh-stream.mjs';
import * as T from 'three';
import {seeded} from './kit.mjs';
import {local} from './bore-plan.mjs';
import {SUN} from './daylight.mjs';

// Rasterize the upper surface of loose fill into three adjacent 8 m tiles.
// A two-channel height keeps submillimetre precision through linear filtering.
// B is local horizon occlusion, A is visibility along the physical sun vector.
// No baked RGB values, camera coordinates or projected scenery enter this map.
export function ballastContact(maps,batch,size,field){
  const width=size,height=3*size,k=size/8,n=size*height;
  const terrain=new Float32Array(n).fill(-1.36);
  const grade=new Uint8Array(n);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  function raster(){
    if(Math.min(a.z,b.z,c.z)>-46.5||Math.max(a.z,b.z,c.z)<-70.5||Math.max(a.y,b.y,c.y)>.99)return;
    const x0=(a.x+2.91)*k-.5,s0=(-a.z-46.5)*k-.5;
    const bx=(b.x-a.x)*k,bs=(a.z-b.z)*k,cx=(c.x-a.x)*k,cs=(a.z-c.z)*k;
    const by=b.y-a.y,cy=c.y-a.y;
    const det=bx*cs-bs*cx;
    if(det<.00001)return;
    const x1=Math.max(0,Math.ceil(x0+Math.min(0,bx,cx))),x2=Math.min(width-1,Math.floor(x0+Math.max(0,bx,cx)));
    const s1=Math.max(0,Math.ceil(s0+Math.min(0,bs,cs))),s2=Math.min(height-1,Math.floor(s0+Math.max(0,bs,cs)));
    if(x2<x1||s2<s1)return;
    const nx=k*(bs*cy-cs*by),nz=k*(bx*cy-cx*by);
    const slope=255*det/Math.sqrt(nx*nx+det*det+nz*nz);
    for(let s=s1;s<=s2;s++)for(let x=x1;x<=x2;x++){
      const i=s*width+x,U=(x-x0)*cs-(s-s0)*cx,V=(s-s0)*bx-(x-x0)*bs;
      if(U<-.000001||V<-.000001||U+V>det+.000001)continue;
      const h=a.y+(U*by+V*cy)/det;
      if(h>terrain[i]){terrain[i]=h;grade[i]=slope}
    }
  }
  const {geometry:g,meta}=maps;
  const P=triangleAttribute(g,'position'),ID=triangleAttribute(g,'surfaceID');
  const considered=new Set(['boreBed','boreScar','boreMud','boreRib','trackBed','rail','sleeper','borePlate']);
  for(let i=0;i<P.count;i+=3){
    if(!considered.has(meta.materials[ID.getX(i)]))continue;
    a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);
    raster();
  }
  // Broken aggregate and moss collect where a face can physically support
  // them. These instances in turn participate in the contact field below.
  const candidates=[],r=seeded(764112);
  for(let i=Math.floor(12.2*k)*width;i<Math.ceil(19.1*k)*width;i++){
    if(terrain[i]<-1.176||terrain[i]>.86||grade[i]<117)continue;
    const x=(i%size+.5)/k-2.91,s=(Math.floor(i/size)+.5)/k+46.5;
    const [d,u]=local(x,s);
    if(d>60.42&&d<65.13&&u<-.28&&u> -2.284)candidates.push(i);
  }
  for(let j=0;j<(size>300?3027:1544)&&candidates.length;j++){
    const i=candidates[Math.floor(candidates.length*r())];
    const x=(i%size+.5)/k-2.91,s=(Math.floor(i/size)+.5)/k+46.5;
    const moss=Math.cos(x*23.01+s*9.72)+.79*Math.sin(s*21.63-x*15.14)+r()*.72>1.219;
    const chip=j%6===3;
    const w=.009+.059*r()**2,h=w*(moss?.23:chip?.32:.51);
    const color=moss?[.057,.074,.018]:j%3?[.171,.141,.108]:[.283,.255,.213];
    const light=.53+.84*r();
    batch.item(moss?'MOSS':j%2?'GRIT':'GRAVEL',x,terrain[i]+h*.184,s,w,h,w*(.48+.84*r()),
      color.map(x=>x*light),.43*(r()-.5),r()*6.28,.711*(r()-.5));
  }
  batch.visit(['PAD','BALLAST','GRIT','GRAVEL','MOSS'],(name,m,geo)=>{
    if(m.elements[14]>-46.32)return;
    const pos=geo.getAttribute('position'),ids=geo.index?.array;
    for(let j=0;j<(ids?.length||pos.count);j+=3){
      a.fromBufferAttribute(pos,ids?ids[j]:j).applyMatrix4(m);
      b.fromBufferAttribute(pos,ids?ids[j+1]:j+1).applyMatrix4(m);
      c.fromBufferAttribute(pos,ids?ids[j+2]:j+2).applyMatrix4(m);raster();
    }
  });
  const steps=[.019,.039,.073,.137,.214],taps=[];
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    for(const d of steps)taps.push(Math.round(Math.cos(a)*d*k)+Math.round(Math.sin(a)*d*k)*width);
  }
  const len=Math.hypot(SUN[0],SUN[2]),inclination=SUN[1]/len;
  const direct=steps.map(d=>Math.round(SUN[0]/len*d*k)-Math.round(SUN[2]/len*d*k)*width);
  for(let i=0;i<n;i++){
    const h=terrain[i],o=4*i;
    const encoded=Math.min(65535,Math.round((h+1.36)*26112));
    field[o]=encoded>>8;field[o+1]=encoded&255;
    if(h< -1.339||i%width<14||i%width>width-15||i<width*14||i>=n-width*14)continue;
    let hidden=0,block=0;
    for(let j=0;j<8;j++){
      let max=0;
      for(let t=0;t<5;t++){
        const d=steps[t],dy=terrain[i+taps[5*j+t]]-h-.006;
        if(dy>0)max=Math.max(max,dy/Math.sqrt(dy*dy+d*d)*(1.-1.66*d));
      }
      hidden+=max;
    }
    for(let t=0;t<5;t++)block=Math.max(block,terrain[i+direct[t]]-h-steps[t]*inclination);
    field[o+2]=Math.round(255*Math.max(.127,1.-.163*hidden));
    field[o+3]=Math.round(255*Math.max(.09,1.-block*24.52));
  }
}
