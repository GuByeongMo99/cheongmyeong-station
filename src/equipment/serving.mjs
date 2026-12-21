import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
import {paper} from './records.mjs';

const mint=[.06,.186,.169,37],sage=[.096,.204,.161,37],
  ivory=[.617,.585,.467,37],jade=[.032,.106,.092,37],
  blue=[.072,.197,.171,28],roof=[.301,.317,.282,21];

export function servingDesk(reduced=false){
  const k=ironwork(reduced),{group,panel,pipe,bar,turn,screw,nut,disc,cord,sweep,rim}=k;
  // Local origin at (-3.618, 0, -42.107). The counter's true top is the
  // contact plane for the book, the intake sheet and both enamel pieces.
  panel(M.iron,0,892,14,3553,106,1025,17,4,null,{grid:90});
  panel([.428,.26,.119,42],0,981,0,3612,1010,86,24,6.67,UP,{grid:37});
  panel(ivory,0,894,517,3571,99,49,9,3.4,null,{grid:66});
  // Dented channel round the front. Both mitres wrap around the end.
  sweep(M.zinc,[[-1815,978,241],[-1815,978,455],[-1810,978,489],[-1790,978,508],[-1763,978,515],
    [1701,978,515],[1777,978,516],[1806,978,503],[1818,978,478],[1815,978,381],[1813,978,-292]],20,14);
  panel(roof,0,979,505,3533,59,28,6,2.3,null,{grid:67});
  for(const j of [-1,1]){
    panel(roof,1804*j,980,119,704,61,22,7,3,j>0?RIGHT:LEFT);
    for(const t of [-131,319])nut(1815*j,978,t,8,j>0?RIGHT:LEFT);
  }
  for(let i=0;i<12;i++){
    const x=i*310-1705;
    screw(x,980,534,6.1);
    for(const j of [-1,1])if(i%3===0)screw(x+16*j,883,542,7);
  }
  panel(jade,0,552,-98,3291,784,86,11,3.44,null,{grid:94});
  for(let i=0;i<12;i++){
    const x=-1542+280*i;
    if(i<11)panel(i===7?jade:mint,x+140,550,-42,276,685,33,12,3.6,null,{grid:89,seg:3});
    if(i===8||i===9)continue;
    panel(M.zinc,x,546,-18,28,674,38,6,2.2);
    for(const y of [277,786])nut(x,y,1,8);
  }
  // Perforated access hatch replaces two missing seams.
  panel(M.iron,839,523,2,504,459,45,17,3.11);
  panel(jade,839,511,23,479,368,16,12,2.76);
  panel('night',839,511,31,379,273,13,12,2.1);
  for(let i=0;i<7;i++){
    const y=401+i*37;
    panel(sage,839,y,45,383,19,41,7,2.5,[.411,0,0],{seg:2});
  }
  for(const x of [623,1055])for(const y of [362,680])nut(x,y,32,10);
  panel(M.scale,0,173,-17,3423,141,94,11,2.85,null,{grid:76});
  panel(M.iron,0,249,26,3418,31,29,6,1.36);
  for(const x of [-1595,-673,663,1597]){
    panel(M.iron,x,644,25,95,470,54,14,2.62,null,{grid:61});
    panel(roof,x,822,245,75,511,54,11,3.2,UP);
    bar(roof,[x,458,48],[x,822,442],46,47,11,3.1);
    for(const i of [-1,1]){
      panel(M.iron,x+i*23,491,79,12,101,87,4,2.79,[.252,0,0]);
      nut(x+i*29,493,89,12,i<0?LEFT:RIGHT);
    }
    for(const y of [434,696,811])nut(x,y,52,13);
    panel(M.scale,x,784,407,89,31,107,8,2.9);
    for(const z of [192,264])nut(x,795,z,13,DOWN);
  }
  group([-31,544,32],[0,0,-.026],()=>{
    panel(roof,0,0,0,829,254,54,17,3.68);
    panel(M.yellow,0,0,28,779,209,21,11,2.81,null,{art:ink('supply'),grid:39});
    for(const x of [-383,383])for(const y of [-106,106])nut(x,y,34,9);
  });
  return mountPrint(k.finish('구호소 배급대  /  나무 상판·걸레받이와 점검창'));
}

