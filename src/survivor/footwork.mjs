// Distances in metres. Each foot remembers the position of the sole on the
// floor in world space. Only the ankle and the IK targets are in rig space.
import * as T from 'three';
import {UP,DOWN} from '../scene/plan.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {angleDelta} from '../engine/bodycam.mjs';
const {abs,cos,sin,PI,min,max,hypot}=Math;
const {clamp,smoothstep:ease,lerp}=T.MathUtils;
const vec=()=>new T.Vector3();
const contact=(s,index)=>({
  index,s,az:.19*s-.029,at:vec(),arc:vec(),tangent:vec(),anchor:vec(),aim:vec(),idle:vec(),last:0,from:vec(),
  ankle:vec(),rotation:new T.Quaternion(),baseYaw:0,restYaw:0,heading:0,
  flight:0,pitch:0,rot:0,load:1,phase:0,release:1.035,settle:0,drift:0,
  lastT:0,lastG:0,lastFoot:0,settling:false,swing:false,bracing:false,startPitch:0,fromPitch:0,duration:0,landing:vec(),fixed:false
});
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
// Integral of a smooth trapezoid. The sole travels at nearly constant
// speed under the hips. It eases off before landing without overreaching.
function passThrough(u,width){
  const t=min(1,min(u,1-u)/width);
  const integral=width*t*t*t*(1-.5*t)+max(0,min(u,1-u)-width);
  const path=integral/(1-width);
  return u<.5?path:1-path;
}
// C1 limit around a leg's workspace, with a soft transition of 6 cm.
function boundary(x,limit){
  const inset=max(0,limit+.06-x);
  return inset<.12?limit-inset*inset/.24:x;
}
function tread(v,axis,edge,run,count,forward){
  // The toe extends 21 cm ahead of the ankle, the heel only 8 cm behind.
  // Centre the entire footprint on a single tread when facing up or down.
  const a=(edge-v[axis]-.065*forward)/run;
  if(a<=-.5||a>=count+.5)return;
  v[axis]=edge-(Math.floor(a)+.5)*run-.065*forward;
}
function align(v,yaw){
  const x=sin(yaw),z=cos(yaw);
  if(-v.z>UP.near&&-v.z<UP.far){
    tread(v,'x',UP.foot,(UP.foot-UP.top)/UP.steps,UP.steps,x);
  }
  if(-v.z>QUAY.axis-QUAY.half&&-v.z<QUAY.axis+QUAY.half){
    tread(v,'x',QUAY.run,(QUAY.run-QUAY.crest)/QUAY.steps,QUAY.steps,x);
  }
  if(v.x>=DOWN.left)tread(v,'z',-DOWN.start,(DOWN.end-DOWN.start)/DOWN.steps,DOWN.steps,z);
}

