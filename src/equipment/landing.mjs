import {UP,RIGHT,LEFT,DOWN,BACK,half,PI,cos,sin,tau} from './foundry.mjs';
import {finish as M,shade,ironwork} from './ironwork.mjs';
import {seeded} from '../scene/kit.mjs';

// A 2.21 m pinned bay. Build each rail and stanchion once. +Z faces the
// passenger, so +X points back along the wharf toward descending pier U.
export function stanchion(reduced=false){
  const k=ironwork(reduced),{disc,turn,nut,shoe,panel,ring,group,pipe,gusset}=k;
  shoe(0,0,0,223,217,19,19,M.zinc);
  for(let j=0;j<4;j++)group([0,23,0],[0,j*half,0],()=>gusset(M.iron,42,0,0,49,94,8));
  // The raked foot and pressed rain cap are separate from the tube.
  turn(M.ash,0,23,0,[[0,52.5],[13,52.5,.5],[17,48.4,.29],[228,48.4],[246,45,.33],
    [1101,45,.26],[1119,45,.81]],20,UP);
  ring(M.scale,0,43,0,48,2.63,UP);
  disc(M.slate,0,1108,0,49.4,11.7,UP,20,2.4);
  turn(M.zinc,0,1118,0,[[0,50],[6,50,.82],[10.5,47,.78],[15,36,.08],[21,13]],20,UP);
  for(const y of [483,1060]){
    turn(M.iron,0,y-52,0,[[0,47,.41],[3,54,.93],[11,54,.32],[16,51],[88,51],[94,54,.42],[102,54,.68],[104,47]],18,UP);
    panel(M.slate,0,y,51,118,90,39,15,4,null,{seg:3});
    // A forged saddle and two clamp ears at both ends of the pipe.
    pipe(M.zinc,[-68,y,77],[68,y,77],46.4,20,{lip:3.3});
    for(const d of [-1,1]){
      const x=d*58;
      disc(M.iron,x-7,y,77,49.5,14,RIGHT,18,2.6);
      panel(M.zinc,x,y+46,77,26,21,77,5,3);
      nut(x,y+46,116,7.5);
    }
    for(const d of [-1,1])nut(d*48,y,11,9.4,d>0?RIGHT:LEFT);
  }
  disc(M.yellow,0,311,0,46.12,57,UP,20,.694);
  disc(M.navy,0,302,0,46.63,10,UP,20,.743);
  return k.finish('침수 경사로 · 고정식 지주');
}
export function boom(reduced=false){
  const k=ironwork(reduced),{group,disc,pipe,turn,nut,panel}=k;
  for(const [top,y]of [483,1060].entries()){
    const radius=top?38:31;
    // Each pipe stops inside its sockets. Bands wrap round it.
    pipe(top?M.signal:M.vermilion,[-1051,y,77],[1051,y,77],radius,top?22:16,{cap:false});
    for(const dir of [-1,1]){
      for(const [s,w,c] of [[941,82,M.chalk],[903,18,M.chalk],[999,41,M.iron]]){
        disc(c,s*dir-(dir<0?w:0),y,77,radius+(s>990?2.74:1.61),w,RIGHT,18,.41);
      }
      disc(M.scale,dir>0?993:-1001,y,77,radius+3.36,8,RIGHT,18,.89);
    }
  }
  return k.finish('주황 도장 강관 · 반사띠');
}
export function closedNotice(reduced=false){
  const k=ironwork(reduced),{group,panel,turn,nut,disc,ring,cord,link,chain,pipe,rim}=k;
  // Folded flange of an anodized plate. The face carries the print; a
  // second sheet of geometry would z-fight with it from a passing boat.
  const w=1816,h=332;
  group([0,1059,146],[.023,.002,-.012],()=>{
    panel(M.slate,0,0,0,w,h,19,34,4.8,null,{seg:6,grid:74});
    rim(M.zinc,0,0,8.2,w+3,h+3,35,11,15,3.31,null,5);
    panel(M.black,0,0,10.47,w-27,h-27,6,21,2);
    panel(M.yellow,0,0,13.7,w-38,h-38,4.7,19,1.21,null,{art:101,grid:51,seg:6});
    for(const sign of [-1,1]){
      const x=sign*706;
      panel(M.iron,x,0,-24,77,278,33,11,3.17);
      panel(M.zinc,x,0,-36,48,225,18,8,2.371);
      // A U-bolt wraps the top tube and terminates on the channel.
      cord(M.zinc,[[x,56,-28],[x,52,-81],[x,36,-108],[x,0,-121],[x,-36,-108],[x,-53,-82],[x,-54,-27]],8.3,9,3);
      for(const dy of [-1,1]){
        nut(x,dy*104,16.61,12.3,null,M.zinc);
        nut(x,-dy*105,-43,11.9,BACK);
        const u=sign*855,j=dy*117;
        disc(M.scale,u,j,16.081,13,1.173,null,14);
        k.screw(u,j,17.07,8.73,null,M.zinc,false);
      }
    }
    // Rolled return edge at the bottom.
    pipe(M.iron,[-853,-156,17],[853,-156,17],4.05,8);
    for(const sign of [-1,1])nut(sign*32,138,16.6,5.3);
  });
  // The retaining chain hangs from welded eyes under the sign, fastened
  // through a real shackle. It does not float between the two guard rails.
  for(const x of [-652,652]){
    k.fixture(()=>disc(M.iron,x,912,145,27,39,DOWN,14,2.8));
    k.fixture(()=>ring(M.iron,x,851,145,28,7.14,RIGHT,18));
  }
  chain(M.iron,-652,843,145,1304,183,30,6.4);
  group([0,648,145],[0,.041,-.109],()=>{
    cord(M.zinc,[[-24,-27,0],[-23,20,0],[-18,32,0],[0,39,0],[18,32,0],[23,20,0],[24,-27,0]],6.7,10,4,'hanger');
    k.fixture(()=>panel('brass',0,-35,0,77,63,35,10,3.76,null,{seg:4}));
    k.fixture(()=>panel('rubber',0,-64,0,79,13,36,4.7,2.12));
    disc(M.iron,0,-39,18,12.1,3.47,null,14);
    panel('night',0,-41,21.482,4.87,9,1,1.89,.3);
  });
  return k.finish('침수 경사로 · 법랑 경고판과 잠금 사슬');
}

