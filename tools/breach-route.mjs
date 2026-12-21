// A second continuous walk for inspecting the break from both sides and
// for seeing the grille in motion. The tracks specify thumbstick input and
// head rotation. Only the live capsule decides where the eyes actually go.
import {BODY} from '../src/engine/bodycam.mjs';
import {STOPS} from '../src/scene/plan.mjs';
const base=STOPS[0].look;
const opening=[Math.atan2(-base[0],-base[2]),Math.atan2(base[1]-1.63,Math.hypot(base[0],base[2]))];
const track=[
  // seconds, x, s=-z
  [0,0,0],[.86,0,0],[1.97,-.808,1.533],[3.04,-1.24,2.343],[4.76,-1.24,2.343],
  [6.49,-2.23,4.773],[8.64,-2.94,6.543],[9.54,-2.92,6.897],[11.1,-2.547,8.944],
  [12.55,-2.635,10.481],[13.49,-2.77,10.944],[15.09,-4.678,12.062],
  [16.84,-6.433,12.132],[18.5,-6.433,12.132]
];
const gaze=[
  // seconds, yaw, pitch
  [0,...opening],[.97,...opening],[1.78,.444,-.093],[3.48,.488,-.492],[4.29,.511,-.481],
  [5.64,.584,-.031],[6.92,.768,.218],[8.38,1.012,.154],[9.74,1.021,-.273],
  [10.34,1.259,-.167],[11.52,1.737,.023],[12.83,2.076,.143],[14.12,2.253,.102],
  [15.6,2.63,.013],[17.19,3.09,-.035],[18.5,3.127,-.077]
];
const sample=(keys,t)=>{
  t=Math.max(0,Math.min(t,keys.at(-1)[0]));
  let j=0;
  while(j+2<keys.length&&t>keys[j+1][0])j++;
  const [a,b]=[keys[j],keys[j+1]],h=b[0]-a[0],u=(t-a[0])/h;
  const tangent=(i,k)=>{
    if(i<1||i+1>=keys.length)return 0;
    const l=keys[i-1],c=keys[i],r=keys[i+1];
    const p=(c[k]-l[k])/(c[0]-l[0]),q=(r[k]-c[k])/(r[0]-c[0]);
    return p*q>0?2*p*q/(p+q):0;
  };
  return [1,2].map(k=>a[k]+(b[k]-a[k])*u*u*(3-2*u)+h*u*(1-u)*((1-u)*tangent(j,k)-u*tangent(j+1,k)));
};
export function inspection(fps=30){return controllerTrack(fps,track,gaze,[2.31,4.559])}
export function controllerTrack(fps,track,gaze,lowRange=[0,0]){
  const frames=Array.from({length:Math.round(track.at(-1)[0]*fps)},(_,i)=>{
    const a=sample(track,i/fps),b=sample(track,(i+1)/fps);
    const [yaw,pitch]=sample(gaze,(i+1)/fps);
    const angle=(sample(gaze,i/fps)[0]+yaw)/2;
    const low=i/fps>=lowRange[0]&&i/fps<lowRange[1];
    const k=fps/(low?BODY.crouch:BODY.walk);
    const x=(b[0]-a[0])*k,s=(b[1]-a[1])*k;
    const forward=s*Math.cos(angle)-x*Math.sin(angle),side=x*Math.cos(angle)+s*Math.sin(angle);
    return {input:[forward,side,yaw,pitch,low],target:b};
  });
  return {fps,frames};
}
