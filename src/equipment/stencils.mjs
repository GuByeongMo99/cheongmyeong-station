import * as T from 'three';
import {seeded} from '../scene/kit.mjs';

// Ink is laid on the real cap of the workpiece. The first two rows are
// reserved for long enamel signs. Small stamped labels use quarter width.
import {transitInk} from './transit-ink.mjs';
let texture,indoor;
export function stencils(transit=false){
  if(transit?indoor:texture)return transit?indoor:texture;
  const atlas=document.createElement('canvas');
  atlas.width=2048;atlas.height=2048;
  const c=atlas.getContext('2d'),r=seeded(214573);
  const black='#191f1d',red='#902918',wheat='#f3e5bc',blue='#183d3c',brass='#c3a05c';
  const rect=(x,y,w,h,fill=black)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
  const line=(x,y,w,h,fill=black,t=3)=>{c.strokeStyle=fill;c.lineWidth=t;c.strokeRect(x,y,w,h)};
  function text(s,x,y,h,col=black,width=400,bold=800,font='"Malgun Gothic",sans-serif'){
    c.font=bold+' '+h+'px '+font;c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=col;c.fillText(s,x,y,width);
  }
  function stamp(id,h,bg,draw){
    const big=id<=104,n=id-(big?101:105);
    const w=big?1008:496;
    c.save();c.setTransform(1,0,0,240/h,8+n%(big?2:4)*(w+16),8+(big?0:512)+256*Math.floor(n/(big?2:4)));
    c.beginPath();c.rect(-5,-h*.022,w+10,1.044*h);c.clip();
    if(bg)rect(-5,-h*.022,w+10,h*1.044,bg);
    draw(w);
    if(bg)for(let j=0;j<(big?840:245);j++){
      const x=r()*w,z=r()*h;
      const color=r()>.5?'#230a003b':'#fff3d62e';
      rect(x,z,.21+6*r()**2,.23+r()*2.2,color);
    }
    c.restore();
  }
  function danger(x,y,w,h){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    for(let j=-3;j<=4;j++){
      c.save();c.translate(0,j*h*.392);c.rotate(-.82);
      rect(-131,-19,331,h*.14);c.restore();
    }
    c.restore();
  }
  if(transit){
    transitInk({c,stamp,text,rect,line,danger,black,red,wheat,blue,brass});
    indoor=new T.CanvasTexture(atlas);indoor.flipY=false;indoor.anisotropy=4;
    return indoor;
  }
  stamp(101,166,'#e7b23e',()=>{
    danger(-4,-5,81,176);danger(931,-5,81,176);
    line(5,6,998,154,black,4);
    rect(103,24,151,119,black);
    text('경 고',178,78,55,'#f1b431',121,900);
    text('W A R N I N G',178,122,13,wheat,132,750,'Arial');
    text('침수된 경사로',438,71,55,black,324,900);
    rect(624,39,3,70,black);
    text('출입 금지',786,70,61,red,244,900);
    rect(279,114,624,2,black);
    text('강나루 선착장    /    안전관리실',427,133,16,black,286);
    text('F L O O D E D   R A M P     •     K E E P   O U T',766,133,12,black,263,700,'Arial');
  });
  stamp(102,307,blue,()=>{
    line(13,12,982,282,wheat,5);line(26,25,956,253,wheat,2);
    text('강나루   /   옥외 조명',504,76,64,wheat,848);
    rect(60,134,892,3,wheat);text('CM    220 V     ·     L – 07',504,206,72,wheat,852);
  });
  stamp(103,281,'#ddceaa',()=>{
    line(16,14,976,253);rect(29,26,950,79,blue);
    text('청 명 강    /    선 박 용    윤 활 유',504,63,46,wheat,860);
    text('마린 오일   32',361,183,85,black,601);
    rect(690,132,3,103);text('200 L',832,177,66,red,241);
    text('CM – 06  /  ISO VG 32',832,235,16,black,211);
  });
  stamp(104,218,blue,()=>{
    line(15,17,978,184,brass,5);
    text('강 나 루    승 선 권',504,88,77,wheat,868);
    text('G A N G N A R U       /       T I C K E T S',504,164,22,brass,803);
  });
  stamp(105,94,'#e9b53f',()=>{
    danger(-1,-4,41,102);danger(456,-4,41,102);line(4,4,488,86);
    text('통행 금지',132,49,35,red,149,900);
    rect(220,24,2,47);text('선착장 복구 중',339,49,30,black,201,900);
  });
  stamp(106,123,wheat,()=>{
    line(7,7,482,109,blue,5);
    text('강 나 루   /   07',248,63,53,blue,382);
  });
  stamp(116,123,wheat,()=>{
    line(7,7,482,109,blue,5);
    text('해 솔 호   /   07',248,63,53,blue,382);
  });
  stamp(107,93,blue,()=>{
    line(5,5,486,83,brass,2);line(10,10,476,73,brass,1);
    text('강나루    매표소',248,36,35,wheat,398);
    text('G A N G N A R U     /     T I C K E T S',248,68,13,wheat,373,600,'Arial');
  });
  for(const [i,txt] of ['청 명 역','솔 섬 나 루','강 나 루'].entries()){
    stamp(108+i,170,wheat,()=>{
      line(8,8,480,154,blue,4);text(txt,246,89,85,blue,388);
    });
  }
  stamp(111,367,wheat,()=>{
    rect(0,0,496,84,red);text('강나루   수운조합',248,44,48,wheat,406);
    text('운 항 일 지',248,168,68,black,403);
    rect(34,232,428,6,blue);text('07  /  청명역',248,287,48,black,362);
  });
  stamp(112,122,wheat,()=>{
    line(6,6,484,110,red);
    text('폐 쇄   /   안 전 점 검',248,40,34,red,445);
    rect(20,67,456,2,red);text('관리 번호     CM – 02    /    0712',248,88,20,black,421);
  });
  stamp(113,154,blue,()=>{
    line(7,7,482,140,wheat,4);
    text('직 원 전 용',248,64,59,wheat,347);
    text('S T A F F       O N L Y',248,116,21,wheat,321);
  });
  stamp(114,298,'#f6c342',()=>{
    line(5,5,486,288,black,8);
    c.beginPath();c.moveTo(248,21);c.lineTo(137,180);c.lineTo(359,180);c.closePath();
    c.strokeStyle=black;c.lineWidth=11;c.stroke();
    c.beginPath();for(const [x,y] of [[235,73],[270,73],[241,115],[271,106],[217,161],[237,123],[213,131]])c.lineTo(x,y);
    c.fillStyle=black;c.fill();
    text('감전 위험',248,234,64,black,314);
  });
  stamp(115,379,'#ab3021',()=>{
    line(9,9,478,361,wheat,9);
    text('소 화 기',248,107,91,wheat,397);
    text('FIRE   EXTINGUISHER',248,188,31,wheat,364);
    rect(224,221,48,95,wheat);
    c.beginPath();c.moveTo(164,275);c.lineTo(332,275);c.lineTo(248,349);c.closePath();c.fillStyle=wheat;c.fill();
  });
  texture=new T.CanvasTexture(atlas);texture.flipY=false;texture.anisotropy=4;
  return texture;
}
