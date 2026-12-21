import * as T from 'three';
import {PIERS} from '../scene/plan.mjs';
import {counterGlass} from '../equipment/counter-glass.mjs';
import {terraceObjects} from './terrace.mjs';
import {reliefStores} from './stores.mjs';
import {xyz,yaw as bend} from '../scene/bore-plan.mjs';
import {trainTransform,panelTransform} from './mission.mjs';
import {QUAY as Q} from '../scene/quay-plan.mjs';
import {packages,trunks,baggage} from '../scene/stores-plan.mjs';
import {equipment} from '../equipment/parts.mjs';
const half=Math.PI*.5;
const origin=(p,yaw=0)=>new T.Matrix4().makeRotationY(yaw).setPosition(...p);
// The seat climbs 22 mm over 380 mm. Align the feet, the resting
// section of the cord and the projected contact patch to that plane.
export const receiverTransform=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.05617,half-.24,.01374,'YXZ'))
  .setPosition(-5.503,.49603,-5.753);
export const boxTransform=trainTransform.clone().multiply(origin([1.442,1.469,-.673],half));
export const gateTransform=origin([Q.gate,4.42,-Q.axis],half);

export function stationProps(u){
  const root=new T.Group(),gear=equipment(u,root);
  const gate=gear.add('curtainDoor',gateTransform),set=gear.add('receiver',receiverTransform);
  gear.add('guides',gateTransform);
  gear.add('operator',origin([Q.gate+.329,5.59,-Q.axis-Q.half+.25],half));
  gear.add('locker',boxTransform);
  for(const dir of [-1,1]){
    for(const [s,id] of [[5.127,'benchBay'],[9.351,'bayFour'],[12.732,'bayTwo']])
      gear.add(id,trainTransform.clone().multiply(origin([1.339*dir,0,-s],-dir*half)));
    for(const s of [3.912,6.986,10.086,12.397]){
      const mount=origin([.414*dir,3.201,-s],half).multiply(new T.Matrix4().makeRotationX(half));
      gear.add('tubeStrip',trainTransform.clone().multiply(mount));
    }
  }
  gear.add('cabTube',trainTransform.clone().multiply(new T.Matrix4().makeRotationX(half).setPosition(.283,3.195,-.701)));
  gear.add('cabTrim',trainTransform);
  gear.add('wipers',trainTransform);
  for(const dir of [-1,1])for(const s of [2.82,7.32,11.38]){
    const id=dir===1&&s===2.82?'lostDoor':'carDoors';
    gear.add(id,trainTransform.clone().multiply(origin([0,0,-s],dir*half)));
  }
  gear.add('cabDoor',trainTransform);
  for(const [s,turn] of [[2.28,.051],[11.432,-.014]])
    gear.add('truck',trainTransform.clone().multiply(origin([0,0,-s],turn)));
  for(const side of [-1,1])for(const [s,w] of [[4.87,1.672],[6.41,1.172],[8.462,2.439]]){
    const pose=origin([side*1.18,.607,-s],side*half).scale(new T.Vector3((w-.046)/1.45,1,1));
    gear.add('skirt',trainTransform.clone().multiply(pose));
  }
  gear.add('coupler',trainTransform);
  gear.add('headlights',trainTransform);
  const spare=gear.add('link',boxTransform.clone().multiply(new T.Matrix4().makeTranslation(.086,-.014,.123)));
  reliefStores(gear);
  const first=gear.list.length;
  terraceObjects(gear);
  const terrace=gear.list.slice(first);
  for(const s of PIERS)gear.add('nameRim',origin([-3.547,2.302,-s],half));
  gear.add('reliefSign',origin([-1.63,3.29,-17.773]));
  gear.add('hanging',origin([-1.592,3.082,-34.58]));
  for(const s of [19.74,40.37])gear.add('wallSign',origin([4.836,2.044,-s],-half));
  gear.add('map',origin([-6.223,1.982,-19.737],half));
  gear.add('raceway',origin([0,0,10]));
  gear.add('twinRiser',origin([-5.9605,0,9.736]));
  gear.add('smallMap',origin([-4.731,1.805,9.91],Math.PI));
  gear.add('danger',origin([2.71,1.684,9.907],Math.PI));
  gear.add('marker',origin([-.514,1.405,-49.85]));
  gear.add('railNotice',origin([-.527,-.072,-49.86]));
  gear.add('serviceLead',origin([0,0,-49.966]));
  gear.add('severedLead',origin([0,0,-28.28]));
  for(let j=0;j<12;j++){
    const z=7.7-j*5.1;
    gear.add('trapeze',origin([3.425,3.99,z]));
    gear.add('pipeClamps',origin([4.79,.33,z]));
    if(j%2===0)gear.add('lineCoupling',origin([3.425,3.99,z-2.312]));
  }
  gear.add('gauge',origin([4.825,2.045,-31.67],-half));
  for(const s of [24.88,45.74])gear.add('junction',origin([4.802,2.67,-s],-half));
  for(const s of [17.99,21.42,24.88,28.28,31.67,35.12,38.61,42.09,45.74,49.12]){
    gear.add(s===17.99||s===49.12?'terminator':'saddle',origin([4.92,s===31.67?3.691:3.527,-s],-half));
  }
  gear.add('grate',origin([-2.6,0,-50]));
  gear.add('signalHead',origin([-.484,2.614,-49.707]));
  gear.add('pitRail',origin([.616,0,-43.6],half));
  for(const upper of [false,true]){
    const start=upper?-17.05:-4.98,y=upper?4.42:0;
    for(const s of [11.045,14.985])gear.add('banister',origin([start,y,-s]));
    for(const i of [0,1])gear.add(upper?'outerNosings':'noses',origin([start-3.9*i,y+2.21*i,-13.015]));
  }
  gear.add('buffers',origin([2.55,-.249,8.565],Math.PI));
  gear.add('endRail',origin([.288,0,8.7865],-half));
  gear.add('barrier',origin([-3.742,0,-38.936],.325));
  gear.add('pumpRoom',origin([-1.68,0,9.874],Math.PI));
  gear.add('fireBox',origin([-6.074,0,-34.406],half));
  gear.add('archive',origin([-6.132,0,4.917],half));
  gear.add('lockers',origin([-5.904,0,-27.869],half));
  const lockerBox=origin([-5.915,1.31,-28.129],half+.016).scale(new T.Vector3(.395/.66,.285/.379,.454/.40));
  gear.add('parcel',lockerBox);
  gear.add('timepiece',origin([-3.017,2.904,-25.26]));
  for(const s of [6.07,19.72,30.87])gear.add('settee',origin([-5.57,0,-s],half));
  gear.add('cubicle',panelTransform);
  gear.add('switchboard',panelTransform);
  const wall=(d,u,y)=>origin(xyz(d,u,y),bend(d)-Math.sign(u)*half);
  gear.add('hydrant',wall(57.77,2.075,1.07));
  gear.add('bulkhead',wall(51.542,2.302,1.642));
  for(const x of [.014,.178]){
    const pose=new T.Matrix4().makeRotationY(x>.1?.184:-.457).setPosition(x,.285,.254);
    gear.add('link',panelTransform.clone().multiply(pose));
  }
  const active=gear.add('link',panelTransform.clone().multiply(new T.Matrix4().makeTranslation(.342,.285,.254)));
  for(const [x,y,s,yaw] of trunks)gear.add('chest',origin([x,y,-s],yaw));
  for(const [x,y,s,yaw] of baggage){
    gear.add('case',origin([x,y,-s],yaw).scale(new T.Vector3(1.1,1.27,.745)));
  }
  for(const [x,y,s,yaw,w,h,d,label] of packages){
    const pose=origin([x,y,-s],yaw).scale(new T.Vector3(w/.66,h/.379,d/.40));
    gear.add(label==='supply'?'ration':'parcel',pose);
  }
  gear.add('station',origin(Q.radio,half));
  root.add(counterGlass(u));
  root.name='동력 복구';
  let previous=-1;
  function update(){
    const step=u.storyStep.value;
    const lift=u.gateTravel.value;
    if(previous!==lift){
      gate.position.y=4.42+lift*Q.pass;gate.updateMatrix();gear.relocate(gate);previous=lift;
    }
    gate.visible=lift<1;
    set.visible=step<=0;
    active.visible=step>=4;
    spare.visible=step<3;
  }
  return {root,update,gear,terrace};
}
