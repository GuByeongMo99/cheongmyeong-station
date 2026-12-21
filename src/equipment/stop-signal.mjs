import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {face,red,gold,green,white} from './wayfinding.mjs';
import {mountPrint} from './signage.mjs';

const oxide=[.263,.046,.022,37],grey=[.14,.157,.142,37];
export function grate(reduced=false){
  const k=ironwork(reduced),{panel,group,nut,turn,disc,pipe,sweep,ring,screw,rim,bar}=k;
  for(const q of [-1,1]){
    const x=q*1300;
    panel(M.iron,x,1470,103,150,2940,270,11,3.84,null,{grid:108});
    panel(M.scale,x,159,239,147,318,38,8,3.4);
    for(const h of [63,254,922,2840])nut(x,h,h<300?258:238,17);
    const c=q*601;
    panel(oxide,c,1377,68,1191,2751,159,21,4.31,null,{grid:96});
    // A deep folded bead conducts water to the lower shoe.
    for(let i=0;i<8;i++){
      const f=q*(76+i*150);
      panel(i%3?shade(oxide,.82):oxide,f,1389,151,31,2760,45,8,3.7,null,{grid:137,seg:2});
    }
    panel(green,q*19,1384,197,33,2761,53,6,1.83);
    panel(green,c,1384,198,55,2763,59,6,1.83);
    for(const y of [147,907,2610]){
      panel(green,c,y,264,1208,81,62,8,2.99,null,{grid:84});
      for(const i of [-1,0,1])nut(c+457*i,y,295,14);
    }
    for(const y of [399,2193]){
      panel(M.iron,1208*q,y,249,204,253,39,13,2.38);
      panel(M.scale,1208*q,y,269,76,216,24,9,1.57);
      turn(M.zinc,q*1219,y,281,[[-103,29],[-85,33,.63],[-79,27],[-22,27],[-17,31],[21,31],[26,27],
        [83,27],[87,32,.68],[96,32],[106,26]],16,UP);
      for(const i of [-1,1])for(const j of [-1,1])nut(q*1208+75*i,y+j*90,269,12);
    }
  }
  panel(M.iron,0,2870,103,2670,150,270,16,4.72);
  group([30,3315,118],null,()=>{
    face(k,1280,394,75,'pump',green,M.zinc,true,21);
    for(const x of [-430,430]){
      panel(M.iron,x,0,-75,85,667,86,8,2.47);
      for(const j of [-1,1])nut(x,j*296,-32,13);
    }
  });
  group([-69,1700,294],[0,0,.044],()=>{
    panel(M.iron,0,0,-57,1161,189,92,12,2.44);
    face(k,1340,392,41,'restricted',red,white,true,16);
    for(const j of [-1,1]){
      panel(M.iron,j*559,218,-51,51,81,101,9,1.73);
      nut(j*559,232,0,11);
    }
  });
  // Hasp nests in a staple. The eight-pin padlock is hung on the bow.
  for(const x of [-150,131]){
    panel(M.iron,x,1013,239,101,250,132,17,3.36);
    for(const y of [945,1112])nut(x,y,305,11);
  }
  panel(M.zinc,-12,1060,333,435,102,48,14,3.44,null,{grid:31});
  panel('rubber',42,1060,357,95,52,8,9,1.8);
  panel(M.scale,42,1060,366,84,38,16,6,2);
  for(const x of [-175,-78,103,162])nut(x,1060,356,13);
  turn(M.iron,-109,1060,355,[[-58,16],[-51,17,.86],[-26,17],[-22,14],[24,14],[29,17],[52,17],[57,14,.61]],14,UP);
  sweep(M.zinc,[[45,1052,360],[45,1052,398],[45,1055,419],[45,1062,424],[45,1072,421],[45,1079,405],[45,1079,362]],8,12);
  group([15,944,407],[.136,.198,-.083],()=>{
    sweep('steel',[[-32,31,0],[-32,99,0],[-28,114,0],[-16,125,0],[0,129,0],[16,125,0],[28,114,0],[32,99,0],[32,36,0]],10,14);
    panel('brass',0,0,0,112,98,58,17,5.91,null,{grid:16});
    for(const x of [-32,32])disc('rubber',x,45,0,14,9,UP,14);
    panel('oxidized',0,-7,30,63,44,6,8,1.71);
    disc('brass',0,-7,32,18,8,null,18);
    panel('night',0,-7,36,8,19,3,3,.57,[0,0,.192]);
    disc('night',0,-3,36,5.9,3,null,10);
    for(const x of [-41,41])screw(x,-31,29,5);
  });
  return mountPrint(k.finish('배수실  /  접힌 철판문과 걸쇠'));
}

