import * as T from 'three';
import {imprints} from '../scene/terminal.mjs';
import {seeded} from '../scene/kit.mjs';

let catalog;
export function tickets(){
  if(catalog)return catalog;
  const c=document.createElement('canvas');c.width=2048;c.height=1320;
  const g=c.getContext('2d'),r=seeded(5531);
  const ink='#243831',jade='#154a49',tan='#e8d4a9',rust='#9f3e26',paper='#ebdeba';
  const fill=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)};
  function begin(key,t){
    const [x,y,a,b]=imprints[key],w=a-x,h=b-y;g.save();
    g.translate(x,y);g.beginPath();g.rect(-2,-2,w+4,h+4);g.clip();fill(-2,-2,w+4,h+4,t);
    g.textBaseline='middle';
    return [w,h];
  }
  const done=()=>g.restore();
  function word(t,x,y,px,color=ink,align='left',weight=700,w=1900){
    g.fillStyle=color;g.textAlign=align;g.font=weight+' '+px+'px "Malgun Gothic",system-ui,sans-serif';
    g.fillText(t,x,y,w);
  }
  function circle(x,y,q,t){g.beginPath();g.fillStyle=t;g.arc(x,y,q,0,Math.PI*2);g.fill()}
  begin('times',paper);
  fill(0,0,774,143,jade);word('강나루 운항 시간표',45,77,68,tan);
  word('GANGNARU    /    FERRY   07',47,192,32,jade);
  fill(46,227,680,7,ink);
  for(const [i,[v,d,p]] of [['10 : 15','청명역','첫 배'],['12 : 00','솔섬나루','직항'],['14 : 30','청명역','솔섬 경유'],['17 : 20','청명역','막 배']].entries()){
    const y=306+128*i;
    word(v,46,y,57,i?ink:rust);word(d,297,y,48,ink);word(p,717,y,36,rust,'right');
    fill(46,y+63,674,3,ink);
  }
  word('증수 시 운항을 중지합니다.',44,814,40,ink);done();
  begin('route',paper);
  fill(0,0,1265,116,jade);word('강나루  여객선',62,60,58,tan);
  word('RIVER   /   LINE    07',1207,62,33,tan,'right');
  g.beginPath();g.moveTo(-144,301);
  g.bezierCurveTo(224,205,752,481,1371,194);g.strokeStyle='#83b3aa';g.lineWidth=113;g.stroke();
  fill(143,300,973,14,jade);
  for(const [i,[a,b]] of [['강나루','GANGNARU'],['솔섬나루','SOLSEOM'],['청명역','CHEONGMYEONG']].entries()){
    const x=150+478*i;
    circle(x,306,32,i?jade:rust);circle(x,306,19,paper);
    word(a,x,202,51,i?jade:rust,'center');word(b,x,389,26,ink,'center');
  }
  word('← 매표소     TICKETS',51,489,35,jade);
  word('강나루 수운 조합',1200,489,33,jade,'right'); done();
  begin('notice',tan);
  fill(21,21,521,302,rust);fill(29,29,505,286,tan);
  word('임시 대피소',277,102,61,rust,'center');
  word('방송국 방향으로 이동하세요',278,192,34,ink,'center');
  word('→     200 m',275,263,40,rust,'center');done();
  begin('rations','#c6b786');
  word('청명역   /   구호소',247,56,46,ink,'center');
  fill(33,102,425,7,ink);word('개 인  휴 대 품',249,148,35,ink,'center');
  word('4 1 0 7   ·   B 1 7',247,211,27,rust,'center');done();
  begin('letter','#e4d9b9');
  fill(1,0,229,259,rust);word('안전',115,125,65,tan,'center');
  word('승선 전 구명조끼를 착용하세요',267,91,46,ink,'left',700,701);
  word('강나루 선착장  /  여객선 07',271,176,32,ink);
  done();
  begin('tickets',paper);
  fill(0,0,698,70,jade);word('승  선  권',26,37,41,tan);word('07  /  FIRST',650,37,26,tan,'right');
  word('강나루   →   청명역',36,133,51,jade);word('10:15',37,237,93,rust);
  word('해 솔 호',476,234,36,jade,'right');
  word('Nº  000712   /   01',34,313,22,jade);
  for(let j=0;j<17;j++)fill(516,76+j*16,3,8,jade);
  g.save();g.translate(603,204);g.rotate(-.14);circle(0,0,72,rust);circle(0,0,66,paper);
  word('첫 배',0,0,41,rust,'center');g.restore();done();
  for(const [i,k] of ['one','two','three'].entries()){
    const [w,h]=begin(k,jade);
    g.strokeStyle=paper;g.lineWidth=4;g.strokeRect(9,9,w-18,h-18);
    word('0'+(i+1),w*.5,h*.471,100,tan,'center');word('강나루',w*.5,h*.811,24,tan,'center');done();
  }
  for(const [k,msg] of [['line','경  고        침수된 경사로     /     출입 금지'],['danger','통  행  금  지      /      선착장 복구 중']]){
    const [w,h]=begin(k,'#d69f37');
    for(let j=-1;j<3;j++)for(const x of [0,w-96]){
      g.save();g.translate(x,j*84);g.rotate(-.7);fill(-55,-5,167,26,ink);g.restore();
    }
    fill(93,4,w-186,h-8,'#d9ab51');
    word(msg,w/2,h/2,56,ink,'center',800,w-217);done();
  }
  for(let i=0;i<2901;i++){
    const x=r()*c.width,y=r()*c.height;
    fill(x,y,r()*7,.61+2*r(),r()<.51?'#57392e59':'#fff8dc46');
  }
  const tex=new T.CanvasTexture(c);tex.flipY=false;tex.anisotropy=4;
  return catalog=tex;
}
