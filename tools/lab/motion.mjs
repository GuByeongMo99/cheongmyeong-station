import {scenes} from './design.mjs';
// Repeatable side-step, 1/60 s per simulation step whatever the display cadence.
// The centre of the trajectory is exactly the saved camera at frame zero.
export function pathFor(scene,poses){
  const [,name,step]=scenes[scene],base=poses[name],cache=new Map();
  let ux=0,uz=0;
  if(base.p){
    const dx=base.look[0]-base.p[0],dz=base.look[2]-base.p[2],len=Math.hypot(dx,dz);
    ux=-dz/len;uz=dx/len;
  }
  return i=>{
    if(cache.has(i))return cache.get(i);
    const move=scene==='skyline'?step*i:step*Math.sin(i*Math.PI/32)*32/Math.PI;
    const translate=([x,y,z])=>[x+move*ux,y,z+move*uz];
    const data={...base,t:8.121+i/60};
    if(base.p){data.p=translate(base.p);data.look=translate(base.look)}
    else if(base.boat?.speed){
      const delta=base.boat.speed*i/60;
      data.boat={...base.boat,d:base.boat.d+Math.cos(base.boat.yaw)*delta,s:base.boat.s+Math.sin(base.boat.yaw)*delta};
    }
    cache.set(i,data);return data;
  };
}
export function applyPose(view,data){
  const {p,look,zoom=1,story=0,beam=0,boat,angle,t,clay=false,reflection=true,wet=true,power,gate}=data;
  const {camera:c,uniforms:u,torch,drops,valley}=view;
  u.storyStep.value=story;u.gridPower.value=power??Number(story>=5);u.gateTravel.value=gate??Number(story>=6);
  u.answerAge.value=boat?60:-1;u.homeSignal.value=boat?6:-1;u.clayView.value=clay;
  u.reflections.value=reflection;u.wet.value=wet;u.tunedNumber.value=1015;u.showLitter.value=true;
  if(!boat&&u.dusk.value)valley.boat.berth();
  u.dusk.value=boat?1:0;
  drops.advance(t);torch.intensity=beam===true?38:beam||0;c.zoom=zoom;c.updateProjectionMatrix();
  if(boat)valley.boat.frame(boat,c,angle??{yaw:0,pitch:0,chase:false},t,data.motion??.7);
  if(p){c.position.set(...p);c.rotation.order='YXZ';c.lookAt(...look)}
  c.updateMatrixWorld();
}