export function column(reduced=false){
  const k=ironwork(reduced),{panel,disc,turn,ring,shoe,gusset,group,nut,cord}=k;
  shoe(0,0,0,417,412,38,31,M.slate);
  turn(M.mint,0,41,0,[[0,151],[12,154,.31],[32,154,.52],[38,141,.84],[46,126],[56,119,.19],[133,116],[577,116,.19]],32,UP);
  turn(M.chalk,0,612,0,[[0,115,.34],[59,115],[190,114],[1671,113.5],[2672,112.7,.261],[2794,114]],32,UP);
  for(let j=0;j<4;j++)group([0,42,0],[0,j*half+PI*.25,0],()=>{
    gusset(M.slate,110,1,0,104,179,16);
    nut(155,67,8,9,null,M.zinc);
  });
  ring(M.scale,0,86,0,142,4.7,UP,28);
  for(const [m,y,h,r]of [[M.navy,535,11,118.6],[M.yellow,546,76,118],[M.scale,622,8,117],[M.zinc,623,6,118.6],
                         [M.slate,2432,64,121],[M.zinc,2440,8,122],[M.scale,3128,39,127],[M.iron,3165,88,169]]){
    disc(m,0,y,0,r,h,UP,32,1.56);
  }
  panel(M.iron,0,3326,0,376,436,203,29,7,UP);
  // Conduit, saddle clips and inspection hatch on the inboard side.
  group([0,0,0],BACK,()=>{
    const x=72,z=105;
    cord(M.slate,[[x,3185,z],[x,2787,z],[x,2245,z],[x,1550,z],[x,839,z],[x,257,z],[85,133,121],[107,95,144],[125,35,156]],12,10,3);
    for(const y of [354,885,1820,2358,2950]){
      panel(M.zinc,x,y,z,53,27,32,8,2);
      for(const i of [-1,1])nut(x+17*i,y,z+16,5);
    }
    group([0,0,0],[0,-.413,0],()=>{
      panel(M.slate,0,817,106,121,214,26,17,5);
      panel('tyre',0,817,121,117,206,12,17,2.62);
      panel(M.ash,0,817,133,121,211,13,19,4);
      panel(M.navy,0,821,140,87,57,2,4,.612,null,{art:102});
      for(const i of [-1,1])for(const j of [-1,1])k.screw(43*i,817+83*j,140,6.3,null,M.iron);
      for(let j=0;j<4;j++)panel(M.iron,0,773-j*8,140,62,4.2,4.42,1.7,.83);
    });
  });
  return k.finish('선착장 · 분체도장 기둥과 전선관');
}