// A rolled visor has two physical surfaces and a returned edge. A true
// opening below the optics keeps the lenses visible from the platform.
function visor(k){
  const n=k.reduced?16:32;
  let last;
  for(const [z,r,angle,sign,m]of [[0,183,1.89,1,M.iron],[11,189,1.88,1,M.iron],[29,184,1.86,1,grey],
      [191,175,1.64,1,grey],[201,176,1.64,.82,M.iron],[206,173,1.64,0,M.zinc],
      [205,166,1.64,-.577,M.iron],[201,164,1.64,-1,'rubber'],[187,169,1.64,-1,'rubber'],[12,177,1.88,-1,'rubber'],[0,177,1.89,-1,'rubber']]){
    const ring=[];
    for(let i=0;i<=n;i++){
      const a=(1-2*i/n)*angle,lip=Math.max(0,z-23)*.358;
      const u=sin(a),v=cos(a);
      ring.push(k.vertex(m,r*u,r*v,z-lip*(1-v),sign*u,sign*v,1-Math.abs(sign),.18+.617*(z>201)));
      if(last&&i)k.quad(last[i-1],last[i],ring[i],ring[i-1]);
    }
    last=ring;
  }
  for(const q of [-1,1]){
    const track=[[0,183,1.89],[11,189,1.88],[29,184,1.86],[191,175,1.64],[201,176,1.64]];
    k.sweep(M.iron,track.map(([z,r,a])=>[q*r*sin(a),r*cos(a),z-Math.max(0,z-23)*.358*(1-cos(a))]),5,9);
  }
}
export function signalHead(reduced=false){
  const k=ironwork(reduced),{panel,disc,turn,group,rim,ring,pipe,screw,nut,sweep,cord}=k;
  for(const h of [-430,430]){
    panel(M.iron,0,h,-144,314,116,298,12,3.13);
    for(const q of [-1,1]){
      panel(M.iron,q*176,h,-236,121,233,95,14,3.42);
      for(const j of [-1,1])nut(q*193,h+j*77,-188,16);
    }
  }
  panel(M.iron,0,0,0,459,1067,200,88,11.24,null,{grid:56,seg:7});
  rim(M.scale,0,0,76,468,1071,87,48,22,5.11,null,7);
  panel(M.black,0,0,101,438,1035,28,72,3.1,null,{grid:56});
  for(const j of [-1,1])group([0,j*243,109],null,()=>{
    turn(roof,0,0,0,[[0,212],[9,216],[26,215],[36,207,.87],[39,187],[35,168]],36);
    turn('rubber',0,0,33,[[0,168],[9,168],[18,161,.8],[17,141]],38);
    const glass=j>0?[.304,.032,.014,28]:[.026,.107,.084,28];
    turn(glass,0,0,46,[[0,148],[9,146],[19,138],[24,128],[35,94],[41,56],[43,28],[44,9]],44);
    for(const r of [19,44,70,93,117,133]){
      ring(shade(glass,1.17),0,0,90-24*(r/141)**2,r,3.44,null,36,5);
    }
    group([0,0,38],null,()=>visor(k));
    for(let i=0;i<8;i++)nut(198*cos(i*tau/8),198*sin(i*tau/8),38,10,null,M.zinc);
    for(const q of [-1,1]){
      panel(M.iron,q*181,-173,33,47,85,38,12,1.92);
      nut(q*181,-173,53,11);
    }
  });
  for(const x of [-28,83])turn(M.iron,x,515,-36,[[0,36],[33,37],[38,26],[59,27]],6,UP);
  // These two glands feed the existing cable bundle above.
  return k.finish('터널 신호  /  이중 차광판과 프레넬 렌즈');
}
const roof=[.176,.174,.158,21];
