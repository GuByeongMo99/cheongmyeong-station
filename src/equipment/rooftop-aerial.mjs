import {ironwork,finish as M,axis} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {green,white} from './wayfinding.mjs';

const zinc=[.343,.377,.364,21],steel=[.238,.27,.261,37],tube=[.373,.332,.238,37];
export function groundMast(reduced=false){
  const k=ironwork(reduced),{nut,turn,pipe,ring,panel,bar,sweep,shoe,gusset,group,cord,disc}=k;
  shoe(0,0,0,287,302,41,21,M.iron);
  turn(M.scale,0,43,0,[[0,113],[11,117],[24,100],[46,89],[186,89],[193,85]],24,UP);
  turn(steel,0,174,0,[[0,69],[57,69],[64,61],[2117,57],[2121,52]],20,UP);
  for(let j=0;j<4;j++)group([0,44,0],[0,j*half,0],()=>gusset(M.iron,81,0,0,44,159,16));
  for(const [i,y]of [235,369,1838,2247].entries()){
    turn(i%2?M.scale:M.iron,0,y,0,[[0,69],[6,74],[56,74],[62,67]],18,UP);
    for(let s of [-1,1]){
      panel(M.iron,0,y+31,73*s,73,51,53,9,3.41);
      nut(39,y+31,83*s,14,RIGHT);
    }
  }
  turn(zinc,0,2260,0,[[0,51],[17,53],[28,45],[65,44],[2076,41]],20,UP);
  for(const y of [3336,4284])turn(M.iron,0,y,0,[[0,48],[6,57],[71,58],[78,46]],16,UP);
  turn(steel,0,4357,0,[[-47,33],[31,31],[614,28],[761,28],[782,24]],16,UP);
  // Bearing collars behind the sign, with enough standoff to clear the mast.
  for(const i of [-1,1]){
    panel(steel,0,2256+i*111,81,879,36,44,7,1.8);
    for(const x of [-81,81])nut(x,2256+i*111,62,10,BACK);
  }
  panel(M.iron,0,2256,111,979,325,31,18,4.7,null,{grid:67});
  panel(green,0,2256,129,967,309,13,12,2.38,null,{art:quayInk('signal',true),grid:41});
  for(const q of [-1,1])for(const s of [-1,1])nut(q*464,2256+130*s,136,8.6);
  // Actual clevis pins and reduced central shank on the turnbuckle.
  for(const dir of [-1,1]){
    const p=[dir*54,3386,-36],q=[dir*2018,1106,-880];
    ring(M.iron,...p,25,8,RIGHT,14);
    ring(M.iron,...q,40,7,RIGHT,16);
    const L=Math.hypot(...p.map((n,i)=>n-q[i]));
    group(q,axis(q,p),()=>{
      turn(M.iron,0,0,0,[[31,8],[193,8],[193,13],[216,13],[236,8]],10);
      for(const sign of [-1,1])bar(zinc,[0,0,215],[18*sign,0,230],11,11,3,1.3);
      for(const sign of [-1,1]){
        pipe(M.iron,[sign*18,0,225],[sign*18,0,367],7.4,8);
        pipe(zinc,[sign*18,0,365],[0,0,379],7.4,8);
      }
      turn(M.scale,0,0,0,[[363,14],[389,14],[389,9],[470,8]],8);
      pipe(zinc,[0,0,461],[0,0,L-9],5.98,7);
    });
  }
  // The flexible downlead clears the sign and follows the lower post.
  // A drip loop at the back falls below the socket before entering it.
  const path=[[-118.276,4784,521.206],[-128,4623,305],[-92,4517,31],[-84,4332,-32],[-79,3453,-39],[-83,2831,-28],
    [-92,2478,-34],[-96,2227,-36],[-91,1831,-12],[-92,1349,-13],[-149,1111,23],
    [-426,823,115],[-931,761,137],[-1356,826,131],[-1447,988,120],[-1418,1099,132],[-1418,1127,168],[-1418,1127,227]];
  cord('tyre',path,12.86,10,4);
  for(const y of [1331,1822,2429,3448,4320]){
    const upper=y>2700;
    const x=upper?-81:-92,z=upper?-38:y<2000?-16:-32;
    disc('tyre',x,y-12,z,18.91,24,UP,12);
    panel(M.iron,x*.631,y,z,104,15,24,4,1.76);
    nut(x,y,z+12,6.3);
  }
  return mountPrint(k.finish('교신소 지주  /  턴버클과 동축선'));
}

export function yagi(reduced=false){
  const k=ironwork(reduced),{nut,turn,pipe,group,disc,sweep,panel,cord}=k;
  // One driven folded loop, reflector and five progressively shorter directors.
  // The 0.184 slope appears on both the boom and the orthogonal elements.
  const heading=-Math.atan(.184);
  group([0,0,0],[0,heading,0],()=>{
    panel(M.iron,0,-34,0,107,198,137,13,4.22);
    for(const i of [-1,1])nut(i*36,-75,69,12);
    pipe(tube,[0,0,1164],[0,0,-1512],25,16,{cap:true,lip:3.04});
    for(const y of [-64,74]){
      panel(M.iron,0,0,y,118,67,25,9,3.5);
      for(const s of [-1,1])nut(s*41,9,y+14,9);
    }
    for(const [i,w]of [1530,1280,1110,968,910,851,792].entries()){
      const z=1075-i*418;
      panel('bakelite',0,31,z,125,79,87,14,3.14);
      for(const s of [-1,1]){
        disc(M.iron,0,0,z+s*41,29,11,null,14);
        nut(s*37,69,z,7,UP);
        if(i!==1){
          pipe(zinc,[s*47,44,z],[s*w*.5,44,z],13.75,10,{lip:1.4,r2:i?10:12});
          disc('tyre',s*w*.5,44,z,i?11:13,7,s>0?RIGHT:LEFT,10);
        }else{
          const a=s*(w*.5-38);
          sweep(tube,[[29*s,44,z],[a,44,z],[a+19*s,44,z+6],[a+32*s,44,z+18],[a+37*s,44,z+37],
            [a+32*s,44,z+57],[a+17*s,44,z+69],[a,44,z+74],[0,44,z+74]],11,12);
        }
      }
      if(i===1){
        panel(M.black,0,-51,z,146,75,107,19,3.92);
        turn('rubber',0,-86,z,[[0,28],[18,26],[24,20],[46,20]],12,DOWN);
        cord('tyre',[[0,-119,z],[0,-173,z-2],[-7,-208,z-27],[-21,-240,z-74],[-22,-244,z-123]],13,10,3);
      }
    }
  });
  return k.finish('7소자 지향성 안테나  /  급전 루프와 종단 캡');
}
