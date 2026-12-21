import * as T from 'three';
import {art} from '../scene/patrol.mjs';

// Colour and luminous markings are separated. In the cabin lights even the
// printed instruments can be read without a two-dimensional HUD.
export function dials(){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const g=c.getContext('2d',{willReadFrequently:true});
  const paper='#eddcb6',mint='#9cc8b7',red='#d7603f';
  g.textAlign='center';g.textBaseline='middle';
  function circle(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function dial(id,name,letters,range,redAt){
    const [x0,y0,x1]=art[id],size=x1-x0;
    const scale=size/512;
    g.save();g.translate(x0+size/2,y0+size/2);g.scale(scale,scale);
    circle(0,0,255,'#191b1a');circle(0,0,233,'#746544');circle(0,0,230,'#222423');
    const n=range.length-1;
    for(let j=0;j<=n*5;j++){
      const a=-Math.PI*.742+Math.PI*1.484*j/(n*5);
      const bold=j%5===0,rad=bold?177:197;
      const color=j/5>=redAt?red:paper;
      g.strokeStyle=color;g.lineWidth=bold?6:2.8;
      g.beginPath();g.moveTo(Math.sin(a)*rad,-Math.cos(a)*rad);
      g.lineTo(Math.sin(a)*217,-Math.cos(a)*217);g.stroke();
      if(bold){
        g.fillStyle=color;g.font='700 39px Arial';
        g.fillText(String(range[j/5]),Math.sin(a)*147,-Math.cos(a)*147);
      }
    }
    g.fillStyle=mint;g.font='bold 24px Arial';g.fillText(letters,0,-68);
    g.font='bold 31px Malgun Gothic';g.fillText(name,0,96);
    g.fillStyle=paper;g.font='bold 19px Arial';g.fillText('CM    /    07',0,158);
    circle(-79,10,12,'#776c56');circle(79,10,12,'#776c56');
    g.restore();
  }
  dial('rpm','회전수','RPM  × 1000',[0,1,2,3,4,5,6,7,8],7);
  dial('speed','속력','km / h',[0,5,10,15,20,25,30,35,40],7);
  dial('oil','유압','BAR',[0,1,2,3,4,5],5);dial('volts','전압','V',[8,10,12,14,16],4);
  function print(id,caption,fontWeight=700,spacing=0){
    const [x0,y0,x1,y1]=art[id],w=x1-x0,h=y1-y0;
    g.fillStyle='white';g.font=fontWeight+' '+Math.round(h*.85)+'px "Malgun Gothic",sans-serif';
    if(!spacing)g.fillText(caption,x0+w/2,y0+h*.447,w-12);
    else for(let i=0;i<caption.length;i++)g.fillText(caption[i],x0+w*(i+.5)/caption.length,y0+h*.46,w/caption.length);
  }
  print('notice','출항 전 연료와 배수구 확인　·　정원 4명');
  print('license','솔섬　35');print('maker','해 솔 호',800,1);print('unit','07',900,1);
  print('handle','저 속　 ↔　 고 속');print('number','해 솔 호　 07',900);print('sticker','강 나 루　 /　 매 표 소',800);
  const tex=new T.CanvasTexture(c);tex.flipY=false;tex.anisotropy=4;
  return tex;
}
