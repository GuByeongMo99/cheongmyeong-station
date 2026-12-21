// The capsule and gait are adapted from the Haemu pool's engine.
import {BODY,Bodycam,angleDelta,mountedPose} from './bodycam.mjs';
import {inBore} from '../scene/bore-plan.mjs';
import {QUAY as Q} from '../scene/quay-plan.mjs';
import {P,UP,DOWN,EYE,STOPS} from '../scene/plan.mjs';
export {STOPS,EYE};
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const approach=(x,end,k,dt)=>x+(end-x)*(1-Math.exp(-k*dt));
const R=.225;
export function floorAt(x,z){
  const s=-z;
  if(x<=Q.crest)return Q.rise;
  if(x<=Q.run)return UP.rise+(Q.rise-UP.rise)*clamp((Q.run-x)/(Q.run-Q.crest),0,1);
  if(s>=UP.near&&s<=UP.far&&x<=UP.foot)
    return UP.rise*clamp((UP.foot-x)/(UP.foot-UP.top),0,1);
  if(x>P.edge||s>P.end)return P.bed;
  if(x>=DOWN.left&&s>DOWN.start)
    return P.bed*clamp((s-DOWN.start)/(DOWN.end-DOWN.start),0,1);
  return 0;
}
const probes=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6)*R,Math.sin(i*Math.PI/6)*R]);
function inside(x,s){
  if(s>P.end)return inBore(x,s);
  if(s<P.back||x>P.right)return false;
  if(x<=Q.crest)return x>=Q.face+.094&&s>=Q.near+.106&&s<=Q.far-.106;
  return x>=P.left || (s>=UP.near&&s<=UP.far);
}
export function validFooting(x,z,from,colliders){
  const y=floorAt(x,z);
  if(Math.abs(y-from)>.24)return false;
  for(const [dx,dz] of probes){
    if(!inside(x+dx,-z-dz)||Math.abs(floorAt(x+dx,z+dz)-y)>.215)return false;
  }
  for(const b of colliders) {
    if(b.top<y+.11||b.base>y+1.82)continue;
    const dx=Math.max(0,Math.abs(x-b.x)-b.w*.5);
    const dz=Math.max(0,Math.abs(z-b.z)-b.d*.5);
    if(dx*dx+dz*dz<R*R)return false;
  }
  return true;
}
class Capsule {
  constructor(blocks){
    this.gate={x:Q.gate,z:-Q.axis,base:UP.rise,top:UP.rise+3.14,w:.15,d:4.34};
    this.blocks=[...blocks,this.gate];
  }
  shutter(fraction){
    this.gate.base=UP.rise+fraction*Q.pass;
  }
  place({p,look}){
    const [x,y,z]=p;
    this.x=x;this.z=z;
    this.floor=floorAt(x,z);
    this.eyeY=y;
    this.yaw=Math.atan2(x-look[0],z-look[2]);
    this.pitch=Math.atan2(look[1]-y,Math.hypot(look[0]-x,look[2]-z));
    this.brake();
  }
  turn(dx,dy) {
    this.yaw-=dx;
    this.pitch=clamp(this.pitch-dy,-1.478,1.473);
  }
  walk(dx,dz){
    // sin(±π) is not exactly zero. A blocked walker must truly come to rest.
    if(Math.abs(dx)<1e-12)dx=0;
    if(Math.abs(dz)<1e-12)dz=0;
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.051));
    for(let j=0;j<n;j++){
      const X=this.x+dx/n,Z=this.z+dz/n;
      if(validFooting(X,this.z,this.floor,this.blocks)){
        this.x=X;this.floor=floorAt(X,this.z);
      }
      if(validFooting(this.x,Z,this.floor,this.blocks)){
        this.z=Z;this.floor=floorAt(this.x,Z);
      }
    }
  }
}