export function stallHead(reduced=false){
  const k=ironwork(reduced),{group,panel,pipe,bar,nut,screw,disc,ring,cord,sweep,turn,rim}=k;
  panel(jade,0,2431,-55,3411,326,178,11,4.3,null,{grid:79});
  panel(M.iron,0,2518,31,3426,119,32,8,2.87);
  // The left shutter runner still carries the last six interlocking rolls.
  for(let i=0;i<6;i++)group([456,2367-53*i,i>2?23*i-42:-38],[0,0,.009*i+.01],()=>{
    panel(roof,0,0,0,2463,54,36,7,3.86,[-.14,0,0],{grid:90,seg:2});
    disc(i%2?M.iron:M.scale,-1242,-25,17,10.42,2474,RIGHT,10);
    for(const x of [-1202,1202])nut(x,0,18,7);
  });
  group([458,2052,78],[0,0,.058],()=>{
    panel(M.iron,0,0,0,2441,69,57,9,4.33);
    panel('rubber',0,-37,5,2428,17,31,7,2.32);
    for(const j of [-1,1]){
      const x=699*j;
      panel(roof,x,0,32,173,55,17,6,1.42);
      sweep('steel',[[x-66,-4,37],[x-66,-4,59],[x-57,-4,69],
        [x+53,-4,69],[x+63,-4,59],[x+63,-4,37]],8,10);
      for(const d of [-1,1])nut(x+d*42,0,41,7);
    }
  });
  for(const j of [-1,1]){
    const x=j*1167;
    panel(ivory,x,2413,5,864,47,82,8,2.5);
    for(const d of [-1,1])nut(x+390*d,2413,45,11);
    panel(roof,x,2590,203,85,466,84,14,3.21,UP);
    pipe(M.iron,[x,2248,-1],[x,2577,357],18,14);
    panel(M.iron,x,2281,1,96,144,37,16,2.2);
    for(const d of [-1,1])nut(x,2281+52*d,19,11);
  }
  // The information panel hangs off a shadow gasket and a folded bezel.
  panel(M.iron,0,2386,64,1251,337,79,27,4.2);
  rim(roof,0,2386,100,1243,328,23,38,15,3.39);
  panel('rubber',0,2386,99,1223,303,21,9,1.56);
  panel(M.mint,0,2386,109,1194,286,14,9,1.76,null,{art:ink('kiosk',true),grid:37});
  for(const x of [-567,567])for(const y of [-115,115])screw(x,y+2386,116,6.42);
  panel(roof,0,2702,195,3742,502,53,24,4.7,[-half+.117,0,0],{grid:96});
  panel(M.iron,0,2675,447,3761,96,47,7,3.76);
  panel(M.zinc,0,2724,441,3773,26,64,6,3.76);
  for(let j=-4;j<=4;j++){
    const x=j*437;
    panel(roof,x,2678,476,33,90,18,7,1.36);
    nut(x,2675,484,8);
  }
  sweep(roof,[[1815,2661,434],[1825,2550,433],[1825,2453,445],[1811,2366,457],[1782,2297,435],
    [1756,2217,383],[1749,2126,359],[1761,2018,353],[1763,1889,352]],32,16);
  for(const [x,y,z]of [[1825,2533,433],[1753,2145,361]])disc(M.scale,x,y-13,z,36,29,UP,16);
  turn(roof,1763,1892,352,[[-19,32],[1,33],[8,32,.66],[8,28],[1,27],[-16,26]],18,DOWN,false);
  // Shattered service aperture; the drinking-water sheet curls away
  // from the glass, held by crossed cloth tape and one thumbtack.
  panel(M.iron,-802,1674,-84,73,1341,106,8,2.35);
  panel(blue,-1212,1697,-84,798,1378,31,8,1.68,null,{grid:66});
  panel(M.zinc,-1586,1657,-44,63,1226,68,11,3.36);
  for(const x of [-1545,-859])panel(roof,x,1644,-61,18,1237,27,4,1.51);
  for(const y of [1057,2254])panel(roof,-1202,y,-54,707,29,36,6,2.47);
  group([-1207,1625,-49],[0,0,.067],()=>{
    paper(k,ink('water'),437,553,(u,v)=>
      .62+1.38*cos(8*v+3*u)+48*v**5*(.46+.51*cos(8*u+4*v))+7*v,22,26);
    for(const j of [-1,1]){
      panel([.421,.371,.246,32],162*j,268,2.68,148,52,1.83,4,.45,[0,0,.413*j]);
      disc(j<0?'red':'brass',j*175,269,1.32,6,7,null,14);
    }
  });
  return mountPrint(k.finish('안내소  /  빠진 셔터와 차양·낙수관'));
}
