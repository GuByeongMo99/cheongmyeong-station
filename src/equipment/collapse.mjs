import {UP,RIGHT,LEFT,DOWN,BACK,half,PI,cos,sin,tau} from './foundry.mjs';
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {seeded} from '../scene/kit.mjs';

// A slipped panel ends in splinters. The end grain follows a real
// fractured edge; the grain lengths and the bent nail do not repeat.
function plank(k,m,length,width,t,r){
  const {vertex,quad,disc,sweep}=k;
  const points=[],ends=[];
  for(let i=0;i<=10;i++){
    const z=width*(i*.1-.5);
    const end=length+(i%2?r()*144:-r()*106);
    const x=24*(r()-.5);ends.push([x,end]);
    for(const y of [0,t]){
      const v=(a,dx,dy,dz,wear)=>vertex(m,a,y,z,dx,dy,dz,wear);
      const top=y?1:-1;
      points.push([v(x,0,top,0,.3),v(end,0,top,0,.817),v(x,-1,0,0,.442),v(end,1,0,.27*(i%2?1:-1),.812)]);
    }
  }
  for(let j=0;j<20;j+=2){
    const a=points[j],b=points[j+1],c=points[j+2],d=points[j+3];
    quad(a[0],a[1],c[1],c[0]);quad(b[0],d[0],d[1],b[1]);
    quad(a[2],c[2],d[2],b[2]);quad(a[3],b[3],d[3],c[3]);
  }
  for(const d of [-1,1]){
    const z=d*width*.5;
    const [left,right]=ends[d>0?10:0];
    const a=vertex(m,left,0,z,0,0,d,.43),b=vertex(m,right,0,z,0,0,d,.81);
    const c=vertex(m,right,t,z,0,0,d,.73),e=vertex(m,left,t,z,0,0,d,.34);
    if(d>0)quad(a,b,c,e);else quad(e,c,b,a);
    disc(M.scale,71,t-1,z*.67,10,6,UP,10,2);
  }
  sweep(M.iron,[[length-203,t-8,22],[length-199,t+27,21],[length-186,t+41,18],[length-162,t+39,11]],4.2,6);
}
export function ruin(reduced=false){
  const k=ironwork(reduced),{group,pipe,bar,panel,nut,cord,sweep}=k,r=seeded(86231);
  const dark=[.119,.062,.031,23];
  for(let i=0;i<12;i++){
    const x=208+r()*775,z=-1750+390*i,deflect=r()*.391-.185;
    const h=1390+r()*1236;
    group([x,14+i%3*83,z],[0,deflect,.058+r()*.248,'YXZ'],()=>{
      plank(k,shade(dark,.731+r()*.73),h,166+r()*104,61+r()*43,r);
    });
  }
  for(const [i,[x,y,z,yaw,lean,length]]of [
    [244,94,-207,-.073,.637,3276],[304,448,461,.311,.381,3510],[521,61,1784,.207,.282,3412],
    [621,158,-1151,-.353,.391,4314],[480,108,2601,.457,.634,4473]
  ].entries()){
    group([x,y,z],[0,yaw,lean,'YXZ'],()=>{
      const mat=i%2?M.slate:M.scale;
      panel(mat,length*.5,0,0,length,127,19,8,2.3,null,{seg:2});
      for(const d of [-1,1])panel(mat,length*.5,d*73,0,length,137,19,9,2.1,UP,{seg:2});
      panel(M.iron,84,0,12,174,119,22,9,2.1);
      for(const s of [29,131])for(const h of [-1,1])nut(s,h*31,22,14);
      if(i%2)for(const side of [-1,1]){
        const path=[[0,69,side*34],[-67,64,side*43],[-104,66,side*38],[-142,97,side*11]];
        sweep(M.scale,path,6.7,8);
      }
    });
  }
  // Hanging steel conduit and exposed copper where the last bay tore.
  sweep(M.iron,[[1137,3290,1317],[1122,2799,1452],[1164,2258,1491],[1131,2119,1514],
    [1044,2058,1537],[860,2012,1541],[482,1941,1637]],26,14);
  for(let i=0;i<5;i++){
    const x=381-i*42;
    cord(i===0?'red':i===2?'copper':'rubber',[[535,1948+i*4,1613],[x,1904,1673],[x-71*r(),1712-i*21,1713+76*r()],
     [x-91*r(),1377+231*r(),1736+133*r()]],4.3,6,3);
  }
  // The salvaged hand truck has a bent axle; both wheels stay seated.
  group([873,217,2449],[-.345,-.646,0,'YXZ'],()=>{
    for(const d of [-1,1]){
      const x=d*286;
      bar(M.mint,[x,-93,0],[x,1191,0],52,53,11,2.35);
      sweep(M.mint,[[x,1134,0],[x,1284,0],[x,1319,-24],[x,1336,-72],[x,1336,-193]],22,12);
      pipe('tyre',[x,1336,-122],[x,1336,-258],26,12,{lip:4.93});
      k.ring('rubber',x,0,-128,138,42,RIGHT,26,9);
      k.disc(M.signal,x-26,0,-128,107,52,RIGHT,22,6);
      nut(x+d*29,0,-128,29,d>0?RIGHT:LEFT);
    }
    pipe(M.iron,[-321,0,-128],[321,0,-128],24,12);
    for(let j=0;j<4;j++)panel(M.mint,0,113+291*j,0,571,79,29,14,4);
    panel(M.grate,0,-81,118,668,366,22,41,5.41,UP);
  });
  return k.finish('파손된 잔교 · 찢어진 널과 운반차');
}
