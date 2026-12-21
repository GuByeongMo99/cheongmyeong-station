import {point} from '../scene/bore-plan.mjs';
import {BODY} from './bodycam.mjs';
// Time in seconds, x, distance towards the tunnel. Targets are only used to
// derive stick inputs and to check tracking. Collision, inertia and footsteps
// run on the game's unmodified Walker.
const path=[
 [0,0,0],[2,-1.23,2.44],[5,-1.69,7.4],[8,-1.64,12.75],
 [11.8,-13.86,12.75],[12.4,-13.86,12.75],[16.5,-.35,12.75],
 [25,-.35,43.24],[26.7,-.35,47.37],[27,-.35,47.37],[28.4,2.49,47.37],
 [30,...point(50,.1)],[32.1,...point(53.55,.04)],[33.8,...point(56.63,.18)],
 [35.5,...point(59.38,.24)],[37.2,...point(62.8,.398)],
 [39,...point(64.51,1.68)],[40.2,...point(66.24,1.765)],[41.3,...point(68.19,1.79)],
 [41.7,...point(68.19,1.79)],[43,...point(64.51,1.68)],[44,...point(62.8,.398)],
 [45,...point(59.38,.24)],[46,...point(56.63,.18)],[47,...point(53.55,.04)],
 [48,...point(50,.1)],[49,2.49,47.37],[50.2,-.35,47.37],[50.43,-.35,47.37],
 [52,-.35,43.24],[59.9,-.35,13.19],[63.8,0,0],[64,0,0]
];
export const parts=['platform','stairs','tracks','flood','torch','return'];
export const ranges=[0,8,16.5,30,36,44,64];
const headings=[
 [0,.371,-.01],[1.7,.48,-.28],[2.75,.48,-.5],[4.92,.9,.15],[6.8,1.63,.33],[8.2,1.67,.10],
 [10,1.52,.48],[11.25,1.57,.11],[12.8,4.62,-.45],[15.5,4.53,-.03],[16.85,6.26,-.1],
 [20.9,6.52,.20],[23.2,5.95,-.08],[25.45,6.33,-.37],[26.7,5.35,-.22],[27.75,5.02,-.10],
 [29,6.32,.04],[31.5,6.44,-.03],[32.1,7.49,.0],[33.35,6.43,-.36],[34.45,6.24,-.49],
 [35.2,6.39,.32],[36,6.70,.79],[36.8,6.76,.1],[38,6.98,-.12],[39.1,7.27,.1],
 [40.2,7.41,-.18],[41.25,7.88,.02],[42.96,9.93,-.14],[44,9.79,-.21],
 [46.4,9.44,.09],[49,10.12,.05],[50.63,9.45,.17],[54.6,9.19,.01],[57.92,9.4,-.09],
 [60.4,9.01,.26],[62.45,9.24,-.34],[64,9.36,-.11]
];
function sample(table,t,smooth=false){
  let j=0;
  while(j+2<table.length&&t>table[j+1][0])j++;
  const [a,x,y]=table[j],[b,u,v]=table[j+1];
  const k=Math.max(0,Math.min(1,(t-a)/(b-a))),q=smooth?k*k*(3-2*k):k;
  return [x+(u-x)*q,y+(v-y)*q];
}
export function drive(w,t,dt,step){
  const [ax,as]=sample(path,t-dt),[x,s]=sample(path,t);
  const [yaw,pitch]=sample(headings,t,true);
  const dx=(x-ax)/dt,ds=(s-as)/dt;
  const a=(yaw+w.yaw)/2,si=Math.sin(a),co=Math.cos(a);
  const running=Math.hypot(dx,ds)>BODY.walk+.001;
  const low=t>0.9&&t<1.82;
  const vel=running?BODY.run:low?BODY.crouch:BODY.walk;
  const f=(ds*co-dx*si)/vel,r=(dx*co+ds*si)/vel;
  w.yaw=yaw;w.pitch=pitch;
  w.update(dt,f,r,running,low,1,step);
  return Math.hypot(w.x-x,w.z+s);
}
export const torchAt=t=>(t>=36&&t<44);
export const partAt=t=>ranges.findIndex((end,i)=>i>0&&t<=end)-1;
