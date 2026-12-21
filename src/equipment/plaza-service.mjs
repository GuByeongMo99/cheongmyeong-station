import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,half,cos,sin,PI,tau} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';

const mint=[.057,.197,.175,37],edge=[.144,.169,.153,21],ivory=[.681,.634,.521,37],
  zinc=[.354,.357,.321,21],slag=[.193,.078,.029,25],tar=[.137,.144,.151,20];

export function lineCase(reduced=false){
  const k=ironwork(reduced),{panel,rim,disc,turn,nut,screw,pipe,sweep,cord,ring}=k;
  panel(edge,0,1176,146,680,1284,176,28,4.71,null,{grid:77});
  panel(ivory,0,1228,251,646,1155,185,34,5.47,null,{grid:73});
  panel('rubber',0,1228,346,626,1137,21,19,2.56);
  panel(ivory,0,1228,366,617,1127,33,18,4.12,null,{grid:49});
  panel(M.iron,0,1440,385,587,189,24,14,3.12,null,{grid:48});
  panel(M.yellow,0,1440,400,555,146,13,11,1.78,null,{art:quayInk('warning'),grid:38});
  for(const x of [-269,269])for(const y of [1361,1519])nut(x,y,397,7);
  panel('rubber',0,877,385,489,268,12,9,2.9);
  panel('mesh',0,877,392,475,258,6,8,1.39);
  for(let i=0;i<5;i++){
    const y=782+48*i;
    panel(zinc,0,y,418,472,21,76,7,2.89,[.42,0,0],{seg:2});
    panel(edge,0,y-13,449,467,23,11,5,1.74);
  }
  panel(M.iron,241,1188,391,73,182,21,13,2.43);
  turn('steel',241,1207,402,[[0,26],[8,25],[16,22],[18,19]],18);
  disc('bakelite',241,1207,417,13,6,null,10);
  panel(M.zinc,241,1174,425,21,89,16,8,1.88,[0,0,.013]);
  panel(M.iron,0,1822,227,729,468,42,32,5.31,[-half+.071,0,0]);
  for(const y of [929,1565]){
    panel(M.iron,-302,y,381,81,129,11,7,2.3);
    turn(zinc,-321,y,392,[[-79,11],[-72,16],[-29,16],[-22,13],[26,13],[31,16],[76,16],[81,12]],12,UP);
    for(const j of [-1,1])screw(-286,y+39*j,388,7);
  }
  // A cable hangs out of a damaged lower gland. Its split end exposes
  // three differently trimmed cores in front of the masonry.
  for(const j of [-1,1]){
    const x=117*j;
    disc(M.scale,x,688,272,47,63,DOWN,6);
    disc(edge,x,637,272,39,51,DOWN,14);
    if(j<0){
      cord('rubber',[[x,605,272],[x+8,492,251],[x+73,384,283],[42,261,272],[98,291,116],[65,302,5]],22,12,6);
      disc(M.iron,65,302,0,53,121,null,14);
    }else{
      cord(tar,[[x,607,272],[x,554,272],[x+13,411,283],[x+55,327,305]],26,12,4);
      for(let i=0;i<3;i++){
        const f=x+53+i*7,y=205-i*8,z=303+12*(i-1);
        cord(['gun','ferric','yellow'][i],[[f,334,z],[f+i*13,292,z+10],[f+32+i*7,y,z+34]],6,7,4);
        pipe('copper',[f+32+i*7,y,z+34],[f+37+i*8,y-19,z+39],4,7);
      }
    }
  }
  return mountPrint(k.finish('옥외 배전함  /  가스켓·빗살과 단선'));
}

export function substation(reduced=false,dir=1){
  const k=ironwork(reduced),{panel,disc,nut,turn,bar,pipe,sweep,cord,ring,group}=k;
  // A pair of wall-mounted, oil cooled service units. The expansion
  // corrugations turn back towards their own tank and sit on a cradle.
  panel(ivory,0,1353,224,1180,774,392,31,7.17,null,{grid:76});
  panel(edge,0,1350,429,1154,742,52,21,3.11);
  for(let j=0;j<11;j++){
    const x=-491+98*j;
    panel(shade(mint,.941+.093*cos(j*3.79)),x,513,346,69,737,219,24,5.32,null,{grid:87,seg:3});
    panel(zinc,x,1352,462,26,702,112,11,3.36,null,{seg:3});
    panel(edge,x,1358,521,23,614,12,6,1.31);
  }
  for(const y of [1023,1679]){
    panel(zinc,0,y,533,1140,31,28,9,3.87);
    for(const j of [-1,1])nut(j*535,y,547,10);
    panel(M.iron,0,y-98,251,1330,568,43,17,3.33,UP);
  }
  for(const x of [-613,613]){
    panel(edge,x,1031,104,89,1568,133,17,4.24);
    for(const y of [289,607,938,1652])nut(x,y,171,17);
    bar(edge,[x,564,129],[x,906,465],62,65,11,3.13);
    panel(M.scale,x,938,413,61,96,161,11,2.87);
  }
  panel(M.scale,0,1808,270,1490,617,53,24,5.16,[-half+.061,0,0],{grid:89});
  panel(M.iron,0,1781,578,1483,46,23,6,2.76);
  for(const [i,r]of [36,45,22].entries()){
    const u=-dir*(700+i*125);
    const finish=i===1?edge:zinc;
    const high=dir===1?3309:2963;
    sweep(finish,[[u,high,13],[u,high-50,98],[u,high-126,147],[u,2722,158],
      [u,291,136],[u,211,156],[u,149,208],[u,131,276],[u*.94,147,363],
      [u*.81,163,368],[u*.714,171,309],[u*.68,186,215]],r,13);
    for(const h of [742,2147]){
      panel(M.scale,u,h,54,122,61,144,11,2.13);
      disc(zinc,u,h-32,h<1000?141:152,r+9,64,UP,14);
    }
    disc(edge,u*.688,188,231,r+16,106,null,12);
    // The insulated lead runs from a porcelain bushing into a true socket.
    const a=-dir*(521-71*i);
    turn('ceramic',a,929,416,[[0,28],[26,24],[32,31],[43,32],[48,19],[71,17]],17,DOWN);
    cord('rubber',[[a,863,416],[a-dir*119,801,511],[u*.754,706,556],
      [u*.801,461,531],[u*.763,303,374],[u*.68,249,283]],14,9,6);
  }
  panel(M.yellow,-284,1517,551,116,142,12,8,1.74,null,{art:105});
  for(const x of [-331,-238])for(const y of [1460,1575])nut(x,y,557,6);
  // Support both catenary ends. The long cable itself is shared with
  // the architectural section, including its cast shadow on the bricks.
  const y=dir>0?3290:2914;
  for(const t of [0,6800]){
    const x=dir*t;
    panel(edge,x,y,117,218,382,163,16,2.91);
    rimBox(k,x,y,209);
    for(const j of [-1,1])disc(zinc,x-j*14,y+j*71,243,39,158,RIGHT,12);
  }
  return k.finish('수전 설비  /  방열핀·관로와 자기 부싱');
}
function rimBox(k,x,y,z){
  k.panel(mint,x,y,z,196,354,81,17,3.1);
  for(const q of [-1,1])for(const t of [-1,1])k.nut(x+63*q,y+143*t,z+41,9);
}
