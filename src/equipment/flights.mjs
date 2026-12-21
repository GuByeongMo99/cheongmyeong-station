import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,half,cos,sin,PI} from './foundry.mjs';
const rail=[.273,.283,.244,21],foot=[.169,.158,.127,21],coil=[.328,.213,.077,21];
const travel=7800,rise=4420;
function socket(k,x,ground,y,z,h=26,count=4){
  const {panel,disc,nut,turn}=k;
  // Cupped foot and anchor bolts. Keep the flat seat wholly on a tread.
  panel(M.scale,x,ground+4,z,126,116,9,16,2.3,UP,{seg:3});
  panel(foot,x,ground+15,z,121,112,18,13,2.7,UP,{seg:3});
  for(const a of [-1,1])for(const b of count===4?[-1,1]:[0])
    nut(x+43*a,ground+24,z+38*b,8,UP,M.iron,false);
  turn(rail,x,ground+23,z,[[0,37],[8,38,.72],[16,35],[24,28],[51,27],[53,h],[y-ground-25,h]],14,UP);
  disc(M.iron,x,y-69,z,h+4,39,UP,14);
}
export function banister(reduced=false){
  const k=ironwork(reduced),{panel,turn,disc,nut,sweep,bar,pipe,group}=k;
  const slope=rise/travel,angle=Math.atan(slope);
  // Two connected returns; ends tuck under the handgrip. Knuckles
  // meet both straight sections tangent to their centre lines.
  const path=[[264,239,0],[302,249,0],[329,271,0],[347,303,0],[352,338,0],[352,974,0],
    [346,1006,0],[326,1037,0],[289,1055,0],[252,1060,0],[52,1060,0],
    [16,1064,0],[-19,1074,0],[-48,1088,0],[-travel+51,5451,0],
    [-travel+20,5466,0],[-travel-14,5476,0],[-travel-46,5480,0],
    [-travel-460,5480,0],[-travel-495,5472,0],[-travel-523,5454,0],
    [-travel-542,5422,0],[-travel-549,5377,0],[-travel-549,5363,0]];
  sweep(rail,path,34.6,20);
  // The bottom return stops at a short brace at the first post.
  sweep(rail,[[-139,279,0],[-112,261,0],[-83,245,0],[-51,239,0],[266,239,0]],26,14);
  sweep(foot,[[-123,274,0],[-travel+36,4600,0],[-travel-33,4619,0],[-travel-330,4619,0]],26,14);
  turn(M.iron,-travel-549,5368,0,[[0,34],[23,36],[29,31,.83],[32,24],[33,8]],18,DOWN);
  disc(foot,-travel-340,4619,0,26,22,RIGHT,14);
  group([0,1060,0],[0,0,-angle],()=>{
    // Socketed lengths joined by dark compression sleeves.
    for(const d of [1927,4881,7181]){
      turn(M.iron,-d,0,0,[[-54,35],[-48,38],[-39,39],[39,39],[48,38],[53,35]],18,RIGHT);
      for(const i of [-1,1])disc(rail,-d+32*i,0,0,40,6,RIGHT,16);
    }
  });
  for(let i=0;i<=13;i++){
    const x=-139-i*600,ground=Math.min(4420,170+340*i),y=1060+Math.min(rise,-slope*x);
    socket(k,x,ground,y,0,22,i%4===0?4:2);
    turn(i===0||i===13?M.yellow:M.iron,x,ground+91,0,
      [[0,23],[6,25],[36,25],[42,23]],12,UP);
    if(i===0||i===13)disc(M.iron,x,y-118,0,26,26,UP,12);
    // Split clamps rotate to the actual stringer pitch.
    const q=210+Math.min(rise,-slope*x);
    group([x,q,0],[0,0,i===13?0:-angle],()=>{
      disc(M.iron,-35,0,0,30,70,RIGHT,12);
      for(const j of [-1,1])nut(0,0,j*26,8,j>0?null:[0,PI,0],M.zinc,false);
    });
  }
  return k.finish('계단  /  절곡 손잡이와 하부 연결대');
}

