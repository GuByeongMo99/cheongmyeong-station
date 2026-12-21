import {UP,RIGHT,LEFT,BACK,DOWN,PI,half,tau,sin,cos} from './foundry.mjs';
import {finish as M,ironwork,shade} from './ironwork.mjs';
import {withTickets,printNo} from './counter.mjs';
import {seeded} from '../scene/kit.mjs';

// A shallow folded return, dark rubber bead and the actual painted face.
// Artwork is on the front cap, never on a competing, almost coplanar quad.
function notice(k,x,y,z,w,h,art,hung=false){
  const {group,panel,rim,disc,nut,pipe}=k;
  group([x,y,z],null,()=>{
    const t=hung?47:26,b=hung?17:11;
    panel(hung?M.mint:M.slate,0,0,-t*.5,w+2*b,h+2*b,t,21,5,null,{seg:3});
    rim(M.iron,0,0,-3,w+2*b+3,h+2*b+3,22,17,b,3.846,null,4);
    panel('rubber',0,0,3,w+4,h+4,8,12,1.8);
    panel(M.chalk,0,0,8.51,w-5,h-5,6.51,13,1.267,null,{art,seg:4,grid:hung?168:107});
    for(const d of [-1,1]){
      for(const s of [-1,1]){
        const dx=d*(w/2-28),dy=s*(h/2-28);
        nut(dx,dy,11.7,hung?11:8,null,M.zinc);
        disc(M.slate,dx,dy,-t,19.7,64,BACK,10);
      }
      if(hung)for(const p of [-1,1]){
        const u=d*(w*.5+14),v=p*(h*.312);
        disc(M.iron,u,v-73,5,21,146,UP,14,2);
        disc(M.zinc,u,v-43,5,23,61,UP,14,2);
        panel(M.iron,u-18*d,v,13,61,81,13,7,2.2);
        nut(u-d*32,v,18,9.75);
      }
    }
    if(hung)for(const d of [-1,1]){
      const u=d*w*.347;
      pipe(M.iron,[u-89,h*.5,8],[u+89,h*.5,8],16,14,{lip:1.68});
      panel('brass',u,h*.5+9,13,61,52,19,6,2);
      k.screw(u,h*.5-7,23,6);
    }
  });
}

export function information(reduced=false,map=false){
  const k=ironwork(reduced),{bar,shoe,panel,pipe,disc,nut,group}=k;
  for(const dir of [-1,1]){
    const x=dir*1367;
    shoe(x,0,-57,232,276,27,22,M.slate);
    bar(M.mint,[x,26,-57],[x,2722,-57],108,112,15,3);
    panel(M.slate,x,171,-57,124,294,125,17,5);
    for(const y of [284,1168,1396,2603]){
      panel(M.zinc,x,y,-11,143,68,44,7,2.78);
      nut(x+58,y,6,9);
      nut(x-58,y,6,9);
    }
    bar(M.iron,[x,2437,-85],[x,2716,185],32,40,4.6,2);
    for(let j=0;j<3;j++)pipe(M.iron,[x+dir*81,244+j*82,22],[x+dir*81,244+j*82,48],9,8);
  }
  // Vertical tongue-and-groove planking. The lower apron is a separate
  // part with a drain edge, no overlap under the enamel frame above it.
  for(let i=0;i<15;i++){
    const x=(i-7)*211;
    panel(shade(M.mint,.75+.163*sin(i*.744)),x,715,15,207,1131,48,6,2.43,null,{seg:1});
  }
  for(const y of [154,1252])bar(M.slate,[-1604,y,47],[1604,y,47],57,76,6,2);
  const h=map?1251:1174;
  notice(k,0,1970,123,3132,h,printNo(map?'route':'letter'),true);
  panel(M.slate,0,2715,56,3311,402,42,19,6,UP);
  panel(M.zinc,0,2688,244,3301,57,28,12,3.7);
  return withTickets(k.finish(map?'청명강 여객선 · 노선도':'안전 게시판 · 승선 전 확인'));
}
export function shutter(reduced=false){
  const k=ironwork(reduced),{panel,nut,bar,pipe,disc,ring}=k;
  const rf=seeded(914151);
  for(let i=0;i<16;i++){
    const y=1022+121*i;
    const widths=i<8?[[-1042,4415],[2895,708]]:[[0,6490]];
    for(const [x,w]of widths){
      const coat=shade(M.mint,.621+.218*rf());
      panel(coat,x,y,-11,w,121,141,9,5,null,{seg:2});
      panel(shade(M.mint,.855),x,y+47,61,w-10,21,16,6,2.3,null,{seg:1});
    }
  }
  for(const x of [-3151,-1526,-211,1179,2541,3144]){
    const jamb=x===1179||x===2541;
    const m=jamb?M.zinc:M.iron;
    bar(m,[x,993,69],[x,2946,69],68,87,9,3);
    bar(M.slate,[x,992,34],[x,2932,34],94,41,6,3);
    for(const y of [1043,1426,1822,2368,2846])nut(x,y,103,11);
    if(jamb){
      panel('rubber',x+(x>2000?-1:1)*42,1470,29,19,919,97,8,3);
      for(const s of [-1,1])bar(m,[x+s*28,998,-111],[x+s*28,1912,-111],17,23,4,1.43);
    }
  }
  // Final slat of the rolled shutter, the latch and a pull strap.
  panel(M.slate,1860,1928,16,1305,81,207,14,4);
  panel('rubber',1860,1889,9,1302,23,183,13,2.381);
  for(const side of [-1,1]){
    const x=1860+side*442;
    panel(M.zinc,x,1915,124,114,119,12,8,2);
    for(const d of [-1,1])nut(x+d*38,1914,132,8.15);
    disc(M.iron,x-41,1882,149,13,84,RIGHT,12);
  }
  k.cord('web',[[2312,1914,127],[2302,1823,164],[2277,1705,142],[2317,1664,152],[2355,1730,166],[2340,1905,127]],9,6,4);
  notice(k,66,2411,193,3198,552,107);
  notice(k,158,1529,181,1265,718,printNo('notice'));
  notice(k,-1815,1558,183,930,1063,printNo('times'));
  // A glint under the drip lip, sockets on the back. Separate pipe run.
  pipe(M.slate,[-3169,2846,158],[2934,2846,158],25,16);
  for(const x of [-2962,-2111,-1242,-62,1155,2681]){
    panel(M.zinc,x,2841,132,51,91,73,8,2);
    nut(x,2874,169,7.79);
  }
  return withTickets(k.finish('강나루 매표소 · 창틀과 시간표'));
}

