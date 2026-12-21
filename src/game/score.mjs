// A detuned metal reed, sampled once for all pitches. Note envelopes use
// the Web Audio clock so frame rate and puzzle timing do not affect the tune.
const TAU=2*Math.PI,rate=48000;
let sampled;
export function prepareReed(){
  if(sampled)return sampled;
  const ch=sampled=new Float32Array(Math.ceil(rate*4.3));
  for(let i=0;i<ch.length;i++){
    const t=i/rate,b=TAU*220*t;
    const body=.66*Math.sin(b)+.27*Math.sin(b*.9974)+.12*Math.sin(b*2.001+.24);
    const tine=(.23*Math.sin(3.003*b)+.18*Math.sin(4.39*b)+.046*Math.sin(11.33*b))*Math.exp(-6*t);
    ch[i]=(1.-Math.exp(-133*t))*(body*Math.exp(-1.36*t)+tine)*Math.min(1,4.3-t);
  }
  return ch;
}
export function score(ctx,output){
  let current;
  const sample=prepareReed(),reed=ctx.createBuffer(1,sample.length,rate);
  reed.copyToChannel(sample,0);
  function stop(t=ctx.currentTime){
    if(!current)return;
    current.gain.cancelScheduledValues(t);
    current.gain.setTargetAtTime(.00001,t,.23);current=null;
  }
  function begin(t=ctx.currentTime,coda=false){
    stop(t);
    const bus=ctx.createGain();current=bus;bus.connect(output);
    const left=ctx.createDelay(),right=ctx.createDelay();
    const feed=ctx.createGain(),echo=ctx.createGain();
    const pan=ctx.createStereoPanner();pan.pan.value=-.39;
    const pan2=ctx.createStereoPanner();pan2.pan.value=.38;
    left.delayTime.value=.446;right.delayTime.value=.667;
    feed.gain.value=.174;echo.gain.value=.093;
    bus.connect(left);left.connect(feed);feed.connect(pan);pan.connect(output);
    bus.connect(right);right.connect(echo);echo.connect(pan2);pan2.connect(output);
    bus.gain.setValueAtTime(1,t);
    bus.gain.setTargetAtTime(.00001,t+24,.92);
    function note(at,n,v,pan){
      const sample=ctx.createBufferSource();sample.buffer=reed;
      sample.playbackRate.value=2**((n-57)/12);
      const amp=ctx.createGain();amp.gain.value=v*.012;
      const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
      sample.connect(amp);amp.connect(stereo);stereo.connect(bus);sample.start(t+at);
    }
    // A pair of answering quavers, then a different last chord when the
    // lights on the two banks are visible at the same time.
    if(coda){
      // The receiver's pair resolves in a brighter register at the pier.
      const reply=[[43,50,59,62],[45,52,57,64],[47,54,62,66],[50,57,64,69],[43,50,59,66],[50,57,62,69]];
      for(const [i,notes] of reply.entries())for(const [j,n] of notes.entries()){
        note(1.19+2.773*i+[0,.19,.486,1.481][j],n,[.69,.51,.417,.381][j],[-.164,.16,-.236,.282][j]);
      }
      const upper=[[1.217,74],[1.925,69],[3.354,67],[4.11,69],[4.928,71],[6.962,74],[7.697,76],
        [8.206,78],[9.871,74],[11.387,71],[11.989,74],[13.752,76],[14.561,69],[15.942,74],[16.67,81]];
      for(const [i,[at,n]] of upper.entries())note(at,n,.586,i%2?.205:-.131);
      return;
    }
    const bars=[
      [38,57,64,69],[33,52,59,66],[35,54,62,69],[31,50,57,64],
      [38,54,62,66],[40,55,59,67],[35,54,62,69],[33,52,59,64],
      [31,50,57,66],[38,57,64,69]
    ];
    const melody=[[1.21,74],[1.88,69],[4.72,74],[5.39,69],
      [7.297,71],[8.628,69],[9.293,66],[10.403,64],[11.523,62],
      [13.515,66],[14.18,69],[14.842,76],[16.16,74],
      [17.07,71],[17.746,69],[18.42,66],[19.736,64],[21.29,62],[21.96,69],[23.12,74]];
    for(const [i,bar] of bars.entries()){
      const at=1.13+i*2.21,level=i<2?.48:i<8?.84:.692;
      for(const [j,key] of bar.entries())note(at+[0,.213,.588,1.569][j],key,level*[.69,.54,.42,.31][j],[-.14,.22,-.26,.28][j]);
    }
    for(const [i,[at,key]] of melody.entries())note(at,key,.72+(i%2?-.073:.047),i%2?-.18:.17);
  }
  return {begin,stop};
}
