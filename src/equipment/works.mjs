import * as T from 'three';
import {fittings} from './launch-gear.mjs';
import {buffers,endRail,barrier} from './terminus.mjs';
import {journal,receipt} from './records.mjs';
import {servingDesk,stallHead} from './serving.mjs';
import {bulletin,binders,shelves,intercom} from './store-room.mjs';
import {nameRim,hanging,wallSign} from './wayfinding.mjs';
import {grate,signalHead} from './stop-signal.mjs';
import {junction,gauge,saddle,marker} from './line-service.mjs';
import {banister,noses,pitRail} from './flights.mjs';
import {curtainDoor,operator,guides} from './exit.mjs';
import {storefront,shopCanopy,boarded} from './plaza-shop.mjs';
import {lineCase,substation} from './plaza-service.mjs';
import {parkBench,streetlight,trench} from './plaza-seating.mjs';
import {promenade,guardNotice} from './promenade.mjs';
import {relayBench} from './relay-bench.mjs';
import {groundMast,yagi} from './rooftop-aerial.mjs';
import {entrance,raftersStairs} from './portico.mjs';
import {treeBed} from './tree-bed.mjs';
import {raceway,twinRiser} from './mains.mjs';
import {trapeze,pipeClamps,lineCoupling,serviceLead,severedLead} from './suspension.mjs';
import {boothEnds,hatchBoards} from './annex.mjs';
import {rainCover} from './canopy.mjs';
import {headlights,coupler} from './locomotive.mjs';
import {truck,skirt} from './wheelset.mjs';
import {cabDoor,carDoors} from './carriage.mjs';
import {wipers} from './windscreen.mjs';
import {cabTrim} from './driver.mjs';
import {benchBay,tubeStrip} from './passenger.mjs';
import {pumpRoom,fireBox} from './emergency.mjs';
import {set as enamel} from './enamel.mjs';
import {quilt} from './bedding.mjs';
import {tin} from './rations.mjs';
import {lockers} from './coat-check.mjs';
import {timepiece} from './timepiece.mjs';
import {settee} from './platform-seat.mjs';
import {hydrant,bulkhead} from './riser.mjs';
import {cubicle} from './cubicle.mjs';
import {switchboard} from './switchboard.mjs';
import {models} from './workshop.mjs';
import {stanchion,boom,closedNotice,column} from './landing.mjs';
import {pontoon,tread} from './gangway.mjs';
import {ruin} from './collapse.mjs';
import {serviceDoor,rafters} from './shelter.mjs';
import {timberPile,bumper,tyre} from './berth.mjs';
import {information,shutter,files} from './office.mjs';
import {counter} from './counter.mjs';
import {ladder,railPost,railSpan,rescueRing,safetyChain} from './rescue.mjs';
import {seat,barrel,mooringCap,wharfLamp} from './wharf-furnishings.mjs';
import {PIER,pierWorld,posts,gangway,trunks} from '../scene/pier-plan.mjs';

export const structures={ruin,serviceDoor,rafters,timberPile,bumper,tyre,information,chart:b=>information(b,true),shutter,files,counter,ladder,railPost,railSpan,rescueRing,safetyChain,shortChain:b=>safetyChain(b,true),stanchion,boom,closedNotice,column,pontoon,tread,seat,barrel,oil:b=>barrel(b,true),mooringCap,wharfLamp};
export const indoor={benchBay,bayFour:b=>benchBay(b,4),bayTwo:b=>benchBay(b,2),tubeStrip,cabTube:b=>tubeStrip(b,true),
  cabTrim,
  wipers,
  cabDoor,carDoors,lostDoor:b=>carDoors(b,true),
  truck,skirt,
  headlights,coupler,
  rainCover,
  boothEnds,hatchBoards,
  trapeze,pipeClamps,lineCoupling,serviceLead,severedLead,
  raceway,twinRiser,
  treeBed,backBed:b=>treeBed(b,true),
  entrance,raftersStairs,
  groundMast,yagi,
  relayBench,
  promenade,guardNotice,guardTail:b=>promenade(b,false,false,true),guardOpen:b=>promenade(b,false,true),sideRails:b=>promenade(b,true),sideTail:b=>promenade(b,true,false,true),sideNotice:b=>guardNotice(b,true),
  parkBench,streetlight,trench,brokenSeat:b=>parkBench(b,true),slant:b=>streetlight(b,-.028),
  lineCase,substation,subReverse:b=>substation(b,-1),
  storefront,shopCanopy,boarded,
  curtainDoor,operator,guides,
  banister,noses,pitRail,outerNosings:b=>noses(b,true),
  junction,gauge,saddle,terminator:b=>saddle(b,true),marker,railNotice:b=>marker(b,true),
  grate,signalHead,
  nameRim,hanging,reliefSign:b=>hanging(b,true),wallSign,map:b=>wallSign(b,'evac'),smallMap:b=>wallSign(b,'smallEvac'),danger:b=>wallSign(b,'danger'),
  bulletin,binders,shelves,intercom,notices:b=>bulletin(b,true),
  servingDesk,stallHead,
  journal,receipt,
  buffers,endRail,barrier,pumpRoom,fireBox,canteen:b=>enamel(b,'flask'),cup:b=>enamel(b,'cup'),quilt,coolQuilt:b=>quilt(b,true),
  sealed:tin,plainTin:b=>tin(b,false,true),openTin:b=>tin(b,true),lockers,archive:b=>lockers(b,true),timepiece,settee,cubicle,switchboard,hydrant,bulkhead};
