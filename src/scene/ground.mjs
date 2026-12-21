import {BORE,point,boreWater,local} from './bore-plan.mjs';
// The platform has one puddle level. Negative z follows the track. The
// shoreline field is shared by the renderer, footfall sound and ripple emitters.
export const WATER_Y=.002;
export const AREA=[-6.48,-.55,7.5,20.0];
export const DRIPS=[
  // x, z, height of lip, interval, offset to impact, strength
  [-2.44,-3.69,5.253,3.71,.465,.82],
  [-1.96,-4.87,5.253,5.17,2.91,.65],
  [-3.23,-5.36,5.247,7.63,3.05,.92],
  [-2.113,-7.815,5.257,4.79,4.13,.61],
  [-1.56,-13.24,4.77,6.85,5.22,.83],
  [-1.22,-16.33,5.253,4.93,1.65,.76]
];
// Pipe at the spring line and seepage from three different roof joints.
export const TRACK_DRIPS=[[58.60,1.732,.516,2.17,.087,1.12],[60.42,-.51,3.411,3.08,.22,.82],
  [62.5,.96,3.22,4.13,1.094,.93],[56.94,.323,3.671,6.21,3.041,.58]]
  .map(([d,u,h,t,v,p])=>{const [x,s]=point(d,u);return [x,-s,h,t,v,p,BORE.water]});
export const IMPACTS=[...DRIPS,...TRACK_DRIPS];
export function trackWater(x,z){
  const [d,u]=local(x,-z);
  return Math.min(1,Math.max(0,.17+3.7*boreWater(d,u)));
}
const lobes=[
  [-3.02,2.82,.363,.22,.38],[-2.5,3.21,.637,.326,.25],[-2.01,3.576,.525,.432,.39],
  [-2.637,3.744,.438,.613,.82],[-2.45,4.17,.84,.498,.268],[-1.62,4.143,.449,.323,.69],
  [-2.013,4.824,.334,.377,.98],[-2.92,4.793,.513,.899,.57],[-3.374,5.05,.414,.264,.44],
  [-3.25,5.47,.447,.526,-.34],[-3.175,6.01,.24,.59,-.173],[-3.026,6.632,.331,.552,.24],
  [-2.804,6.974,.262,.343,.074],[-1.738,3.851,.513,.18,.163],[-1.211,3.86,.194,.113,.23],
  [-1.46,2.44,.159,.225,-.8],[-.72,3.15,.113,.21,.9],[-.99,4.389,.224,.139,.529],
  [-2.49,6.155,.198,.198,.3],[-2.48,6.96,.176,.343,.17],[-2.19,7.84,.86,.31,.37],
  [-2.64,9.01,.35,.87,.53],[-1.43,8.44,.44,.21,.36],[-1.65,10.22,.7,.33,-.6],
  [-1.52,12.98,.97,.75,.72],[-2.32,13.71,.68,.58,.13],[-1.71,14.63,1.27,1.12,-.39],
  [-1.10,16.01,.87,1.61,-.44],[-2.07,17.16,.53,1.24,-.6],[-.54,17.47,.19,.5,-.91]
].map(([x,s,a,b,angle])=>({x,s,ia:1/a,ib:1/b,u:Math.cos(angle),v:Math.sin(angle),
  k:Math.pow(Math.min(a,b),.64),range:Math.max(a,b)+.95}));
const sat=x=>Math.max(0,Math.min(1,x));
function rand(x,y){
  let i=Math.imul(231419,x)+Math.imul(15324677,y)+871231;
  i=Math.imul(i^(i>>>13),1274126177);
  return ((i^(i>>>16))>>>0)/4294967296;
}
function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y);
  const dx=x-a,dy=y-b;
  const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
  return (rand(a,b)*(1-u)+rand(a+1,b)*u)*(1-v)+(rand(a,b+1)*(1-u)+rand(a+1,b+1)*u)*v;
}
const nearRow=Array.from({length:42},(_,i)=>lobes.filter(l=>Math.abs(l.s-((i+.5)*.5+AREA[1]))<=l.range+.4));
export function waterField(x,s){
  const row=nearRow[Math.floor((s-AREA[1])*2)];
  if(!row||x< -5.1||x>.64)return -1;
  let score=-1;
  const warp=(noise(x*2,s*2)-.5)*.276;
  const bend=(noise(5.41+s*3,x*3)-.5)*.17;
  for(const l of row){
    const dx=x-l.x+warp,dy=s-l.s+bend;
    if(Math.abs(dx)>l.range||Math.abs(dy)>l.range)continue;
    const a=(dx*l.u+dy*l.v)*l.ia,b=(dy*l.u-dx*l.v)*l.ib;
    const p=(1-Math.sqrt(a*a+b*b))*l.k;
    const t=Math.max(.18-Math.abs(p-score),0);
    score=Math.max(p,score)+t*t*1.3889;
  }
  if(score<-.93)return -1;
  return score+(noise(x*6.3,s*6.3)-.5)*.18+(noise(x*19.8,s*19.8)-.5)*.094+
    (noise(x*49.2,s*49.2)-.5)*.034-(rand(Math.floor((x+.224)/.58),Math.floor((s+.12)/.58))-.5)*.086;
}
export function waterAt(x,z){return sat(.5+waterField(x,-z)*6.4)}
export function makeGround(small=false){
  const w=small?432:864,h=small?1152:2304;
  const field=new Uint8Array(w*h*4),[x0,z0,width,length]=AREA;
  for(let k=0;k<h;k++){
    const s=z0+(k+.5)*length/h;
    for(let j=0;j<w;j++){
      const x=x0+(j+.5)*width/w;
      const value=waterField(x,s);
      const i=4*(k*w+j);
      field[i]=Math.round(255*sat(.5+value*.85));
      field[i+1]=255;
      const wash=noise(x*1.73,s*1.73)*.69+noise(x*8.59,s*8.59)*.31;
      const bank=Math.exp(-Math.abs(value+.09)*9.3);
      const edge=sat(1-Math.abs(x+6.24)*1.93);
      const collapse=sat(1-((x+4.6)**2*.094+(s-8.66)**2*.073));
      field[i+2]=Math.round(255*sat(bank*.78+wash*.34+edge*.58+collapse*.64));
      field[i+3]=Math.round(255*sat(wash*.38+sat(1.02+value*1.18)*.59+bank*.07+edge*.12));
    }
  }
  // A footprint, not a secondary shadow map. Very small chips use this
  // short-range contact approximation and never enter the sun solver.
  function stamp(x,s,rx,rz,angle,weight){
    const X=(x-x0)*w/width-.5,Y=(s-z0)*h/length-.5;
    if(X<0||X>w||Y<0||Y>h)return;
    const u=Math.cos(angle),v=Math.sin(angle);
    rx=Math.max(1,rx*w/width);rz=Math.max(1,rz*h/length);
    const rad=Math.max(rx,rz);
    const a=Math.max(0,Math.floor(X-rad)),b=Math.min(w-1,Math.ceil(X+rad));
    const m=Math.max(0,Math.floor(Y-rad)),n=Math.min(h-1,Math.ceil(Y+rad));
    for(let j=m;j<=n;j++)for(let i=a;i<=b;i++){
      const dx=i-X,dy=j-Y;
      const fall=1-((dx*u+dy*v)/rx)**2-((dy*u-dx*v)/rz)**2;
      if(fall<=0)continue;
      const index=(j*w+i)*4+1;
      field[index]=Math.max(35,Math.round(field[index]*(1-fall*fall*weight)));
    }
  }
  return {field,w,h,stamp};
}
