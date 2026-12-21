import {Walker} from '../engine/navigation.mjs';
import {PIER,bounds,passenger,pierWorld,pierLocal,nameplate,gateLamp} from '../scene/pier-plan.mjs';
const barriers=bounds(),radius=.216;
const fit=(n,a,b)=>Math.min(b,Math.max(a,n));
export function openBoard(x,v){
  if(x< -13.193||x>10.11||v<.049||v>4.413)return false;
  for(const {left,right,back,front} of barriers){
    const dx=x-fit(x,left,right),dv=v-fit(v,back,front);
    if(dx*dx+dv*dv<radius*radius)return false;
  }
  return true;
}
export const atPier=(x,v)=>pierWorld(x,PIER.deck+.021*Number(v>2.44)+1.63,v);
const lateral=Math.sin(PIER.tilt),across=Math.cos(PIER.tilt);
export class PierWalker extends Walker{
  constructor(){
    super([]);
    this.stand(...passenger,1.394,1.632);
  }
  stand(u,v,x,z){
    const p=atPier(u,v),look=pierWorld(x,5.114,z);
    super.place({p,look});
    this.u=u;this.v=v;this.floor=p[1]-1.63;
    this.brake();
  }
  walk(dx,dz){
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.047));
    const du=(dx*lateral-dz*across)/steps,dv=(dx*across+dz*lateral)/steps;
    for(let i=0;i<steps;i++){
      if(openBoard(this.u+du,this.v))this.u+=du;
      if(openBoard(this.u,this.v+dv))this.v+=dv;
    }
    this.x=-PIER.d+lateral*this.u+across*this.v;
    this.z=-PIER.s-across*this.u+lateral*this.v;
    this.floor=PIER.deck+Number(this.v>2.44)*.021;
  }
  item(){
    const inReach=([u,,v],r)=>Math.hypot(this.u-u,this.v-v)<r;
    if(inReach(nameplate,1.657))return 'tickets';
    if(inReach(gateLamp,2.216)||inReach([-9.512,0,2.325],1.481))return 'counter';
    return null;
  }
  aim(at){
    const [x,y,z]=pierWorld(...at);
    this.yaw=Math.atan2(this.x-x,this.z-z);
    this.pitch=Math.atan2(y-this.eyeY,Math.hypot(x-this.x,z-this.z));
  }
  get local(){return pierLocal(this.x,this.eyeY,this.z)}
}
