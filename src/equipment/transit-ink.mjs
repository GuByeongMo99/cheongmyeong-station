// Painted legends on solid caps. Decals that do not change the silhouette
// are composed before mipmapping, including the old pencil inspection mark.
export function transitInk({c,stamp,text,rect,line,danger,black,red,wheat,blue,brass}){
  const white='#ece9d7',paper='#c9bc92',pencil='#4a4640',green='#254131';
  const edge=(h,col=black)=>line(8,8,480,h-16,col,6);
  const path=(points,col=black,w=5,fill=false)=>{
    c.beginPath();for(const [x,y]of points)c.lineTo(x,y);
    if(fill){c.fillStyle=col;c.fill()}else{c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  };
  stamp(103,206,'#e4d5ae',()=>{
    line(6,6,996,194,red,6);
    rect(19,18,170,170,red);
    text('주 의',104,102,74,wheat,146);
    text('출입문에 기대지 마시오',584,74,68,black,728);
    text('DO NOT LEAN AGAINST DOORS',584,150,37,red,680,720,'Arial');
  });
  stamp(104,328,'#164942',()=>{
    line(12,12,984,304,white,6);
    text('승 무 원 실',504,119,118,white,722);
    text('CREW ONLY    •    4107',504,241,57,white,740,720,'Arial');
  });
  stamp(102,356,'#d4cfbc',()=>{
    rect(0,0,1008,235,'#ab301f');
    text('통 행  금 지',504,115,153,wheat,803);
    text('전원 차단   •   B-17',504,292,68,black,765);
    line(6,6,996,344,pencil,5);
  });
  stamp(101,156,'#da9d36',()=>{
    for(let x=-124;x<1100;x+=112)
      path([[x,-2],[x+51,-2],[x+117,158],[x+66,158]],black,1,true);
    line(5,5,998,146,pencil,4);
  });
  for(const [i,col] of [blue,red].entries())stamp(125+i,713,i?'#dfcea9':'#e7dabb',()=>{
    const row=(s,y,size=24,bold=590)=>text(s,248,y,size,pencil,378,bold);
    const ruled='#697064';
    text('청 명 역     임 시   구 호 소',249,45,19,col,316);
    text(i?'근 무  일 지':'인 계  대 장',248,92,49,col,288);
    line(31,142,434,505,ruled,3);
    for(let j=1;j<=11;j++)rect(31,142+42*j,434,1.7,ruled);
    if(!i){
      for(const x of [108,307,369])rect(x,142,1.9,504,ruled);
      for(const [x,t]of [[70,'시각'],[208,'품 목'],[338,'수량'],[421,'비고']])text(t,x,164,23,blue,62);
      const entries=[['8:05','다시마 통조림','24','창 고'],['8:20','생수 (병)','38','배 급'],
        ['8:50','손전등','3','운전실'],['9:20','구명 조끼','12','부 두'],['9:55','담요','12','부 두'],['10:10','건전지','6','송신소']];
      entries.forEach((a,j)=>a.forEach((t,k)=>text(t,[69,209,338,417][k],206+j*42+sinus(k+j),22,pencil,[61,164,49,78][k],560)));
      c.save();c.translate(397,553);c.rotate(-.121);
      c.beginPath();c.arc(0,0,37,0,Math.PI*2);c.lineWidth=3;c.strokeStyle=red;c.stroke();
      text('인계',0,0,23,red,57);c.restore();
    }else{
      text('제 1 승강장    /    임 시 근 무',248,164,19,col,350);
      ['10시 15분, 승강장 시계가 멎었다.','마지막 배에 아이들을 태웠다.',
        '여울이가 끝까지 뒤를 돌아봤다.','','비상 전원이 나갔다.','4107호 운전실 오른쪽','예비 퓨즈 하나 남음.',
        'B-17 회로 두 개를 다 잇고','1번 출구 강변 송신기로 갈 것.'].forEach((s,j)=>row(s,205+j*42+sinus(j),23));
      path([[126,430],[362,428],[367,432]],red,3);
    }
    text((i?'—   4 1   —':'—   4 0   —'),248,678,17,pencil,138);
  });
  function sinus(j){return 2.69*Math.sin(j*5.11)}
  stamp(127,292,'#d4b57d',()=>{
    line(15,14,466,264,'#775330',3);
    text('끝에서 한 자리 앞에.',248,74,39,pencil,408,510);
    text('그리고 늘 하던 대로 두 번.',248,145,34,pencil,407,510);
    text('여 울',376,225,31,pencil,90,500);
  });
  stamp(128,166,'#e1d8ba',()=>{
    edge(166);text('호  출',248,82,113,blue,368);
  });
  stamp(105,646,'#e4ae3e',()=>{
    edge(646);line(18,18,460,610,black,2);
    path([[248,51],[53,408],[442,408],[248,51]],black,19);
    path([[246,139],[291,139],[234,233],[309,211],[207,363],[222,277],[181,302]],black,1,true);
    text('고  압',248,497,126,black,333);
    text('D A N G E R  /  H I G H   V O L T A G E',248,590,24,black,385,700,'Arial');
  });
  stamp(106,163,white,()=>{
    edge(163);text('B – 17',248,74,112,black,427,800,'Arial');
    text('비  상    배  전  함',248,137,20,blue,370);
  });
  stamp(107,493,paper,()=>{
    edge(493,pencil);text('청명역    비상 회로 결선도',248,47,31,pencil,398);
    line(28,82,439,291,pencil,2);
    rect(68,117,352,6,pencil);rect(69,325,351,5,pencil);
    for(const [i,x]of [109,248,387].entries()){
      rect(x-2,117,4,208,pencil);
      for(const z of [120,328]){
        c.beginPath();c.arc(x,z,8,0,2*Math.PI);c.fillStyle=paper;c.fill();
        c.lineWidth=4;c.strokeStyle=pencil;c.stroke();
      }
      line(x-19,171,38,83,pencil,5);
      text('F'+(i+1),x+36,142,19,pencil,50);
      text('30 A',x+32,279,16,pencil,52);
    }
    text('전원 차단 후 점검    |    전기실',248,417,28,pencil,401);
    text('CM – 0712     ·     변전  2 계',241,462,18,pencil,381);
    c.save();c.translate(387,231);c.rotate(.17);
    c.beginPath();c.ellipse(0,0,51,99,0,0,2*Math.PI);
    c.strokeStyle=red;c.lineWidth=4;c.stroke();c.restore();
  });
  for(const [i,label]of ['F1    조 명','F2    배 수','F3    비 상'].entries())stamp(108+i,116,i===2?'#ddac47':white,()=>{
    edge(116);text(label,248,58,72,black,415);
  });
  stamp(111,129,white,()=>{
    text('30 A    ｜    125 V',248,48,60,black,451);
    text('CM     •     소형 배선 차단기',248,101,29,black,385);
  });
  stamp(112,168,'#931e14',()=>{
    edge(168,white);text('소 화 전',248,83,107,white,379);
  });
  stamp(113,197,blue,()=>{
    edge(197,white);text('유입    →',248,71,73,white,394);
    text('소화용수    65 A',248,151,38,white,403);
  });
  stamp(114,496,'#e4ddc4',()=>{
    c.strokeStyle=pencil;c.lineWidth=2.4;c.beginPath();c.arc(248,248,227,0,2*Math.PI);c.stroke();
    for(let j=0;j<60;j++){
      c.save();c.translate(248,248);c.rotate(Math.PI*j/30);
      if(j%5!==0)rect(-1.7,-222,3.4,12,black);c.restore();
    }
    for(let n=1;n<=12;n++){
      const t=n*Math.PI/6;
      text(String(n),248+151*Math.sin(t),249-151*Math.cos(t),51,black,67,700,'Arial');
    }
    text('청  명  역',248,326,18,blue,124);
    text('C H E O N G M Y E O N G',248,348,8,pencil,146);
    path([[388,57],[365,84],[366,121],[339,145],[332,189]],'#49382e74',1.6);
    path([[368,95],[341,92],[335,111]],'#49382e63',1.36);
  });
  // Twenty individual porcelain number plates per cell. Seat numbers
  // never repeat within either bank of coin lockers.
  for(let j=0;j<2;j++)stamp(115+j,240,white,()=>{
    for(let n=0;n<20;n++){
      const x=(n%5+.5)*99.2,y=(Math.floor(n/5)+.5)*60;
      text(String(1+j*20+n).padStart(2,'0'),x,y,42,black,85,800,'Arial');
      line(x-43,y-24,86,48,pencil,1);
    }
  });
  stamp(117,923,'#ad3621',()=>{
    line(10,9,476,901,white,8);
    for(const [i,word]of ['소','화','전'].entries())text(word,248,181+i*231,204,white,285);
    text('FIRE  HYDRANT',248,826,46,white,406,700,'Arial');
  });
  stamp(118,131,green,()=>{
    edge(131,white);text('물품 보관함',248,55,68,white,424);
    text('C O I N     L O C K E R S',248,103,17,white,361,600,'Arial');
  });
  stamp(119,126,white,()=>{
    edge(126);text('배  수  실',248,63,86,black,387);
  });
  stamp(120,147,'#b93722',()=>{
    edge(147,white);text('비상벨',248,72,86,white,322);
  });
  stamp(121,181,'#d6a03e',()=>{
    edge(181);text('접 근 금 지',248,70,79,black,408);
    text('위험   ｜   차막이',248,144,31,black,397);
  });
  stamp(122,235,wheat,()=>{
    rect(0,0,496,48,red);text('청 명 역      •      구 호 물 자',248,23,24,wheat,382);
    text('비 상 식 량',248,114,71,black,434);rect(18,172,460,4,red);
    text('통조림    |    500 g       저장용',248,206,23,pencil,415);
  });
  for(const [i,txt]of ['정 지','운 전'].entries())stamp(123+i,167,wheat,()=>{
    edge(167);text(txt,248,83,112,i?green:red,381);
  });
}
