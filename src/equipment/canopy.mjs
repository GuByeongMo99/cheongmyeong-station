import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,RIGHT,LEFT,PI,half,sin,cos,tau} from './foundry.mjs';
import {loom} from './bedding.mjs';
import {fly} from '../scene/rainfly.mjs';
const cloth=[.076,.145,.121,12],reinforced=[.036,.094,.075,12],braid=[.204,.163,.088,22];
const lifted=([x,y,z],h)=>[x,y+h,z];
const along=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
// Ground reference -5.96, 0, -37.123 m. Finished edge and attachment
// points coincide with the fixed shape used for direct and indirect light.
export function rainCover(reduced=false){
  const k=ironwork(reduced),{sweep,cord,ring,panel,nut,turn,pipe,disc}=k;
  const surface=(u,v)=>{
    const [x,y,s]=fly(u,v);
    const m=sin(PI*u)*sin(PI*v);
    const warp=11*sin(61*u-3*v)+9*cos(59*v+5*u)+13*sin(26*u+8*v);
    const gathered=cos(89*u+3*v)*Math.exp(-7*v)+sin(134*v+3*u)*Math.exp(-7*(1-u));
    return [(x+5.96)*1000,1000*y+m*warp+6*gathered,(37.123-s)*1000];
  };
  const nx=reduced?29:58,ny=reduced?28:47;
  loom(k,cloth,nx,ny,surface);
  loom(k,shade(cloth,.751),nx,ny,(u,v)=>lifted(surface(u,v),-3.8),true);
  for(let s of [0,1]){
    sweep(reinforced,along(ny,t=>surface(s,t)),14,8);
    sweep(reinforced,along(nx,t=>surface(t,s)),12,8);
    for(const u of [s?.983:.017,s?.976:.024]){
      sweep(reinforced,along(ny,t=>lifted(surface(u,t),-3.83)),2.7,6);
    }
  }
  // The open seam drops its own shadow on the lower face.
  for(const u of [.397,.412]){
    sweep(shade(cloth,.67),along(ny,t=>lifted(surface(u,t),-4.8)),4.36,6);
  }
  // Each flap has its own fall, backing and frayed lower edge.
  for(const [a,w,h]of [[.014,.383,431],[.469,.483,178]]){
    const drop=(u,t)=>{
      const [x,y,z]=surface(a+u*w,0);
      const gap=.56*Math.exp(-74*Math.abs(u-.626))+.38*Math.exp(-46*Math.abs(u-.238));
      const y0=h*(.793+.219*sin(13.16*u)+.241*cos(7*u)-gap);
      const roll=21*sin(57*u+1.4*t)+4*cos(14*u-6*t);
      return [x+13*t*t*cos(17*u),y-t*y0,z+t*(64+66*cos(14*u)+roll)+12*sin(t*PI)];
    };
    loom(k,shade(cloth,1.27),nx,9,drop);
    loom(k,shade(cloth,.87),nx,9,(u,v)=>{const p=drop(u,v);p[2]-=3.2;return p},true);
    sweep(reinforced,along(nx,t=>drop(t,1)),3.4,7);
    sweep(reinforced,along(11,t=>drop(0,t)),4.3,7);
    sweep(reinforced,along(11,t=>drop(1,t)),4.3,7);
    for(let i=0;i<29;i++){
      const f=i%2?.626:.239,u=f+.045*sin(34.91*i);
      const [x,y,z]=drop(u,1);
      const end=y-12-44*(.5+.5*cos(i*41));
      sweep(i%4?cloth:braid,[[x,y,z],[x-4*sin(53*i),y-9,z+3],[x+9*sin(i*31),end,z+7]],1.65,5);
    }
  }
  // Reinforced corners, metal cringles, two-turn knots and actual wall
  // anchors. Relieve tension by curving the span towards the centre.
  for(const i of [0,1])for(const j of [0,1]){
    const pos=surface(i,j);
    const [x,y,z]=pos;
    const anchor=j?[x+18,2620,-3214]:i?[1958,2301,294]:[-366,2479,12];
    const [u,v,w]=anchor;
    const dir=j||!i?1:-1;
    ring('brass',x,y,z,26,9,UP,18,7);
    for(const q of [-1,1]){
      const path=along(11,t=>surface(i+(i?-1:1)*t*.091,j+(j?-1:1)*t*(q>0?.024:.071)));
      sweep(reinforced,path,11.7,8);
    }
    const [a,b,c]=[x+(u-x)*.513,y+(v-y)*.5-29,z+(w-z)*.5];
    cord(braid,[[x,y+9,z],[x+(i?16:-12),y,z+14],[a,b,c],[u,v-8,w]],8.6,9,4);
    for(let m=0;m<3;m++)ring(M.tow,x+(u-x)*(.105+.039*m),y-2*m,z+(w-z)*(.083+.041*m),12,5.7,j||i?null:RIGHT,11);
    sweep(braid,[[x,y,z],[x+17,y-19,z-4],[x+28,y-66,z-18],[x+21,y-93,z-36]],6,7);
    if(j||i){
      panel(M.iron,u,v,w-dir*23,149,131,37,12,2.91);
      for(const t of [-1,1])nut(u+48*t,v+22,w-dir*3,12,dir>0?null:[0,PI,0]);
      ring(M.scale,u,v,w,32,8,RIGHT,14);
    }else{
      panel(M.iron,-370,v,w,64,147,134,13,2.81);
      for(const t of [-1,1])nut(-339,v+49*t,w,10,RIGHT);
      ring(M.scale,-333,v,w,32,9,null,14);
    }
  }
  return k.finish('임시 차양  /  접어 박은 천과 풀린 끝실');
}