export const equipmentModels={...models,...structures,...fittings,...indoor};
export const pierTransform=(x,y,z,extra=0)=>new T.Matrix4().makeRotationY(Math.PI*.5-PIER.tilt+extra).setPosition(...pierWorld(x,y,z));
// The print run, straps and handles share the geometry used for the
// clearance volume and the lamp shadow projected onto the planks.
export function wharfSupplies(add){
  const at=pierTransform;
  add('harbour',at(1.375,4.7931,.598));
  add('thermos',at(1.827,4.7931,.598));
  for(const [i,x] of [-5.12,.113,7.34].entries()){
    const pose=at(x,4.7931,.558,[-.091,.062,-.043][i]);
    pose.scale(new T.Vector3(1,i===1?1:1.19,1));
    add('case',pose);
  }
  for(const [j,[x,z]] of trunks.entries())for(const i of [0,1]){
    const yaw=.038*Math.sin(2.71*j+.91*i)+(i===1&&j%2===1?Math.PI:0);
    const pose=at(x+.017*i,4.287+.375*i,z+.012*i,yaw);
    pose.scale(new T.Vector3(1.05-.036*i,.981,1.01));
    add((j+i)%3?'parcel':'ration',pose);
  }
}

// Shared by the visual scene and its build-time clearance and light bake.
export function wharfParts(add){
  const at=pierTransform,bottom=4.292;
  for(const {x,r} of posts)if(Math.abs(x)<14)add(r>.25?'mooringCap':'column',at(x,bottom,3.91));
  for(const x of PIER.seats)add('seat',at(x,PIER.deck,0));
  for(let j=0;j<3;j++)add(j?'barrel':'oil',at(8.11+j*.684,PIER.deck,1.928,[-.457,.342,-1.216][j]));
  for(let j=-3;j<=3;j++)add('wharfLamp',at(j*4.13,7.381,3.32));
  for(let j=0;j<4;j++){
    const x=3.019+j*2.21;
    add('stanchion',at(x,bottom,4.762,Math.PI));
    if(j<3)add('boom',at(x+1.105,bottom,4.762,Math.PI));
  }
  add('closedNotice',at(6.334,bottom,4.762,Math.PI));
  for(const [i,x]of [-16.122,-7.476,-.507,15.961].entries()){
    const pose=at(x,1.341,5.212).multiply(new T.Matrix4().makeRotationZ([-.031,.042,.048,-.071][i]));
    add('timberPile',pose);
  }
  for(const x of [-12.643,-10.148,-1.641,1.257,4.219,8.758,11.142,13.12])
    add('bumper',at(x,3.146,5.031));
  for(const [i,x]of [-14.52,-8.719,-2.918,2.883,14.485].entries()){
    const pose=at(x,3.058,5.184,.034*Math.sin(i*3.72)).multiply(new T.Matrix4().makeRotationZ(.027*Math.sin(i*4.73)));
    add('tyre',pose);
  }
  add('ruin',at(10.547,4.278,-.237));
  add('serviceDoor',at(-7.752,PIER.deck,-.194,Math.PI*.5));
  for(let i=-3;i<=3;i++)add('rafters',at(i*4.13,7.498,0));
  add('files',at(-10.47,5.474,-.17));
  add('shutter',at(-11.03,PIER.deck,2.161));
  for(const [i,x]of PIER.seats.entries())add(i===1?'chart':'information',at(x,PIER.deck,-1.268));
  add('counter',at(-9.25,5.266,2.059));
  add('ladder',at(PIER.ladder,bottom,4.416));
  add('rescueRing',at(-7.986,4.961,4.611,Math.PI));
  add('shortChain',at(-13.463,bottom,3.547,Math.PI/2));
  add('safetyChain',at(10.388,bottom,2.379,-Math.PI/2));
  // Leave a clear passage to the ladder and pick up the existing corner
  // posts at both chain barriers. End spans terminate inside the sleeves.
  for(const run of [[-16.374,-14.91,-13.463,-11.661,-9.865,-7.986,-6.642,-5.414],
                    [-4.132,-2.345,-.557,1.231,3.019],[9.649,10.388,12.392,14.389,16.384]]){
    for(const [i,x]of run.entries()){
      if(![-13.463,10.388,3.019,9.649].includes(x))add('railPost',at(x,bottom,4.755));
      if(i){
        const a=run[i-1];
        const span=at((a+x)*.5,bottom,4.755).scale(new T.Vector3((x-a)/2,1,1));
        add('railSpan',span);
      }
    }
  }
  const m=gangway;
  const helix=at(m.x,m.y,m.z).multiply(new T.Matrix4().makeRotationX(m.pitch));
  add('pontoon',helix);add('tread',helix);
}
