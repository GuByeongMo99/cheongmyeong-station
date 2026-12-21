// A single ink channel on the existing nameplate, in canvas order. The
// margin between panels keeps their mip chains from borrowing adjacent text.
export const plates={
  exit:[8,8,756,154],track:[778,8,610,154],shelter:[1400,8,640,154],
  station:[8,176,888,214],kiosk:[908,176,565,160],restricted:[1490,176,546,160],
  evac:[8,405,848,350],water:[870,405,278,350],register:[1160,405,246,350],
  search:[1418,405,244,350],hydrant:[1674,405,166,350],level:[1852,405,182,350],
  clock:[8,768,248,248],case:[267,775,304,128],locker:[585,775,476,128],
  stencil:[1075,775,311,128],danger:[1400,775,417,128],bracket:[1832,775,207,128],
  pump:[267,915,293,90],potable:[574,915,282,90],supply:[870,915,327,90],
  bay:[1212,915,255,90],meter:[1480,915,220,90],notice:[1715,915,313,90]
};
for(let i=0;i<12;i++)plates['number'+i]=[913+i*93,346,80,48];

export function drawOutpostSigns(ctx,w,h){
  ctx.save();
  ctx.setTransform(w/2048,0,0,h/1024,0,0);
  ctx.fillStyle='#000';ctx.fillRect(0,0,2048,1024);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const ink='#fff',neg='#000';
  function tile(name,fn){
    const [x,y,w,h]=plates[name];
    ctx.save();ctx.translate(x,y);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineWidth=4;
    fn(w,h);
    ctx.restore();
  }
  function print(word,x,y,size,limit,weight=700,script='Arial, "Malgun Gothic"'){
    ctx.font=weight+' '+size+'px '+script+', sans-serif';
    ctx.fillText(word,x,y,limit);
  }
  function box(x,y,w,h,b=0){
    if(b){ctx.lineWidth=b;ctx.strokeRect(x,y,w,h)}
    else ctx.fillRect(x,y,w,h);
  }
  function ring(x,y,r,b=0){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if(b){ctx.lineWidth=b;ctx.stroke()}else ctx.fill();
  }
  function path(points,b,fill=false){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    if(fill){ctx.closePath();ctx.fill()}
    else{ctx.lineWidth=b;ctx.stroke()}
  }
  function arrow(x,y,a,scale=1){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.rotate(a);
    path([[-48,-4],[0,-53],[48,-4],[32,11],[11,-11],[11,53],[-11,53],[-11,-11],[-32,11]],1,true);
    ctx.restore();
  }
  function shelter(x,y){
    ctx.save();ctx.translate(x,y);
    path([[-60,-6],[0,-52],[60,-6]],11);
    path([[-44,-9],[-44,44],[44,44],[44,-9]],9);
    ring(0,-12,9);box(-11,2,22,29);
    ctx.restore();
  }
  tile('exit',()=>{
    arrow(97,77,Math.PI/4,1.02);
    print('나가는 곳',363,61,78,330);print('EXIT',364,124,36,165);
    box(572,18,5,118);box(605,18,118,118,7);print('1',662,83,103,80,900);
  });
  tile('shelter',()=>{
    shelter(92,76);
    print('임시 구호소',317,59,62,310);print('RELIEF STATION',318,118,30,310);
    arrow(553,76,0,.96);
  });
  tile('track',()=>{
    arrow(79,77,0,.98);box(149,23,4,108);
    print('선 로',256,60,72,161);print('TRACK',256,121,31,151);
    box(369,26,204,102,6);print('B-17',470,85,82,180);
  });
  tile('station',(w,h)=>{
    box(20,18,w-40,h-36,6);
    for(const x of [96,792]){
      box(x-65,100,129,9);ring(x,104.5,20);
      ctx.fillStyle=neg;ring(x,104.5,9);ctx.fillStyle=ink;
    }
    print('청  명  역',444,87,103,460,800);print('CHEONGMYEONG',444,164,37,424);
  });
  tile('kiosk',()=>{
    ring(80,80,54,7);ring(80,54,9);box(71,72,18,42);
    box(152,25,4,110);print('안  내  소',349,66,76,330);print('INFORMATION',349,127,29,290);
  });
  tile('restricted',()=>{
    ring(85,80,55);ctx.fillStyle=neg;box(44,71,82,18);ctx.fillStyle=ink;
    print('출입 금지',331,61,67,302);print('관계자 외 출입을 금합니다',332,123,23,327);
  });
  tile('evac',(w,h)=>{
    box(7,7,w-14,h-14,5);box(14,15,w-28,56);
    ctx.fillStyle=neg;print('청명역 비상 대피 안내도',220,43,34,387);
    print('EVACUATION PLAN',660,44,21,264);ctx.fillStyle=ink;
    // A plan of this platform, with the stair, column spacing and track.
    box(55,166,721,116,6);box(57,131,204,35,5);
    box(261,112,45,54,4);box(306,131,470,35,5);
    for(let i=1;i<8;i++)box(262,115+6*i,42,2);
    for(const x of [82,215,346,480,612,745])box(x-6,184,12,12);
    for(const y of [244,266])box(58,y,715,5);
    for(let i=0;i<62;i++)box(65+i*11.4,239,3,36);
    box(579,178,65,29,3);print('구호소',611,194,16,58);
    print('나가는 곳  1',283,93,18,111);print('대피 경로',452,95,17,125);
    print('침수 구역',706,97,18,103);box(642,114,121,5);
    for(let i=0;i<15;i++)box(292+i*21,215,13,6);
    arrow(288,196,0,.26);arrow(376,218,-Math.PI/2,.24);
    arrow(530,218,-Math.PI/2,.24);arrow(213,218,Math.PI/2,.24);
    print('승 강 장',182,191,18,106);print('터널',800,256,15,37);
    print('서두르지 말고 유도 표지를 따라 이동하세요.',413,316,22,696);
  });
  tile('water',(w,h)=>{
    box(10,10,w-20,h-20,5);box(18,17,w-36,46);
    ctx.fillStyle=neg;print('긴 급 공 지',139,40,33,197);ctx.fillStyle=ink;
    print('급수 중단',139,105,48,222);box(30,143,218,4);
    print('오염된 물을 마시지',139,179,20,219);print('마십시오',139,209,20,200);
    print('다음 배급은 추후 공지',139,275,18,224);print('청명역 임시 구호소',139,307,16,215);
  });
  tile('register',()=>{
    print('물품 수령 대장',123,30,24,208);box(16,55,214,266,4);
    for(let i=1;i<11;i++)box(17,55+i*24,212,2);
    for(const x of [55,118,163])box(x,56,2,265);
    for(const [i,t] of ['순번','성명','품목','서명'].entries())print(t,[36,86,141,197][i],67,13,37);
    for(let i=0;i<8;i++){
      const y=91+24*i;print(String(101+i),36,y,12,27);
      for(let j=0;j<16;j++){
        const x=59+j*3.25;
        path([[x,y+3],[x+2,y-4*Math.cos(i+j)],[x+3,y-1+3*Math.sin(i-j)]],1.7);
      }
      if(i%3===0)ring(181,y,8,2);
      else path([[174,y+5],[188,y-6],[184,y+2],[198,y-1],[203,y+4],[222,y-3]],2);
    }
  });
  tile('search',()=>{
    print('소식을 기다립니다',122,34,25,220);box(15,57,214,4);
    path([[74,151],[122,104],[173,151],[158,151],[158,187],[87,187],[87,151],[74,151]],6);
    box(112,159,17,29);box(139,129,7,9);
    print('먼저 간 사람은',122,246,17,211);print('표시를 남겨 줘',122,275,17,211);
    for(let j=0;j<7;j++)box(29+j*28,308,3,34);
  });
  tile('hydrant',()=>{
    for(const [i,t] of [...'소화전'].entries())print(t,83,64+111*i,93,113);
  });
  tile('level',()=>{
    box(23,15,8,320);for(let i=0;i<31;i++)box(30,17+i*10.5,i%5?18:43,4);
    for(let i=0;i<4;i++)print((3-i)+'.0',113,24+i*104,36,87);
  });
  tile('clock',()=>{
    ring(124,124,116,2);
    for(let i=0;i<60;i++){
      ctx.save();ctx.translate(124,124);ctx.rotate(Math.PI*i/30);
      const b=i%5===0;
      box(b?-3:-1,-112,b?6:2,b?17:7);ctx.restore();
    }
    for(let i=1;i<=12;i++){
      const a=Math.PI*i/6;
      print(String(i),124+78*Math.sin(a),125-78*Math.cos(a),27,34);
    }
    print('청 명 역',124,160,11,52);
  });
  for(const [code,txt] of Object.entries({case:'구호 물자',locker:'물품 보관함',stencil:'청명  04',danger:'접근 금지',bracket:'B-17',
    pump:'배 수 실',potable:'음 용 수',supply:'비상 식량',bay:'17-A',meter:'수 위',notice:'점검 중'})){
    tile(code,(w,h)=>{box(6,6,w-12,h-12,5);print(txt,w/2,h*.52,h*.60,w-44)});
  }
  for(let i=0;i<12;i++)tile('number'+i,()=>print(String(i+1).padStart(2,'0'),40,26,43,76,700));
  ctx.restore();
}
