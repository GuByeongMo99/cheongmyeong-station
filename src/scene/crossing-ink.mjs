import * as T from 'three';
import {LETTERING} from './crossing-kit.mjs';

// The atlas contains ink coverage only. Paint, missing enamel, shadows and
// highlights are determined on each real metal/glass surface in the shader.
export function crossingInk(){
  const canvas=document.createElement('canvas');
  const w=canvas.width=2048,h=canvas.height=1024;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.fillStyle=c.strokeStyle='white';c.lineCap='round';c.lineJoin='round';
  c.textAlign='center';c.textBaseline='middle';
  for(const [art,[x0,y0,x1,y1]] of Object.entries(LETTERING)){
    const dx=x1-x0,dy=y1-y0;
    c.save();c.translate(x0,y0);c.beginPath();c.rect(0,0,dx,dy);c.clip();
    const text=(s,x,y,size,limit=dx-24,weight=700)=>{
      c.font=weight+' '+size+'px "Malgun Gothic",Arial,sans-serif';c.fillText(s,x,y,limit);
    };
    const rule=(x,y,w,h)=>c.fillRect(x,y,w,h);
    const border=(width,pad)=>{
      c.lineWidth=width;c.beginPath();c.roundRect(pad,pad,dx-pad*2,dy-pad*2,2*pad);c.stroke();
    };
    function arrow(x,y,r=0){
      c.save();c.translate(x,y);c.rotate(r);c.beginPath();
      for(const [i,[a,b]] of [[0,-112],[75,-21],[24,-21],[24,112],[-24,112],[-24,-21],[-75,-21]].entries())
        if(i)c.lineTo(a,b);else c.moveTo(a,b);
      c.closePath();c.fill();c.restore();
    }
    if(art==='river'){
      border(9,14);text('솔섬나루',399,119,101,383);text('Solseom',399,248,74,377,600);
      rule(635,48,6,dy-96);
      text('강 북',870,119,109,324);text('Gangbuk',870,252,65,313,600);
      arrow(1136,181);arrow(121,182);
    }else if(art==='riverBack'){
      border(9,14);text('청명역',463,124,131,464);text('Cheongmyeong',458,249,58,461,600);
      arrow(143,177,-.681);
    }else if(art==='route'){
      text('712',128,82,131,234,900);rule(256,22,6,dy-44);
      text('청명역  ·  솔섬나루',519,82,64,483);
    }else if(art==='side'){
      text('청명역   —   솔섬나루',dx*.5,dy*.5,82);
    }else if(art==='unit'){
      text('712',dx*.5,dy*.5,158,dx-19,900);
    }else if(art==='bus'){
      text('청명 71',dx*.5,dy*.245,54);text('5821',dx*.5,dy*.695,87);
    }else if(art==='ferry'){
      text('솔 섬   3 호',dx*.5,dy*.5,196,dx-38,900);
    }else if(art==='bridge'){
      text('솔  섬  대  교',dx*.5,dy*.5,139,dx-79);
    }else if(art==='id'){
      text('P4',dx*.5,dy*.5,134);
    }else if(art==='address'){
      text('P5',dx*.5,dy*.5,134);
    }else if(art==='freight'){
      text('청 명 운 수',dx*.5,49,78,458,900);rule(61,96,dx-122,4);
    }else if(art==='wheelhouse'){
      text('조 타 실',dx*.5,dy*.48,84,296,900);
    }else if(art==='locker'){
      text('구 명 조 끼',dx*.5,dy*.466,82,414,900);
    }else if(art==='step'){
      text('비상구',dx*.5,dy*.5,41,116,900);
    }else if(art.startsWith('reg')){
      const index=Number(art.slice(3));
      const plates=['86바 4730','27라 1820','71가 0316','84사 2031','08소 6142',
        '66루 2418','52고 1731','61저 5632','85자 8902','34주 6028',
        '15노 9437','97사 2740','02오 9985','92자 6026','19하 3561',
        '50로 4251','04소 8915','84아 0937','62구 7392','07나 1623'];
      text(plates[index],dx*.5,dy*.5,dy*.81,dx-11,900);
    }else if(art==='warning'){
      text('진 입 금 지',dx*.5,dy*.5,92);
    }
    c.restore();
  }
  const rgba=c.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4+3];
  canvas.width=canvas.height=1;
  const tex=new T.DataTexture(mask,w,h,T.RedFormat);
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}
