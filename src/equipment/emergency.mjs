import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
import {grey,primer,off} from './cubicle.mjs';
const red=[.424,.043,.017,37],tint=[.095,.147,.143,28];
export function fireBox(reduced=false){
  const k=ironwork(reduced),{panel,disc,pipe,rim,ring,bar,turn,cord,nut,group,screw,sweep}=k;
  // The emergency valve case is a separate part from the bell above.
  panel(M.iron,0,85,0,843,161,429,16,4);
  panel(red,0,951,0,833,1572,468,22,4.93,null,{grid:74});
  panel(primer,0,1749,26,898,562,42,17,4.38,UP,{grid:52});
  panel(M.scale,0,1738,303,899,29,12,4,1.62);
  rim(red,0,783,230,806,1166,17,37,22,3.51,null,4);
  panel('rubber',0,783,243,773,1132,29,14,3.27);
  panel(red,0,783,264,753,1107,38,11,3.26,null,{grid:46});
  panel(M.plum,0,778,285,319,694,9,8,1.34,null,{art:117,grid:36});
  for(const q of [-1,1]){
    for(const u of [-1,1])screw(q*139,778+u*328,290,7,null,'latch',false);
    const h=787+q*351;
    panel(primer,-367,h,276,76,71,17,7,1.64);
    turn(M.iron,-381,h,286,[[-56,13],[-52,16,.81],[-21,16],[-18,13],[18,13],[21,16],[51,16],[55,14,.62]],12,UP);
    disc(M.zinc,-381,h-18,286,17,35,UP,12);
    for(const z of [-1,1])screw(-362,h+z*18,284,6);
    const x=q*184;
    group([x,1517,233],null,()=>{
      disc('rubber',0,0,0,108,16,null,30);
      turn(M.zinc,0,0,0,[[8,104],[11,109,.87],[25,104],[31,99,.62],[35,91],[34,82]],32);
      if(q<0){
        // Open retainer grille, deep vibration diaphragm.
        disc('bakelite',0,0,33,86,9,null,28);
        disc('mesh',0,0,41,76,3,null,32);
        for(let j=-4;j<=4;j++){
          const y=j*15,l=Math.sqrt(80*80-y*y);
          panel(red,0,y,53,l*2,6,24,2,1.26,[.314,0,0],{seg:2});
        }
        ring(M.iron,0,0,51,81,7,null,28,7);
      }else{
        // An unlit, stepped red Fresnel lens and its metal retaining hoops.
        turn([.489,.021,.007,28],0,0,28,[[0,84],[12,85],[16,80],[24,77],[29,68],[36,62],
          [42,53],[49,41],[53,26],[55,9]],38);
        for(const [r,z]of [[78,46],[67,55],[55,66],[39,76],[21,82]])ring([.569,.038,.008,28],0,0,z,r,3.74,null,28,6);
      }
      for(let i=0;i<4;i++)screw(93*sin(i*half),93*cos(i*half),31,6,null,'latch');
    });
  }
  panel(M.plum,0,1517,236,143,57,9,6,1.39,null,{art:120,grid:26});
  panel(M.iron,296,796,290,95,243,17,14,3,null,{grid:31});
  panel('rubber',296,789,299,68,180,9,9,1.36);
  for(const y of [719,875]){
    disc(M.zinc,296,y,299,26,17,null,16);
    nut(296,y,319,9,null,'brass',false);
  }
  sweep('steel',[[296,719,308],[296,719,336],[296,722,348],[296,732,357],[296,748,362],[296,844,362],
    [296,862,357],[296,872,348],[296,875,336],[296,875,308]],13,14);
  // Cable enters the bottom of the external connection box through a nut.
  turn(M.iron,-307,1768,-178,[[0,35],[24,36],[29,26]],6,UP);
  cord('rubber',[[-307,1786,-178],[-327,2320,-117],[-381,2660,-64],[-655,2831,-111],[-941,2858,-251]],18,11,5);
  panel(M.iron,-1055,2866,-199,289,260,163,25,4.1,null,{grid:36});
  panel(grey,-1055,2866,-112,258,223,35,21,4.2,null,{grid:32});
  for(const q of [-1,1])for(const j of [-1,1])nut(-1055+99*j,2866+q*83,-96,9);
  panel(M.yellow,-1055,2866,-93,79,104,4,4,1,null,{art:105});
  cord(M.zinc,[[-953,2968,-204],[-863,3246,-207],[-40,3502,-244],[2006,3544,-296]],22,10,6);
  for(const [x,y,z]of [[-899,3191,-202],[-72,3498,-246],[1426,3541,-282]]){
    panel(M.scale,x,y,z-33,71,176,61,8,1.9);
    for(const q of [-1,1])nut(x,y+q*58,z,12);
    disc(M.iron,x-27,y,z,33,54,RIGHT,10);
  }
  return k.finish('소화전함  /  벨 그릴·경종 렌즈와 손잡이');
}