export function contactPlan(heightAt){
  const feet=[contact(-1,0),contact(1,1)],old=vec(),candidate=vec();
  const relative=new T.Quaternion(),temp=new T.Quaternion();
  let time=-1,gait=0,wasWalking=false,face=0,lastFirst=false,settling=-1;
  let oldW=0,oldZ=0,lastSupport=0,courseX=0,courseZ=0;
  const motion={feet,load:0,bank:0,brake:0,turn:0,along:1,lateral:0};
  function reset(){
    time=-1;wasWalking=false;settling=-1;lastSupport=0;
    motion.load=motion.bank=motion.brake=motion.turn=motion.lateral=0;motion.along=1;
  }
  function prepare(root,w,t,opt,low){
    const {boat=false,ashore=false,first=false,display=false}=opt;
    const base=root.position,rig=w.rig,delta=t-time,axis=root.rotation.y;
    const newPose=time<0||delta<0||delta>.26||boat||old.distanceToSquared(base)>.81||first!==lastFirst;
    const dt=newPose?0:delta;
    const run=boat?0:rig.run,grade=ashore||boat?0:rig.grade;
    const c=cos(axis),s=sin(axis);
    const scale=rig.gain,span=rig.stepSpan||.72;
    const dg=rig.gait-gait;
    const lateral=opt.lateral??0,along=opt.along??1;
    const vx=along*s+lateral*c,vz=along*c-lateral*s;
    const actual=dt>0?hypot(w.x-oldW,w.z-oldZ)/dt:rig.pace;
    const speed=Number.isFinite(actual)?actual:0;
    const approach=(a,b,hz)=>newPose?b:lerp(a,b,-Math.expm1(-dt*hz));
    const yawRate=dt>0?angleDelta(axis,face)/dt:0;
    motion.along=approach(motion.along,along,17);
    motion.lateral=approach(motion.lateral,lateral,17);
    motion.turn=approach(motion.turn,clamp(yawRate*.209,-1,1),8.2);
    motion.bank=approach(motion.bank,clamp(yawRate*.081*speed,-1,1),6.7);
    motion.brake=approach(motion.brake,clamp(((rig.fast||0)-(rig.fwd||0))*.83,-1,1),10.4);
    const moving=!boat&&!display&&(speed>(wasWalking?.29:.46)||rig.pace>.83&&speed>.14);
    // A reversal may pass through zero entirely between two frames.
    // Re-aim the airborne boot from its actual position in that case.
    const reversing=moving&&!newPose&&(wasWalking||run>.14)&&vx*courseX+vz*courseZ<-.41;
    const pivotWeight=rig.pivotWeight||0;
    if(moving){courseX=vx;courseZ=vz}
    const halt=wasWalking&&!moving;
    const height=base.y;
    const stepStrength=ease(max(rig.pace,.9*speed),.06,grade>.48?.84:1.75);
    if(newPose){
      settling=-1;gait=rig.gait;
      motion.load=0;
    }
    let correction=0,amount=0;
    const ground=(x,z)=>{
      if(ashore||boat)return height;
      const y=heightAt(x,z);
      return abs(y-height)>.81?height:y;
    };
    function floor(v,yaw,snap){
      if(snap&&!ashore&&!boat)align(v,yaw);
      v.y=ground(v.x+.044*sin(yaw),v.z+.044*cos(yaw));
      return v;
    }
    // Aim a turning step along the incoming path even while the torso is
    // catching up. Keep the original stance frame for a lamp sidestep.
    const steer=first||opt.lit?0:clamp(Math.atan2(lateral,along),-1.46,1.46)*.61;
    const cs=cos(axis+steer),sn=sin(axis+steer);
    const crossCourse=lateral*cos(steer)-along*sin(steer);
    const reach=(lerp(.398,.202,run)+.143*abs(lateral))*span*(1-.094*low);
    for(const f of feet){
      const {index,s:sign}=f;
      const incoming=f.pitch;
      const phase=(rig.gait+1-index)%2;
      f.phase=phase;
      const across=sign*(.113+.015*(1-scale)+.034*low-.047*scale+.016*grade);
      const front=(first?.015:.083)*sign*(1-scale)-.014-.062*low+
        (first?.08*ease(-w.pitch,.44,1.34):0);
      const heading=axis+sign*(.169-.102*scale)+.108*lateral*scale;
      const footYaw=heading+steer;
      f.restYaw=heading;
      f.idle.set(base.x+c*across+s*front,0,base.z-s*across+c*front);
      floor(f.idle,heading,true);
      // Off-centre crouches and an interrupted first step are local changes
      // of stance. The other foot is never dragged along to match them.
      const goal=(out,distance)=>{
        const lead=distance+reach*lerp(stepStrength,1,.21*ease(abs(steer),.12,1.09));
        out.set(base.x+cs*across+sn*front+vx*lead,0,base.z-sn*across+cs*front+vz*lead);
        const transverse=sign*(across+crossCourse*reach*stepStrength);
        if(transverse<.064){
          const safe=(.064-transverse)*sign;
          out.x+=cs*safe;out.z-=sn*safe;
        }
        floor(out,footYaw,true);
        // Enter the service stairs from the top landing one tread at a
        // time. The approach stride is longer than the tread it leads into.
        if(base.y>-.151&&out.y<-.222&&out.z< -DOWN.start&&run<.35){
          out.z=-(DOWN.start+.5*(DOWN.end-DOWN.start)/DOWN.steps)-.065*cos(heading);
          floor(out,heading,false);
        }
        return out;
      };
      const duration=lerp(1.055,.65,run)-.116*grade;
      if(newPose){
        f.anchor.copy(f.idle);f.baseYaw=heading;f.heading=heading;
        f.pitch=0;f.flight=0;f.settling=false;f.swing=false;f.bracing=false;f.load=1;
        f.lastT=t;f.release=duration;f.lastG=rig.gait;f.lastFoot=phase;
        if(moving)goal(f.anchor,-min(phase,1.15)*span);
        f.at.copy(f.anchor);f.arc.copy(f.at);f.tangent.set(0,0,0);
      }
      if(moving){
        const crossing=f.lastFoot>phase+.61&&dg>0&&dg<.87;
        if(crossing){
          // Interpolate the exact crossing inside the rendered frame.
          // This is what makes a planted foot stay put at 30, 60 or 120 Hz.
          const back=phase/dg;
          goal(candidate,0);
          candidate.x-=(base.x-old.x)*back;candidate.z-=(base.z-old.z)*back;
          floor(candidate,footYaw,true);
          if(f.bracing)candidate.copy(f.anchor);
          else if(f.swing&&f.lastFoot>1.58)candidate.copy(f.aim);
          f.bracing=false;
          f.anchor.copy(candidate);
          f.baseYaw=footYaw;
          const lag=(base.x-candidate.x)*vx+(base.z-candidate.z)*vz;
          const late=ease(lag,-.226,.052)*ease(abs(motion.turn),.16,.7);
          f.release=duration-.287*late*(1-grade);f.swing=false;
        }
        if((!wasWalking&&run>.14||reversing)&&!newPose&&!crossing&&phase>1.74){
          // A descending boot has too little time left to fly to the
          // opposite side. Land here, then push off on the next step.
          f.bracing=true;f.settling=false;settling=-1;f.swing=false;
          f.anchor.copy(f.at);f.baseYaw=f.heading;floor(f.anchor,f.heading,true);
        }else if(!wasWalking||f.settling||reversing&&f.swing){
          f.settling=false;settling=-1;f.release=duration;
          if(!newPose){
            f.anchor.copy(f.at);f.baseYaw=f.heading;
            if(phase<=duration)floor(f.anchor,f.baseYaw,true);
          }
          f.swing=false;
        }
        // A loaded leg finishes pushing before the boot leaves the ground.
        // The heel, then the toe, are the pivots of the rolling sole.
        if(phase<.445&&f.release>.74&&!f.swing){
          const offset=(base.x-f.anchor.x)*vx+(base.z-f.anchor.z)*vz;
          const late=ease(offset-phase*span,-.244,.062)*ease(abs(motion.turn),.18,.7);
          f.release=min(f.release,duration-.26*late*(1-grade)*(1-run));
        }
        if(reversing&&!f.swing)f.release=max(f.release,1.024);
        const release=f.release;
        if(f.bracing){
          f.at.copy(f.anchor);f.arc.copy(f.at);f.flight=0;
          f.pitch=approach(f.pitch,0,21);f.load=1;
        }else if(phase>release||f.swing){
          if(!f.swing){
            f.swing=true;f.fixed=false;f.from.copy(f.anchor);f.startPitch=f.pitch;
            f.lastG=((!wasWalking||reversing)&&!newPose)?max(release,phase-clamp(dg,0,.06)):release;
            f.rot=f.baseYaw;
            f.tangent.subVectors(f.at,f.arc).multiplyScalar(!wasWalking&&dt>0?min(.34,(2-f.lastG)*span/max(.1,speed))/dt:0).clampLength(0,.55);
            goal(f.aim,(2-phase)*span);
          }
          const u=clamp((phase-f.lastG)/max(.04,2-f.lastG),0,1);
          const angle=PI*u;
          goal(candidate,(2-phase)*span);
          if(!f.fixed&&u>.701&&(grade>.05||abs(candidate.y-height)>.06||abs(f.aim.y-height)>.06)){
            f.landing.copy(candidate);floor(f.landing,heading,true);f.fixed=true;
          }
          if(f.fixed){
            const remaining=max(.001,1-u);
            f.aim.lerp(f.landing,min(1,2.42*max(.008,dg)/max(.01,(2-f.lastG)*remaining)));
          }else if(u<.96){
            // Retarget gradually as the player turns. Freeze the landing
            // position before contact instead of chasing a moving goal.
            const strength=1-ease(u,.689,.96);
            const k=1-Math.exp(-dt*(55+12*run)*strength);
            const distance=f.aim.distanceTo(candidate);
            const rate=dt*(3.41+2.44*abs(lateral))*strength;
            if(grade>.05||abs(candidate.y-height)>.073||abs(f.aim.y-height)>.073){
              // Re-plan onto a whole tread when entering or leaving stairs.
              f.aim.lerp(candidate,min(1,dt*(4.1+4.5*(1-u))/max(.00001,distance)));
            }else f.aim.lerp(candidate,min(k,rate/max(.00001,distance)));
          }
          const climb=f.aim.y-f.from.y;
          const offset=ease(-climb,.035,.221)-ease(climb,.035,.221);
          const path=passThrough(u+offset*u*(1-u)*.31,lerp(.284,.204,run));
          f.arc.copy(f.at);
          f.at.lerpVectors(f.from,f.aim,path).addScaledVector(f.tangent,u*(1-u)*(1-u));
          const arch=sin(angle);
          const side=sign*(.017+.016*abs(lateral)+.011*run)*arch*arch;
          f.at.x+=c*side;f.at.z-=s*side;
          f.heading=f.rot+angleDelta(footYaw,f.rot)*ease(u,.12,.88);
          const lift=(.068+.172*run+.027*grade-.024*low)*scale;
          const high=lift*arch*arch*(1+(.51-.27*run)*cos(angle));
          const width=lerp(.415,.641,ease(abs(climb),.35,.665));
          const air=climb>.012?ease(u,0,width):climb<-.012?ease(u,1-width,1):path;
          f.at.y=lerp(f.from.y,f.aim.y,air)+high;
          const push=.76+.26*run;
          f.pitch=(push*(1-ease(u,.17,.695))+.221*sin(2*angle)*(1-u)
            -(.246-.102*run)*ease(u,.53,.875))*scale*motion.along*(1-.66*grade);
          if(f.lastG!==f.release)f.pitch=lerp(f.startPitch,f.pitch,ease(u,0,.5));
          f.flight=arch;f.load=0;
        }else{
          f.at.copy(f.anchor);f.arc.copy(f.at);f.heading=f.baseYaw;
          const r=phase/release;
          const push=ease(r,.56,1);
          f.pitch=((.76+.26*run)*push-(.246-.102*run)*(1-ease(r,0,.123)))
            *scale*motion.along*(1-.66*grade);
          f.load=ease(r,0,.145)*(1-ease(r,.681,1));
          f.flight=0;
        }
        if(f.swing&&grade>.12&&!ashore){
          // Clear the nose of the next step on the way up and allow the
          // trailing heel to leave its tread before descending.
          const fx=sin(f.heading),fz=cos(f.heading);
          f.at.y=max(f.at.y,ground(f.at.x+.158*fx,f.at.z+.158*fz),
            ground(f.at.x-.063*fx,f.at.z-.063*fz));
        }
      }else{
        f.bracing=false;
        f.drift=f.at.distanceTo(f.idle)+abs(angleDelta(heading,f.heading))*.107;
        if(halt)f.drift+=f.flight*.55;
        if(halt||newPose){f.settling=false;settling=-1}
        if(f.drift>amount){amount=f.drift;correction=index}
      }
      if(!newPose&&pivotWeight>.025)f.pitch=clamp(f.pitch,incoming-24*dt,incoming+24*dt);
      f.lastFoot=phase;
    }
    if(!moving&&!boat){
      if(settling<0&&amount>(halt?.024:.097)){
        const f=feet[correction];
        settling=correction;
        f.settling=true;f.from.copy(f.at);f.aim.copy(f.idle);
        f.rot=f.heading;f.fromPitch=f.pitch;f.lastT=t;
        f.duration=clamp(.123+.15*f.drift,.139,.269);
      }
      for(const f of feet){
        if(f.settling){
          const u=clamp((t-f.lastT)/f.duration,0,1);
          f.arc.copy(f.at);
          f.aim.lerp(f.idle,1-Math.exp(-dt*16));
          f.at.lerpVectors(f.from,f.aim,ease(u,0,1));
          f.flight=sin(u*PI);
          f.at.y+=.048*f.flight*f.flight;
          f.pitch=lerp(f.fromPitch,0,ease(u,0,1))+.114*f.flight;
          f.heading=f.rot+angleDelta(f.restYaw,f.rot)*ease(u,0,1);
          f.load=0;
          if(u===1){settling=-1;f.settling=false}
        }else{
          f.flight=0;f.load=1;f.arc.copy(f.at);
          f.pitch=approach(f.pitch,0,19);
        }
      }
    }
    for(const f of feet){
      const {s:sign,at,heading,pitch}=f;
      const flex=sin(pitch),factor=cos(pitch);
      const pivot=pitch>0?.168:-.059;
      const support=pitch>0?.096:.1;
      const roll=support*flex+pivot*(1-factor);
      const offset=heading-axis;
      const dx=at.x-base.x,dz=at.z-base.z;
      let x=c*dx-s*dz+sin(offset)*roll,z=s*dx+c*dz+cos(offset)*roll;
      const radius=hypot(x-sign*.096,z);
      // During emergency turns step out from under the pack instead of
      // inverting a knee or rotating a planted ankle through a half turn.
      const extent=.475+.078*f.load+.103*run+.06*pivotWeight;
      if(radius>extent-.06){
        const k=boundary(radius,extent)/radius;
        x=sign*.096+(x-sign*.096)*k;z*=k;
      }
      x=-sign*boundary(-x*sign,.291);
      const localYaw=clamp(angleDelta(heading,axis),-1.13,1.13);
      const desiredY=at.y-height+.1+support*(factor-1)+pivot*flex;
      // Replanning a lifted boot to an adjacent tread changes the target
      // height by a full riser. Absorb this during flight, fading the lag
      // out before impact. A loaded sole always stays in world space.
      const limit=(2.98+1.1*run+1.5*grade)*dt;
      const prev=f.last-height;
      const smoothing=ease(f.flight,.086,.76)*ease(abs(f.aim.y-f.from.y),.025,.154);
      const decay=Math.exp(-dt*(45+22*run));
      const y=newPose?desiredY:prev+clamp((desiredY-prev)*(1-smoothing*decay),-limit,limit);
      f.ankle.set(x,y,z);
      f.last=y+height;
      f.rotation.setFromAxisAngle(Y,localYaw)
        .multiply(relative.setFromAxisAngle(X,pitch))
        .multiply(temp.setFromAxisAngle(Y,-f.az));
    }
    const support=feet[1].load-feet[0].load;
    motion.load=approach(motion.load,newPose?support:lerp(lastSupport,support,.5+min(.26,dt*17/12)),17);
    lastSupport=support;
    lastFirst=first;old.copy(base);oldW=w.x;oldZ=w.z;face=axis;time=t;
    gait=rig.gait;wasWalking=moving;
    return motion;
  }
  return {reset,prepare,feet};
}
