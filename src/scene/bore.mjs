import * as T from 'three';
import {kit} from './kit.mjs';
import {point,yaw,CAB} from './bore-plan.mjs';
import {boreMasonry} from './bore-masonry.mjs';
import {boreTrack} from './bore-track.mjs';
import {boreUtilities} from './bore-utility.mjs';
import {stranded} from './stranded.mjs';
import {pioneers} from './bore-flora.mjs';
import {collapse} from './bore-collapse.mjs';

export function bore(k){
  boreMasonry(k);
  boreTrack(k);
  boreUtilities(k,point,yaw);
  collapse(k);
  pioneers(k);
  // Preserve the rigid body of the car over the tangent, independently of
  // the curved track. Its exact tilted local coordinates drive the finish too.
  const car=kit();
  stranded(car);
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,CAB.yaw,CAB.roll,'YXZ'));
  m.setPosition(CAB.x,CAB.y,-CAB.s);
  for(const p of car.parts){p.m.premultiply(m);k.parts.push(p)}
}