export function pumpRoom(reduced=false){
  const k=ironwork(reduced),{panel,turn,rim,nut,screw,cord,disc,pipe,sweep,group,link,chain}=k;
  panel('rubber',0,1285,0,2493,2566,183,16,5);
  for(const q of [-1,1]){
    const side=1273*q;
    panel(M.iron,side,1397,43,168,2802,343,13,4.81,null,{grid:108});
    panel(M.zinc,side,176,226,193,352,52,12,3.76,null,{grid:55});
    for(const h of [138,301,2145,2705])nut(side,h,h<332?251:214,13);
    const x=581*q;
    panel(off,x,1251,121,1151,2497,43,12,3.63,null,{grid:74});
    panel(M.mint,x,865,145,1146,133,12,4,1.71,null,{grid:51});
    for(const j of [-1,1]){
      const y=1251+j*1107;
      panel(grey,x,y,145,1143,49,17,6,2.33);
      for(const b of [-1,1])nut(x+499*b,y,153,8);
    }
    panel(M.scale,x,1745,154,442,696,58,36,6,null,{grid:68});
    rim(M.iron,x,1745,179,435,686,34,42,27,6);
    panel('rubber',x,1745,195,392,645,26,21,3.36);
    panel(tint,x,1745,204,365,614,24,13,3.76,null,{grid:44});
    for(const a of [-1,1]){
      for(const b of [-1,1])nut(x+203*a,1745+b*287,220,10);
      panel(primer,x,1745+321*a,229,407,26,43,5,1.81);
    }
    for(let j=0;j<4;j++)pipe(M.zinc,[x+(j-1.5)*91,1424,231],[x+(j-1.5)*91,2066,231],12,10);
    const h=151*q;
    panel(M.iron,h,1155,156,102,373,31,21,4.7,null,{grid:44});
    sweep('steel',[[h,1034,165],[h,1034,197],[h,1041,221],[h,1058,234],[h,1087,238],
      [h,1181,238],[h,1213,231],[h,1221,217],[h,1227,166]],17,12);
    for(const z of [1002,1314])screw(h,z,172,9,null,'latch',false);
    panel('bakelite',x,305,143,943,401,18,17,2.39);
    for(let j=0;j<6;j++){
      const y=162+j*62;
      panel(grey,x,y,166,903,28,48,8,3.16,[.51,0,0],{seg:2});
      panel(off,x,y-11,188,893,18,8,4,1.86);
    }
    for(const u of [-1,1])panel(grey,x+448*u,302,160,41,402,42,7,2.42);
    disc(M.iron,q*1274,1467,215,31,31,null,18);
  }
  panel(M.tread,0,28,276,2687,181,55,11,3.16,UP,{grid:83});
  panel(M.iron,0,2639,56,2421,263,352,16,4.71,null,{grid:107});
  panel(off,0,2638,245,697,191,47,9,2.9,null,{art:119,grid:46});
  for(const q of [-1,1])for(const v of [-1,1])screw(q*327,2638+v*73,269,7,null,'steel');
  // Drip cover and two stepped pushbuttons on a cast junction box.
  panel(primer,1592,1324,-39,284,596,223,28,6.15,null,{grid:44});
  panel(grey,1592,1324,91,245,541,59,17,4.92,null,{grid:31});
  for(const v of [-1,1]){
    for(const i of [-1,1])nut(1592+96*v,1324+239*i,120,10);
    const y=1300+v*139;
    disc('rubber',1592,y,119,67,9,null,24);
    turn(M.zinc,1592,y,123,[[0,62],[3,64,.67],[19,63],[25,57,.69],[27,47],[19,42]],26);
    turn(v>0?red:'bakelite',1592,y,135,[[0,41],[11,41,.68],[22,37],[25,27]],24);
    const h=y-v*93;
    panel(M.iron,1592,h,124,117,39,12,3,.89,null,{art:v>0?123:124});
  }
  panel(M.iron,1592,1632,19,343,326,21,18,3.73,UP);
  disc(M.scale,1590,1632,10,53,81,UP,6);
  sweep(M.iron,[[1590,1671,10],[1590,2992,19],[1571,3093,21],[1513,3151,8],[1411,3180,-22],
    [-1671,3188,-53],[-1794,3221,-57],[-1859,3297,-61],[-1886,3361,-68],[-1886,4180,-68]],37,14);
  for(const x of [-1167,157,1171]){
    panel(M.scale,x,3183,-91,83,242,89,9,2.36);
    for(const v of [-1,1])nut(x,3183+v*87,-47,14);
    disc(M.zinc,x-26,3183,-32,47,52,RIGHT,10);
  }
  // The chain is held by the jamb eyes and the two door pulls.
  for(const q of [-1,1]){
    const u=q<0?-1274:1274;
    const z=248;
    const knots=19;
    for(let i=0;i<knots;i++){
      const t=(i+.5)/knots,dx=-q*1123/knots,dy=(-327-201*(1-2*t))/knots;
      link(M.iron,u-q*1123*t,1467-327*t-201*t*(1-t),z+28*t,
        Math.hypot(dx,dy)+10,14.2,5.08,Math.atan2(dy,dx),i%2?.221:1.34);
    }
    link(M.iron,u,1467,237,58,18,6,0,half);
  }
  chain(M.iron,-151,1140,275,302,42,6,5.46);
  group([-174,1110,313],[0,0,.043],()=>{
    panel(red,0,0,0,1334,444,42,24,3.57);
    panel(off,0,0,19,1275,377,17,16,2.81,null,{art:ink('restricted'),grid:62});
    for(const x of [-616,616])for(const y of [-165,165])nut(x,y,27,11,null,M.iron);
    for(const x of [-543,528])cord('gun',[[x,182,-7],[x+12,224,-35],[x+15,254,-72],[x,276,-99]],6.1,8,3,'hanger');
  });
  return mountPrint(k.finish('배수실  /  방호창·이중 손잡이와 봉쇄 체인'));
}