export function noses(reduced=false,outside=false){
  const k=ironwork(reduced),{panel,group,nut,disc,screw,pipe}=k;
  const w=outside?46:64,h=outside?24:27,lip=outside?4:8;
  const top=outside?5:3;
  // Six and a half metres of separate stone nosings would produce
  // hairline depth fights. A single rolled channel fills the cut recess.
  for(let i=0;i<13;i++){
    const x=-300*i-w/2+lip,y=170+170*i;
    group([x,y+top,0],[0,half,0],()=>{
      panel(M.iron,0,-h*.5,0,4322,w,h,6,2.2,UP,{seg:2});
      panel(M.zinc,0,-.42,w*.5-5,4316,9,4,3,1.4,UP,{seg:2});
      for(const j of [-1,1]){
        panel('rubber',0,1,j*w*.176,4312,w*.241,3,2,1.25,UP,{seg:1});
        if(!reduced)for(const a of [-1,1])disc(foot,a*1916,1,j*w*.171,5,2,UP,7);
      }
      for(const u of [-2067,2067]){
        panel(i===0||i===12?M.yellow:rail,u,-1.7,0,184,w-2,12,5,1.22,UP,{seg:2});
        for(const q of [-1,1])nut(u+64*q,4.3,0,5,UP,foot,false);
      }
    });
  }
  return k.finish('계단  /  금속 논슬립과 고무 인서트');
}

export function pitRail(reduced=false){
  const k=ironwork(reduced),{panel,group,nut,turn,disc,sweep,pipe,cord,screw}=k;
  // Origin at the top of seven maintenance steps, +X down the track.
  const drop=1220/7;
  const path=[[-88,974,0],[-81,1024,0],[-61,1051,0],[-24,1065,0],[11,1061,0],[56,1041,0],
    [2402,-131,0],[2447,-153,0],[2481,-165,0],[2503,-183,0],[2517,-217,0]];
  sweep(rail,path,34,18);
  for(let i=0;i<=7;i++){
    const x=i*350+(i===7?59:74),y=i===7?-1220:-(i+.52)*drop;
    const h=1065-i*drop-42;
    socket(k,x,y,h,0,21,2);
    if(i===0||i===7){
      panel(M.yellow,x,h-138,0,53,108,53,12,3.2);
      panel(M.iron,x,h-157,28,37,16,6,4,1.52);
    }
    if(i<7){
      const z=-836;
      panel(foot,i*350+23,y-11,z,1778,67,29,9,3.3,[-half,half,0,'YXZ'],{seg:3});
      for(let j=0;j<3;j++){
        const arm=i*350+j*15+9;
        pipe(j===1?M.yellow:'rubber',[arm,y+3,35],[arm,y+3,-1709],4.3,7);
      }
    }
  }
  sweep(rail,[[-88,989,0],[-87,847,0],[-76,814,0],[-47,793,0],[3,775,0],[74,758,0]],27,12);
  pipe(M.iron,[74,704,0],[2509,-507,0],18,12);
  // Egress guard. Posts belong on the platform side of the stair cut.
  const dz=-1786;
  sweep(rail,[[6,7,dz],[6,888,dz],[16,942,dz],[38,976,dz],[74,996,dz],[136,1000,dz],
    [6240,1000,dz],[6275,990,dz],[6317,963,dz],[6334,926,dz],[6334,14,dz]],34,16);
  for(let i=0;i<=4;i++){
    const x=6+i*1582;
    if(i!==0&&i!==4)socket(k,x,0,1002,dz,28);
    else k.shoe(x,0,dz,142,134,22,16,M.iron,4);
    for(const y of [329,695]){
      disc(M.iron,x-46,y,dz,32,92,RIGHT,14);
      nut(x,y,dz+32,9);
    }
  }
  for(const y of [329,695])pipe(foot,[6,y,dz],[6334,y,dz],22,13);
  panel(M.iron,3191,104,dz,6328,114,31,9,2.11);
  return k.finish('보수 계단  /  선로 진입 난간과 단부');
}
