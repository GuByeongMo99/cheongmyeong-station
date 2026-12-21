import * as T from 'three';
import {floorAt} from '../engine/navigation.mjs';
import {angleDelta} from '../engine/bodycam.mjs';
import {inBore,local,BORE} from '../scene/bore-plan.mjs';
import {P,UP} from '../scene/plan.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {PIER,bounds,pierLocal} from '../scene/pier-plan.mjs';
import {pilotSeat} from './pose.mjs';
import {items,sequence} from '../game/mission.mjs';

const {min,max,hypot,abs,cos,sin,PI}=Math;
const {clamp,smoothstep,lerp}=T.MathUtils;
const pierBoxes=bounds();
const V=T.Vector3;
const near=.153;
function clearPier(x,y,z){
  const [u,,v]=pierLocal(x,y,z);
  if(y<PIER.deck+.24&&v<4.77||y>7.48&&v<4.78)return false;
  for(const b of pierBoxes){
    if(y>5.72&&!['column','office','service door'].includes(b.tag))continue;
    if(u>b.left-.21&&u<b.right+.21&&v>b.back-.21&&v<b.front+.21)return false;
  }
  return true;
}
export function clearStructure(x,y,z){
  const s=-z;
  if(s>P.end-.04){
    if(!inBore(x,s))return false;
    const [,du]=local(x,s);
    return y>P.bed+.3&&y<BORE.spring+Math.sqrt(max(0,(BORE.arch-.21)**2-du*du));
  }
  if(y<floorAt(x,z)+.236||s<P.back+near||x>P.right-near)return false;
  if(x<=QUAY.crest){
    return x<QUAY.face+.15||s>QUAY.near+near&&s<QUAY.far-near;
  }
  if(x<P.left+near){
    if(s<UP.near+near||s>UP.far-near)return false;
    if(x>-16.18&&y>7.335)return false;
    if(x< -16.14&&x> -24.65&&y>floorAt(x,z)+3.21)return false;
  }
  return x<P.left+near||y<P.roof-.46;
}
// Sweep the camera volume along the entire boom, including its shoulder
// offset. Stop at the first solid. Thin rails can be smaller than a step.
export function sweep(w,start,end,ashore=false){
  const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z;
  let t=1;
  if(!ashore){
    const ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);
    for(const b of w.blocks){
      if(b.base>b.top||b.top+near<min(start.y,end.y)||b.base-near>max(start.y,end.y))continue;
      const x=b.x-start.x,z=b.z-start.z;
      const rx=b.w*.5+near,rz=b.d*.5+near;
      if(abs(x)>abs(dx)+rx||abs(z)>abs(dz)+rz)continue;
      const a=(x-rx)*ix,c=(x+rx)*ix,f=(z-rz)*iz,h=(z+rz)*iz;
      const i=(b.base-start.y-near)*iy,j=(b.top-start.y+near)*iy;
      const entry=max(0,min(a,c),min(f,h),min(i,j));
      if(entry<=min(t,max(a,c),max(f,h),max(i,j)))t=entry;
    }
  }
  const n=Math.ceil(hypot(dx,dy,dz)*t/.083);
  const clear=ashore?clearPier:clearStructure;
  for(let i=1;i<=n;i++){
    const k=i*t/n;
    if(!clear(start.x+k*dx,start.y+k*dy,start.z+k*dz))return (i-1)*t/n;
  }
  return t;
}

