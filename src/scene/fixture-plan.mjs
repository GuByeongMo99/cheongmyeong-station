import {Matrix4,Euler} from 'three';
import {LIGHT_ROW as row} from './plan.mjs';

// Lamp-local frame centred midway between the two tubes. The ceiling points
// stay fixed. Differing drop lengths give the fittings a slight pitch.
const hanging=[
  [0,.19,-.3],[-.004,-.32,.53],[-.009,1.04,-1.62],[-.057,-4.16,4.66],
  [.008,.43,-.71],[-.013,-.57,.28],[-.021,1.43,-1.19],[-.009,.31,.17],
  [.011,-.82,.58],[-.014,.23,-.48]
];
export const fitting={centres:.069,radius:.01925,glass:.570,top:.17,hanger:.414};
export function lampFrame(i){
  const [drop,pitch,roll]=hanging[i+1];
  const r=Math.PI/180;
  return new Matrix4().makeRotationFromEuler(new Euler(pitch*r,0,roll*r,'ZXY'))
    .setPosition(row.x,4.195+drop,-row.first-i*row.pitch);
}
export function lampCoordinates(){
  return hanging.map((_,i)=>lampFrame(i-1).invert());
}
