// Camera marks use the game's metre coordinates and the launch's actual
// autopilot. No photographs are projected onto geometry or cut into the film.
import * as T from 'three';
import {trainTransform} from '../src/game/mission.mjs';
import {xyz} from '../src/scene/bore-plan.mjs';
import {pierWorld,alongside} from '../src/scene/pier-plan.mjs';
import {crossingModel} from '../src/scene/crossing-model.mjs';
import {watersideModel} from '../src/scene/waterside.mjs';
import {skylineData} from '../src/scene/skyline-city.mjs';
import {floodChart,launch} from '../src/game/channel.mjs';
export const fps=30;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const vec=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const quay=(x,y,z)=>pierWorld(x,y,z);
const locker=(x,y,z)=>new T.Vector3(1.442+z,1.469+y,-.673-x).applyMatrix4(trainTransform).toArray();
const docked={d:alongside[0],s:alongside[2],yaw:alongside[3],speed:0,turn:0,helm:0,throttle:0,surge:0,rpm:0,leg:5};
function journey(){
  const map=floodChart([...crossingModel(),...watersideModel(),...skylineData().geometry]);
  const vessel=launch(map),route=[];
  vessel.pilot(true);
  for(let i=0;i<=68*fps;i++){
    const {d,s,yaw,speed,turn,helm,throttle,surge,rpm,leg}=vessel;
    route.push({d,s,yaw,speed,turn,helm,throttle,surge,rpm,leg});
    vessel.step(1/fps);
  }
  if(!vessel.arrived)throw Error('the film must reach the landing');
  return route;
}
const camera=(story,p,q,a,b,z=1,end=z,beam=false)=>f=>({
  story,p:vec(p,q,f),look:vec(a,b,f),zoom:mix(z,end,f),beam
});
function sail(offset,chase,from,to,pitch,pitch1,zoom=1){
  return (f,s,motion)=>{
    const boat=motion[Math.round((offset+s)*fps)];
    return {story:7,boat,zoom,angle:{yaw:mix(from,to,f),pitch:mix(pitch,pitch1,f),chase}};
  };
}
const pier=(...args)=>f=>({...camera(7,...args)(f),boat:docked});
// [duration, still name, lens]. The three interior sound cues coincide
// with the objects the player operates. The last two cuts omit the ending.
const cuts=[
 [4.8,'platform',camera(0,[-.11,1.61,.32],[-1.51,1.59,-2.636],[-3.89,1.75,-10.22],[-4.93,2.12,-9.63])],
 [3.1,'receiver',camera(0,[-3.56,1.481,-4.65],[-4.642,1.122,-5.079],[-5.646,.877,-5.93],[-5.499,.653,-5.735],1.21,1.557)],
 [2.4,'stores',camera(1,[-2.833,.877,-22.703],[-3.114,.662,-21.845],[-4.033,.448,-21.974],[-3.925,.283,-21.863],1.18,1.211,17)],
 [3.4,'outpost',camera(1,[-.414,1.572,-36.66],[-1.64,1.571,-40.47],[-2.329,1.746,-44.9],[-3.59,1.316,-43.128],1.13,1.3,true)],
 [3.6,'tunnel',camera(2,xyz(52.36,.501,.31),xyz(57.16,.329,.081),xyz(58.686,1.04,.2),xyz(64.5,-.56,.368),1,1,true)],
 [3.3,'train',camera(2,xyz(59.94,1.062,.283),xyz(63.438,1.03,.41),xyz(65.75,-.261,.684),xyz(65.951,-.166,.496),1.017,1.03,true)],
 [2.3,'spare',camera(2,locker(-.329,.187,1.043),locker(.209,.139,.889),locker(.078,.021,.139),locker(.07,-.046,.156),1.17,1.48,27)],
 [2.6,'box',camera(4,xyz(53.77,-.338,.418),xyz(54.616,-.819,.308),xyz(54.431,-2.16,.573),xyz(54.384,-2.27,.505),1.193,1.362,true)],
 [3.8,'power',camera(5,[-1.989,1.523,-32.55],[-.742,1.564,-28.3],[-.228,1.981,-10.31],[-2.266,2.042,-9.067],1.27,1.431)],
 [3.2,'gate',camera(6,[-13.43,6.051,-12.694],[-15.09,6.063,-13.106],[-16.614,5.653,-13.04],[-19.82,7.16,-13.106],1,1)],
 [4.4,'exit',camera(6,[-19.988,7.76,-13.095],[-27.23,10.417,-13.065],[-28.691,10.841,-13.2],[-65,12.421,-10.305],1,1)],
 [5.2,'river',camera(6,[-31.43,10.46,-9.45],[-32.94,10.47,-14.645],[-128,15.92,12],[-115,14.661,-35.62],1,1.117)],
 [3.9,'dial',camera(6,[-30.457,10.483,-17.392],[-30.931,10.195,-16.471],[-31.879,9.995,-16.801],[-31.893,9.946,-16.653],1.295,1.525)],
 [3.3,'bus',camera(7,[-32.22,10.47,-10.431],[-32.847,10.47,-6.915],[-80.64,12.642,21.061],[-76.841,10.381,13.223],3.68,4)],
 [3.4,'ferry',camera(7,[-32.684,10.47,-18.313],[-32.808,10.47,-20.952],[-111.74,7.323,-49.515],[-112,8.242,-52.696],3.13,3.86)],
 [3.9,'beacon',camera(7,[-32.693,10.47,-11.99],[-32.848,10.47,-13.447],[-455,62,-85.314],[-455,97,-90],3.77,4)],
 [5.2,'cruise',sail(.01,true,-.06,.225,.012,.035)],
 [4.9,'flight',sail(10.65,false,.08,.714,.101,.195)],
 [4.6,'cables',sail(21.244,false,-.04,.441,.223,.521)],
 [4.6,'sunset',sail(34.483,true,.473,.04,.089,.009)],
 [4.2,'arrival',sail(50.713,false,.047,-.087,.21,.133)],
 [3.3,'tickets',pier(quay(.15,5.836,2.452),quay(1.03,5.427,1.517),quay(1.51,5.193,.526),quay(1.291,4.953,.644),1.21,1.699)],
 [6.6,'last',pier(quay(-3.17,5.941,3.401),quay(-.268,5.958,3.665),quay(.591,8.192,19),quay(-4.817,8.445,24),1,1.17)]
];
export const edits=[];
let total=0;
for(const [duration,name,pose] of cuts){
  const frames=Math.round(duration*fps);
  edits.push({name,first:total,frames,start:total/fps,pose});total+=frames;
}
export const frames=total,seconds=frames/fps;
const at=(name,s=0)=>edits.find(c=>c.name===name).start+s;
export const cues=[
 ['take',at('receiver',2.69)],['page',at('outpost',2.64)],['notch',at('outpost',-.07)],['fuse',at('spare',2.016)],
 ['insert',at('box',.119)],['rotate',at('box',.734)],['rotate',at('box',1.434)],['close',at('box',2.13)],
 ['power',at('power',.021)],['lift',at('gate',.27)],['notch',at('dial',.316)],['notch',at('dial',1.235)],['answer',at('dial',2.884)],
 ['pulse',at('ferry',2.07)],['pulse',at('ferry',2.682)],['memory',at('beacon',2.48)],
 ['unmoor',at('cruise',-.335)],['buoy',at('cruise',4.62)],['horn',at('flight',.263)],['flush',at('flight',.414)],
 ['horn',at('sunset',2.711)],['horn',at('sunset',3.429)],['home',at('sunset',3.58)],
 ['timber',at('tickets',.23)],['paper',at('tickets',2.29)]
].map(([id,time])=>({id,time}));
export function reel(){
  const motion=journey(),list=[];
  for(const cut of edits)for(let i=0;i<cut.frames;i++){
    const t=(i+cut.first)/fps,progress=(i+.5)/cut.frames;
    const f=.38*ease(progress)+.62*progress,s=i/fps;
    const pose=cut.pose(f,s,motion);
    const entry=cut.name==='exit';
    if(entry)pose.p[1]=Math.min(10.47,6.05+(-pose.p[0]-17.05)/7.8*4.42);
    const last=cut.name==='last';
    list.push({...pose,name:cut.name,t,frame:cut.first+i,
      power:clamp((t-at('power')+.17)/3.28),gate:ease((t-at('gate',.356))/1.942),
      channel:997+24*ease((t-at('dial',.286))/1.465)-6*ease((t-at('dial',1.998))/.702),
      answer:t<at('dial',2.848)?-1:pose.boat?60:t-at('dial',2.848),
      flight:cut.name==='flight'?Math.max(-1,s-.208):cut.name==='cables'?s+11:-1,
      home:t>=at('sunset',3.58)?t-at('sunset',3.58):-1,
      shade:Math.max(1-ease(t/.77),1-ease((seconds-t)/1.44)),
      title:last?ease((s-.431)/1.91):0});
  }
  return list;
}
