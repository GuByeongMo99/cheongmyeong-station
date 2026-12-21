// The pool's synthesizer adapted for the long concrete platform. The live
// walk and the offline soundtrack use the same steps, impacts and room.
import {IMPACTS as DRIPS,waterAt,trackWater} from '../scene/ground.mjs';
import {seeded} from '../scene/kit.mjs';
import {soundscape} from '../game/soundscape.mjs';
import {UP} from '../scene/plan.mjs';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

export function footfall(x,y,z,hit,wet,t){
  const water=!wet?0:z< -52&&y<-.55?trackWater(x,z):Math.abs(y)<.014?waterAt(x,z):0;
  const surface=y<-.55?'track':x<UP.foot&&-z>=UP.near&&-z<=UP.far?'stair':
    x>-.222&&x<.18?'strip':x< -2.68&&z< -4.1&&z> -10.61?'chips':'stone';
  return {time:t-hit.age,side:hit.side,power:hit.power,surface,water,x,y,z};
}
export function createAmbience(ctx,output=ctx.destination,seed=71127){
  const next=seeded(seed),r=(a=0,b=1)=>a+(b-a)*next();
  const master=ctx.createGain(),dry=ctx.createGain(),tail=ctx.createGain();
  const reverb=ctx.createConvolver(),rate=ctx.sampleRate;
  const impulse=ctx.createBuffer(2,Math.ceil(rate*3.05),rate);
  for(let j=0;j<2;j++){
    const ch=impulse.getChannelData(j);
    let soft=0;
    for(let i=0;i<ch.length;i++){
      const t=i/rate;
      soft+=.48*(r(-1,1)-soft);
      ch[i]=t<.034?0:(soft*.827+r(-.245,.245))*Math.exp(-2.42*t);
    }
    // Initial floor, ceiling, platform edge, far wall and tunnel returns.
    for(const [t,k] of [[.014,8.31],[.029,6.78],[.049,4.43],[.071,-3.91],[.113,2.731],[.217,-1.56]]){
      ch[Math.round((t+r(-.0035,.0035))*rate)]=k;
    }
  }
  reverb.buffer=impulse;
  tail.gain.value=.644;
  dry.connect(master);dry.connect(reverb);reverb.connect(tail);tail.connect(master);
  master.gain.value=5.43;
  const highPass=ctx.createBiquadFilter();
  highPass.type='highpass';highPass.frequency.value=34;highPass.Q.value=.53;
  master.connect(highPass);highPass.connect(output);
  const noise=ctx.createBuffer(1,rate*8,rate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=r(-1,1);
  function filter(src,kind,frequency,Q) {
    const f=ctx.createBiquadFilter();f.type=kind;
    f.frequency.value=frequency;f.Q.value=Q;
    src.connect(f);return f;
  }
  function route(src,volume,pan=0){
    const p=ctx.createStereoPanner();p.pan.value=pan;
    const g=ctx.createGain();g.gain.value=volume;
    src.connect(g);g.connect(p);p.connect(dry);
    return g.gain;
  }
  function bed(hz,Q,amp,pan,frequency) {
    const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;
    const n=filter(s,'bandpass',hz,Q);
    const g=route(n,amp,pan);
    const wave=ctx.createOscillator(),depth=ctx.createGain();
    wave.frequency.value=frequency;depth.gain.value=amp*.46;
    wave.connect(depth);depth.connect(g);wave.start();s.start(0,r(0,7.86));
    return g;
  }

  // Independent slow pressure fluctuations under the station and river.
  bed(102,.95,.089,-.29,.052);
  bed(188,3.06,.053,.448,.112);
  bed(492,1.59,.015,-.05,.135);
  bed(1524,2.17,.0044,.51,.249);
  const tunnel=bed(77,2.38,.029,.34,.053);
  const draft=bed(912,.52,.005,-.548,.214);
  const wash=bed(1985,1.02,.0022,.32,.178);
  function ping(t,start,end,amp,release,pan=0) {
    const s=ctx.createOscillator();
    s.frequency.setValueAtTime(start,t);
    s.frequency.exponentialRampToValueAtTime(end,t+Math.min(.036,.4*release));
    const g=route(s,0,pan);
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime(amp,t+.003);
    g.exponentialRampToValueAtTime(.00002,t+release);
    s.start(t);s.stop(t+release+.01);
  }
  function tick(t,frequency,amp,release,pan) {
    const s=ctx.createBufferSource();s.buffer=noise;
    const g=route(filter(s,'bandpass',frequency,.99),0,pan);
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime(amp,t+.008);
    g.exponentialRampToValueAtTime(.00002,t+release);
    s.start(t,r(0,7),release+.03);
  }
  function drop(t,pan=r(-.81,.77),amp=.048) {
    const hz=r(684,1561);
    ping(t,hz*.74,hz,amp*.39,.123,pan);
    ping(t+.011,hz*.85,hz*1.45,amp*.12,.157,pan);
    tick(t+.007,3523,amp*.63,.134,pan);
  }

  function room(p,t=ctx.currentTime){
    const air=Math.max(clamp(1.-Math.hypot(p.x+4.11,p.z+8.37,p.y-2.56)/12),
      .77*clamp(1.-Math.hypot(p.x-.83,p.z+61.63,p.y-1.28)/8.1));
    const bore=clamp((-p.z-30)/23)*clamp((p.x+19)/7);
    const stair=clamp((UP.foot-p.x)/5.62);
    const river=clamp((-p.x-15)/10);
    const effort=clamp(p.effort||0);
    const breath=Math.sqrt(Math.max(0,effort*effort-(p.air||0)**2));
    draft.setTargetAtTime(.0034+.012*air+.006*breath,t,.14);
    wash.setTargetAtTime(.00108+.0044*air*(p.wet?1:0),t,.401);
    tunnel.setTargetAtTime(.029+.081*bore,t,.458);
    tail.gain.setTargetAtTime(.944+.223*bore-.19*stair-.613*river,t,.34);
  }
  function step(event,at=ctx.currentTime){
    const {side,power,water,surface}=event;
    const t=Math.max(0,at),pan=.193*side;
    const gain=r(.81,1.079)*clamp(.31+.62*power,.31,1.17);
    tick(t,r(91,154),.394*gain,.189,pan);
    tick(t+.012,r(313,463),.118*gain,.177,pan);
    tick(t+.066,r(941,1497),.064*gain,.144,pan);
    if(surface==='track'||surface==='chips'){
      const n=surface==='track'?6:3;
      for(let i=0;i<n;i++)tick(t+r(.019,.142),r(1049,4160),r(.014,.047)*gain,.118,pan+r(-.096,.096));
    }else if(surface==='stair'){
      tick(t+.042,r(570,870),.098*gain,.128,pan);
      ping(t+.068,r(158,172),132,.012*gain,.134,pan);
    }else if(surface==='strip'){
      tick(t+.013,2260,.068*gain,.113,pan);
    }else if(r()<.58){
      tick(t+.085,r(1727,2436),.033*gain,.143,pan);
    }
    if(water>.072){
      const level=Math.sqrt(water)*gain;
      tick(t+.008,1363,.139*level,.21,pan);
      tick(t+.029,3624,.091*level,.228,pan);
      for(let i=0;i<6;i++)drop(t+r(.021,.207),pan+r(-.133,.133),r(.009,.026)*level);
    }
  }
  function impacts(prev,t,p,at=ctx.currentTime){
    if(!(t>prev)||t-prev>.32||!p.wet)return 0;
    let count=0;
    for(const [x,z,,period,phase,power,level=0] of DRIPS){
      const age=(t+phase)%period;
      if(age>=t-prev)continue;
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,p.y-level,dz);
      if(d>16)continue;
      const pan=clamp((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(1,d),-.94,.94);
      const strength=.154*power*(1.-d/16)/(1.+.114*d*d);
      const when=Math.max(ctx.currentTime,at-age+d/343);
      drop(when,pan,strength);
      if(power>.8&&r()<.73)drop(when+r(.067,.112),pan,.243*strength);
      count++;
    }
    return count;
  }
  const story=soundscape(ctx,{ping,tick,bed,route,output:master});
  return {master,step,room,impacts,story};
}
export function listener(camera,rig,wet,t){
  const {x,y,z}=camera.position;
  return {time:t,x,y,z,yaw:camera.rotation.y,effort:rig.effort,air:rig.air,wet};
}
export class Sound{
  enabled=false;
  async enable(v){
    this.enabled=v;
    if(v){
      this.ctx??=new AudioContext({latencyHint:'interactive'});
      const waking=this.ctx.resume();
      this.graph??=createAmbience(this.ctx);
      this.last=undefined;
      await waking;
    }else if(this.ctx)await this.ctx.suspend();
  }
  effect(id,v){
    if(this.graph&&(this.enabled||id==='skip'))this.graph.story.effect(id,v);
  }
  motor(boat){
    if(this.graph&&(this.enabled||!boat))this.graph.story.motor(boat);
  }
  scenario(stage,w,t,tune,grid){
    if(this.graph&&this.enabled)this.graph.story.state(stage,w,t,tune,grid);
  }
  step(impact){
    if(this.enabled&&this.graph)this.graph.step(impact);
  }
  update(p){
    if(!this.enabled||!this.graph)return;
    this.graph.impacts(this.last,p.time,p);
    this.last=p.time;
    if(this.ctx.currentTime>=(this.due||0)){
      this.graph.room(p);
      this.due=this.ctx.currentTime+.096;
    }
  }
  async visibility(hidden){
    if(!this.enabled||!this.ctx)return;
    this.last=undefined;
    if(hidden)await this.ctx.suspend();
    else await this.ctx.resume();
  }
}
// OfflineAudioContext makes a deterministic stereo take without a microphone,
// system recording or changes to the user's audio device.
export async function offlineAudio(poses,steps,seconds,cues=[]){
  const rate=48000,length=Math.round(rate*seconds);
  const ctx=new OfflineAudioContext(2,length,rate);
  const graph=createAmbience(ctx);
  let last=0,drops=0;
  for(const p of poses){
    graph.room(p,p.time);
    graph.story.motor(p.boat||null,p.time);
    if(p.story!==undefined)graph.story.state(p.story,p,p.time,p.tune||0,p.grid||0,p.time);
    drops+=graph.impacts(last,p.time,p,p.time);
    last=p.time;
  }
  for(const hit of steps)graph.step(hit,hit.time);
  for(const cue of cues)graph.story.effect(cue.id,0,cue.time);
  const audio=await ctx.startRendering(),a=audio.getChannelData(0),b=audio.getChannelData(1);
  let peak=0,energy=0,separation=0;
  const out=new Int16Array(length*2);
  for(let k=0;k<length;k++){
    const env=clamp(Math.min(k/(rate*.157),(length-k)/(rate*.428)));
    const l=a[k]*env,r=b[k]*env;
    peak=Math.max(peak,Math.abs(l),Math.abs(r));
    energy+=l*l+r*r;separation+=Math.abs(l-r);
    out[k*2]=Math.round(clamp(l,-1,1)*32767);
    out[k*2+1]=Math.round(clamp(r,-1,1)*32767);
  }
  const bytes=new Uint8Array(out.buffer);
  const encoded=[];
  for(let j=0;j<bytes.length;j+=24576)encoded.push(btoa(String.fromCharCode(...bytes.subarray(j,j+24576))));
  return {rate,peak,rms:Math.sqrt(energy/length/2),stereo:separation/length,drops,data:encoded.join('')};
}
