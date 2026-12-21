import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {face,gold} from './wayfinding.mjs';

// Rear wall, world axes. Local z=0 at the tile face.
const steel=[.247,.243,.203,37],aluminium=[.438,.413,.334,21],
  zinc=[.317,.344,.336,37],iron=[.107,.137,.141,21];
function saddle(k,x,y,z,sense,diameter){
  const {turn,panel,nut}=k;
  k.group([x,y,z],sense,()=>{
    turn(steel,0,0,0,[[-29,diameter+4],[-23,diameter+13],[-16,diameter+14],
      [16,diameter+14],[23,diameter+13],[29,diameter+3]],12,RIGHT,false);
    panel(M.iron,0,0,-diameter-6,78,69,41,6,1.73);
    nut(0,0,-diameter-25,11,BACK,M.zinc,false);
  });
}
export function raceway(reduced=false){
  const k=ironwork(reduced),{panel,rim,pipe,disc,turn,sweep,nut,group,ring}=k;
  const xs=[726,2480,4089],zs=[-1242,-3110],end=4776;
  // Five separate routes keep their vertical order. The old middle paths
  // climbed over the next duct, passed through it and ended in free space.
  for(let j=0;j<5;j++){
    const h=2874+j*164,r=[51,44,54,45,53][j];
    const y=h-579,m=j%2?iron:steel;
    const points=[[405,h,-155],[864,h,-155],[1993,h+23,-155],[2480,h+31,-155],
      [3248,h+21,-155],[4089,h,-155],[4449,h,-155]];
    const radius=end-4449;
    for(let i=1;i<=8;i++){
      const a=half*i/8;
      points.push([4449+radius*sin(a),h-76*i/8,-155-radius*(1-cos(a))]);
    }
    points.push([end,h-126,-646],[end,h-236,-873],[end,h-379,-1204],[end,h-489,-1649],
      [end,y+28,-2366],[end,y,-3110],[end,y,-3899]);
    sweep(m,points,r,14);
    turn(M.scale,451,h,-155,[[-75,r+13],[-47,r+13],[-41,r+16],[-32,r+16],[-23,r+5],[4,r+5]],12,RIGHT);
    // Protective sleeve and a dark, recessed inside. Two slit sleeves
    // retain the copper cable tails and their end insulation.
    turn(shade(m,1.21),end,y,-3899,[[-66,r],[-53,r+8],[-12,r+8],[1,r+4],[3,r-6],[-4,r-8],[-81,r-8]],16,BACK,false);
    disc('night',end,y,-3821,r-6,9,BACK,14);
    if(j===1||j===4){
      const path=j===1?[[end,y,-3847],[4776,y-6,-3919],[4771,y-19,-3974],[4763,y-42,-4004],[4750,y-96,-4033],[4757,y-179,-4057]]:
        [[end,y,-3847],[4772,y+9,-3951],[4741,y+9,-4009],[4706,y-12,-4059],[4706,y-56,-4147]];
      sweep('rubber',path,18,10);
      const [x1,y1,z1]=path.at(-1);
      for(const lead of [-1,0,1]){
        const end=[x1+lead*19,y1-54+lead*7,z1-26+lead*17];
        pipe(['tyre','brass','ferric'][lead+1],[x1+lead*8,y1,z1],end,5.67,8);
        pipe('copper',end,[end[0]+lead*6,end[1]-14,end[2]-4],3.67,7);
      }
    }
    for(const x of xs)saddle(k,x,h+(x===2480?31:0),-155,null,r);
    for(const z of zs)saddle(k,end,z===-3110?y:h-390,z,[0,-half,0],r);
  }
  for(const x of xs){
    panel(M.iron,x,3224,-62,115,1157,135,9,3.22);
    panel(M.scale,x,3224,-231,64,1111,27,6,1.8);
    for(const y of [2749,3722]){
      panel(zinc,x,y,-158,65,64,154,9,3.07);
      nut(x,y,-246,18,BACK);
    }
  }
  for(const [i,z]of zs.entries()){
    const h=i?2621:2812;
    panel(M.scale,4864,h,z,131,1012,112,12,3.6);
    panel(M.iron,4703,h,z,29,989,77,8,2.43);
    for(const t of [-419,419]){
      disc(zinc,4844,h+t,z,28,164,LEFT,12);
      nut(4681,h+t,z,17,LEFT);
    }
  }
  // Termination trough at the parcel lift. It sits clear of the warning
  // plate and bridges the visible gap to the masonry.
  panel(iron,225,3201,-152,371,1063,296,19,4.72,null,{grid:91});
  panel('tyre',225,3201,-301,364,1055,35,14,3.14);
  panel(steel,225,3201,-335,394,1081,47,18,4.77,null,{grid:78});
  for(const i of [-1,1])for(const j of [-1,0,1])nut(225+i*154,3201+j*492,-358,13,BACK);
  for(let i=0;i<4;i++)panel(M.iron,222,2793+i*57,-381,224,28,66,9,2.11,[-.517,0,0]);
  panel(M.yellow,224,3425,-366,155,207,18,16,2.97,BACK,{art:105,grid:49});
  return k.finish('종착벽 케이블 덕트  /  노출된 동선과 새들');
}

export function twinRiser(reduced=false){
  const k=ironwork(reduced),{turn,pipe,panel,ring,nut,disc,group,bar}=k;
  for(const [i,x]of [-154.5,154.5].entries()){
    const metal=i?steel:zinc;
    pipe(metal,[x,16,0],[x,5280,0],87,22);
    for(const j of [0,1]){
      group([x,j?5259:0,0],j?DOWN:UP,()=>{
        turn(M.iron,0,0,0,[[0,146],[6,148],[21,148],[27,142],[33,116],[46,102],[88,101],[94,87]],24);
        for(let v=0;v<8;v++)nut(126*cos(tau*v/8+.218),126*sin(tau*v/8+.218),28,11);
      });
    }
    for(let j=0;j<7;j++){
      const y=671+690*j;
      turn(i%2?iron:M.scale,x,y,0,[[-46,89],[-39,104],[-31,110],[29,110],[39,104],[46,88]],18,UP);
      if(j%3===1){
        for(const s of [-1,1]){
          turn(M.zinc,x,y,0,[[s*3,114],[s*8,125],[s*26,125],[s*31,114]],22,UP,false);
          for(let a=0;a<6;a++){
            const t=tau*a/6+.237;
            nut(x+108*cos(t),y+30*s,108*sin(t),10,s>0?UP:DOWN);
          }
        }
      }else{
        turn(M.zinc,x,y,0,[[-25,107],[-23,113],[24,113],[26,106]],18,UP,false);
        for(let side of [-1,1]){
          panel(iron,x+side*114,y,0,48,71,49,8,2.3);
          nut(x+side*121,y,-26,13,BACK,M.zinc);
        }
      }
      if(j%3===0){
        panel(M.iron,x,y,234,192,166,63,9,2.72);
        panel(M.scale,x,y,144,72,63,140,4,1.87);
        for(const s of [-1,1])nut(x+s*64,y+51,202,13,BACK);
      }
    }
  }
  return k.finish('화물 승강기 입상관  /  플랜지와 고정 밴드');
}
