// The swept face stays inside the moulding on each pane. Every joint is
// built from the same two pivot points as its link and blade.
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,DOWN,sin,cos,half} from './foundry.mjs';
const oil=shade(M.iron,.551),aged=shade(M.zinc,.546);
export function wipers(reduced=false){
  const k=ironwork(reduced);
  const {turn,nut,panel,pipe,bar,group,rim,cord,screw}=k;
  for(const dir of [-1,1]){
    const x0=857*dir,y0=1791,x1=dir>0?370:-406,y1=dir>0?2338:1993;
    const dx=dir>0?155:302,dy=dir>0?296:63;
    const A=[x0,y0,88],B=[x1,y1,103],C=[x0-dir*49,y0+1,77],D=[x1-dir*35,y1,92];
    turn('rubber',x0,y0,0,[[28,39],[52,39],[55,37,.67]],24);
    turn(aged,x0,y0,0,[[49,36],[62,35],[68,29,.56],[69,23],[81,21],[89,20,.56]],22);
    turn(M.scale,...C,[[-44,12],[-26,16],[-9,16,.74],[5,11]],14);
    k.fixture(()=>bar(oil,A,B,21,17,6,3));
    const p=A.map((x,i)=>x*.738+B[i]*.262);
    bar(M.iron,A,p,32,28,9,4);
    k.fixture(()=>bar(aged,C,D,11,11,4.9,1.56));
    pipe(M.iron,B,D,9,9);
    turn(oil,...A,[[-11,23],[13,22,.51],[17,19,.57]],16);
    nut(x0,y0,105,13,null,aged);
    nut(C[0],C[1],85,9,null,aged);
    nut(D[0],D[1],97,7,null,aged);
    const angle=Math.atan2(dy,dx),radius=Math.hypot(dx,dy);
    group([x1,y1,0],[0,0,angle],()=>{
      // Narrow contacting edge, hollow steel saddle, sprung carriers.
      k.fixture(()=>panel('tyre',0,0,dir<0?14:24,radius*2,11,dir<0?43:24,4,2,null,{seg:2}));
      panel('rubber',0,0,40,radius*2+2,18,17,7,2.36,null,{seg:2});
      panel(oil,0,0,49,radius*2-9,21,6,3,1.8,null,{seg:2});
      for(const sign of [-1,1]){
        const a=sign*radius*.56;
        for(const s of [-1,1]){
          const x=a+s*radius*.298;
          bar(oil,[x,0,53],[a,0,72],13,14,4,2);
          panel(M.iron,x,0,52,31,27,16,6,2,null,{seg:2});
        }
        bar(M.iron,[a,0,74],[0,0,92],18,18,5,2.3);
        turn(M.scale,a,0,65,[[0,16],[13,16,.74],[18,13]],12);
        nut(a,0,83,8,null,aged);
      }
      panel(M.black,0,0,98,72,46,34,13,4);
      nut(0,0,115,11,null,aged);
    });
    cord('rubber',[[x0+dir*24,y0-6,52],[x0+dir*15,y0+32,78],
      [p[0]+dir*17,p[1]+10,p[2]-6],[x1+dir*21,y1+3,89]],4,6,5);
    // Vent louvres seated into a flange with a black baffle behind it.
    group([dir*820,3180,0],null,()=>{
      panel('tyre',0,0,6,469,201,32,27,4,null,{seg:3});
      rim(aged,0,0,18,481,208,36,17,20,4.5,null,4);
      for(let j=-2;j<=2;j++){
        panel(M.iron,0,31*j,37,414,12,42,5,2.3,[-.51,0,0],{seg:2});
        panel(aged,0,31*j+8,54,413,12,7,4,1.3,null,{seg:1});
      }
      for(const s of [-1,1])for(const h of [-58,58])nut(228*s,h,35,7,null,M.scale,false);
      turn(oil,272*dir,-110,0,[[-3,30],[13,28,.66],[21,19],[28,17]],16);
      nut(272*dir,-110,28,11,null,aged);
    });
  }
  // The externally accessible winder, and rolled droplet lips under
  // the visor and the vehicle number. Do not cover the enamel strokes.
  k.fixture(()=>rim(M.iron,0,3204,110,1051,380,68,11,13,3,null,5));
  for(const side of [-1,1]){
    for(const y of [3048,3360])nut(side*486,y,119,10,null,M.scale);
    for(const y of [1328,1532])screw(side*391,y,41,10,null,aged,false);
    for(const y of [2385,2677])nut(side*1179,y,39,7,null,M.iron,false);
  }
  k.fixture(()=>rim(aged,0,1430,37,876,294,45,9,9,2,null,4));
  panel(M.iron,0,2977,157,2363,31,27,13,7,[-.12,0,0],{seg:3});
  for(let j=-3;j<=3;j++)nut(j*358,2978,170,7,null,M.scale,false);
  return k.finish('4107호 · 와이퍼 링크와 통풍구');
}
