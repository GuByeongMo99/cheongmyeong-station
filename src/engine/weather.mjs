import * as T from 'three';
import {seeded} from '../scene/kit.mjs';
export function weather(){
  const n=512,data=new Uint8Array(n*n*4);
  const r=seeded(90371);
  const fade=v=>v*v*(3-2*v);
  for(const [k,w] of [6,24,96,370].entries()){
    const base=Uint8Array.from({length:w*w},()=>Math.floor(r()*256));
    for(let y=0;y<n;y++){
      const ty=y*w/n,j=Math.floor(ty),fy=fade(ty-j),a=j*w,b=((j+1)%w)*w;
      for(let x=0;x<n;x++){
        const tx=x*w/n,i=Math.floor(tx),fx=fade(tx-i),next=(i+1)%w;
        const A=base[a+i]*(1-fx)+base[a+next]*fx;
        const B=base[b+i]*(1-fx)+base[b+next]*fx;
        data[(y*n+x)*4+k]=Math.round(A*(1-fy)+B*fy);
      }
    }
  }
  const t=new T.DataTexture(data,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  return t;
}
