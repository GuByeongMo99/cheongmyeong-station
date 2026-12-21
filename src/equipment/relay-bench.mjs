import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {white,green} from './wayfinding.mjs';

const paint=[.043,.188,.153,37],tin=[.376,.397,.351,21],lip=[.163,.188,.183,37];
export function relayBench(reduced=false){
  const k=ironwork(reduced),{panel,disc,nut,rim,turn,group,shoe,screw,sweep,bar}=k;
  // Inwards folding feet and a shallow return around the kick plate.
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=i*782,z=j*275;
    shoe(x,0,z,168,123,17,9,M.scale,2);
    panel(lip,x,52,z,92,72,84,13,3.42);
    turn(M.iron,x,55,z,[[0,56],[8,62],[19,62],[31,54]],10,UP);
  }
  panel(M.black,0,99,0,1706,92,617,18,5.21);
  panel(shade(paint,.62),0,126,0,1774,89,654,21,4.85);
  panel(paint,0,493,0,1777,747,648,19,3.5,null,{grid:75});
  for(const side of [-1,1]){
    group([side*888,479,0],side<0?LEFT:RIGHT,()=>{
      panel(M.iron,0,0,1,505,593,19,17,2.8);
      panel(shade(paint,.913),0,0,12,482,572,14,15,2.23,null,{grid:52});
      panel('tyre',0,91,20,348,280,16,16,2.78);
      for(let i=0;i<9;i++)panel(paint,0,217-i*31,39,354,27,51,8,2.11,[.636,0,0]);
      for(const s of [-1,1])for(const t of [-1,1])screw(211*s,257*t,19,9);
      // Rolled grip clears at full width, with two pressed saddle feet.
      for(const s of [-1,1])panel(M.iron,s*131,-146,25,59,86,31,6,3.36);
      sweep(tin,[[-132,-147,36],[-132,-147,68],[-126,-147,82],[-111,-147,87],
        [111,-147,87],[126,-147,82],[132,-147,68],[132,-147,36]],12,10);
    });
    for(const i of [-1,1])panel(lip,side*847,495,i*305,91,759,64,12,3.14);
  }
  // Access hatch. Pins at the bottom and a pair of field latches let
  // the complete front swing down without splitting the printed plate.
  rim(lip,0,485,320,1746,706,24,31,43,4.5);
  panel('tyre',0,485,338,1681,684,22,16,4.8);
  panel(shade(white,.707),0,486,359,1656,659,37,14,4.13,null,{grid:66});
  rim(M.iron,0,485,375,1548,548,18,9,8,1.48,null,3);
  panel(shade(white,.741),0,477,381,1468,428,10,13,1.67,null,{art:quayInk('signal'),grid:37,seg:4});
  for(const sign of [-1,1]){
    const x=sign*798;
    for(const d of [-1,1]){
      screw(sign*711,480+d*191,386,7);
      nut(sign*794,485+d*288,379,11,null,M.iron);
    }
    panel(lip,x,627,383,74,173,23,9,2.31);
    panel(M.iron,x,548,404,66,139,31,11,4.7);
    disc(tin,x,577,417,27,16,null,14);
    panel('gun',x,577,438,39,75,19,11,4.6,[0,0,-.142*sign]);
    panel('night',x,577,446,7,21,5,2,.91);
    for(const y of [505,693])nut(x,y,417,8.3);
    const u=sign*541;
    for(const j of [-1,1]){
      panel(M.iron,u,158+j*32,366,183,62,24,9,1.94);
      disc(j<0?M.scale:tin,u+j*45,158,385,17,88,RIGHT,12);
      for(const d of [-1,1])nut(u+68*d,158+j*37,379,7.2);
    }
  }
  group([0,471,-324],BACK,()=>{
    rim(shade(paint,.714),0,0,1,1579,629,26,27,21,3.1);
    for(const i of [-2,-1,0,1,2])panel(shade(paint,.88),i*276,-24,5,66,438,22,21,6.87);
    for(const x of [-716,716])for(const s of [-1,1])nut(x,s*263,0,12);
  });
  panel('rubber',0,857,0,1797,694,36,31,4.52,UP);
  panel(lip,0,889,0,1884,762,72,27,6.02,UP,{grid:82,seg:4});
  rim(M.scale,0,874,0,1889,766,26,12,11,1.92,UP,3);
  panel(tin,0,931,0,1912,772,36,22,4.15,UP,{grid:47,seg:4});
  panel('rubber',-52,946.5,-28,1654,628,7,18,2,UP,{grid:46});
  for(const i of [-1,1])for(const d of [-1,1])screw(i*903,949,d*346,9,UP);
  // Antenna bulkhead socket between the end of the cooling fins and the corner.
  panel(M.iron,-508,1127,-296,59,65,17,9,2.4);
  turn('nickel',-508,1127,-303,[[0,21],[10,19],[13,14],[28,14],[30,17],[48,17]],12,BACK);
  turn('rubber',-508,1127,-348,[[0,16],[16,17],[24,13],[49,11]],13,BACK);
  return mountPrint(k.finish('비상교신소  /  접이식 정비함과 절연 상판'));
}