export class Walker extends Capsule {
  constructor(blocks){
    super(blocks);
    this.rig=new Bodycam();
    this.place(STOPS[0]);
  }
  brake(){
    this.vx=this.vz=this.speed=this.roll=0;
    this.rig.reset();
    this.lastYaw=this.yaw;this.lastPitch=this.pitch;
    this.height=this.eyeY-this.floor;
  }
  // Live stick and keyboard requests use a shorter climbing stride. A
  // prescribed camera path can still pass its velocities straight to update.
  control(dt,fwd,strafe,running,crouch,sway,stepEvent){
    const scale=1/Math.max(1,Math.hypot(fwd,strafe));
    const vx=(strafe*Math.cos(this.yaw)-fwd*Math.sin(this.yaw))*scale;
    const vz=(-strafe*Math.sin(this.yaw)-fwd*Math.cos(this.yaw))*scale;
    const probe=floorAt(this.x+.37*vx,this.z+.37*vz);
    const back=floorAt(this.x-.085*vx,this.z-.085*vz);
    const dy=probe-back,grade=Math.abs(dy)>.41?0:clamp((Math.abs(dy)-.012)/.135,0,1);
    const pace=crouch?.74:running?1.97:1.016;
    const speed=crouch?BODY.crouch:running?BODY.run:BODY.walk;
    const input=scale*(1-grade*(1-pace/speed));
    const spacing=grade>.05?(Math.min(this.floor,probe)<-.001?
      (DOWN.end-DOWN.start)/DOWN.steps/Math.max(.78,Math.abs(vz)):
      (UP.foot-UP.top)/UP.steps/Math.max(.78,Math.abs(vx))):0;
    this.update(dt,fwd*input,strafe*input,running,crouch,sway,stepEvent,spacing);
  }
  update(dt,fwd,strafe,running,crouch,sway,stepEvent,riser=0) {
    if(!(dt>0))return;
    // A controller can feather the crouch. The keyboard still sends true or false.
    const lower=clamp(Number(crouch||0),0,1);
    const targetHeight=EYE+(1.01-EYE)*lower;
    const speed=(lower?BODY.crouch:running?BODY.run:BODY.walk)/Math.max(1,Math.hypot(fwd,strafe));
    const n=Math.ceil(dt*120),h=dt/n;
    const dyaw=angleDelta(this.yaw,this.lastYaw)/n,dpitch=(this.pitch-this.lastPitch)/n;
    const decay=Math.exp(-14*h);
    let distance=0;
    for(let i=0;i<n;i++){
      // Integrate a changing heading at mid-step. The displayed aim always
      // receives the entire mouse/touch movement on this frame.
      const yaw=this.lastYaw+(i+.5)*dyaw,c=Math.cos(yaw),s=Math.sin(yaw);
      const tx=(strafe*c-fwd*s)*speed,tz=(-strafe*s-fwd*c)*speed;
      const x=this.x,z=this.z,y=this.floor;
      this.walk(tx*h+(this.vx-tx)*(1-decay)/14,tz*h+(this.vz-tz)*(1-decay)/14);
      this.vx=tx+(this.vx-tx)*decay;
      this.vz=tz+(this.vz-tz)*decay;
      if(Math.abs(this.vx)<1e-7)this.vx=0;
      if(Math.abs(this.vz)<1e-7)this.vz=0;
      const dx=this.x-x,dz=this.z-z;
      distance+=Math.hypot(dx,dz);
      const hit=this.rig.advance(h,dx,dz,this.floor-y,yaw,dyaw,dpitch,lower,running,riser);
      if(hit&&stepEvent){
        const side=hit.side*.108;
        const fx=this.x-dx*hit.age/h+side*c,fz=this.z-dz*hit.age/h-side*s;
        const fy=floorAt(fx,fz);
        hit.age+=(n-i-1)*h;
        if(Math.abs(fy-this.floor)<.14&&validFooting(fx,fz,fy,this.blocks))stepEvent(fx,fy,fz,hit);
        else stepEvent(this.x,this.floor,this.z,hit);
      }
      this.height=approach(this.height,targetHeight,14,h);
      this.eyeY=approach(this.eyeY,this.floor+this.height,16,h);
    }
    this.speed=distance/dt;
    this.lastYaw=this.yaw;this.lastPitch=this.pitch;
    this.roll=this.rig.sample().roll*sway*BODY.lateral;
  }
  apply(camera,sway=1,lateral=BODY.lateral,aim=this,runMix=BODY.runMix) {
    const p=mountedPose(this.x,this.eyeY,this.z,aim.yaw,aim.pitch,this.rig.offset,sway,lateral,runMix);
    this.roll=p.roll;
    camera.position.set(p.x,p.y,p.z);
    camera.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
  }
}
