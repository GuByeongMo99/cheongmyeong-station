import {BORE,BORE_STOPS} from './bore-plan.mjs';
// Dimensions in metres. Stations along the rail line use s = -z, with y up.
export const P={left:-6.35, edge:.68, right:4.92, back:-10, end:50, roof:5.27,
  track:BORE.cx, bed:BORE.bed, tubeEnd:BORE.end, opening:BORE.arch};
export const UP={foot:-4.98,top:-12.78,near:10.85,far:15.18,rise:4.42,steps:26,landing:-16.1};
export const DOWN={left:-1.12,start:43.6,end:46.05,steps:7};
export const PIERS=[-8.2,2.87,14.12,25.26,36.4,47.54];
export const COLUMN={x:-4.03,size:.90};
export const LIGHT_ROW={x:-.41,first:1.98,pitch:5.57};
export const EYE=1.63;
export const FOV=2*Math.atan(941/(2*1020))*180/Math.PI;
const stepEye=x=>EYE+UP.rise*(UP.foot-x)/(UP.foot-UP.top);
export const STOPS=[
  {name:'기준 자리',p:[0,EYE,0],look:[-3.89,1.52,-10]},
  {name:'역명판',p:[-1.87,EYE,-2.55],look:[-3.4,1.97,-3.32]},
  {name:'천장 역광',p:[-1.04,EYE,-13.24],look:[-4.8,3.49,-7.4]},
  {name:'물가',p:[-1.28,1.01,-2.35],look:[-2.45,.08,-5.6],low:true},
  {name:'계단 위',p:[-13.8,UP.rise+EYE,-12.8],look:[-5,2.25,-12.12]},
  {name:'터널 입구',p:[2.49,P.bed+EYE,-54],look:[.53,1.37,-42]},
  {name:'무너진 벽',p:[-1.63,EYE,-11.39],look:[-6.31,1.82,-8.20]},
  {name:'물에 비친 천장',p:[-1.17,1.01,-2.11],look:[-2.68,-.54,-4.56],low:true},
  {name:'계단 입구 천장',p:[-5.31,stepEye(-5.31),-12.59],look:[-6.485,5.27,-12.9]},
  {name:'형광등 아래',key:'[',p:[-.92,EYE,-6.56],look:[-.41,4.283,-7.217]},
  {name:'드러난 철근',key:']',p:[-7.462,stepEye(-7.462),-12.15],look:[-4.5,4.42,-10.674]},
  ...BORE_STOPS
];