function fan(k){
  const {turn,disc,ring,panel,cord,group,nut,pipe}=k;
  panel('rubber',0,5,0,264,221,11,64,3,UP);
  panel(M.chalk,0,25,0,273,216,37,63,11,UP);
  for(let i=-1;i<=1;i++)panel(i>0?M.plum:M.mint,29*i,44,61,24,32,11,6,3,UP);
  turn(M.mint,0,39,-58,[[0,59],[11,48],[24,34],[74,19],[247,19],[260,32]],18,UP);
  disc(M.iron,0,273,-58,28,45,UP,18);
  group([0,304,19],[-.066,-.404,0],()=>{
    turn(M.chalk,0,0,0,[[-163,26],[-147,62],[-129,69],[-39,69],[-36,65],[-22,49]],24);
    disc(M.iron,0,0,-37,18,66,null,16);
    for(let i=0;i<4;i++)group([0,0,1],[0,0,i*half+.4],()=>{
      panel(M.mint,51,88,0,114,168,9,49,2.1,[.328,.041,-.54],{seg:5});
    });
    for(const z of [-9,7])ring(M.zinc,0,0,z,211,4.57,null,40);
    for(const r of [66,133,186])ring(M.iron,0,0,76-r*.232,r,2.68,null,38);
    for(let i=0;i<(k.reduced?8:26);i++){
      const t=tau*i/(k.reduced?8:26);
      const p=(r,z)=>[r*cos(t),r*sin(t),z];
      k.sweep(M.zinc,[p(54,-54),p(193,-28),p(211,-7),p(211,9),p(194,31),p(51,69)],2.67,5);
    }
    disc(M.zinc,0,0,58,58,18,null,28,3.743);
    disc(M.mint,0,0,75,49,8,null,28,3);
    panel('brass',0,0,84,49,6.73,5,3,1.39);
  });
  cord('rubber',[[-56,11,-47],[-114,3,-97],[-173,4,-131],[-229,3,-169],[-291,4,-244]],4.8,7);
}
export function files(reduced=false){
  const k=ironwork(reduced),{pipe,nut,disc,group,panel,ring,bar,shoe}=k,r=seeded(78243);
  for(const s of [-1881,69,1881]){
    for(const z of [-288,256]){
      shoe(s,-1204,z,158,113,18,19,M.iron,2);
      bar(M.slate,[s,-1182,z],[s,1130,z],38,44,5,1.82);
      for(const y of [-76,644])nut(s,y,z+22,9);
    }
    for(const y of [-78,642])bar(M.iron,[s,y,-307],[s,y,288],46,45,6,1.89);
  }
  for(const y of [-655,-28,692,1108])panel(shade(M.oak,.83),0,y,0,3926,639,56,14,3.17,UP,{seg:2});
  for(let i=0;i<18;i++){
    const x=1296-134*i,h=353+Math.round(r()*71),width=89+r()*40,z=23+r()*29;
    if(Math.abs(x-69)<90||i===8)continue;
    const mat=i%6===1?'saddle':i%5===3?'canvas':'vinyl';
    const tilt=i===7?.149:i===9?-.066:(r()-.5)*.019;
    group([x,Math.abs(tilt)*width*.5,z],[0,r()*.059,tilt],()=>{
      panel([.462,.347,.22,32],0,h*.5,-14,width-11,h-25,231,5,1.36,null,{seg:2});
      panel(mat,0,h*.5,107,width,h,33,12,3.7,null,{seg:3});
      for(const s of [-1,1])panel(mat,s*(width*.5-3),h*.5,-16,6,h,272,2,1.6,null,{seg:1});
      panel([.65,.489,.311,32],0,h*.694,125,width-19,64,3.62,5,1.1,null,{art:111,seg:2});
      disc('night',0,83,125,15.3,3.2,null,14);
      ring('latch',0,83,129,16.6,3.136,null,16);
      panel('flax',0,h-31,124,width-16,6.6,1.4,1.6,.4);
    });
  }
  group([1524,0,5],null,()=>fan(k));
  for(let i=0;i<4;i++)group([931+i*11,720+i*66,5],[0,.17*i-.321,0],()=>{
    panel('saddle',0,32,12,433,332,63,22,7,UP);
    panel([.667,.53,.36,32],0,33,177,399,43,5,9,1.93);
  });
  return k.finish('매표소 서가 · 운항 일지와 선풍기');
}
