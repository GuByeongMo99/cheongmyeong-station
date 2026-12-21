import {ironwork,finish as M} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,half,tau,PI,sin,cos} from './foundry.mjs';
const air=[.681,.638,.532,0],endcap=[.023,.078,.116,0];
function bitt(k,l=1){
  const {panel,disc,turn,pipe,nut}=k;
  panel(M.iron,0,9,0,258*l,99*l,18,32*l,5,UP);
  for(const x of [-1,1]){
    turn('brass',x*68*l,0,0,[[15,29*l],[24,26*l],[82*l,18*l],[106*l,27*l]],14,UP);
    for(const s of [-1,1])nut(99*x*l,18,s*25*l,9*l,UP);
  }
  turn('nickel',0,102*l,0,[[-185*l,11*l,.8],[-169*l,19*l,.6],[-75*l,26*l,.22],[75*l,26*l,.21],[169*l,19*l,.6],[185*l,11*l,.8]],14,RIGHT);
}
export function hatch(reduced=false){
  const k=ironwork(reduced),{panel,disc,turn,pipe,nut,group,sweep,cord,ring,rim}=k;
  panel('tyre',0,-23,0,902,1004,41,63,9,UP);
  panel(M.chalk,0,5,0,879,984,59,60,11,UP,{grid:85,seg:6});
  rim('rubber',0,34,0,823,929,50,11,22,2,UP);
  panel(M.tread,0,37,0,786,891,12,33,4.4,UP,{grid:48,seg:4});
  for(const x of [-309,309]){
    // Through-bolted hinge leaves set either side of one uninterrupted pin.
    for(const s of [-1,1]){
      panel('steel',x,s>0?10:43,473+s*49,136,73,14,12,3,UP);
      panel('steel',x,41,473+s*24,117,48,15,8,3,s<0?UP:[-half+.776,0,0]);
      for(const side of [-1,1])nut(x+side*43,s>0?17:50,473+s*51,8,UP);
    }
    disc(M.iron,x-79,51,473,12,158,RIGHT,12);
    for(let i=0;i<3;i++)disc(i===1?'brass':'nickel',x-67+i*45,51,473,16,42,RIGHT,14);
    group([x,48,-345],UP,()=>{
      panel('tyre',0,0,0,112,143,18,32,3.1);
      rim(M.zinc,0,0,11,112,143,32,17,13,3);
      disc('gun',0,0,8,36,9,null,16);
      disc('brass',0,0,16,21,22,null,8);
      pipe('nickel',[0,-36,39],[0,36,39],9.86,12,{lip:3});
      for(const y of [-62,62])k.screw(0,y,20,6.5);
    });
  }
  group([0,9,-809],[.038,0,0],()=>bitt(k,.936));
  // Lay line in a shallow stack. The loose end leaves the top of the
  // coil, crosses the hatch and runs in a figure eight around both horns.
  const path=[],N=reduced?58:139;
  for(let j=0;j<=N;j++){
    const t=4.765*j/N,a=t*tau-PI*.152,r=122+38*Math.min(2.28,t);
    path.push([r*cos(a)-31+9*sin(3*a),65+Math.max(t-2.38,0)*36,(r-10)*sin(a)-39+9*cos(2*a)]);
  }
  sweep(M.strand,path,18.79,10);
  cord(M.strand,[path.at(-1),[89,139,-283],[128,89,-424],[124,71,-549],[132,48,-655],[109,63,-804],[89,67,-846],
    [57,67,-857],[10,62,-829],[-66,65,-768],[-101,65,-797],[-97,66,-841],[-72,66,-855],[56,98,-764],[117,88,-773]],18.91,10,5);
  for(let i=0;i<4;i++)pipe(i===0?'rubbed':M.tow,[106+i*6,90,-768],[112+i*6,89,-769],20.1,10);
  return k.finish('해솔호 · 체커 해치와 계류삭');
}
// Fender and its own horn cleat. Positive x points outboard. Rotation by
// half a turn gives the opposite side without reversing triangle winding.
export function fender(reduced=false){
  const k=ironwork(reduced),{panel,turn,disc,ring,group,cord,sweep,bar,pipe}=k;
  group([0,0,0],[0,half,0],()=>bitt(k,.673));
  group([231,-285,-51],[.184,0,-.054],()=>{
    turn(air,0,0,0,[[-162,89],[-148,106,.38],[-119,112,.19],[97,112,.13],[147,107,.46],[161,94,.31]],22,UP);
    ring('chalk',0,0,0,112,2.2,UP,20,5);
    for(const s of [-1,1]){
      const rot=s>0?UP:DOWN;
      turn(endcap,0,0,0,[[129,112],[148,110,.4],[173,97,.4],[189,63],[196,24]],22,rot);
      ring('rubber',0,s*133,0,110,3.18,UP,22);
      ring(endcap,0,s*212,0,29,16,RIGHT,16,8);
      disc('rubber',0,s*64,106,8,8,null,10);
    }
  });
  cord(M.strand,[[221,-74,-9],[201,-52,-7],[144,-11,0],[101,29,12],[7,42,79],[-34,43,38],
    [22,44,-31],[4,42,-84],[-32,42,-32],[9,65,51],[76,43,3],[209,-65,-21],[234,-71,-12],[254,-48,-18],
    [230,-33,-19],[203,-55,-27]],7.43,8,4);
  return k.finish('해솔호 · 고무 방현재와 고박 매듭');
}
export function ringBracket(reduced=false){
  const k=ironwork(reduced);
  k.shoe(0,0,0,198,153,13,18,M.iron,4);
  k.panel(M.iron,0,174,0,66,342,43,10,2.4);
  k.gusset(M.zinc,0,16,-12,58,113,13,[0,half,0]);
  return k.finish('해솔호 · 부환 고정대');
}
