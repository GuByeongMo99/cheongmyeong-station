import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {green,white} from './wayfinding.mjs';

const enamel=[.042,.173,.143,37],steel=[.294,.328,.337,21],paint=[.272,.236,.196,37];

export function entrance(reduced=false){
  const k=ironwork(reduced),{group,panel,turn,pipe,sweep,rim,nut,disc}=k;
  // Local +Z is the river. The two printed return faces attach to the
  // lighting frame, with end access plates and open weep holes beneath.
  panel(shade(enamel,.74),0,3044,0,4936,737,243,44,8.13,null,{grid:228,seg:5});
  for(const s of [-1,1]){
    const front=s>0,w=front?3786:3147;
    group([0,3044,s*116],front?null:BACK,()=>{
      rim(steel,0,0,7,4981,772,47,56,22,4);
      panel('rubber',0,0,16,4942,727,18,24,3.23);
      panel(enamel,0,0,30,4927,711,22,21,3.29,null,{grid:161});
      panel(shade(green,.902),0,0,43,w,633,9,14,1.779,null,
        {grid:78,art:quayInk(front?'concourse':'exit',true),seg:3});
      for(const i of [-1,1]){
        const x=i*2337;
        panel(steel,x,0,46,132,691,28,11,3.44);
        for(const y of [-298,-94,94,298])nut(x,y,60,12.1);
      }
    });
    for(const j of [-1,1]){
      const y=3044+j*271,x=2197*s;
      nut(x,y,163,11);
      nut(x,y,-163,11,BACK);
    }
    const x=2287*s;
    panel(M.iron,x,2622,0,228,171,236,18,5.8);
    for(const j of [-1,1]){
      panel(M.scale,x,2632,j*146,201,197,52,9,3.4);
      for(const dx of [-61,61])nut(x+dx,2604,j*172,14,j===1?null:BACK);
    }
    for(let i=0;i<3;i++)panel(M.black,s*(1956+81*i),2667,27,47,13,113,5,2.13);
  }
  // Folded drip edge throws water past the rubber extrusion.
  panel(steel,0,3433,16,5073,463,45,43,4.66,UP,{grid:183});
  panel(M.iron,0,3417,238,5031,76,19,7,3.2);
  for(let j=0;j<14;j++)nut(-2350+j*361.54,3416,246,9);
  sweep('rubber',[[2481,3127,0],[2519,3118,0],[2553,3078,-10],[2576,3015,-19],
    [2593,2911,-76],[2598,2832,-104],[2601,2776,-139],[2598,2767,-249]],14,10);
  return mountPrint(k.finish('청명역 1번 출구  /  양면 함체와 빗물받이'));
}

const slope=Math.atan(3.97/7.8),stride=1157/cos(slope);
export function raftersStairs(reduced=false){
  const k=ironwork(reduced),{group,turn,nut,bar,panel,disc,gusset,pipe,sweep}=k;
  group([0,0,0],[slope,0,0],()=>{
    // Span from the masonry at each side, including one sheared crossbar.
    for(const sign of [-1,1]){
      const x=sign*2093;
      for(const y of [0,158])panel(M.scale,x,y,-3237,147,98,6872,9,2.4,null,{seg:2});
      panel(M.iron,x,72,-3237,43,106,6876,6,2.54,null,{seg:2});
      panel('rubber',x,205,-3237,139,15,6855,6,2.45);
      for(const i of [0,2,4,5]){
        const z=-i*stride;
        panel(M.iron,x,4,z,158,210,214,17,4.41);
        for(const s of [-1,1])nut(x-81*sign,15,z+s*77,11,sign>0?LEFT:RIGHT);
      }
    }
    for(let i=0;i<6;i++){
      const z=-stride*i,broken=i===4;
      const x=broken?-976:0,l=broken?2178:4143;
      // I-sections. The glazing lies just above the capping rail.
      panel(shade(paint,.739),x,108,z,l,156,48,11,2.81);
      panel(paint,x,42,z,l+8,27,133,7,2.38);
      panel(steel,x,181,z,l+17,32,203,8,2.27);
      panel('tyre',x,206,z,l+21,18,129,8,1.99);
      if(broken){
        bar(M.scale,[x+l*.5-12,41,z],[308,-26,z+56],124,24,5,2.41,half);
        bar(M.iron,[92,166,z],[159,153,z-61],18,105,4,1.51);
      }
      for(const s of [-1,1]){
        if(broken&&s>0)continue;
        const px=2045*s;
        panel(M.iron,px,103,z,28,211,214,7,1.88);
        for(const j of [-1,1])nut(px-14*s,114,z+j*73,13,s<0?RIGHT:LEFT);
        gusset(M.scale,px-137*s,41,z+21,138,111,14,s<0?BACK:null);
      }
    }
    // Retaining strips run along old panes. The empty central bay still
    // has the lower steel runners and a few torn clamps.
    for(const [i,s] of [-1,1].entries()){
      for(const j of [0,1,3]){
        if(j===3&&s>0)continue;
        const z=-(j+.5)*stride;
        panel(M.iron,s*1134,207,z,59,95,stride+16,9,1.84);
        for(const n of [-1,1]){
          panel(enamel,s*1601,248,z+n*(stride*.5-71),1012,29,71,9,1.53);
          for(const x of [1196,1792,2031])nut(x*s,261,z+n*(stride*.5-71),11,UP);
        }
      }
      for(let i=0;i<3;i++){
        const z=-(2+i*1.36)*stride;
        panel(M.scale,s*2014,212,z,124,45,67,4,1.32);
        nut(s*1971,197,z,11,DOWN);
      }
    }
    // For the cut panes the pressure plate and two riveted cleats remain.
    for(const [x,i,w]of [[-502,2,1040],[-1608,4,890],[1506,3,898],[420,1,717]]){
      panel(M.iron,x,212,-i*stride-66,w+19,82,12,5,1.27,UP);
      panel(enamel,x,244,-i*stride-68,w+22,27,74,6,2.31);
      for(const q of [-1,1])nut(x+q*(w*.5-39),258,-i*stride-68,11,UP);
    }
    // Sag in the damaged feed, between fixed junctions on the *underside*
    // of two standing beams. No cable ends can project through the glass.
    for(const [x,i]of [[-1354,0],[35,3]]){
      panel(M.iron,x,-13,-stride*i,243,108,154,19,4.56);
      panel(M.scale,x,-63,-stride*i,249,23,158,17,3.18);
      for(let q of [-1,1])nut(x+q*97,-74,-stride*i,11,DOWN);
      for(let j=0;j<3;j++)turn('tyre',x-53+j*53,-75,-stride*i,[[0,20],[18,21],[29,14]],10,DOWN);
    }
    for(let j=0;j<3;j++){
      const a=-1407+j*53,b=-18+j*53,h=411+j*139;
      k.cord('tyre',[[a,-93,0],[a,-158,-22],[a+37,-245,-136],
        [a+412,-h,-1175],[a+777,-h*1.11,-2030],[b-171,-h*.71,-3321],
        [b-18,-177,-3*stride+128],[b,-138,-3*stride+28],[b,-94,-3*stride]],10.8+j,8,4);
    }
  });
  return k.finish('계단 채광지붕  /  플랜지와 파손 유리');
}
