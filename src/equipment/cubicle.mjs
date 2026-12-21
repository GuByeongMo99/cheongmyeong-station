// Splayed cabinet in the tunnel, based on the existing hinge and clearance
// volumes. All lengths in mm. +Z faces the operator. The cover's true
// inner surface, folded returns and gasket are seen first from the tracks.
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,BACK,half,PI} from './foundry.mjs';
export const grey=[.439,.443,.382,37],off=[.552,.541,.452,37],primer=[.259,.277,.248,37];
const gasket='rubber';
function cover(k){
  const {panel,rim,cord,nut,disc,turn,screw,group}=k;
  for(const dir of [-1,1]){
    const y=dir*430;
    panel(M.iron,491,y,281,31,121,58,6,2.19,null,{seg:3});
    turn(M.iron,496,y,316,[[-72,14],[-66,18,.89],[-54,18],[-51,14],[52,14],[54,19,.58],[67,19],[72,14,.74]],16,UP);
    for(const t of [-52,35])disc(M.scale,496,y+t,316,20,18,UP,14);
    disc('steel',496,y+71,316,9,4,UP,10);
  }
  group([496,0,316],[0,1.24,.031],()=>{
    panel(grey,-301,0,0,591,1186,12,19,3.3,null,{grid:43,seg:5});
    // Folded edge and compressible rubber tube sit behind the flat face.
    rim(grey,-301,0,-3,585,1173,18,28,9,1.93,BACK,3);
    rim(gasket,-301,0,-5,541,1128,24,12,14,4.43,BACK,4);
    for(const s of [-1,1]){
      panel(primer,-33,s*430,-1,65,70,22,6,1.53);
      disc(M.zinc,0,s*430-34,0,21,68,UP,16);
      for(const y of [-18,18])screw(-47,s*430+y,-11,6,BACK,M.iron,false);
      panel(off,-304,s*485,-12,477,39,21,9,2,BACK,{seg:2});
      for(const x of [-95,-506])nut(x,s*485,-22,7,BACK,M.zinc,false);
    }
    // A wiring diagram slipped behind the open folded pocket.
    panel(grey,-266,-345,-37,412,185,7,5,1.47,BACK,{grid:26});
    panel(primer,-266,-429,-22,425,20,35,2,1.49);
    for(const x of [-474,-58]){
      panel(grey,x,-341,-21,11,190,38,3,1.42);
      for(const y of [-411,-278])disc(M.iron,x,y,-39,4,2.5,BACK,8);
    }
    panel(off,-265,-232,-17,322,325,1.96,4,.36,[.037,PI,-.054],{art:107,grid:34});
    panel(M.iron,-266,-249,-35,412,9,12,3,1.83,BACK);
    // Quarter-turn lock, tongue and handle. No loose stops.
    disc(M.scale,-511,13,-36,34,69,null,20);
    turn(M.zinc,-511,13,3,[[0,38],[5,40,.86],[9,39,.14],[14,30,.65],[16,26],[27,25],[31,23,.95]],22);
    panel('steel',-544,11,-44,107,21,17,8,2,[0,0,-.231]);
    nut(-510,12,-51,12,BACK);
    cord(M.iron,[[-511,12,24],[-511,6,44],[-517,-8,57],[-527,-39,64],[-535,-107,61],[-536,-123,47]],12,12,4);
    disc('rubbed',-529,-63,61,15,65,[half,.088,.118],14);
    // Crimped earth strap between fixed and opening leaves, with slack.
    nut(-79,-299,-6,12,BACK,'brass');
    panel('brass',-79,-311,-13,19,41,5,6,.58);
    cord('olive',[[-79,-316,-14],[-91,-352,-61],[-49,-391,-96],[-3,-379,-73],[9,-351,-54],[20,-344,-44]],7,9);
  });
  nut(460,-344,269,13,null,'brass');
}
function vents(k){
  const {panel,group,rim,nut,screw}=k;
  const x=-299;
  // Solid panel outside a stamped throat. Each gap remains open to the
  // black guard and the shadow of the hood above it.
  panel(grey,x,181,290,372,815,23,14,2.2,null,{grid:41});
  panel(grey,x,-510,290,372,158,23,10,2.1,null,{grid:40});
  for(const dir of [-1,1])panel(grey,x+dir*159.5,-328.5,290,53,223,23,4,1.8);
  panel('ebony',x,-326,244,291,263,14,5,.9);
  for(let i=0;i<6;i++){
    const y=-418+37*i;
    if(i)panel(primer,x,y-19,283,273,13,25,3,1.39,null,{seg:2});
    group([x,y,302],[.48,0,i===2?.027:0],()=>{
      panel(grey,0,13,12,267,7,41,3,1.22,null,{seg:2});
      for(const q of [-1,1])panel(primer,130*q,2,9,6,23,36,2,.989);
      panel(off,0,10,30,263,9,5,1.6,1.21);
    });
  }
  for(const side of [-1,1])for(const y of [-548,548])nut(x+side*151,y,301,12);
  group([x,112,301],[0,0,-.013],()=>{
    panel(M.scale,0,0,6,291,379,14,21,2.4);
    panel(M.yellow,0,0,14,277,364,7,17,1.94,null,{art:105,seg:5,grid:24});
    for(const u of [-119,119])for(const y of [-161,161])screw(u,y,17,7,null,M.iron,false);
  });
  panel(off,x,424,305,186,67,10,6,1.67,[0,0,.022],{art:106,grid:21});
  for(const q of [-1,1])screw(x+q*84,424+q*1.87,309,4,null,'gun',false);
}
export function cubicle(reduced=false){
  const k=ironwork(reduced),{panel,nut,turn,disc,rim,group}=k;
  // Pressed back and separate cheeks with a rain hood and a folded drip.
  for(const x of [-413,413])for(const y of [-516,516]){
    panel(M.iron,x,y,-47,114,135,93,7,3);
    panel(M.scale,x,y,-75,161,197,34,9,4);
    for(const v of [-1,1])nut(x,y+v*77,-59,13);
  }
  panel(primer,0,0,12,986,1195,26,16,3.6,null,{grid:56});
  for(const x of [-484,-111,484]){
    panel(grey,x,0,151,277,1198,21,6,3.24,x<0?LEFT:RIGHT,{grid:39,seg:3});
    panel(off,x,0,286,24,1195,19,5,2);
  }
  for(const s of [-1,1]){
    panel(grey,0,596*s,151,990,284,24,7,2.87,s<0?DOWN:UP,{grid:41});
    panel(grey,183,s*574,283,589,39,18,5,2);
  }
  rim(primer,186,0,287,601,1179,13,12,11,1.79,null,3);
  rim(gasket,186,0,296,588,1147,19,7,9,2.31,null,3);
  group([0,619,155],[.027,0,0],()=>{
    panel(grey,0,0,0,1024,346,15,11,2.83,UP,{grid:55});
    panel(off,0,-8,170,1026,28,10,5,2.4);
    for(const s of [-1,1])panel(primer,508*s,-8,0,12,26,342,4,1.87);
  });
  vents(k);
  // Five watertight belled glands meet the ends of the original sweeps.
  for(const [x,z,up]of [[-199,173,false],[227,173,false],[383,173,false],[-324,128,true],[-206,128,true]]){
    const rot=up?UP:DOWN,y=up?625:-607;
    disc('rubber',x,y,z,48,6.51,rot,18);
    turn(M.iron,x,y,z,[[4,43],[7,47,.84],[26,47],[31,39,.74]],6,rot);
    turn('rubber',x,y,z,[[27,37],[32,35],[43,35,.18],[45,31],[67,29],[77,25]],14,rot);
    for(const h of [38,55])disc('gun',x,y+(up?h:-h),z,h===38?36:32,5,rot,12);
    if(!up)disc('bakelite',x,-592,z,31,36,UP,12);
  }
  cover(k);
  return k.finish('B-17  /  접힌 철판·열린 통풍구와 점검도');
}
