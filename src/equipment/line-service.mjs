import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';
import {face,red,gold,green,white} from './wayfinding.mjs';

const mint=[.061,.185,.163,37],dark=[.13,.141,.131,21],rail=[.23,.09,.039,25];

export function junction(reduced=false){
  const k=ironwork(reduced),{panel,rim,disc,screw,nut,turn,sweep,ring}=k;
  panel(dark,0,0,0,538,741,247,22,4.37,null,{grid:64});
  rim(M.iron,0,0,117,537,737,18,33,21,2.63);
  panel('rubber',0,0,139,509,704,24,14,2.68);
  panel(mint,0,0,159,498,697,46,17,3.34,null,{grid:48});
  panel(gold,0,157,185,365,140,12,11,1.47,null,{grid:31,art:ink('bay')});
  panel('bakelite',0,-183,183,387,212,8,14,2.4);
  for(let i=0;i<5;i++)panel(mint,0,-259+i*42,202,389,19,53,6,2.12,[.453,0,0],{seg:3});
  for(const x of [-167,167])for(const s of [-1,1])screw(x,157+s*54,191,6.5);
  for(const s of [-1,1]){
    const y=213*s;
    panel(M.iron,239,y,181,58,119,17,8,1.39);
    turn(M.zinc,257,y,192,[[-66,11],[-63,13],[-31,13],[-27,11],[27,11],[31,13],[65,13]],12,UP);
    disc(rail,257,y-24,192,14,48,UP,12);
    nut(219,y,189,8);
    panel(dark,-222,y,190,38,103,21,8,2.67);
    nut(-222,y,201,11);
    const x=s*133;
    turn(rail,x,359,5,[[0,49],[19,51],[25,37],[37,37],[46,33]],6,UP);
    turn(M.zinc,x,396,5,[[0,35],[22,35],[28,27],[581,26]],14,UP);
    turn(M.iron,x,-362,2,[[0,43],[38,42],[47,34]],6,DOWN);
    turn(dark,x,-408,2,[[0,34],[18,34],[26,23],[1770,23]],12,DOWN);
    for(const y of [-2075,-1384,-717,707]){
      panel(M.iron,x,y,-30,176,53,159,7,2.1);
      for(const i of [-1,1])nut(x+61*i,y,50,10);
      disc(rail,x,y-18,21,32,36,UP,12);
    }
  }
  panel(dark,0,370,25,604,352,36,18,3.1,UP);
  panel(M.scale,0,351,192,581,35,22,4,2.09);
  return mountPrint(k.finish('선로 전원함  /  케이블 글랜드와 처마'));
}

export function gauge(reduced=false){
  const k=ironwork(reduced),{group,panel,bar,nut,screw,disc,turn}=k;
  face(k,405,2307,84,'level',gold,M.iron,false,20,false);
  group([0,1270,0],null,()=>face(k,516,169,81,'meter',white,dark,false,11));
  for(const a of [-1,1]){
    const x=a*765;
    panel(M.iron,a*174,82,-70,51,2750,62,6,2);
    panel(dark,x,180,-39,76,1950,117,9,2.62);
    panel(M.zinc,x,170,27,128,1810,22,13,3.26,null,{grid:92});
    for(const i of [-1,1]){
      panel(M.iron,x,170+881*i,14,156,93,86,14,2.3);
      for(const q of [-1,1])nut(x+38*q,170+881*i,58,13);
      nut(a*188,1109*i,42,9.6);
    }
    bar(M.scale,[x,991,38],[x,1411,136],43,48,6,2.13);
    panel(dark,a*400,1370,-6,68,94,155,8,2.13);
  }
  for(const h of [-799,-110,720]){
    panel(M.scale,-323,h,-27,203,61,136,7,1.78);
    panel(red,-325,h,51,227,46,49,6,3.12);
    for(const x of [-401,-257])nut(x,h,75,8);
  }
  panel(M.zinc,0,1429,14,1776,256,53,19,4.84,[-half+.066,0,0]);
  panel(M.iron,0,1418,138,1781,59,31,8,2.69);
  return mountPrint(k.finish('선로 수위계  /  침수 표시와 깨진 덮개'));
}

export function saddle(reduced=false,last=false){
  const k=ironwork(reduced),{panel,turn,nut,pipe,disc,sweep,bar,group}=k;
  if(last){
    panel(dark,0,0,149,301,325,302,23,4.91);
    panel(M.scale,0,0,304,284,293,31,18,2.4);
    panel(M.zinc,0,0,321,255,269,21,13,3.43);
    for(const i of [-1,1])for(const j of [-1,1])nut(i*98,j*104,332,12);
    for(const s of [-1,1])for(const z of [173,261])disc(M.iron,s*141,0,z,42,41,s>0?RIGHT:LEFT,6);
  }else{
    panel(M.iron,0,102,54,89,438,115,9,2.73);
    panel(M.scale,0,137,114,71,362,21,7,1.61);
    for(const y of [51,274])nut(0,y,124,13);
    panel(M.iron,0,-58,207,69,237,41,11,3.9,UP);
    panel(M.zinc,0,14,316,69,168,29,8,2.71);
    bar(rail,[0,219,123],[0,54,294],34,27,7,1.73);
    for(const z of [173,261]){
      // The two existing catenaries sit inside separate galvanized loops.
      const path=[];
      for(let i=0;i<=11;i++){
        const a=PI*i/11;
        path.push([0,34*sin(a),z-34*cos(a)]);
      }
      sweep(M.zinc,[[0,-46,z-34],...path,[0,-46,z+34]],7,8);
      for(const q of [-1,1])nut(0,-78,z+q*34,9,DOWN);
    }
  }
  return k.finish(last?'종단 연결함':'쌍선 고정대  /  케이블 새들');
}

export function marker(reduced=false,notice=false){
  const k=ironwork(reduced);
  if(notice)face(k,685,186,72,'notice',white,M.zinc,false,16);
  else{
    face(k,689,429,73,'bracket',gold,M.iron,false,20);
    for(const x of [-227,227]){
      k.panel(M.iron,x,0,-91,92,632,118,8,2.39);
      for(const j of [-1,1])k.nut(x,274*j,-32,12);
    }
  }
  return mountPrint(k.finish(notice?'선로 주의':'간선 회로 B-17'));
}
