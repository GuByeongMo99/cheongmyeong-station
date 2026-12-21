import {LIGHT_ROW,STOPS,EYE} from '../src/scene/plan.mjs';
import {floorAt} from '../src/engine/navigation.mjs';
import {controllerTrack} from './breach-route.mjs';

// Approach the double fitting, walk around its side and continue to the
// damaged one. Finish on the lower steps with the single tube in profile.
const track=[
  [0,0,0],[.53,0,0],[2.64,-1.17,2.646],[4.46,-1.08,5.24],
  [5.94,-.92,6.56],[6.72,-.92,6.56],[7.61,-1.486,6.962],
  [8.68,-2.004,7.349],[9.85,-2.08,7.87],[10.75,-2.064,8.157],
  [11.93,-1.941,8.904],[14.26,-1.582,11.58],[15.75,-1.6,12.89],
  [16.66,-1.75,12.904],[17.85,-3.38,12.877],[19.17,-5.03,12.87],
  [20.96,-7.21,12.873],[22,-7.21,12.873]
];
function toward([t,x,s],tx,y,ts){
  return [t,Math.atan2(x-tx,ts-s),Math.atan2(y-EYE-floorAt(x,-s),Math.hypot(x-tx,ts-s))];
}
function fixture(index,bay){
  const {x,first,pitch}=LIGHT_ROW;
  return toward(track[index],x,bay===1?4.234:4.241,first+pitch*bay);
}
const gaze=[
  ...track.slice(0,2).map(p=>toward(p,STOPS[0].look[0],STOPS[0].look[1],-STOPS[0].look[2])),
  [1.42,.169,.122],...[2,3,4,5,6,7,8].map(i=>fixture(i,1)),
  [10.82,-.987,.796],...[10,11,12,13,14,15,16,17].map(i=>fixture(i,2))
];
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
export function lamps(fps=30){
  const route=controllerTrack(fps,track,gaze);
  // A gradual change of focal length on the same eye position. Old and new
  // recordings save the actual zoom alongside the orientation of each frame.
  for(const [i,frame] of route.frames.entries()){
    const t=(i+1)/fps;
    frame.zoom=1+.57*ease((t-1.6)/3.6)-.19*ease((t-6.72)/2.2)+1.11*ease((t-17.35)/3.83);
  }
  return route;
}
