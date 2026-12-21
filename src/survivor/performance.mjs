// Short cycles are phase shifted so the shoulders, gaze and eyelids do not tick together.
const rad=Math.PI/180;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=(a,b,x)=>{const f=clamp((x-a)/(b-a),0,1);return f*f*(3-2*f)};
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
const beat=t=>ease(0,.09,t)*(1-ease(.12,.288,t));
const blinkTimes=[2.32,5.36,9.1,9.53,13.84,16.52];
export function utterance(line){
  const sounds=[];
  let time=.24;
  for(const ch of line){
    if(' ,.…?!'.includes(ch)){time+=ch===' '?.034:ch===','?.136:.26;continue}
    const syl=ch.charCodeAt(0)-44032;
    const vowel=syl>=0&&syl<11172?Math.floor(syl/28)%21:0;
    const wide=[0,1,2,3,4,6].includes(vowel);
    const round=[8,9,10,11,12,13,14,15,16,17].includes(vowel);
    const dt=.128+(syl%28!==0?.047:0)+.025*Math.sin(21.6*sounds.length);
    sounds.push([time,dt,wide?.96:round?.64:.45,round?.91:wide?.11:-.38]);
    time+=dt;
  }
  return {sounds,duration:time+.26};
}
export function performanceRig(){
  let last=-1,yaw=0,pitch=0,angle=0,vertical=0,speech=null,lineTime=0,attention=0;
  let previousFlash=0,flashStart=-100;
  const out={};
  function reset(){
    last=-1;speech=null;attention=0;previousFlash=0;flashStart=-100;
  }
  function speak(text,t){speech=text?utterance(text):null;lineTime=t}
  function sample(t,eye,torch,stage){
    const x=-(eye.z+6.39),z=eye.x+5.398,y=eye.y-1.257;
    const horizontal=Math.hypot(x,z);
    const azimuth=Math.atan2(x,z),elevation=Math.atan2(y,Math.max(.30,horizontal));
    const dt=t-last;
    const jump=last<0||dt<0||dt>.51;
    last=t;
    const damp=k=>jump?1:1-Math.exp(-dt*k);
    const front=ease(1.9,.85,Math.abs(azimuth));
    const interest=speech?1:front*ease(4.89,2.02,horizontal);
    attention+=(interest-attention)*damp(4.8);
    const l=t-lineTime;
    const talking=speech&&l>=0&&l<speech.duration;
    const calm=clamp((stage>=5?.57:.13)+.22*attention+.12*Math.sin(t*.91),0,.9);
    const alert=clamp((1.-calm)*(.43+.14*Math.sin(t*1.22))+(torch?.48:0),0,1);
    const breathing=Math.sin(1.426*t)+.28*Math.sin(2.465*t+.37);
    const glance=ease(3.8,3.95,t%8.93)*(1-ease(4.56,4.67,t%8.93));
    const tilt=talking?ease(.08,.35,l)*(.035*Math.sin(4.6*l)+.022*Math.sin(6.8*l))*(1-ease(speech.duration-.32,speech.duration,l)):0;
    const idle=-.35+.38*Math.sin(.52*t)+.061*Math.sin(1.44*t);
    const nod=.23+.078*Math.sin(.642*t)+.012*breathing;
    const faceYaw=clamp(azimuth*.79,-.91,.91);
    const facePitch=-clamp(elevation*.85,-.405,.345);
    const h=idle*(1-attention)+faceYaw*attention+.014*Math.sin(1.83*t)-.032*glance;
    const v=nod*(1-attention)+facePitch*attention+tilt+.015*breathing;
    yaw+=wrap(h-yaw)*damp(5.82);
    pitch+=(v-pitch)*damp(5.92);
    const ox=clamp((azimuth-yaw)*attention*49-1.28-3.7*glance+2.8*Math.sin(1.57*t)*(1-attention),-18,18);
    const oy=clamp(-(elevation+pitch)*attention*39+2.82*(1-attention)+1.1*glance-.46*Math.sin(3.17*t),-10,10);
    angle+=(ox-angle)*damp(21);
    vertical+=(oy-vertical)*damp(16);
    if(torch&&!previousFlash)flashStart=t;
    previousFlash=torch;
    let blink=.03+.06*alert+.04*calm+(torch?.12:0);
    for(const i of blinkTimes)blink=Math.max(blink,beat(t%17.93-i));
    if(torch)blink=Math.max(blink,beat(t-flashStart-.16));
    if(talking)blink=Math.max(blink,.94*beat(l-.425));
    let mouth=0,round=0;
    if(talking)for(const [start,d,a,b] of speech.sounds){
      const phase=(l-start)/d;
      if(phase<-.32||phase>1.34)continue;
      const weight=ease(-.23,.42,phase)*(1.-ease(.54,1.23,phase));
      mouth+=a*weight;round+=b*weight;
    }
    return Object.assign(out,{yaw,pitch,roll:rad*Math.sin(t*.92)+.019*attention,dx:angle,dy:vertical,
      breathing,blink,alert,calm,mouth:Math.min(mouth,1),round:clamp(round,-1,1),attention});
  }
  return {sample,reset,speak};
}
