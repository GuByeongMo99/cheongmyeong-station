import * as T from 'three';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {scenes,controls} from './path.mjs';

export async function simulate(base,scene,hz=120,controller=controls){
  const load=name=>import(pathToFileURL(resolve(base,'src',name+'.mjs')).href);
  const {Walker,floorAt}=await load('engine/navigation'),{skeleton,stepHeight}=await load('survivor/pose');
  const {shoulderCamera}=await load('survivor/camera');
  const rig=skeleton(),w=new Walker([]),root=new T.Group();
  const camera=new T.PerspectiveCamera(49.5,16/9,.043,200);
  // Match the 238 ms lamp transition in the shipped player, including
  // a partially raised arm when the button is tapped a second time.
  let lift=0;
  const actor={root,reset:rig.reset,hide(){},animate(w,t,o){
    lift=T.MathUtils.clamp(lift+(o.lit?1:-1)/(.238*hz),0,1);
    rig.pose(root,w,t,{...o,raise:T.MathUtils.smoothstep(lift,0,1)});
  }};
  const lens=shoulderCamera(camera,actor,new T.Vector2(),false);
  const [name,duration,x,z,yaw]=scene;
  const eye=floorAt(x,z)+1.63;
  w.place({p:[x,eye,z],look:[x-Math.sin(yaw),eye,z-Math.cos(yaw)]});
  lens.set(true);
  const frames=[];
  for(let i=0;i<=Math.round(duration*hz);i++){
    const t=i/hz,a=controller(name,t);
    w.yaw=a.yaw;w.pitch=a.pitch;
    if(i)(w.control||w.update).call(w,1/hz,a.walk,a.side,a.sprint,a.low,1);
    w.apply(camera);lens.update(w,t,{mode:'story',form:'',lit:a.lamp,stage:-1});
    const feet=rig.sides.map(({j,s,heel,toe,ankle,knee,hip,a,wrist})=>{
      const loc=(v,k)=>v.clone().applyMatrix4(rig.bones[k]).applyMatrix4(root.matrixWorld);
      const sole=[heel,toe].map(p=>p.y-stepHeight(p.x,p.z));
      return {s,heel:heel.clone(),toe:toe.clone(),sole,
        phase:(w.rig.gait+(s<0?1:0))%2,hip:loc(hip,j),knee:loc(knee,j+1),ankle:loc(ankle,j+2),hand:loc(wrist,a+2)};
    });
    frames.push({t,x:w.x,z:w.z,y:w.floor,run:w.rig.run,pace:w.rig.pace,
      yaw:lens.heading,head:rig.head.clone().applyMatrix4(root.matrixWorld),feet});
  }
  return frames;
}
const mm=x=>+(x*1000).toFixed(2),cm=x=>+(x*100).toFixed(2);
export function stats(frames,name,hz){
  const dxz=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const speeds=[],slip=[],clearance=[],spikes=[],stride=[],air=[],events=[];
  let above=0,deep=0,valid=0,high=0;
  for(let i=1;i<frames.length;i++){
    const cur=frames[i],prev=frames[i-1];
    if(cur.pace<.16&&prev.pace<.16)continue;
    const minGround=Math.min(...cur.feet.flatMap(f=>f.sole));
    if(minGround>.026&&cur.run<.2)above++;
    if(minGround<-.02)deep++;
    valid++;
    for(let j=0;j<2;j++){
      const p=prev.feet[j],q=cur.feet[j];
      const pos=Math.min(...q.sole);
      high=Math.max(high,q.ankle.y-cur.y-.1);
      speeds.push(dxz(p.ankle,q.ankle)*hz);
      const u=frames[i-2]?.feet[j];
      if(u)spikes.push(u.ankle.clone().add(q.ankle).addScaledVector(p.ankle,-2).length()*hz);
      // Measure the same core stance window on both rigs. No filtering by
      // visibility, heel height or the new controller's lock flags.
      if(q.phase>=.12&&q.phase<=(.53-.13*cur.run)&&p.phase<q.phase&&q.phase-p.phase<.14){
        slip.push(dxz(p.heel,q.heel)*hz);
        clearance.push(Math.abs(pos));
        if(!events[j])events[j]=p.heel;
        stride.push(dxz(events[j],q.heel));
      }else events[j]=null;
      if(q.phase<p.phase)air.push(Math.abs(pos));
    }
  }
  const pct=(a,f=.95)=>a.length?a.sort((a,b)=>a-b)[Math.ceil(a.length*f)-1]:0;
  const avg=a=>a.reduce((a,b)=>a+b,0)/Math.max(1,a.length);
  const result={name,hz,steps:air.length,stanceFrames:slip.length,
    meanSlipCmPerSec:cm(avg(slip)),p95SlipCmPerSec:cm(pct(slip)),peakStanceDriftMm:mm(pct(stride,1)),
    p95StanceGapMm:mm(pct(clearance)),meanLandingGapMm:mm(avg(air)),
    floatingFrames:above,buriedFrames:deep,movingFrames:valid,swingHeightMm:mm(high),
    p99AnkleMps:+pct(speeds,.99).toFixed(2),peakAnkleMps:+pct(speeds,1).toFixed(2),peakAnkleDeltaMps:+pct(spikes,1).toFixed(2)};
  assert.ok(Object.values(result).every(v=>typeof v==='string'||Number.isFinite(v)));
  return result;
}
export async function measure(root,hz=120){
  const list=[];
  for(const scene of scenes.slice(0,-1)){
    const frames=await simulate(root,scene,hz);
    list.push(stats(frames,scene[0],hz));
  }
  return list;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [base='.',dir='.work/motion',label='now',hz='120']=process.argv.slice(2);
  mkdirSync(dir,{recursive:true});
  const result=await measure(base,+hz);
  writeFileSync(resolve(dir,label+'.json'),JSON.stringify(result,null,2)+'\n');
  for(const {name,meanSlipCmPerSec,peakStanceDriftMm,p95StanceGapMm,peakAnkleMps,peakAnkleDeltaMps,floatingFrames,buriedFrames} of result)
    console.log(name,meanSlipCmPerSec,peakStanceDriftMm,p95StanceGapMm,peakAnkleMps,peakAnkleDeltaMps,floatingFrames,buriedFrames);
}
