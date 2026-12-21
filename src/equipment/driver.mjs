// Everything on the instrument hood must fit behind the inclined broken
// screen. Sizes in millimetres. Dials are mechanical, stationary at rest.
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,RIGHT,LEFT,BACK,half,sin,cos,tau} from './foundry.mjs';
const grim=shade(M.iron,.483),trim=shade(M.zinc,.673),white='chalk';
function gauge(k,x,y,z,r,t){
  const {turn,disc,group,nut,bar,pipe,ring}=k;
  group([x,y,z],[.671,Math.PI,0],()=>{
    turn(grim,0,0,0,[[-39,r+3],[-1,r+5],[4,r+3,.74],[7,r-7],[0,r-10]],22,null,false);
    turn(trim,0,0,0,[[6,r+1],[13,r+1,.95],[16,r-3,.67],[14,r-10],[7,r-11]],28,null,false);
    ring('rubber',0,0,12,r-11,3.21,null,24,5);
    disc('ebony',0,0,2,r-11,5,null,24);
    const steps=r>60?28:16;
    for(let j=0;j<=steps;j++){
      const a=(j/steps-.5)*4.67;
      const bold=j%4===0;
      const p=l=>[l*sin(a),l*cos(a),8];
      bar(j>=steps-3?M.signal:white,p(r*(bold?.596:.702)),p(r-15),bold?3:1.9,1.8,.71,0,0,1);
    }
    pipe('cream',[sin(t)*r*.621,cos(t)*r*.621,12],[-sin(t)*r*.149,-cos(t)*r*.149,12],1.55,6,{r2:3.2});
    disc('brass',0,0,7,r*.089,9,null,11,1.81);
    if(r>60){
      k.panel('rubber',0,-32,8,44,13,4,2,.88,null,{seg:1});
      for(let j=-2;j<=2;j++)k.panel('ivory',j*8,-32,11,4,8,3,1,.7,null,{seg:1});
    }
  });
}
function controls(k){
  const {panel,nut,disc,sweep,group,turn,cord,pipe,screw}=k;
  // Hard upper edge wraps over the inclined mask.
  panel('rubber',563,1888,-277,536,78,266,27,14,[-.13,0,0],{seg:4,grid:59});
  panel(grim,561,1892,-287,528,75,238,22,9,[-.144,0,0],{seg:3});
  panel(M.navy,556,1807,-443,531,223,45,33,6.4,[.686,Math.PI,0],{seg:4,grid:52});
  gauge(k,559,1819,-470,96,-2.308);
  gauge(k,740,1798,-487,58,-1.907);
  gauge(k,378,1798,-487,58,-2.226);
  // Emergency brake. Small keeper and graduated travel stop under grip.
  group([926,1732,-554],UP,()=>{
    turn('rubber',0,0,0,[[-29,91],[-4,98],[1,94]],22);
    turn(M.iron,0,0,0,[[-1,89],[18,88,.32],[22,79,.89],[28,71],[39,63],[46,54,.78],[47,48]],24);
    for(let j=0;j<6;j++)nut(77*cos(j*tau/6),77*sin(j*tau/6),23,7,null,grim,false);
    turn('rubbed',0,0,0,[[40,52],[51,53],[57,43],[61,49],[70,49],[75,38],[79,43],[85,35],[92,23]],20);
    pipe('nickel',[0,0,81],[-5,-48,202],14,12,{r2:17,lip:3});
    turn('bakelite',-5,-49,208,[[-73,14],[-68,25],[-55,26,.41],[-49,24],[-16,21],[8,24],[55,22],[71,26],[78,21],[79,13]],16,[.023,half-.135,.017]);
    turn('brass',-5,-49,208,[[-19,23.4],[-15,24,.71],[17,25],[22,24,.61]],16,[.023,half-.135,.017]);
    disc(M.plum,-79,-49,198,14,6,LEFT,16,2);
  });
  group([145,1727,-575],UP,()=>{
    panel(M.navy,0,0,-8,288,135,26,16,3,null,{seg:3});
    for(let j=-2;j<=2;j++){
      const x=j*47;
      disc('rubber',x,0,4,21,7,null,14);
      turn(trim,x,0,8,[[0,18],[21,18,.58],[25,12]],12);
      panel(j===-1?M.plum:'tyre',x,0,34,31,53,29,9,3,[.113*(j%2?-1:1),0,0],{seg:2});
      panel(j===-1?M.chalk:'rubbed',x,-9,48,17,5,4,2,1,null,{seg:1});
    }
    for(const sign of [-1,1])for(const s of [-1,1])screw(sign*129,s*52,5,5.8,null,trim,false);
  });
  // Folded foot on the broken dispatcher handset, coiled lead. One
  // end remains in the gland, the jack has dropped below the console.
  group([-791,1892,-294],[.075,-.134,.024],()=>{
    panel(grim,0,6,0,427,97,237,25,12,null,{seg:3});
    panel(M.iron,0,31,-94,371,68,54,16,4);
    panel('rubber',0,45,0,393,28,187,13,5);
    for(const x of [-131,131]){
      panel(grim,x,75,0,112,68,153,24,6);
      disc('bakelite',x,109,0,58,37,UP,20,7);
      disc('rubbed',x,141,0,49,8,UP,20,3);
      for(let i=0;i<2;i++)for(let j=-2;j<=2;j++)
        disc('night',x+(i?14:-14),148,j*14,4.6,2,UP,7);
      panel(M.iron,x,64,-81,114,92,19,8,4);
    }
    panel('bakelite',0,98,0,298,61,72,23,13,null,{seg:3});
    panel('rubber',10,129,0,121,7,47,8,3);
    pipe('rubber',[165,91,0],[214,41,0],17,11,{r2:12});
  });
  cord('tyre',[[-584,1927,-264],[-491,1873,-244],[-377,1908,-164],[-192,1836,-458],[-256,1634,-766],[-236,1341,-736]],10,8,6);
  pipe('rubber',[-236,1341,-736],[-234,1309,-728],15,10);
  pipe('brass',[-234,1309,-728],[-231,1278,-721],8,10);
}
function sprungSeat(k){
  const {turn,nut,panel,group,sweep,cord,pipe,rim}=k;
  const canvas=[.031,.109,.102,13],piping=[.041,.066,.062,13];
  group([574,0,-1207],null,()=>{
    turn(grim,0,1071,0,[[0,163],[17,164,.83],[43,112],[49,79],[343,75],[384,144]],20,UP);
    for(let j=0;j<6;j++)nut(137*cos(j*tau/6),1106,137*sin(j*tau/6),14,UP);
    for(let i=0;i<6;i++)turn('tyre',0,1204+i*36,0,[[0,75],[12,98],[18,98],[32,75]],14,UP);
    panel(M.black,0,1462,-9,467,94,448,41,11);
    panel(canvas,0,1561,12,491,482,134,75,53,UP,{seg:6,grid:61});
    rim(piping,0,1564,12,496,486,77,6,9,2.2,UP,6);
    // Deep seam and two compression ridges in the back rest.
    group([0,1884,-201],[-.089,0,0],()=>{
      panel('tyre',0,0,-32,469,645,101,79,23,null,{seg:5});
      panel(canvas,0,19,18,465,619,114,74,47,null,{seg:6,grid:67});
      rim(piping,0,19,49,455,613,75,6,7,1.4,null,5);
      for(const dir of [-1,1]){
        const x=dir*114;
        cord(piping,[[x,-287,37],[x,-246,75],[x,24,73],[x,272,75],[x,321,51]],3.6,6,4);
        pipe(trim,[x,291,0],[x,446,0],13,12);
        turn('rubber',x,316,0,[[0,25],[17,23],[21,16]],14,UP);
      }
      panel(canvas,0,448,0,346,178,137,66,49,null,{seg:6,grid:58});
      rim(piping,0,448,11,349,181,68,5,8,1.7,null,6);
    });
    for(const dir of [-1,1]){
      const x=dir*271;
      pipe(M.iron,[dir*191,1477,-148],[x,1563,-133],23,10);
      pipe(trim,[x,1559,-138],[x,1741,-87],17,12);
      panel(grim,x,1735,0,63,37,286,16,8);
      panel('rubber',x,1762,0,72,284,53,29,21,UP);
      nut(dir*295,1566,-133,15,dir>0?RIGHT:LEFT);
    }
  });
}
export function cabTrim(reduced=false){
  const k=ironwork(reduced);
  controls(k);sprungSeat(k);
  return k.finish('4107호 · 운전대와 승무원 좌석');
}
