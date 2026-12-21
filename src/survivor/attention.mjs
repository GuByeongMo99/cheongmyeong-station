import {MathUtils,Vector2,Vector3} from 'three';
const {clamp,smoothstep:ease,lerp}=MathUtils;
const {abs,max,sin,cos}=Math;

// Fixation starts, offsets in the source eye's 0.216 mm units. The head
// follows the eyes later, more slowly, and only part of the way. No per-frame
// randomness, so a saved take plays the same on a 30 Hz or 144 Hz display.
const looks=[
  [0,0,0],[1.31,-2.1,1.2],[1.93,-9.4,2.3],[2.68,-8.2,1.9],[3.37,.3,-.6],
  [4.31,1.1,.4],[4.98,-1.4,1.1],[5.69,7.4,-2.7],[6.35,6.1,-1.8],[6.96,-1.5,.1],
  [8.58,1.9,2.3],[9.03,-.8,1.6],[9.85,-6.9,5.4],[10.93,-.6,.1],[12.76,2.6,-.8],
  [13.19,2.1,-.3],[14.44,.1,1.1],[15.66,-.9,.2],[16.04,9.4,.4],[16.84,6.1,1.2],
  [17.18,-1.8,-.3],[18.33,0,0]
];
const blinks=[[1.88,1],[5.55,.91],[8.21,1.12],[8.59,.85],[11.97,1.22],[15.95,.93],[18.13,1.08]];
const cycle=19.37;
function fixation(t,delay,ramp,target){
  const u=t-delay;
  let i=0;
  while(i+1<looks.length&&looks[i+1][0]<u)i++;
  const [,x,y]=looks[max(0,i-1)],[at,b,c]=looks[i];
  const f=ease(u,at,at+ramp);
  target.set(lerp(x,b,f),lerp(y,c,f));
}

export function attention(){
  const gaze=new Vector3(),emotion=new Vector3(),say=new Vector2();
  const focus=new Vector2(),follow=new Vector2(),cloth=new Vector3();
  const look={gaze,emotion,say,cloth,yaw:0,nod:0,update};
  function update(t,rig,o,motion,breath,hit){
    const v=((t%cycle)+cycle)%cycle;
    const display=!!o.display,travel=rig.gain,run=rig.run,exertion=rig.effort||0;
    const focusItem=o.taking||0,inspect=o.look||0,lamp=o.raise||0;
    const lookingAway=(1-.76*travel)*(1-.7*lamp)*(1-.92*focusItem);
    fixation(v,0,.068,focus);fixation(v,.092,.384,follow);
    const cue=clamp(lookingAway*(.021+.108*abs(focus.y))+.127*abs(motion.turn),0,.67);
    const tense=.116+.065*sin(t*1.39)+.092*lamp+.23*run+cue*.43+.116*focusItem;
    const calm=(.118+.057*sin(.8*t+.43))*(1-.89*travel)*(1-.57*lamp);
    let close=0;
    for(const [start,length] of blinks){
      const sec=(v-start)/length;
      if(sec>0&&sec<.239){
        close=ease(sec,0,.076)*(1-ease(sec,.098,.239));break;
      }
    }
    const lead=follow.x*lookingAway;
    const dx=inspect*(display?37:18)+4.83*motion.turn+focus.x*lookingAway-.39*lead;
    const dy=(display?1.6:.4)+focus.y*lookingAway+.26*breath+4.56*focusItem+.66*run;
    const lids=max(close,.021+.115*tense+.014*max(0,dy)+.006*cos(3.87*t));
    gaze.set(clamp(dx+.19*sin(4.6*t),-17.5,17.5),clamp(dy,-7.4,7.9),lids);
    emotion.set(lids,tense,calm);
    // The jaw parts slightly on an exhale. No canned speech or smile.
    const exhale=clamp(.42-.46*breath,0,1);
    say.set(.028+.061*exhale+exertion*(.083+.213*exhale)+.033*run,.038*exhale+.102*exertion);
    look.yaw=.0059*lead;
    look.nod=.006*follow.y*lookingAway;
    cloth.set(.46*breath,.43*motion.bank+.36*motion.brake+.25*motion.turn,.31*hit+.57*rig.air);
  }
  return look;
}
