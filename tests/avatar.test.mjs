import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Walker,floorAt} from '../src/engine/navigation.mjs';
import {angleDelta} from '../src/engine/bodycam.mjs';
import {P,UP,DOWN} from '../src/scene/plan.mjs';
import {QUAY} from '../src/scene/quay-plan.mjs';
import {helmEye,wheelAt,wheelSlope} from '../src/scene/launch-plan.mjs';
import {skeleton,stepHeight,pilotSeat} from '../src/survivor/pose.mjs';
import {shoulderCamera,sweep,clearStructure} from '../src/survivor/camera.mjs';

const V=T.Vector3;
const close=(x,y,epsilon=.00001)=>assert.ok(Math.abs(x-y)<epsilon,x+' vs '+y);
function player(x=-1.87,z=-5.7,yaw=0,follow=true){
  const w=new Walker([]),y=floorAt(x,z)+1.63;
  w.place({p:[x,y,z],look:[x-Math.sin(yaw),y,z-Math.cos(yaw)]});
  const rig=skeleton(),root=new T.Group();
  const camera=new T.PerspectiveCamera(49.5,16/9,.043,200);
  let options;
  const actor={root,reset:rig.reset,hide(){},animate(w,t,opts){options=opts;rig.pose(root,w,t,opts)}};
  const lens=shoulderCamera(camera,actor,new T.Vector2(),false);
  if(follow)lens.set(true);
  const draw=(t,lit=false,extra={})=>{
    w.apply(camera);lens.update(w,t,{mode:'story',form:'',lit,stage:-1,...extra});return options;
  };
  return {w,rig,root,camera,lens,draw};
}
test('default walk starts in first person and the map title never calls the pose renderer',()=>{
  const {w,lens,camera,draw}=player(-1.63,-1.32,0,false);
  assert.equal(lens.third,false);
  assert.equal(draw(0,false,{mode:'title'}),undefined);
  assert.equal(lens.actual,'title');
  close(camera.position.x,w.x);close(camera.position.z,w.z);
  draw(1);assert.equal(lens.actual,'first');
  lens.set(true);const previous=draw(2);
  assert.equal(draw(3,false,{mode:'title'}),previous);assert.equal(lens.actual,'title');
  camera.aspect=390/844;draw(4,false,{mode:'title',form:'portrait'});
  assert.equal(lens.actual,'portrait');assert.equal(camera.view.enabled,true);
  draw(5,false,{mode:'title'});assert.equal(camera.view.enabled,false);
  close(camera.position.y,w.eyeY);
});
test('a single body works from orbit, shoulder and eye level without changing player position',()=>{
  const {w,lens,draw,camera,rig,root}=player();
  const x=w.x,z=w.z;
  draw(0);assert.equal(lens.actual,'third');
  close(lens.boom,2.842);w.yaw+=Math.PI;draw(.06);
  close(lens.heading,0);assert.ok(camera.position.z<w.z);
  lens.set(false);const eye=draw(.08,true);
  assert.equal(eye.first,true);assert.equal(lens.actual,'first');
  close(camera.position.x,x);close(camera.position.z,z);close(camera.position.y,w.eyeY);
  assert.ok(root.position.distanceTo(camera.position)>1.5);
  close(rig.direction.length(),1);
  assert.ok(rig.direction.dot(camera.getWorldDirection(new V()))>.98);
  lens.set(true);draw(.11);camera.zoom=1.5;draw(.12);
  assert.equal(lens.actual,'first');camera.zoom=1;draw(.13);
  assert.equal(lens.actual,'third');close(w.x,x);close(w.z,z);
});
test('third-person movement turns towards accepted displacement, lamp keeps strafe aim',()=>{
  const {w,lens,draw}=player();
  draw(0);
  for(let i=1;i<=54;i++){w.update(1/60,0,1,0,0,1);draw(i/60)}
  close(angleDelta(lens.heading,-Math.PI/2),0,.001);
  for(let i=55;i<=88;i++){w.update(1/60,0,1,0,0,1);draw(i/60,true)}
  close(angleDelta(lens.heading,0),0,.001);
});
test('a thin post, closed door and walls retract the camera and restore it after clearing',()=>{
  const {w,lens,draw,camera}=player();
  const post={x:w.x+.206,z:w.z+1.21,base:0,top:2.4,w:.028,d:.025};
  w.blocks.push(post);
  const t=sweep(w,new V(w.x,1,w.z),new V(w.x+.491,1.53,w.z+2.84));
  assert.ok(t<.4&&t>.3);
  draw(0);
  assert.ok(lens.boom<1.13);
  post.z=w.z+.51;post.x=w.x;draw(.1);assert.equal(lens.actual,'first');
  post.base=3.1;draw(.15);assert.equal(lens.actual,'first');
  for(let i=4;i<32;i++)draw(i*.05);
  assert.equal(lens.actual,'third');assert.ok(lens.boom>2.838);
  assert.ok(clearStructure(...camera.position.toArray()));
  const side=player(4.48,-24);
  side.draw(0);assert.ok(side.lens.boom>2.8);assert.ok(side.camera.position.x<P.right-.15);
  const wall=player(-1.3,9.65);wall.draw(0);assert.equal(wall.lens.actual,'first');
});
test('boots recognise the visible risers, rail crown and tactile paving',()=>{
  close(stepHeight(UP.foot-.11,-13),UP.rise/UP.steps);
  close(stepHeight(UP.top+.12,-13),UP.rise);
  close(stepHeight(QUAY.run-.12,-13),UP.rise+(QUAY.rise-UP.rise)/QUAY.steps);
  close(stepHeight(-.38,-DOWN.start-.12),P.bed*.52/DOWN.steps);
  close(stepHeight(P.track-.7175,-42),P.bed+.172);
  close(stepHeight(-.091,-14),.019);
  close(stepHeight(-1,-22),0);
});
function gait({x=-2,z=-6,yaw=0,run=0,low=0,hz=120,duration=1.74}={}){
  const {w,draw,rig,root}=player(x,z,yaw);
  draw(0);
  const errors=[],alt=[0,0],previous=[],span=[0,0],hits=[];
  for(let i=1;i<=Math.round(duration*hz);i++){
    w.update(1/hz,1,0,run,low,1,(x,y,z,hit)=>hits.push(hit.side));draw(i/hz);
    for(const m of rig.bones)assert.ok(m.elements.every(Number.isFinite));
    for(const [index,{j,knee,ankle,heel,toe}] of rig.sides.entries()){
      const seam=(a,b,p)=>p.clone().applyMatrix4(a).distanceTo(p.clone().applyMatrix4(b));
      const bones=rig.bones;
      errors.push(seam(bones[j],bones[j+1],knee),seam(bones[j+1],bones[j+2],ankle));
      const center=heel.clone().lerp(toe,.43);
      span[index]=Math.max(span[index],center.y-root.position.y);
      if(previous[index])alt[index]=Math.max(alt[index],Math.abs(previous[index].y-center.y));
      previous[index]=center;
    }
  }
  assert.ok(Math.max(...errors)<1e-6);
  return {w,span,alt,hits,head:rig.head.clone(),feet:previous};
}
test('walk, run, stairs and crouch keep knee, shin and ankle transforms connected',()=>{
  for(const options of [{},{low:1},{run:1},{x:-5,z:-13,yaw:Math.PI/2},{x:-11.8,z:-13,yaw:-Math.PI/2},{x:-.4,z:-43}]){
    const {alt,span,hits}=gait(options);
    assert.ok(Math.max(...alt)<.096,JSON.stringify({options,alt}));
    assert.ok(Math.min(...span)>.035);
    assert.ok(hits.length>=3&&hits.every((s,i)=>!i||s===-hits[i-1]));
  }
});
test('steady playback is distance-driven at 30, 60 and 120 FPS',()=>{
  const sample=hz=>gait({run:1,hz,duration:1.8});
  const base=sample(120);
  for(const hz of [30,60]){
    const other=sample(hz);
    close(other.w.z,base.w.z);close(other.w.rig.gait,base.w.rig.gait);
    assert.deepEqual(other.hits,base.hits);
    close(other.head.distanceTo(base.head),0,.001);
    other.feet.forEach((p,i)=>close(p.distanceTo(base.feet[i]),0,.001));
  }
});
test('same player sits at the helm and reaches the physical rim during turns',()=>{
  const {draw,lens,rig,root}=player();
  const river={ship:new T.Group(),helm:{helm:0},chase:false};
  const at=new V(-wheelAt[0],wheelAt[1],-wheelAt[2]);
  for(const turn of [-1,0,1]){
    river.helm.helm=turn;river.chase=turn===1;
    draw(1+turn,false,{river,form:'afloat'});
    assert.equal(lens.actual,river.chase?'boat':'helm');
    assert.deepEqual(root.position.toArray(),pilotSeat);
    assert.ok(rig.head.clone().applyMatrix4(root.matrixWorld).y<helmEye[1]);
    for(const {a,wrist} of rig.sides){
      const glove=wrist.clone().add(new V(0,-.068,0)).applyMatrix4(rig.bones[a+2]).applyMatrix4(root.matrixWorld);
      const local=glove.sub(at).applyAxisAngle(new V(0,0,1),wheelSlope);
      close(local.x,0,.018);close(Math.hypot(local.y,local.z),.191,.018);
    }
  }
});
