import * as T from 'three';
import {attention} from './attention.mjs';
import {contactPlan} from './footwork.mjs';
import {floorAt} from '../engine/navigation.mjs';
import {UP,DOWN,P} from '../scene/plan.mjs';
import {local,boreWater} from '../scene/bore-plan.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {helmEye,wheelAt,wheelSlope} from '../scene/launch-plan.mjs';
export const pilotSeat=[helmEye[0]-.049,.221,helmEye[2]];

const V=T.Vector3,{sin,cos,PI,max,min,abs}=Math;
const {smoothstep:blend,clamp,lerp}=T.MathUtils;
const one=new V(1,1,1),down=new V(0,-1,0);
const pelvis=new V(0,.93,0),neck=new V(0,1.576,.034);
const shoulder=new V(0,1.362,-.153);
const lampTip=new V(-.285,.646,.036);
const makeSides=()=>[-1,1].map((s,i)=>({
  s,j:3+i*3,a:9+i*3,hip:new V(.096*s,.93,0),knee:new V(.105*s,.515,.025),ankle:new V(.114*s,.099,0),
  cap:new V(.204*s,1.389,0),elbow:new V(.273*s,1.081,-.018),wrist:new V(.290*s,.822,.036),
  heel:new V(),toe:new V(),load:0,clearance:0
}));
// The collision ramp is continuous. Feet, however, land on the visible treads.
export function stepHeight(x,z){
  const y=floorAt(x,z);
  if(y>0&&y<UP.rise)return UP.rise*Math.ceil(y/UP.rise*UP.steps)/UP.steps;
  if(y>UP.rise&&y<QUAY.rise)return UP.rise+(QUAY.rise-UP.rise)*Math.ceil((y-UP.rise)/(QUAY.rise-UP.rise)*QUAY.steps)/QUAY.steps;
  if(y<0&&y>P.bed)return P.bed*(.52+Math.floor(y/P.bed*DOWN.steps))/DOWN.steps;
  if(y===P.bed&&x>P.edge){
    const [s,u]=local(x,-z);
    const d=abs(abs(u)-.7175);
    // The collision plane stays continuous. The 172 mm rail crown, the
    // raised bank and the caps on the sleepers are actual boot supports.
    const rail=(1-blend(d,.065,.147))*(1-blend(s,62.46,64.68));
    const ridge=1-blend(abs(boreWater(s,u)+.14),.04,.5);
    return y+max(.012+.16*rail,.078*ridge,.064*blend(abs(u),1.55,2.16));
  }
  if(!y&&x>-.23&&x<P.edge&&-z<DOWN.start)return x<.18?.019:.009;
  return y;
}
export function skeleton(){
  const sides=makeSides(),face=attention();
  const bones=Array.from({length:16},()=>new T.Matrix4());
  const head=new V(),turn=new T.Matrix3(),socket=new V(),origin=new V(),direction=new V();
  const boots=Array.from({length:2},()=>new T.Vector4());
  const hip=new V(),joint=new V(),wrist=new V(),from=new V(),to=new V(),pole=new V();
  const d=new V(),p=new V(),q=new V(),euler=new T.Euler(),quat=new T.Quaternion(),orient=new T.Quaternion();
  const liftRotation=new T.Quaternion(),carry=new V(),extension=new V();
  const base=new T.Matrix4(),tmp=new T.Matrix4(),faceRot=new T.Matrix4(),axis=new V(),target=new V();
  const stretch=new T.Matrix4(),steps=contactPlan(stepHeight);
  const tempHip=new T.Matrix4(),hipPoint=new V();
  const pin=(matrix,bind,pose,rotation)=>{
    matrix.compose(q.set(0,0,0),rotation,one);
    p.copy(bind).applyMatrix4(matrix);
    matrix.setPosition(p.subVectors(pose,p));
  };
  function bone(index,b0,b1,v0,v1){
    p.subVectors(b1,b0).normalize();q.subVectors(v1,v0).normalize();
    pin(bones[index],b0,v0,quat.setFromUnitVectors(p,q));
    // Absorb the last millimetres along the bone, keeping the sockets
    // coincident without changing the width of a knee pad or a boot.
    const change=v1.distanceTo(v0)/b1.distanceTo(b0)-1;
    if(change>.00001){
      const {x,y,z}=p.subVectors(b1,b0).normalize();
      stretch.set(1+change*x*x,change*x*y,change*x*z,0,
        change*y*x,1+change*y*y,change*y*z,0,
        change*z*x,change*z*y,1+change*z*z,0,0,0,0,1);
      stretch.setPosition(p.copy(b0).sub(q.copy(b0).applyMatrix4(stretch)));
      bones[index].multiply(stretch);
    }
  }
  // Analytic two-link IK. The preferred bend plane keeps knees forward
  // even when a boot crosses the body's centreline on a quick turn.
  function solve(index,b0,b1,b2,start,finish,hint){
    const a=b1.distanceTo(b0),b=b2.distanceTo(b1);
    const length=max(.01,axis.subVectors(finish,start).length());
    axis.divideScalar(length);
    const reach=min(a+b-.0001,length);
    const across=(a*a-b*b+reach*reach)/(2*reach);
    const height=Math.sqrt(max(0,a*a-across*across));
    hint.addScaledVector(axis,-hint.dot(axis)).normalize();
    joint.copy(start).addScaledVector(axis,across*length/reach).addScaledVector(hint,height);
    bone(index,b0,b1,start,joint);
    bone(index+1,b1,b2,joint,finish);
  }
  function pose(root,w,time,options){
    const {look,first,lit,display=false,ashore=false,boat=false,offset=0,aim=null,
      raise=Number(lit),taking=0,reachLimit=1}=options;
    const rig=w.rig,low=boat?0:clamp(max(rig.low,(1.63-w.height)/.62),0,1);
    const motion=steps.prepare(root,w,time,options,low);
    const stride=boat?0:rig.gain,run=boat?0:rig.run,grade=boat||ashore?0:rig.grade;
    const move=stride*(1-.29*low),cycle=PI*rig.gait,hit=cos(cycle)*move;
    const breath=sin(2.08*time+.37)+.22*sin(3.79*time+.282)+1.6*rig.air;
    const pitch=clamp(w.pitch,-1.41,1.39),idle=1-stride;
    const shift=sin(.976*time+.48)*.38+sin(1.61*time-.78)*.09;
    // Resting weight moves slowly from leg to leg under the loaded pack.
    // The feet stay planted. A small bias leaves the lamp hand lower.
    const balance=(.48+.47*sin(.51*time+.61)+.16*shift)*idle*(1-low)*(boat?0:1);
    const sway=sin(cycle-.27)*move;
    const downlook=first&&!boat?blend(-pitch,.37,1.28):0;
    const steer=boat?options.steer??0:0;
    const impact=rig.hit?Math.exp(-rig.hit.age*19)*sin(rig.hit.age*29):0;
    face.update(time,rig,options,motion,breath,impact);
    const strideRoll=sin(cycle-.42)*move;
    const {lateral,along}=motion;
    const load=motion.load;
    const lean=boat?.472+.009*breath+.023*abs(steer):
      .044+.044*stride+.159*run+.623*low+.12*grade+breath*.009-.151*downlook+
      .067*taking+.081*motion.brake+.019*impact;
    const roll=(-.021*strideRoll-.016*load-.005*idle+.043*balance+.016*shift*idle+
      .064*motion.bank+.005*sin(1.23*time))*(1-.44*low);
    const twist=boat?steer*.122:cos(cycle-.34)*move*(.114+.095*run)*along+
      .035*idle+.029*shift*idle+clamp(look,-1,1)*.132+.092*motion.turn-.092*lateral*move;
    const bob=cos(2*cycle-.24);
    const hipHeight=.914-stride*(.03+.028*bob)-run*(.026+.04*cos(2*cycle-1.84))
      -.362*low-.031*grade-.012*abs(motion.brake)-.006*impact;
    hip.set((.005+.011*shift)*idle+.018*sway+.011*load+.032*balance,hipHeight+.0021*breath-.004*balance,
      -.021-.14*low-.028*run-.014*grade+.012*motion.brake);
    if(boat)hip.set(steer*.023,.539,-.032);
    const pelvicYaw=-hit*(.136+.041*run)*along+.153*lateral*move-.061*motion.turn;
    orient.setFromEuler(euler.set(.047+.116*low,pelvicYaw,.043*strideRoll-.007*idle+.036*balance,'YXZ'));
    // Weight is borne by the planted knee. Move the pelvis down before
    // solving the two legs so the heel cannot be pulled off its tread.
    if(!boat){
      pin(tempHip,pelvis,hip,orient);
      let down=0;
      const softMax=(a,b,r=.036)=>{
        const d=max(0,r-abs(a-b));
        return max(a,b)+d*d/(4*r);
      };
      for(const foot of motion.feet){
        const leg=sides[foot.index],ank=foot.ankle;
        hipPoint.copy(leg.hip).applyMatrix4(tempHip);
        const x=hipPoint.x-ank.x,z=hipPoint.z-ank.z;
        const room=Math.sqrt(max(.05,.828*.828-x*x-z*z));
        down=softMax(down,hipPoint.y-room-ank.y);
      }
      hip.y-=min(.17,down);
    }
    pin(bones[0],pelvis,hip,orient);
    pin(bones[1],pelvis,hip,orient.setFromEuler(euler.set(lean,twist,roll,'YXZ')));
    // The shoulder straps act as a hinge. The bag follows the upper back
    // with a small, delayed vertical kick on a heel strike.
    from.copy(shoulder).applyMatrix4(bones[1]);
    from.y+=stride*(.001-.009*cos(cycle*2-1.44))-.006*run*impact;
    from.x-=.008*strideRoll+.012*motion.turn;
    from.z-=.005*stride+.007*run*sin(2*cycle-.5);
    pin(bones[2],shoulder,from,orient.setFromEuler(euler.set(lean+.014*sway-.045*motion.brake,
      twist*.78+.022*sin(cycle+.95)*move-.074*motion.turn,roll*.7+.011*load,'YXZ')));
    socket.copy(neck).applyMatrix4(bones[1]);
    faceRot.makeRotationFromEuler(euler.set(
      .044-.52*clamp(pitch,-.85,.83)+.032*low+.047*run+.011*breath+.015*impact+
        face.nod+(display?.006:0)+.31*taking+.008*sin(time*.74+.36)+.026*motion.brake,
      face.yaw+.009+.017*sin(.937*time)+clamp(look*.63,-.68,.68)+.019*hit+.166*motion.turn,
      -.015-.014*sway+.008*sin(time*1.23)+.025*motion.bank,'YXZ'));
    turn.setFromMatrix4(faceRot);
    head.set(0,.048,.008).applyMatrix3(turn).add(socket);
    for(let i=0;i<2;i++){
      const {s,j,a,hip:waist,knee,ankle,cap,elbow,wrist:hand}=sides[i];
      const f=motion.feet[i];
      to.copy(f.ankle);
      if(boat)to.set(.198*s,.103,.474+.069*s);
      from.copy(waist).applyMatrix4(bones[0]);
      const reachY=Math.sqrt(max(.01,.84*.84-(from.x-to.x)**2-(from.z-to.z)**2));
      to.y=max(to.y,from.y-reachY);
      solve(j,waist,knee,ankle,from,to,pole.set(s*(.098+.263*low)+pelvicYaw*.33+.19*lateral*move,.02,1));
      if(boat)orient.setFromEuler(euler.set(0,0,0));
      else orient.copy(f.rotation);
      pin(bones[j+2],ankle,to,orient);
      sides[i].load=f.load;
      sides[i].clearance=f.flight;
      const sole=base.multiplyMatrices(root.matrixWorld,bones[j+2]);
      const azimuth=.19*s-.029;
      const heel=p.set(ankle.x-sin(azimuth)*.044,-.0015,-cos(azimuth)*.044).applyMatrix4(sole);
      const toe=q.set(ankle.x+sin(azimuth)*.153,.003,cos(azimuth)*.153).applyMatrix4(sole);
      boots[i].set(heel.x,heel.z,toe.x,toe.z);
      sides[i].heel.copy(heel);sides[i].toe.copy(toe);
      // Forearms swing opposite the same-side foot. The lamp has a stable
      // aim point, independent of the shoulder camera and breathing cycle.
      from.copy(cap).applyMatrix4(bones[1]);
      const pendulum=-s*move*cos(cycle-.41);
      const follow=-s*move*cos(cycle-.71);
      const elbowFlex=.435+balance*(.185+.111*s)+.124*follow+(.899+.13*follow)*run+.29*low+.175*grade;
      const swing=-.234+balance*(-.062+.038*s)+.074*low-.264*run+pendulum*(.365+.315*run)*along-.085*motion.brake;
      const fold=swing+elbowFlex+.082*follow+.094*motion.brake+.089*grade-.054*motion.bank*s;
      const idleHand=(sin(time*1.91+s*.84)*.005+.004*breath)*idle;
      wrist.copy(from);
      wrist.x+=s*(.062+.032*low+.009*move-.025*pendulum-.067*run*follow)+
        .014*hit+.036*lateral*pendulum-.024*motion.turn;
      wrist.y-=.309*cos(swing)+.259*cos(fold)-idleHand;
      wrist.z+=.309*sin(swing)+.259*sin(fold)+.035+idleHand;
      pole.set(s*(.34+.12*run+.13*low),-.32,-1);
      let lamp=false;
      orient.setFromEuler(euler.set(-fold+.095+.055*follow+.127*balance*s,-s*(.123+.09*follow),s*(.056+.11*run),'YXZ'));
      if(s<0&&raise>0){
        // Aim through the centre of the image, out past the actual hand.
        // Stop the wrist before it can swing through the chest or the face.
        lamp=true;
        const h=1.63-.62*low,angle=clamp(pitch,-1.27,1.22);
        const amount=(first?.367:.408)*reachLimit;
        carry.set(-.161-.029*low+.012*hit-.047*(1-reachLimit),
          h+amount*sin(angle)-.157*cos(angle)+.008*sway-.076*(1-reachLimit),
          max(.221,amount*cos(angle)+.154*sin(angle)+offset+.043+.10*low-.089*(1-reachLimit)));
        wrist.lerp(carry,raise);
        pole.lerp(d.set(-.78,-1.,-.47),raise);
        if(aim)target.copy(aim).applyMatrix4(tmp.copy(root.matrixWorld).invert());
        else target.set(0,h+5.5*sin(angle),5.5*cos(angle)+offset);
      }else if(boat){
        // In the same coordinate system as the wheel. Slide a hand back
        // on the rim during large helm turns rather than crossing arms.
        const angle=.386-s*.47*steer;
        const up=.191*sin(angle);
        wrist.set(s*(.191*cos(angle)-.011),wheelAt[1]-pilotSeat[1]+up*cos(wheelSlope)+.018,
          pilotSeat[0]+wheelAt[0]-up*sin(wheelSlope)-.068);
        pole.set(.58*s,-.81,-.56);
        orient.setFromEuler(euler.set(-1.201-.214*angle,-s*.16,s*(.17+angle*.35),'YXZ'));
      }else if(s>0&&taking>0){
        const gaze=clamp(pitch,-.86,.48);
        if(first)carry.set(.213,1.491-.612*low+.39*sin(gaze),
          .546+.128*low+.137*sin(gaze)+.072*run);
        else carry.set(.187,1.353-.566*low,.429+.093*low);
        wrist.lerp(carry,taking);
        pole.lerp(d.set(.7,-1,-.32),taking);
        orient.slerp(liftRotation.setFromEuler(euler.set(-1.237,-.397,.31,'YXZ')),taking);
      }
      // Do not elongate the arm or separate the cuff during a steep aim.
      extension.subVectors(wrist,from).clampLength(0,.565);
      wrist.copy(from).add(extension);
      if(lamp){
        direction.subVectors(target,wrist).normalize();
        orient.slerp(liftRotation.setFromUnitVectors(down,direction),raise);
        direction.copy(down).applyQuaternion(orient);
      }
      solve(a,cap,elbow,hand,from,wrist,pole);
      pin(bones[a+2],hand,wrist,orient);
      if(s<0){
        bones[15].copy(bones[a+2]);
        if(lamp){
          origin.copy(lampTip).applyMatrix4(bones[15]).applyMatrix4(root.matrixWorld);
          direction.transformDirection(root.matrixWorld);
        }
      }
    }
    return {height:head.y,low,lean};
  }
  return {bones,turn,face,socket,head,pose,origin,direction,boots,sides,reset(){steps.reset()}};
}
