import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,half,sin,cos,tau} from './foundry.mjs';

const worn=[.053,.147,.133,13],turquoise=[.063,.173,.168,13];
const piping=[.031,.056,.054,13],old=shade(M.iron,.65),inox=shade(M.zinc,.783);
function grip(k,x,y,shift){
  const {turn,sweep,panel,pipe,nut}=k;
  // The steel eye surrounds the existing handrail. A folded 30 mm
  // web carries a moulded grip, thicker under the load of a hand.
  turn(old,x,2999,614,[[-22,25],[-19,28,.56],[18,28,.37],[22,26],[22,19],[-22,19]],12,RIGHT,false);
  const u=x+shift;
  k.bar('web',[x,2986,614],[u,y+24,614],32,11,4,1);
  panel(M.iron,u,y+22,614,43,64,34,9,2,null,{seg:2});
  nut(u,y+35,631,7,null,old,false);
  const path=[[-16,2],[-31,-6],[-71,-71],[-79,-91],[-77,-105],[-67,-113],
    [-54,-116],[54,-116],[67,-113],[77,-105],[79,-91],[71,-71],[31,-6],[16,2],[-16,2]];
  sweep('flax',path.map(([a,b])=>[u+b*.043+a,y+b,614-.054*b]),i=>i>=4&&i<=9?14:11,8);
  pipe('steel',[u-26,y,614],[u+26,y,614],14,9);
}
export function benchBay(reduced=false,count=5){
  const w=count===5?2518:count===4?2172:958;
  const pitch=w/count;
  const k=ironwork(reduced);
  const {panel,rim,group,sweep,nut,turn,pipe}=k;
  panel(old,0,1296,219,w-19,398,439,21,7,null,{grid:143,seg:2});
  panel('rubber',0,1458,403,w,62,97,14,5,null,{seg:2});
  panel(inox,0,1418,458,w-8,68,49,12,5,null,{seg:2});
  for(let j=0;j<count;j++){
    const x=-w*.5+pitch*(j+.5),c=j%3===1?worn:turquoise;
    group([x,0,0],null,()=>{
      // Front roll and bead extend past the kick plate. The inclined
      // back sections touch both the lower pad and the window ledge.
      panel(c,0,1508,284,pitch-12,491,109,49,34,[-1.512,0,0],{seg:3,grid:122});
      rim(piping,0,1496,284,pitch-9,492,52,5,6,1.2,[-1.512,0,0],3);
      group([0,1752,115],[-.241,0,0],()=>{
        panel(c,0,0,0,pitch-16,490,137,47,31,null,{seg:3,grid:116});
        rim(piping,0,0,41,pitch-15,490,48,6,6,1.2,null,3);
        panel(M.mint,0,247,0,pitch-22,21,125,9,4,null,{seg:2});
      });
      panel(M.iron,0,1286,439,pitch-41,177,14,18,3,null,{seg:2});
      for(const d of [-1,1])nut(d*(pitch*.5-48),1284,446,9,null,M.scale,false);
      grip(k,0,j%3===2?2667:2721,25*cos(1.31*j-.817));
    });
  }
  for(const sign of [-1,1]){
    const x=(w*.5+46)*sign;
    sweep(inox,[[x,1339,61],[x,1362,357],[x,1392,490],[x,1436,552],
      [x,1512,587],[x,1607,595],[x,2383,604],[x,2985,614],[x,3244,614]],17,10);
    pipe(M.iron,[x,1783,44],[x,1783,598],18,10);
    panel(M.iron,x,1563,314,459,381,45,51,9,sign>0?RIGHT:LEFT,{seg:3});
    panel(M.mint,x+24*sign,1566,314,395,321,11,33,4,sign>0?RIGHT:LEFT,{seg:3});
    turn(old,x,3190,614,[[0,28],[27,29],[31,53],[42,52]],12,UP);
    for(const h of [2986,1783])turn(old,x,h, h>2000?614:599,[[-32,21],[26,22,.67],[32,20]],10,UP);
  }
  return k.finish('4107호 · 객실 장의자와 손잡이 '+count);
}
export function tubeStrip(reduced=false,short=false){
  const k=ironwork(reduced);
  const {panel,group,nut,turn,pipe}=k;
  const w=short?1112:1614;
  panel(old,0,0,0,w,216,59,23,5,null,{seg:3,grid:175});
  panel('rubber',0,0,29,w-41,188,7,9,3,null,{seg:2});
  for(const s of [-1,1]){
    const x=s*(w/2-47);
    panel(inox,x,0,48,65,202,59,13,3,null,{seg:2});
    for(const y of [-72,72])nut(x,y,78,8,null,old,false);
    const a=[72-w/2,s*43,59],b=[-a[0],a[1],a[2]];
    pipe('ivory',a,b,22,12);
    for(const e of [-1,1]){
      turn('rubber',e*(w/2-83),s*43,59,[[-18,27],[12,28,.41],[15,24]],12,RIGHT);
      turn('steel',e*(w/2-109),s*43,59,[[-11,24],[11,24,.62]],10,RIGHT);
    }
    panel(M.iron,0,s*96,46,w-53,15,51,5,2,null,{seg:1});
  }
  for(let j=-1;j<=1;j++)panel(old,j*w*.286,0,87,13,205,8,4,1.5,null,{seg:1});
  return k.finish('4107호 · 객실 형광등');
}
