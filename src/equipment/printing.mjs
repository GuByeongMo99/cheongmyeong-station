import * as T from 'three';
import {mark} from './workshop.mjs';
import {seeded} from '../scene/kit.mjs';
let cached;
export function silk(){
  if(cached)return cached;
  const atlas=document.createElement('canvas');
  atlas.width=2048;atlas.height=3584;
  const g=atlas.getContext('2d'),random=seeded(5041);
  const ink='#252722',paper='#dcceaa',bone='#f7e8c5',red='#a8371d',cool='#8bc7bc';
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function text(s,x,y,sz,w,c=ink,f='bold',family='"Malgun Gothic",sans-serif'){
    g.font=f+' '+sz+'px '+family;
    g.textBaseline='middle';g.fillStyle=c;g.textAlign='center';g.fillText(s,x,y,w);
  }
  function outline(x,y,w,h,c=ink,d=3){g.lineWidth=d;g.strokeStyle=c;g.strokeRect(x,y,w,h)}
  function side(name,height,fill,paint){
    const i=mark[name]-1;
    g.save();g.setTransform(1,0,0,248/height,4+512*(i%4),4+256*Math.floor(i/4));
    g.beginPath();g.rect(-2,-.02*height,508,height*1.04);g.clip();
    if(fill)rect(-2,-.02*height,509,height*1.05,fill);
    paint(height);g.restore();
  }
  const plain=(name,h,s,c=bone,bg=null,font='bold')=>side(name,h,bg,()=>text(s,252,h*.526,h*.852,482,c,font));
  function tape(name,txt,h){
    side(name,h,null,()=>{
      g.fillStyle=paper;g.beginPath();g.moveTo(4,0);
      for(let i=0;i<=20;i++)g.lineTo(i*25.2,random()*3);
      for(let i=0;i<=20;i++)g.lineTo(486+random()*18,i*h/20);
      for(let i=20;i>=0;i--)g.lineTo(i*25,h-3*random());
      for(let i=20;i>=0;i--)g.lineTo(random()*17,i*h/20);
      g.closePath();g.fill();
      for(let i=0;i<78;i++)rect(0,random()*h,504,.483,'#64411e12');
      g.save();g.translate(22,4);g.transform(1,-.021,-.137,1,0,0);
      text(txt,240,h*.541,h*.79,416,'#293337','700','"Malgun Gothic",sans-serif');
      g.restore();
    });
  }
  side('broadcast',256,'#182f2f',()=>{
    rect(0,2,504,60,'#c29958');rect(0,175,504,48,'#c29958');
    rect(0,64,504,4,paper);rect(0,168,504,4,paper);
    for(let i=0;i<=84;i++){
      const x=62+4.914*i,w=i%7?1.546:2.948,h=i%7?(i%2?9:15):21;
      rect(x,61-h,w,h,ink);rect(x,73,w,h,paper);rect(x,139,w,h*.85,bone);rect(x,176,w,h,ink);
    }
    text('FM',31,28,25,47);text('MW',30,105,20,44,paper);text('SW',30,197,20,44,ink);
    ['88','90','92','94','96','98','100','102','104','106','108'].forEach((n,i)=>text(n,67+i*40.5,21,21,39,ink,'bold','Arial'));
    [53,60,70,80,100,120,140,160].forEach((n,i)=>text(n,76+i*55,112,24,49,bone,'bold','Arial'));
    ['6','7','8','9','10','11','12','14','16'].forEach((n,i)=>text(n,72+i*49,209,18,42,ink,'700','Arial'));
    text('S W   /   M W   /   F M        •        P O R T A B L E     7 2',248,239,14,461,paper);
  });
  side('carrier',100,'#c0ae80',()=>{
    text('海 松     H A E S O N G',250,46,52,449,ink);
    rect(21,84,456,3,'#78442b');
  });
  side('tuner',108,null,()=>{
    text('음 량',96,16,30,119,paper);text('선 국',388,16,30,119,paper);
    for(const [x,w] of [[102,77],[390,91]])for(let i=0;i<11;i++){
      const a=(i-5)*.221;
      const y=51+(1-Math.cos(a))*79;
      rect(x+Math.sin(a)*w,y,4,i%2?7:14,paper);
    }
  });
  side('band',50,null,()=>['정지','SW 1','','MW','FM'].forEach((a,i)=>text(a,51+i*100,25,25,82,i?ink:bone)));
  plain('keySW',182,'SW 2','#625438');
  tape('service','첫 배   10 : 15',85);
  side('serial',163,'#212421',()=>{
    outline(7,6,490,150,paper,3);text('해송전기    /    수신기   72 형',249,35,34,442,paper);
    rect(13,63,478,2,paper);text('DC   9V        •        6 × 1.5 V       /       AM   FM   SW',249,87,23,430,paper);
    text('SERIAL    7704   1826      |      청명나루   02',251,129,24,437,paper);
  });
  side('log',270,paper,()=>{
    text('통신 장비 점검표',240,39,46,408,ink);outline(16,77,470,172);
    for(let j=1;j<4;j++)rect(18,76+j*42,469,2,ink);
    rect(152,77,2,169,ink);rect(385,77,2,169,ink);
    ['04. 27','05. 03','06. 11','07. 17'].forEach((s,i)=>text(s,79,100+i*42,23,120));
    ['감도 이상 없음','도선 수리','건전지 교환','오전 방송'].forEach((s,i)=>text(s,265,100+i*42,23,202));
    g.strokeStyle=red;g.lineWidth=5;g.beginPath();g.arc(435,175,35,0,2*Math.PI);g.stroke();
    text('필',435,175,34,49,red);
  });
  side('volts',596,'#d9cda9',()=>{
    outline(10,9,484,576,ink,6);
    rect(20,19,466,106,'#a33c20');
    text('예 비 품 함',252,70,66,431,'#fae8bd');
    text('4107',253,208,139,406,ink,'900','Arial');
    text('비 상  퓨 즈',252,321,69,430,ink);
    rect(40,379,424,7,ink);
    text('30 A   /   125 V',250,439,57,425,ink,'bold','Arial');
    text('회로 차단 후 교체',249,529,41,429,red);
  });
  side('fuselink',435,null,()=>{
    text('30 A',252,88,117,418,ink);text('125 V',252,205,78,375,ink);
    rect(41,261,422,13,red);text('CM  4107',252,344,71,399,ink);
  });
  plain('batteryTag',124,'↓     예비용     ↓',paper);
  plain('oldAlert',156,'비상 퓨즈',ink);
  plain('oldPlate',77,'4107   ◆   예비품',ink);
  plain('oldLink',116,'01   02   03',ink);
  side('tool',185,null,()=>{
    text('청명   04',252,91,133,472,paper);
    for(let i=0;i<47;i++){
      g.clearRect(random()*507,random()*185,1+random()*4,1+random()*4);
    }
    for(let j=0;j<9;j++)g.clearRect(44+j*55,0,2.3,185);
    rect(29,174,445,3,paper);
  });
  side('blackout',209,'#d2d4c2',()=>{
    outline(9,10,486,189,'#293b33',9);text('청명  04',256,107,121,422,'#1f342f');
  });
  plain('stamp',90,'철 도 시 설 반    •    공 구',paper);
  side('inspection',203,paper,()=>{
    outline(6,6,492,191,ink,3);text('비 품 관 리 표',251,45,58,403,ink);
    rect(6,85,492,3,ink);rect(6,139,492,3,ink);
    text('관리 부서       청명역   /   시설반',251,113,31,448,ink);
    text('품목 번호                    CM    04',251,168,31,449,ink);
  });
  fresh();
  function fresh(){
    tape('hand','여 울',145);
    plain('tag',169,'여  울',ink);
    plain('selector',145,'수 신 중',ink);
    side('receive',212,'#99a990',()=>{
      const dark='#22332c',tint='#586552';
      text('FM',39,30,31,59,dark);text('수신',133,31,29,74,dark);
      text('CH  04',255,32,30,124,dark);outline(386,17,83,26,dark,4);
      for(let i=0;i<3;i++)rect(392+i*18,22,14,16,dark);
      rect(469,23,9,14,dark);rect(14,53,472,3,tint);
      g.save();g.transform(1,0,-.092,1,0,0);
      function digit(x,num){
        for(let i=0;i<7;i++){
          const lit=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','afgbcd'][num].includes('abcdefg'[i]);
          const [a,b,v]=[[9,67,0],[61,75,1],[61,137,1],[9,185,0],[2,137,1],[2,75,1],[9,126,0]][i];
          const c=lit?dark:'#909f89';
          rect(x+a,b,v?12:55,v?47:11,c);
        }
      }
      [1,0,1,5].forEach((v,i)=>digit(36+i*85+(i===3?20:0),v));
      rect(287,181,14,15,dark);g.restore();
      text('MHz',434,174,32,101,dark,'bold','Arial');
      for(let i=0;i<6;i++)rect(388+i*16,125-i*9,10,10+i*9,i<4?dark:tint);
    });
    side('battery',241,'#222627',()=>{
      outline(6,6,491,229,paper,2);
      text('청명역  |  방재 통신',251,47,46,406,paper);
      rect(23,81,459,3,paper);
      text('DC  9.6 V        1200 mAh        Ni-Cd',251,113,28,462,paper);
      text('비상 수신기     /     CM–14   07',251,159,31,424,paper);
      text('지정된 충전기만 사용하십시오',251,200,23,437,paper);
    });
    plain('morse',62,'S Q L        •        V O L');
    plain('car',66,'CM–14      /      수신 전용',ink);
    plain('boat',61,'강변   /   수신 전용');plain('key',70,'1         2         3         4');
    plain('goods',97,'04     구 호 물 자');plain('call',76,'강 변     1 0 1 . 5');
  }
  for(const [key,main,num,sub] of [['ration','비 상 식 량','04','배급용   /   12인분'],['tools','구 호 물 자','07','제 1 구호소  /  청명역']]){
    side(key,245,'#d5c9ad',()=>{
      outline(12,12,480,221,ink,4);rect(19,19,466,40,'#293931');
      text('청 명 역      •      비 상  물 품',250,40,24,389,bone);
      text(main,220,119,69,351,ink);
      rect(26,180,451,3,ink);text(sub,204,207,25,353,ink);
      text(num,434,203,39,56,red,'900','Arial');
      g.strokeStyle='#9b4125';g.lineWidth=4;g.beginPath();g.arc(442,142,28,0,Math.PI*2);g.stroke();
      text('인',441,142,28,50,red);
    });
  }
  side('warning',126,null,()=>{
    text('물기 주의   /   취급 주의',252,31,45,471,ink);
    text('D R Y      S T O R A G E',252,94,31,475,ink);
  });
  side('parcelCode',194,'#d4c6a9',()=>{
    text('청명나루     /     물자반',250,36,36,462,ink);
    for(let i=12;i<489;i+=4+random()*6)rect(i,71,random()*4+1,64,ink);
    text('CM   415   7   1029   1127',253,163,31,426,ink);
  });
  side('up',320,null,()=>{
    for(const x of [124,358]){
      rect(x-24,69,48,162,ink);
      g.fillStyle=ink;g.beginPath();g.moveTo(x-83,95);g.lineTo(x,12);g.lineTo(x+83,95);g.fill();
    }
    rect(13,247,471,23,ink);
  });
  side('receipt',289,'#cabea5',()=>{
    outline(9,8,485,269,ink,4);
    text('처음 출항    /    10 : 15',243,53,41,421,red);
    rect(22,90,457,3,ink);rect(22,199,457,2,ink);
    text('청 명 역   →   솔 섬',255,147,51,439,ink);
    text('A – 04    •    승선 대기',253,238,27,409,ink);
  });
  tape('writ','새벽 도착분',108);tape('scrap','분실물',153);
  tape('water','식 수',156);
  plain('thermos',89,'스테인리스     1.0 L');
  side('oldRation',209,'#d2c8a9',()=>{
    outline(9,10,486,189,'#293b33',9);text('비상 식량',256,107,121,428,'#2b352d');
  });
  side('channel',122,'#29342c',()=>{
    rect(0,65,504,57,'#cec19a');rect(0,59,504,4,paper);
    for(let j=0;j<=66;j++){
      const x=20.2+j*7.02,major=j%10===8,wide=major?3:1.467;
      rect(x,major?29:40,wide,major?29:18,paper);
      rect(x,65,wide,major?19:9,ink);
      if(major)text(String(98+(j+2)/10),x,13,21,48,bone);
    }
    text('비 상   교 신      |      C M – 0 1          /          F M    M H z',252,103,16,480,ink);
  });
  plain('shortwave',36,'강   변      방   재      통   신            •           청   명    1 호',paper);
  plain('vol',42,'전 원               음 량                  감 도',bone);
  plain('signal',68,'교 신 소    01',paper);
  side('bat',240,'#e0d4b4',()=>{
    rect(5,6,494,63,'#352e23');text('비 상  전 원     /     C M',250,36,33,444,paper);
    text('12 V    80 Ah',251,128,69,456,ink,'900','Arial');
    rect(15,181,474,3,red);text('충    전    식           •           청 명 역',253,211,23,426,red);
  });
  side('checklist',623,'#d1c4a8',()=>{
    text('주 파 수    /    1번 출구',249,71,39,443,ink);
    outline(22,132,460,441,ink,4);
    for(let j=0;j<6;j++){
      if(j)rect(25,132+73*j,454,3,ink);
      text(['평일','점검','주의','비상','답신','예비'][j],98,171+73*j,31,116,ink);
      text(['98.2','99.7','100.3','101.5','101.5','104.8'][j]+'  MHz',319,171+73*j,33,235,ink);
    }
    rect(175,136,3,432,ink);outline(32,358,444,127,red,6);
  });
  plain('desk',73,'비   상   교   신   소',paper);
  side('oldBag',264,'#c6b786',()=>{
    text('청명역   /   구호소',247,56,46,450,ink);
    rect(33,102,425,7,ink);text('개 인  휴 대 품',249,148,35,439,ink);
    text('4 1 0 7   ·   B 1 7',247,211,27,401,red);
  });
  plain('bags',190,'구 호 물 자',ink,'#d6c7aa');
  cached=new T.CanvasTexture(atlas);cached.flipY=false;
  cached.anisotropy=4;cached.needsUpdate=true;
  return cached;
}