export function shoulderCamera(camera,actor,focus,reviewMode){
  let third=false,detached=reviewMode,heading=0,stamp=-1,lastX=0,lastZ=0,boom=-1,inside=false;
  let session='',spin=.256,range=.82,tilt=.04,delay=0;
  const pivot=new V(),end=new V(),at=new V(),target=new V(),delta=new V();
  const aimDir=new V(),root=actor.root;
  const helm=new T.Matrix4().makeRotationY(-PI*.5).setPosition(...pilotSeat);
  const hull=new T.Matrix4();
  const still={rig:{gait:.56,grade:0,gain:0,run:0,air:0,low:0,pace:0},height:1.63,pitch:0,floor:0};
  let actual='none',world='station',lateral=0,along=1,attention=0,reachLimit=1;
  let nearPitch=0,nearDepth=0,shoulder=1,yawSpeed=0;
  let displayCrop=false;
  function reset(){
    stamp=-1;boom=-1;inside=false;delay=0;lateral=0;along=1;session='';attention=0;reachLimit=1;
    shoulder=1;actor.reset();
  }
  function set(value){
    detached=false;third=!!value;
    // An eye/shoulder switch is not a new player. Keep the same pickup
    // and torch timing when switching viewpoints mid-gesture.
    stamp=-1;boom=-1;inside=false;delay=0;shoulder=1;reachLimit=1;
    return third;
  }
  function place(x,y,z,yaw){
    root.position.set(x,y,z);
    root.rotation.set(0,PI+yaw,0,'YXZ');
    root.updateMatrixWorld(true);
  }
  function portrait(t){
    const distance=range;
    const full=smoothstep(distance,.71,2.43);
    const head=lerp(1.584,.958,full);
    const az=.11+spin;
    // Explicit inspection is the only menu that can show the player.
    place(-2.81,0,-6.28,-PI*.5+.11);
    at.set(-2.76,head,-6.29);
    camera.position.copy(at).addScaledVector(delta.set(cos(az),
      tilt+.196*full,-sin(az)).normalize(),distance);
    camera.lookAt(at);
    if(camera.aspect<.961){
      // Fit a portrait in a portrait-shaped viewport. The same optics as
      // the desktop view, with room below for the mobile menu.
      const a=camera.aspect,crop=min(1,.563/Math.tan(camera.fov*PI/360));
      const y=.055+.018*full;
      camera.setViewOffset(a,1,a*(1-crop)*.5,(1-crop)*.5+y*crop,a*crop,crop);
      displayCrop=true;
    }
    focus.set(1-.75*full,distance);
    actual='portrait';
    actor.animate(still,t,{yaw:-PI*.5+.11,look:clamp(.74*sin(spin),-.54,.54)*(1-smoothstep(abs(angleDelta(spin,0)),1,2.17)),first:false,lit:false,display:true});
  }
  function update(w,t,{mode,form,lit,river,stage=-1}){
    focus.set(0,1);world='station';
    if(displayCrop){camera.clearViewOffset();displayCrop=false}
    const foot=river?.passenger;
    const helmView=river?.helm&&!foot;
    const state=form==='portrait'?'portrait':mode==='title'?'title':
      detached||form==='coda'||form==='scope'?'lens':helmView?'helm':foot?'pier':'walk';
    if(session!==state){reset();session=state}
    if(state==='lens'||state==='title'){
      // Keep the authored moving station view. Never draw the player or
      // project a shadow on the platform in the title or its reflection.
      actual=state;actor.hide();return;
    }
    if(state==='portrait'){
      portrait(t);return;
    }
    if(foot||helmView)world='river';
    if(helmView){
      const ship=river.ship;
      hull.multiplyMatrices(ship.matrixWorld,helm);
      hull.decompose(root.position,root.quaternion,root.scale);root.updateMatrixWorld(true);
      actual=river.chase?'boat':'helm';
      actor.animate(still,t,{yaw:0,look:0,first:!river.chase,lit:false,boat:true,steer:river.helm.helm});
      return;
    }
    if(foot){w=foot;lit=false}
    const sx=sin(w.yaw),cz=cos(w.yaw);
    const dx=w.x-lastX,dz=w.z-lastZ,dist=hypot(dx,dz);
    const snap=stamp<0||t<stamp||dist>1.1;
    const dt=snap?0:min(.2,max(0,t-stamp));
    stamp=t;lastX=w.x;lastZ=w.z;
    const low=clamp(max(w.rig.low,(1.63-w.height)/.62),0,1);
    const zoomed=camera.zoom>1.01,orbit=third&&!zoomed;
    let first=!orbit;
    let itemRange=0,dy=0;
    if(orbit){
      // Close work: give the bench, log and electrical cabinet the centre
      // of the frame rather than hiding them behind the backpack.
      const focusItem=stage>=0&&stage<=4?items[sequence[stage]]:null;
      let nearWork=0;
      if(focusItem){
        const [x,y,z]=focusItem.at,dx=x-w.x,dz=z-w.z;
        itemRange=hypot(dx,dz);dy=y-w.eyeY;
        const dot=-(dx*sx+dz*cz)/max(.027,itemRange);
        nearWork=(1-smoothstep(itemRange,1.37,3.29))*smoothstep(dot,.395,.927);
      }
      const follow=snap?1:-Math.expm1(-dt*(nearWork>attention?7.5:3.61));
      attention=lerp(attention,nearWork,follow);
      nearPitch=lerp(nearPitch,nearWork*clamp((dy+.51)*.259,-.214,.139),follow);
      nearDepth=lerp(nearDepth,nearWork*max(.7,itemRange),follow);
      if(attention<.001)attention=0;
      const pitch=clamp(w.pitch-.154+nearPitch,-1.102,.793);
      const side=.498-.123*low+.329*attention;
      const length=2.842-.39*low+.162*w.rig.run-1.281*attention;
      const h=w.eyeY-.613+.246*low+.131*attention;
      pivot.set(w.x,h,w.z);
      // Origin is the capsule, not the previous lens. No wall penetration
      // after a warp or a fast turn, and no FOV change while retracting.
      const boomX=w.x+sx*cos(pitch)*length,boomZ=w.z+cz*cos(pitch)*length;
      end.set(boomX+cz*side,h-sin(pitch)*length,boomZ-sx*side);
      let fit=sweep(w,pivot,end,!!foot);
      // A wall parallel to the player's path may block only the shoulder
      // offset. Preserve the usable distance before pulling the lens in.
      let room=1;
      if(fit<.91){
        delta.set(boomX,end.y,boomZ);
        const middle=sweep(w,pivot,delta,!!foot);
        if(middle>fit+.076){
          room=clamp(fit/middle-.045,0,1);
          if(room<.18)room=0;
        }
      }
      shoulder=snap||room<shoulder?room:lerp(shoulder,room,-Math.expm1(-dt*5.1));
      if(shoulder<.997){
        end.x=boomX+cz*side*shoulder;end.z=boomZ-sx*side*shoulder;
        fit=sweep(w,pivot,end,!!foot);
      }
      const desired=max(0,length*fit-(fit<1?.008:0));
      if(snap||boom<0||desired<boom)boom=desired;
      else boom=lerp(boom,desired,-Math.expm1(-dt*6.5));
      if(boom<.69){inside=true;delay=0}
      else if(inside){
        delay=boom>.98?delay+dt:0;
        if(delay>.108)inside=false;
      }
      first=inside;
      if(!first){
        const tight=1-smoothstep(boom,.72,2.36);
        const height=(.362*tight+.138*(1-shoulder))*(1-.3*low);
        camera.position.lerpVectors(pivot,end,boom/length);
        // Lift both ends of the shortened lens to frame the shoulders.
        // Verify the lifted segment as well, especially under the shutter.
        if(height>.002){
          end.copy(camera.position);end.y+=height;
          const raise=sweep(w,pivot,end,!!foot);
          if(raise>.995)camera.position.copy(end);
        }
        if(tight>.034){
          const gap=tight*(.342-.113*attention)*shoulder;
          end.copy(camera.position);end.x+=cz*gap;end.z-=sx*gap;
          const slide=sweep(w,camera.position,end,!!foot);
          end.lerp(camera.position,1-slide);
          if(sweep(w,pivot,end,!!foot)>.998)camera.position.copy(end);
        }
        camera.rotation.set(pitch+.035*tight,w.yaw+.234*attention*shoulder,0,'YXZ');
      }
    }else{boom=-1;inside=false}
    actual=first?'first':'third';
    const moving=dist>.00002;
    const travel=moving?Math.atan2(-dx,-dz):heading;
    if(first||snap){heading=w.yaw;yawSpeed=0}
    else if(lit||moving&&w.rig.pace>.105){
      // The neck can glance before a loaded torso can turn. Integrate a
      // critically damped yaw with a finite maximum pivot speed.
      let gap=angleDelta(lit?w.yaw:travel,heading);
      // Either yaw direction is valid for a half turn. Pivot over the
      // supporting leg so the planted foot stays on its side of the body.
      if(!lit&&abs(gap)>PI-.005&&abs(yawSpeed)<.25)gap=cos(w.rig.gait*PI)>0?-PI:PI;
      const k=lit?26:20.5,decay=Math.exp(-dt*k);
      const b=yawSpeed-gap*k;
      const advance=gap+(b*dt-gap)*decay;
      yawSpeed=clamp((yawSpeed-k*b*dt)*decay,-10,10);
      heading+=clamp(advance,-10*dt,10*dt);
    }else yawSpeed=0;
    if(moving){
      lateral=-(dx*cos(heading)-dz*sin(heading))/dist;
      along=-(dx*sin(heading)+dz*cos(heading))/dist;
    }else if(w.rig.gain<.03){lateral=0;along=1}
    const yaw=heading;
    const offset=first?.199+.153*low+.107*w.rig.run:0;
    place(w.x+sin(yaw)*offset,w.floor,w.z+cos(yaw)*offset,yaw);
    // Avoid spinning the neck through the back when the player orbits
    // around a stationary body to see his face.
    const glance=angleDelta(w.yaw,yaw);
    const look=sin(glance)*.664;
    camera.getWorldDirection(aimDir);
    target.copy(camera.position).addScaledVector(aimDir,first?5.45:lerp(7.94,boom,attention)+nearDepth);
    if(lit&&!foot){
      pivot.set(w.x,w.eyeY-.157,w.z);
      end.copy(pivot).addScaledVector(aimDir,.752);
      const room=clamp(sweep(w,pivot,end)*1.33-.203,.32,1);
      reachLimit=snap||room<reachLimit?room:lerp(reachLimit,room,1-Math.exp(-dt*14));
    }else reachLimit=1;
    actor.animate(w,t,{yaw,look,first,lit,ashore:!!foot,offset,aim:target,lateral,along,reachLimit});
  }
  return {update,set,reset,get third(){return third},get actual(){return actual},
    get world(){return world},get heading(){return heading},get boom(){return boom},
    inspect(){spin=.256;range=.82;tilt=.04;reset()},
    orbit(dx,dy){spin+=dx*.008;tilt=clamp(tilt+dy*.004,-.4,.78)},
    dolly(value){range=clamp(range+value,.418,2.68);return range},
    frame(wide){range=wide?2.55:.635;tilt=.04},
    get range(){return range}
  };
}
