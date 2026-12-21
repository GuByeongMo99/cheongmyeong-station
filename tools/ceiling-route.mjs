import {STOPS} from '../src/scene/plan.mjs';
import {controllerTrack} from './breach-route.mjs';

// Follow a person on foot looking at the lights, turning to the breach,
// then walking up the steps and turning back towards the rebar.
const track=[
  [0,0,0],[.6,0,0],[2.68,-1.172,2.646],[4.74,-1.06,5.715],
  [6.04,-.92,6.56],[7.13,-.92,6.56],[9.8,-2.54,7.306],[11.46,-2.638,7.79],
  [13.1,-2.381,9.357],[14.76,-2.232,11.441],[16.24,-3.73,12.413],
  [18.07,-5.31,12.59],[19.3,-5.642,12.6],[21.05,-7.182,12.278],
  [22.3,-7.462,12.15],[23.47,-7.532,12.151],[25.38,-9.58,12.561],
  [26.63,-9.916,12.72],[27.5,-9.916,12.72]
];
function aim(time,i){
  const {p,look}=STOPS[i];
  const a=p[0]-look[0],b=p[2]-look[2];
  const yaw=Math.atan2(a,b)+(time>19?Math.PI*2:0);
  return [time,yaw,Math.atan2(look[1]-p[1],Math.hypot(a,b))];
}
const gaze=[
  aim(0,0),aim(.65,0),[1.94,.196,.061],[3.3,-.096,.484],[4.82,-.324,.956],aim(6.04,9),
  aim(7.13,9),[8.74,.109,.827],[9.84,.519,.606],[11.55,.641,.699],[12.98,.97,.716],
  [14.51,1.335,.392],[15.54,1.442,.292],[16.46,1.474,.651],aim(18.07,8),
  [18.94,1.398,1.21],[19.94,2.123,1.113],[20.94,3.204,.859],
  aim(22.3,10),[23.47,4.17,.379],[25.34,4.317,.045],[27.5,4.369,-.142]
];
export function overhead(fps=30){return controllerTrack(fps,track,gaze)}
