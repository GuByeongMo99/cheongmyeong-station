// Edit decision list for the station film. Frames are numbered from zero.
// Coordinates in metres are [cut fraction, x, station distance, eye above
// floor, aim x, absolute aim height, aim distance, relative focal length].
import {PerspectiveCamera} from 'three';
import {Walker,floorAt,validFooting} from '../../src/engine/navigation.mjs';
import {footfall} from '../../src/engine/audio.mjs';
import {LIGHT_ROW,EYE,FOV} from '../../src/scene/plan.mjs';
import {angleDelta} from '../../src/engine/bodycam.mjs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export const FPS=30, preroll=2.12;
const s1=LIGHT_ROW.first+LIGHT_ROW.pitch,s2=s1+LIGHT_ROW.pitch;
const w=EYE;
const scenes=[
  ['pool',125,[
    [0,-1.34,2.14,.83,-2.465,-.116,3.695,2.11],
    [1,-1.02,2.71,.831,-2.499,-.293,3.855,1.764]
  ]],
  ['sky',100,[
    [0,-2.22,10.99,1.46,-4.729,5.26,8.64,1.263],
    [1,-2.758,10.144,1.54,-4.18,5.245,8.424,1.142]
  ]],
  ['title',200,[
    [0,-.353,-1.86,1.39,-2.985,1.65,10.77,1.077],
    [.57,-.095,-.52,1.55,-3.123,1.548,10.366,1.011],
    [1,-.008,.596,1.62,-3.226,1.487,10.044,.975]
  ]],
  ['sign',100,[
    [0,-2.021,1.998,1.787,-3.556,2.306,2.832,1.809],
    [1,-2.4,2.947,1.786,-3.532,2.239,3.057,1.323]
  ]],
  ['walk',200,[
    [0,-1.342,.45,w,-3.048,1.256,9.691,.971],
    [.24,-1.434,2.374,w,-2.395,.233,5.335,.982],
    [.46,-1.681,4.252,w,-2.381,.11,6.89,1.004],
    [.78,-1.924,6.908,w,-4.749,1.46,10.611,1.046],
    [1,-2.035,8.344,w,-5.433,1.595,9.402,1.051]
  ],{walk:true}],
  ['bench',125,[
    [0,-3.185,4.715,.708,-5.839,.861,6.31,1.838],
    [.53,-3.594,5.224,.854,-5.752,.886,7.194,1.76],
    [1,-3.905,5.748,1.023,-5.517,1.413,8.001,1.651]
  ]],
  ['layers',225,[
    [0,-.152,1.736,1.725,-4.23,1.248,10.285,.947],
    [.58,-.821,2.318,1.577,-4.301,1.338,10.528,.969],
    [1,-1.481,2.738,1.448,-4.206,1.437,10.743,.99]
  ],{layers:true}],
  ['ripples',125,[
    [0,-1.648,3.012,1.01,-1.907,-.013,3.471,1.48],
    [.4,-2.076,3.915,1.01,-2.154,-.011,4.106,1.61],
    [.7,-2.527,4.628,1.01,-2.513,.01,4.738,1.58],
    [1,-2.999,5.355,1.01,-3.097,.04,5.531,1.479]
  ],{walk:true,low:true,follow:[.564,.031,.957]}],
  ['breach',180,[
    [0,-1.886,9.973,1.152,-5.95,1.576,8.39,1.12],
    [.37,-3.09,11.01,1.256,-6.477,1.794,8.572,1.212],
    [.71,-4.523,11.61,1.491,-6.285,2.103,8.127,1.13],
    [1,-5.917,11.842,1.542,-6.105,2.184,8.134,1.101]
  ]],
  ['steel',145,[
    [0,-7.1,12.244,1.643,-4.821,4.383,10.733,1.491],
    [1,-8.103,12.611,1.714,-4.48,4.655,10.457,1.776]
  ]],
  ['glass',100,[
    [0,-1.823,6.886,1.583,-.413,4.266,s1-.102,2.647],
    [1,-2.174,7.698,1.6,-.41,4.302,s1+.016,2.86]
  ]],
  ['wire',100,[
    [0,-1.829,13.621,1.763,-.41,4.198,s2+.318,5.08],
    [1,-1.337,13.715,1.681,-.366,4.199,s2+.222,3.735]
  ]],
  ['ascent',200,[
    [0,-3.218,11.968,w,-10.523,2.974,12.543,.955],
    [.24,-5.427,12.562,w,-11.868,3.959,12.672,.949],
    [.57,-8.326,12.755,w,-13.91,5.432,12.899,.973],
    [1,-12.851,12.843,w,-15.966,5.412,12.88,1.006]
  ],{walk:true}],
  ['descent',150,[
    [0,-12.938,12.82,w,-5.173,2.453,12.124,.976],
    [.53,-10.126,12.961,w,-3.71,1.91,11.59,.948],
    [1,-7.068,12.652,w,-2.153,2.404,10.173,.932]
  ],{walk:true}],
  ['distance',125,[
    [0,-1.543,22.324,1.272,-1.41,1.45,44.43,1.385],
    [1,.126,24.917,1.232,.993,1.181,47.68,1.247]
  ]],
  ['steps',125,[
    [0,-.369,41.149,w,.327,.341,45.57,1.052],
    [.355,-.349,43.47,w,.218,-.569,46.314,1.039],
    [.78,-.301,45.953,w,1.544,-.033,48.455,1.031],
    [1,.247,47.11,w,2.557,-.293,50.638,1.013]
  ],{walk:true}],
  ['torch',175,[
    [0,1.455,47.276,w,2.22,-.198,51.746,.984],
    [.24,2.455,49.428,w,3.438,.662,53.344,.986],
    [.5,2.804,51.665,w,4.485,1.42,54.967,.985],
    [.815,2.455,54.29,w,1.95,.505,58.456,1.025],
    [1,2.267,55.951,w,1.219,.229,59.518,1.053]
  ],{walk:true,flash:14}],
  ['tunnel',150,[
    [0,2.722,55.713,w,.581,1.328,40.214,1.04],
    [.49,2.42,52.467,w,-.1,1.408,38.146,1.021],
    [1,2.046,49.134,w,-1.74,1.496,34.188,1.012]
  ],{walk:true}],
  ['return',125,[
    [0,2.921,15.474,1.412,-4.354,2.921,7.35,1.325],
    [1,2.62,11.513,1.824,-4.28,2.716,7.921,1.218]
  ]],
  ['outro',225,[
    [0,-1.322,1.84,1.031,-3.749,1.318,9.836,1.04],
    [.62,-.764,.826,1.341,-3.777,1.414,9.923,1.012],
    [1,0,0,1.63,-3.89,1.52,10,1]
  ]]
];
// Stops of exposure for each move. The lighting comparisons use one
// fixed exposure. Diameters are in metres, measured at the entrance pupil.
const photometry={
  pool:{pupil:.0095},sky:{pupil:.012},sign:{pupil:.012},bench:{pupil:.016},
  breach:{pupil:.011},steel:{pupil:.012},glass:{pupil:.02,ev:[.17,.17]},
  wire:{pupil:.022,ev:[.49,.49]},ascent:{ev:[.01,.93]},
  descent:{ev:[.37,0]},distance:{ev:[1.42,1.47]},steps:{ev:[1.5,1.77]},
  torch:{ev:[1.77,1.86]},tunnel:{ev:[1.41,.95]}
};
let running=0;
export const shots=scenes.map(([id,frames,nodes,settings={}],i)=>{
  const scene={id,number:i+1,start:running,frames,nodes,...photometry[id],...settings};running+=frames;
  return scene;
});
export const total=running;
assert.equal(total,FPS*100);
export const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// Monotone Hermite interpolation avoids overshoot at a pillar or stair.
function spline(knots,t){
  let j=0;
  while(j+2<knots.length&&t>knots[j+1][0])j++;
  const a=knots[j],b=knots[j+1],h=b[0]-a[0],u=(t-a[0])/h;
  function tangent(i,k){
    const l=knots[i-1],m=knots[i],r=knots[i+1];
    const p=l?(m[k]-l[k])/(m[0]-l[0]):0,q=r?(r[k]-m[k])/(r[0]-m[0]):0;
    return !l?q:!r?p:p*q>0?2*p*q/(p+q):0;
  }
  return a.slice(1).map((v,k)=>v+(b[k+1]-v)*u*u*(3-2*u)+
    h*u*(1-u)*((1-u)*tangent(j,k+1)-u*tangent(j+1,k+1)));
}
function planned(shot,t){
  const [x,s,h,tx,ty,ts,zoom]=spline(shot.nodes,t);
  const floor=floorAt(x,-s);
  const y=floor+h;
  const [dx,dy,dz]=shot.follow||[0,0,0];
  const pitch=Math.atan2(ty-y-dy,Math.hypot(tx-x-dx,ts-s+dz));
  const yaw=Math.atan2(x+dx-tx,ts-s+dz);
  return {x,s,y,floor,yaw,pitch,zoom,p:[x,y,-s],look:[tx,ty,-ts]};
}
export function take(shot,blocks){
  const cam=new PerspectiveCamera(FOV,16/9,.035,125);
  const walker=new Walker(blocks);
  const fps=FPS*4,dt=1/fps;
  const steps=[],listener=[],frames=[];
  let previous=planned(shot,0);
  walker.place(previous);walker.lastYaw=walker.yaw=previous.yaw;walker.lastPitch=walker.pitch=previous.pitch;
  let maxLag=0,peakStep=0,previousYaw=previous.yaw;
  const first=preroll+shot.start/FPS;
  for(let i=0;i<=shot.frames*4;i++){
    const q=planned(shot,i/(shot.frames*4)),time=first+i/fps;
    q.yaw=previousYaw+angleDelta(q.yaw,previousYaw);
    if(shot.walk){
      const angle=(q.yaw+previous.yaw)*.5;
      const k=fps/(shot.low?1.47:2.34),dx=k*(q.x-previous.x),ds=k*(q.s-previous.s);
      walker.yaw=q.yaw;walker.pitch=q.pitch;
      if(i>0)walker.update(dt,ds*Math.cos(angle)-dx*Math.sin(angle),
        dx*Math.cos(angle)+ds*Math.sin(angle),false,!!shot.low,.58,
        (x,y,z,hit)=>steps.push(footfall(x,y,z,hit,true,time)));
      walker.apply(cam,.64,.21);
      // The close tracking camera trails the contacts, keeping each expanding
      // ring in the light for a few frames after the heel strikes the water.
      if(shot.follow){
        cam.position.x+=shot.follow[0];cam.position.y+=shot.follow[1];cam.position.z+=shot.follow[2];
      }
      maxLag=Math.max(maxLag,Math.hypot(q.x-walker.x,q.s+walker.z));
    }else{
      cam.position.fromArray(q.p);
      cam.rotation.set(q.pitch,q.yaw,0,'YXZ');
    }
    const {x,y,z}=cam.position;
    const {x:pitch,y:yaw,z:roll}=cam.rotation;
    if(!validFooting(x,z,floorAt(x,z),blocks))
      throw Error(shot.id+' invalid floor at '+[x,y,z]+' on '+i);
    if(i>0)peakStep=Math.max(peakStep,Math.abs(angleDelta(q.yaw,previousYaw))*fps);
    previousYaw=q.yaw;previous=q;
    if(i%4===0&&i<shot.frames*4)listener.push({time,x,y,z,yaw,effort:walker.rig.effort,air:walker.rig.air,wet:true});
    if(i%4!==0){
      if(i%4===1)frames.push([]);
      frames.at(-1).push([x,y,z,pitch,yaw,roll,q.zoom,time,Math.hypot(x-q.look[0],y-q.look[1],z-q.look[2])]);
    }
  }
  if(maxLag>.19)throw Error(shot.id+' blocked on route, lag '+maxLag);
  return {frames,steps,listener,peakStep,maxLag};
}
export function digest(shot){return createHash('sha256').update(JSON.stringify(shot)).digest('hex')}
