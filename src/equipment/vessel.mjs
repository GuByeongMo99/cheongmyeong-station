import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,BACK,half,PI,tau,sin,cos} from './foundry.mjs';
import {number,withDials} from './bridge-panel.mjs';

const marine=[.041,.084,.076,13],welt=[.387,.348,.263,13],slate=[.017,.043,.048,13];
const neutral=[.018,.03,.032,36],lamp=[.876,.754,.564,35];
export function pedestal(reduced=false){
  const k=ironwork(reduced),{turn,panel,group,pipe,sweep,nut,ring,disc,bar,cord}=k;
  // Gas lift and slotted slide on the deck. The seat floats clear of the
  // steering gear, the back stays below the seated eye at 1.72 m.
  disc('rubber',0,0,0,167,14,UP,32);
  turn(M.iron,0,0,0,[[11,163],[23,158,.622],[32,126],[51,94],[88,78],[209,73]],30,UP);
  for(let j=0;j<6;j++)nut(131*cos(tau*j/6),30,131*sin(tau*j/6),10,UP);
  disc('nickel',0,167,0,57,106,UP);
  disc('blackPaint',0,183,0,79,27,UP);
  panel(M.iron,0,258,0,479,311,49,24,8,UP);
  pipe('steel',[51,209,-73],[338,207,-129],13);
  pipe('rubber',[311,208,-124],[382,207,-137],22,16,{r2:26,lip:6});
  panel('rubber',0,299,0,792,533,47,89,12,UP,{grid:98});
  for(const s of [-1,1]){
    const x=s*317;
    panel(M.zinc,x,277,0,77,432,38,16,3,UP);
    sweep('steel',[[x,266,-119],[x,268,219],[x,275,273],[x,301,309],[x,356,333],[x,460,341],[x,749,384]],17,14);
    for(const y of [478,697]){
      const z=347+(y-478)*.148;
      panel(M.iron,x,y,z-21,77,85,29,11,5,[.145,0,0]);
      for(const d of [-1,1])nut(x+27*d,y,z-6,8);
    }
  }
  function pad(w,h,t,back){
    panel(slate,0,0,-14,w+17,h+19,54,72,21,null,{grid:76,seg:6});
    panel(marine,0,0,15,w,h,t,76,31,null,{grid:61,seg:7});
    const f=t*.5+10;
    k.rim(welt,0,0,f-18,w-8,h-8,76,6.1,6.1,1.9,null,7);
    // Skinned over individual foam bolsters. Recessed, narrow welts.
    const count=back?7:9,dx=(w-94)/count;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*dx;
      const edge=!j||j===count-1;
      panel(shade(marine,.947+.06*cos(j*2.14)),x,0,f-9,dx+2,h-55,edge?83:69,
        dx*.447,edge?29:22,null,{grid:90,seg:5});
    }
    for(const sign of [-1,1]){
      const y=sign*(h*.5-19),l=w*.5-64;
      cord(welt,[[-l-13,y*.958,f-7],[-l,y,f+2],[0,y,f+4],[l,y,f+2],[l+13,y*.958,f-7]],3.31,8);
    }
  }
  group([0,357,-15],UP,()=>pad(791,547,104,false));
  group([0,613,269],[.145,PI,0],()=>pad(784,402,89,true));
  panel('web',0,627,319,405,209,24,33,9,[.145,0,0]);
  panel('web2',0,701,333,418,38,19,11,4,[.145,0,0]);
  for(const d of [-1,1])nut(176*d,699,344,10,null,'nickel');
  return k.finish('해솔호 · 레일식 조타 의자');
}
export function lazarette(reduced=false){
  const k=ironwork(reduced),{panel,pipe,bar,nut,sweep,cord,group,disc,turn,ring}=k;
  // Transom bench, lamp post, battery box and cleat. Origin on centreline
  // on the back of the timber, height from calm water, depth towards bow.
  for(const s of [-1,1]){
    panel(M.iron,s*652,441,-238,48,501,56,13,3,UP);
    k.gusset(M.iron,s*661,472,-102,342,188,18,[PI,half,0,'YXZ']);
  }
  for(let i=0;i<4;i++){
    const y=499+(i===1?2:0),z=-53-i*127;
    panel(shade(M.oak,.929+.136*cos(i*1.22)),0,y,z,1507,124,64,13,3.9,UP,{grid:116,seg:3});
    for(const s of [-1,1])disc('gun',s*647,y+31,z,10,4,UP,10,1.43);
  }
  group([447,531,-366],[0,.024,0],()=>{
    panel('tyre',0,11,0,472,339,21,31,6,UP);
    panel(M.vermilion,0,124,0,454,311,233,39,17,UP,{grid:60,seg:5});
    panel('rubber',0,221,0,468,332,47,38,13,UP);
    panel('chalk',0,269,0,477,341,74,46,17,UP,{grid:61,seg:6});
    k.rim('chalk',0,305,0,429,294,41,12,13,4,UP);
    panel('rubber',0,304,0,214,93,7,34,2,UP);
    sweep('rubbed',[[-87,304,16],[-87,328,12],[-67,337,11],[69,337,11],[87,328,13],[87,303,16]],9.8,10);
    for(const s of [-1,1]){
      panel('web',s*146,305,0,37,343,13,6,2,UP);
      for(const j of [-1,1]){
        panel('web',s*146,155,j*166,37,305,12,5,1.83);
        panel(M.iron,s*146,211,j*174,57,57,19,9,3);
        pipe('steel',[s*146-26,212,j*185],[s*146+26,212,j*185],6,10);
      }
    }
    panel(neutral,0,131,156,193,53,11,11,2,null,{art:number('license')});
  });
  group([-669,531,-211],null,()=>{
    disc(M.zinc,0,0,0,57,24,UP,16);
    turn(M.iron,0,0,0,[[23,51],[66,34],[123,31]],16,UP);
    pipe('steel',[0,121,0],[0,1507,0],19,16,{r2:15});
    for(const [y,r]of [[114,39],[659,24],[704,26],[1471,32]])disc('rubber',0,y,0,r,27,UP,16,2.96);
    disc(M.black,0,1495,0,54,52,UP,22,6);
    turn(lamp,0,0,0,[[1541,45],[1562,46],[1624,44],[1636,36],[1641,22]],24,UP);
    for(let j=0;j<4;j++)ring('ivory',0,1559+j*18,0,46,2.76,UP,20,5);
    disc('steel',0,1633,0,48,11,UP);
    disc('rubber',0,1644,0,24,7,UP);
    for(let j=0;j<3;j++)nut(41*cos(tau*j/3),23,41*sin(tau*j/3),8.6,UP);
  });
  for(const s of [-1,1]){
    const b=632*s;
    bar(M.zinc,[b,562,-32],[b,565,47],48,41,8,4);
    bar(M.iron,[b,568,40],[b*.489,572,40],32,27,8,4);
    for(const x of [b,b*.53])nut(x,580,40,8.9,UP);
  }
  return withDials(k.finish('해솔호 · 선미 작업대와 정박등'));
}
