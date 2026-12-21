import * as T from 'three';
import {seeded} from '../scene/kit.mjs';
// A seamless 2.7 m stand of leaves. One channel for each tangent axis,
// reflected light on the blade, and coverage. The same mip chain is used
// on both banks, all the islands and their reflections.
export function leafPattern(){
  const size=512,r=seeded(215713),canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.fillStyle='rgb(128 128 29)';c.fillRect(0,0,size,size);
  function tint(a,b,value){
    c.fillStyle='rgb('+Math.round(128+119*a)+' '+Math.round(128+119*b)+' '+Math.round(value)+')';
  }
  function leaflet(x,y,a,h,w,light){
    const sx=Math.cos(a),sy=Math.sin(a);
    const turn=r()-.48;
    for(const sign of [-1,1]){
      tint(sx*.52+sy*(turn+.28*sign),sy*.52-sx*(turn+.28*sign),light+12*sign);
      let A=x,B=y;
      for(let i=0;i<2;i++){
        c.save();c.setTransform(sx*h,sy*h,-sy*w*sign,sx*w*sign,A,B);
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.17,.81,.51,1.529,1,.113*sign);
        c.lineTo(.288,.054*sign);c.fill();c.restore();
        if(A<w+h)A+=size;else if(A>size-w-h)A-=size;
        else if(B<w+h)B+=size;else if(B>size-w-h)B-=size;
        else break;
      }
    }
  }
  function sprig(x,y,a,h){
    const dx=Math.cos(a)*h,dy=Math.sin(a)*h;
    c.strokeStyle='rgb(100 111 68)';c.lineWidth=1.168;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
    const shade=58+95*r();
    for(let i=1;i<=9;i++){
      const u=.029+i*.1,angle=a+(.471+r()*.741)*(i%2?1:-1);
      const h=10.4+r()*14.745;
      const X=(x+dx*u+size)%size,Y=(y+dy*u+size)%size;
      leaflet(X,Y,angle,h,h*(.168+.148*r()),shade+36*r()+46*u);
    }
  }
  for(let i=0;i<128;i++){
    const a=r()*Math.PI*2,x=r()*size,y=r()*size;
    for(let j=-1;j<=1;j++)sprig(x,y,a+(.693+.48*r())*j,39+39*r());
  }
  const pixels=c.getImageData(0,0,size,size).data;
  for(let i=0;i<pixels.length;i+=4)pixels[i+3]=Math.min(255,Math.max(0,(pixels[i+2]-31)*8.29));
  const data=new T.DataTexture(new Uint8Array(pixels.buffer),size,size,T.RGBAFormat);
  canvas.width=canvas.height=1;
  data.generateMipmaps=true;data.minFilter=T.LinearMipmapLinearFilter;
  data.wrapS=data.wrapT=T.RepeatWrapping;data.magFilter=T.LinearFilter;
  data.name='강변 활엽수';data.needsUpdate=true;
  return data;
}
