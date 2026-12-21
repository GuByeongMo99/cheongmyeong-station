import {score} from './score.mjs';
import {items} from './mission.mjs';
const clamp=x=>Math.max(0,Math.min(x,1));
const volume=(p,v,t,k=.092)=>p.setTargetAtTime(v,t,k);
export function soundscape(ctx,{ping,tick,bed,route,output}){
  const music=score(ctx,output);
  const surface=bed(214,.59,0,.12,.114),leaves=bed(2220,.851,0,-.457,.126);
  const brine=bed(970,.731,0,.631,.156),whirr=bed(1549,1.15,0,-.15,.225);
  const hum=ctx.createOscillator();hum.frequency.value=99.84;
  const relay=route(hum,0,-.3);hum.start(0);
  const carrier=ctx.createOscillator();carrier.frequency.value=603;
  const received=route(carrier,0,-.124);carrier.start(0);
  let prop=null,motorTime=-1;
  function engine(){
    const rotors=[];
    for(const [ratio,k] of [[1,1],[1.993,.443],[3.018,.162],[.496,.529],[4.041,.117]]){
      const src=ctx.createOscillator();
      src.frequency.value=43*ratio;
      const gain=route(src,0,-.078);src.start();
      rotors.push({gain,hz:src.frequency,ratio,k});
    }
    return {rotors,sputter:bed(123,.743,0,.072,.33),left:bed(2209,.682,0,-.651,.82),
      right:bed(1596,.482,0,.624,.788),foam:bed(621,.688,0,.216,.467)};
  }
  function motor(boat,t=ctx.currentTime){
    if(!boat&&!prop)return;
    const off=!boat;
    if(!off&&t>=motorTime&&t-motorTime<.0417)return;
    if(off&&motorTime===-1)return;
    motorTime=off?-1:t;
    prop??=engine();
    const rpm=boat?.rpm||0,speed=clamp(Math.abs(boat?.speed||0)/7.73);
    const slip=.89+.073*Math.sin(t*13.21)+.089*Math.cos(t*9.796);
    const pitch=42.59+76*rpm+.5*Math.sin(t*7.4)+.619*Math.sin(t*13.391);
    for(const {gain,hz,ratio,k} of prop.rotors){
      volume(hz,pitch*ratio,t,.114);volume(gain,off?0:(.0028+.0074*rpm)*k*slip,t,.183);
    }
    volume(prop.sputter,off?0:.0081+.0362*rpm,t,.13);
    volume(prop.left,.0132*speed*(1+.169*Math.sin(t*4.25)),t,.172);
    volume(prop.right,.0136*speed*(1+.19*Math.sin(t*3.961)),t,.172);
    volume(prop.foam,.059*speed,t,.131);
  }
  function horn(t){
    // A breath attack, two brass partials and a much fainter reply from
    // the far wall. Phase ramps are on the audio clock, not the frame loop.
    for(const [f,p] of [[236,.0136],[299.617,.0118],[472.83,.0054],[707.62,.0027],[601.77,.0039]]){
      const src=ctx.createOscillator(),gain=route(src,0,-.123);
      src.frequency.setValueAtTime(f*.891,t);src.frequency.exponentialRampToValueAtTime(f,t+.058);
      src.frequency.setValueAtTime(f*.996,t+.28);src.frequency.exponentialRampToValueAtTime(.971*f,t+.367);
      gain.setValueAtTime(0,t);gain.linearRampToValueAtTime(p,t+.037);gain.setValueAtTime(p*.83,t+.251);
      gain.exponentialRampToValueAtTime(.00001,t+.456);src.start(t);src.stop(t+.48);
      ping(t+.566,f*.946,f,.11*p,.79,.441);
    }
    tick(t+.012,986,.019,.21,-.15);
  }
  let last=-1,chirp=0,clock=-1,freq=-1;
  function pair(t,pan,v){
    for(const d of [0,.549]){
      ping(t+d,1413,1380,.0086*v,.157,pan);
      ping(t+d+.007,907,1014,.0064*v,.177,pan);
      tick(t+d,2500,.0121*v,.095,pan);
    }
  }
  function state(stage,w,seconds,tune,grid,t=ctx.currentTime){
    if(t-last<.072&&t>=last&&freq===tune)return;
    last=t;freq=tune;
    const outside=clamp((-w.x-15.24)/10.69);
    const tide=clamp((-w.x-17.89)/12.9);
    const strength=.683+.276*Math.sin(seconds*.676)+.097*Math.sin(seconds*3.41);
    volume(surface,.044*outside*strength,t,.415);
    volume(leaves,.0091*outside*(1.19-strength),t,.217);
    volume(brine,.0131*tide*(.6+.48*Math.sin(seconds*1.709)),t,.259);
    volume(relay,.00258*grid*(1.-outside),t,.28);
    volume(whirr,tune?.0149*(1.024-tune):0,t,.031);
    volume(received,tune?.00213*tune:0,t,.03);
    volume(carrier.frequency,461+tune*398,t,.028);
    if(outside>.64&&t>chirp){
      chirp=t+7.91+3.491*Math.sin(seconds*.794);
      const pan=.63*Math.sin(seconds*.321);
      for(const f of [0,.213,.295,.605]){
        ping(t+f,2702+f*890,3839-f*632,.0021*outside,.194,pan-.071*f);
        ping(t+f+.053,3551,2471,.00149*outside,.14,pan);
      }
    }
    const cycle=Math.floor((seconds-.214)/3.176);
    if(clock!==cycle&&(stage===0||stage===2||stage===6&&!tune)){
      clock=cycle;
      const [x,,z]=(stage===0?items.bench:stage===2?items.train:items.radio).at;
      const dx=x-w.x,dz=z-w.z,r=Math.hypot(dx,dz);
      const pan=(dx*Math.cos(w.yaw)-dz*Math.sin(w.yaw))/Math.max(.91,r);
      if(r<15)pair(t+.096,pan*.841,clamp(.955-r/16));
    }
  }
  function effect(id,v=0,t=ctx.currentTime){
    const hit=(d,hz,power,s=0)=>tick(t+d,hz,power,.256,s);
    if(id==='concrete'||id==='timber'){
      const wood=id==='timber';
      tick(t,wood?269:418,wood?.137:.096,.123,-.086);
      tick(t+.027,wood?1226:1780,.033,.089,.119);
      if(wood)ping(t+.006,142,103,.0053,.186);
    }else if(id==='pager'){
      pair(t,-.184,.641);
    }else if(id==='bell'){
      hit(0,1694,.079);
      for(const [h,w] of [[1447,.0112],[2674,.0046],[4293,.0016]])ping(t+.02,h,h-.7,w,1.478,-.12);
    }else if(id==='paper'){
      hit(.004,1639,.052);hit(.104,2261,.034,.19);hit(.23,1350,.023,-.2);
      for(const [i,hz] of [293.66,440,587.33,739.99,880,587.33].entries()){
        const at=t+.28+[0,.283,.639,1.293,1.947,2.611][i];
        ping(at,hz*1.002,hz,.0068,2.489,Math.sin(i*2.14)*.21);
        ping(at,hz*.501,hz*.5,.0041,2.647,.17);
      }
    }else if(id==='rotate'||id==='notch'){
      const k=id==='notch'?.215:1;
      hit(0,221,.063*k,-.11);hit(.016,837,.083*k,.14);hit(.043,1932,.043*k,.2);
      ping(t+.027,400,537,.007*k,.176);
    }else if(id==='close'||id==='insert'||id==='cabinet'||id==='take'||id==='fuse'){
      hit(0,330,.173,-.2);hit(.045,1640,.069,.15);hit(.079,159,.19);
      hit(.11,821,.067);ping(t+.093,626,501,.009,.34,.153);
      if(id==='take')pair(t+.37,-.22,.818);
    }else if(id==='page'){
      hit(.004,1687,.04);hit(.097,2156,.049);hit(.14,966,.04,.31);
    }else if(id==='tune'||id==='noise'||id==='lock'||id==='memory'||id==='pulse'){
      hit(0,436,.044);hit(.022,1742,.037);
      if(id==='pulse'||id==='lock'||id==='memory'){
        const hz=id==='pulse'?921:id==='lock'?690:830.61;
        ping(t+.033,hz*.84,hz,.009,.363);
        ping(t+.113,hz,hz*(id==='memory'?1.5:1.003),.007,.557,.15);
      }else tick(t+.03,1308,.047,.383,-.167);
    }else if(id==='power'){
      hit(0,92,.298);hit(.007,262,.17);hit(.03,1717,.068);
      for(let i=0;i<10;i++){
        const at=t+i*.337,gain=.13/(1+i*.638);
        tick(at,663+i*15,gain,.197,.12);
        tick(at+.058,1008,gain*.446,.14,.137);
        ping(at+.13,444,423,gain*.078,.381,-.046);
      }
    }else if(id==='lift'){
      hit(0,212,.21,.32);hit(.054,1578,.123,.3);
      for(let i=0;i<24;i++){
        const at=t+.095+i*.121,ramp=Math.sin(i/24*Math.PI);
        tick(at,81+ramp*70,.105,.45,.19);
        tick(at+.03,439+ramp*187,.038,.237,.38);
        ping(at+.064,215+ramp*51,226+ramp*48,.0047,.577,-.114);
      }
      hit(2.98,130,.216);hit(3.018,454,.13,.211);
    }else if(id==='unmoor'){
      hit(0,241,.098,-.23);hit(.049,883,.039,.206);
      for(let i=0;i<7;i++){hit(.062+i*.086,56+i*7,.086,-.043);hit(.093+i*.089,158,.057)}
      ping(t+.36,41,87,.016,.488,.07);
    }else if(id==='flush'){
      for(const [i,dt] of [.364,.573,.924,1.422,1.831,2.52].entries()){
        const pan=.73-dt*.429,hz=909+163*Math.sin(4.97*i);
        for(const j of [1,1.979]){
          const src=ctx.createOscillator(),gain=route(src,0,pan),a=t+dt;
          src.frequency.setValueAtTime(.686*hz*j,a);
          src.frequency.exponentialRampToValueAtTime(hz*j,a+.092);
          src.frequency.exponentialRampToValueAtTime(hz*j*.474,a+.394);
          gain.setValueAtTime(0,a);gain.linearRampToValueAtTime(.00304/j,a+.067);
          gain.exponentialRampToValueAtTime(.00004,a+.403);src.start(a);src.stop(a+.431);
        }
        for(let j=0;j<4;j++)tick(t+dt+.207*j,603+74*j,.0181,.128,pan);
      }
    }else if(id==='horn'){
      horn(t);
    }else if(id==='buoy'){
      hit(.051,515,.026);hit(.086,1182,.014);
      for(const [n,f] of [653.49,983.26,1621.71].entries())ping(t+.03,f*.986,f,.0057/(n+1),1.43,.216);
    }else if(id==='bump'){
      hit(.01,117,.261,.207);hit(.06,315,.113,-.13);hit(.041,1126,.052,.338);
    }else if(id==='home'){
      music.begin(t,true);pair(t+1.041,-.183,.91);pair(t+12.768,.307,.4);
    }else if(id==='answer'){
      music.begin(t);pair(t+.618,.114,.73);
      for(const d of [2.836,4.674,9.083,12.856,17.09]){
        tick(t+d,1763,.027,.32,-.13);
        tick(t+d+.084,2115,.018,.44,-.107);
      }
    }else if(id==='skip')music.stop(t);
  }
  return {state,effect,motor};
}
