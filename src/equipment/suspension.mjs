import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos} from './foundry.mjs';

const gray=[.174,.177,.166,37],enamel=[.449,.439,.371,37],iron=[.111,.119,.103,21];
export function trapeze(reduced=false){
  const k=ironwork(reduced),{turn,nut,pipe,panel,disc,sweep,bar}=k;
  // The beam soffit is at 4.81 m. A split clamp holds each 84 mm conduit
  // independently; paired suspension rods straddle the two runs.
  panel(iron,0,804,0,442,207,26,17,3.3,UP,{seg:3});
  panel(M.scale,0,784,0,402,104,21,7,2.1,UP);
  panel(gray,0,-64,0,514,43,94,11,3.43);
  panel(M.iron,0,-95,0,471,27,46,6,1.5);
  for(let s of [-1,1]){
    const x=170*s;
    pipe(gray,[x,-122,0],[x,786,0],15,10);
    for(let y of [-82,739]){
      turn(M.scale,x,y,0,[[0,23],[6,29],[24,29],[29,19],[52,18]],6,UP);
      nut(x,y-1,0,23,DOWN,iron,false);
    }
    panel(iron,x,765,0,92,62,114,12,2.41);
    for(const z of [-71,71])nut(x,791,z,14,DOWN);
    const u=s*85;
    turn(M.scale,u,0,0,[[-39,44],[-31,51],[27,51],[34,44]],14,null,false);
    const path=[[u-56,-81,0]];
    for(let j=0;j<=9;j++){
      const a=j*PI/9;
      path.push([u-56*cos(a),56*sin(a),0]);
    }
    sweep(M.zinc,[...path,[u+56,-74,0]],6,8);
    for(const i of [-1,1])nut(u+56*i,-82,0,11,DOWN,M.iron,false);
  }
  return k.finish('승강장 천장  /  두 줄 전선관 행거');
}
export function pipeClamps(reduced=false){
  const k=ironwork(reduced),{turn,panel,nut,pipe,disc}=k;
  // Local +X points into the retaining tile.
  panel(iron,87,0,0,72,425,106,9,2.56);
  panel(gray,46,0,0,43,387,88,7,3.5);
  for(const y of [-90,0,100]){
    turn(M.zinc,0,y,0,[[-25,25],[-22,32],[19,32],[24,24]],12,null,false);
    panel(M.scale,-39,y,0,22,56,49,7,1.62);
    nut(-51,y,0,9.7,LEFT);
    disc(iron,30,y,0,12.2,60,RIGHT,7);
  }
  for(const y of [-168,168])nut(25,y,0,15,LEFT,M.iron);
  return k.finish('반대편 벽  /  세 줄 케이블 수납 클램프');
}
export function lineCoupling(reduced=false){
  const k=ironwork(reduced),{turn,ring,panel,nut,disc}=k;
  for(const [i,x]of [-85,85].entries()){
    const z=i*293-144;
    k.fixture(()=>turn(iron,x,0,z,[[-131,42],[-126,49],[-92,50],[-87,46],[69,46],[76,51],[118,51],[127,44]],14,null,false));
    k.fixture(()=>turn(i?M.scale:gray,x,0,z,[[-54,47],[-51,59],[-46,62],[46,62],[52,58],[55,47]],12,null,false));
    for(const s of [-1,1]){
      panel(iron,x,-22,z+27*s,45,86,33,7,1.87);
      nut(x,-67,z+27*s,12,DOWN);
    }
    ring(M.scale,x,0,z+91,52,4,null,14,6);
  }
  return k.finish('천장 전선관  /  맞이음 슬리브');
}

export function serviceLead(reduced=false){
  const k=ironwork(reduced),{panel,pipe,sweep,turn,nut,cord,disc}=k;
  // Cable above the track arch. The earlier loose end retreated into
  // the tile; terminate it on insulated ceramic posts.
  for(const x of [350,1598,2946]){
    panel(iron,x,4239,-70,81,327,134,9,3.1);
    for(const y of [4114,4365])nut(x,y,0,13);
    for(let i=0;i<2;i++){
      const y=4191+94*i;
      disc(M.scale,x,y,-5,31,51,null,12);
      turn(enamel,x,y,46,[[0,27],[12,29],[16,17],[26,17],[34,34],[39,27],[48,19]],12);
      nut(x,y,92,12);
    }
  }
  for(let i=0;i<2;i++){
    const upper=i===1,y=4191+94*i;
    const p=upper?[[-512,3091,215],[-637,3523,192],[-674,3733,144],[-624,4053,133],[-551,4214,107],[-11,4276,82]]:
      [[-401,3085,218],[-413,3438,194],[-401,3781,154],[-348,4021,139],[-161,4152,89],[-12,4181,83]];
    const path=p.concat([[350,y,73],[952,y-63-44*i,64],[1598,y,73],[2247,y-41-23*i,73],[2946,y,73],
      [3180+i*55,4152+91*i,82],[3316+i*169,4073,62],[3343+i*174,3972,51]]);
    cord(i?'tyre':gray,path,i?16:22,10,3);
    turn(M.iron,3343+i*174,3951,51,[[0,46],[18,44],[41,29],[61,27]],14,UP);
  }
  panel(gray,3430,3806,-6,371,297,235,24,4.61);
  panel(M.iron,3430,3806,113,359,289,36,18,2.77);
  for(const s of [-1,1])for(const v of [-1,1])nut(3430+s*146,3806+v*112,132,11);
  return k.finish('터널 시그널  /  고정 애자와 인입구');
}

export function severedLead(reduced=false){
  const k=ironwork(reduced),{cord,turn,nut,panel,pipe,group}=k;
  panel(M.iron,4842,3771,0,154,126,159,11,3.11);
  for(const z of [-51,51])nut(4764,3773,z,13,LEFT);
  const path=[[4769,3773,0],[4687,3673,12],[4579,3493,30],[4610,2940,90],[4697,2489,302],
    [4746,1980,348],[4679,1380,290],[4685,1061,154],[4704,1013,116]];
  cord('tyre',path,17.1,11,5);
  for(let j=0;j<5;j++){
    const x=j*4-8,z=119+7*sin(j*1.713),w=12+j*3;
    const p=[4704+x,1016,z];
    const q=[4723+3*x,976+13*sin(j*3),z-w],r=[4729+3.71*x,935-j*7,z-w*3];
    pipe(j%2?'ferric':'tyre',p,q,5,7);pipe('copper',q,r,3.67,7);
  }
  return k.finish('잘린 통신선  /  갈라진 피복');
}
