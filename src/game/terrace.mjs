import * as T from 'three';
import {QUAY as Q} from '../scene/quay-plan.mjs';

const half=Math.PI/2;
export function terraceObjects(gear){
  const add=(id,x,s,y=0,yaw=half)=>gear.add(id,new T.Matrix4().makeRotationY(yaw).setPosition(x,Q.rise+y,-s));
  const wall=(id,s)=>add(id,Q.crest,s,0,-half);
  wall('storefront',6.816);wall('shopCanopy',6.816);
  wall('boarded',19.02);
  wall('substation',22.16);wall('subReverse',3.89);
  wall('lineCase',16.164);wall('lineCase',9.886);
  add('brokenSeat',-31.82,5.448);
  add('parkBench',-26.434,20.625,0,-half);
  add('streetlight',-32.775,8.242,0,0);add('slant',-32.592,20.472,0,0);
  for(const s of [11.443,12.498,13.553,14.608])add('trench',-25.473,s);
  const step=21.2/14;
  for(const [i,id]of [[0,'promenade'],[5,'guardOpen'],[9,'guardTail']])add(id,-33.44,2.425+step*i);
  for(const s of [2.425,23.625]){
    add('sideRails',-33.44,s,0,0);
    add('sideTail',-33.44+4.235,s,0,0);
    add('sideNotice',-30.51,s,.74,s<10?Math.PI:0);
  }
  for(const s of [6.27,20.07])add('guardNotice',-33.44,s,.793);
  add('relayBench',-31.946,16.73);
  add('groundMast',-32.56,17.64);
  add('yagi',-32.56,17.64,5.028);
  add('entrance',Q.crest-.087,Q.axis,0,-half);
  add('raftersStairs',-18.86,Q.axis,8.034+1.81*3.97/7.8-Q.rise);
  add('treeBed',-29.98,3.91,0,0);
  add('backBed',-29.74,21.73,0,0);
}
