// In-engine gameplay showcase. Deterministic inputs drive the same camera,
// collisions, IK and mission code. Cut directly between the station, a
// tunnel checkpoint and the launch. Foley is rendered from these poses.
import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const [file='index.html',out='review/doyun',mode='movie']=process.argv.slice(2);
const movie=mode==='movie';
const base='.work/avatar/movie';
for(const d of [out,base])mkdirSync(d,{recursive:true});
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const fps=30,seconds=28,frames=seconds*fps;
const [W,H]=mode==='preview'?[1120,630]:[1920,1080];
const shots=new Map([[13,'station'],[63,'daylight'],[115,'walk-in'],[140,'first-steps'],[186,'approach'],[233,'signal'],[257,'reach'],[266,'radio'],[322,'equipped'],[370,'depart'],[405,'sprint'],[434,'corridor'],[475,'step'],[501,'into-tunnel'],[544,'torch'],[570,'flood'],[623,'path'],[648,'rescue'],[688,'wheel'],[717,'horizon'],[759,'departure'],[822,'evening']]);
const silent=base+'/picture.mp4',sound=base+'/foley.pcm',path=out+'/Doyun.mp4';
function run(exe,args){
  const s=spawnSync(exe,args,{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']});
  assert.equal(s.status,0,exe+' failed');
  return s.stdout;
}
await session(async(page,errors)=>{
  await page.goto(fileLink(file)+'#review');
  await page.waitForSelector('body[data-ready=yes]',{timeout:95000});
  await page.evaluate(({fps})=>{
    const r=review,v=r.view,w=r.walker,story=r.relay;
    r.manualFrames();r.setQuality('native');story.lens.set(false);story.travel(true);
    const dt=1/fps,$=id=>document.getElementById(id);
    const key=code=>{
      for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    };
    const clamp=x=>Math.min(1,Math.max(0,x));
    const s=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
    const steps=[],poses=[],cues=[],marks=[];
    const river=story.river,lens=story.lens;
    const clean=()=>document.body.classList.add('clear');
    const point=(yaw,pitch,dir,magnitude=0,run=false,low=false,t=0)=>{
      const rel=dir-(yaw+w.yaw)*.5;
      w.yaw=yaw;w.pitch=pitch;
      w.update(dt,magnitude*Math.cos(rel),-magnitude*Math.sin(rel),run,low,1,r.stepsAt(t,steps));
    };
    const cue=(id,time)=>cues.push({id,time});
    const animStart=new WeakMap();
    const heading=Math.atan2(4.02,5.65);
    let lookY=0,lookX=0;
    const steer=(x,y)=>{river.drag((x-lookX)/.00309,(lookY-y)/.00309);lookX=x;lookY=y};
    window.takeFrame=n=>{
      const time=n/fps;
      if(n===0)clean();
      if(n===240){
        if(!$('interact').textContent.includes('수신기 집기'))throw Error('No pickup '+[w.x,w.z,w.yaw]);
        key('Space');cue('take',time);
      }
      if(n===288){key('KeyV');cue('notch',time)}
      if(n===437){key('KeyV');cue('notch',time)}
      if(n===484){
        const state=story.snapshot();
        story.travel(true,{...state,stage:2});r.light(false);
        w.place(r.STOPS[11]);lens.set(false);clean();
      }
      if(n===505){key('KeyF');cue('notch',time)}
      if(n===594){key('KeyV');cue('notch',time)}
      if(n===659){
        r.light(false);
        story.travel(true,{...story.snapshot(),stage:7,angles:Array(12).fill(0),frequency:1015,leg:0,aboard:true});
        if(river.chase)river.key('KeyC',false);
        river.helm.pilot(true);
        $('afloat').hidden=true;clean();cue('unmoor',time);
      }
      if(n===752){
        river.key('KeyC',false);lookY=lookX=0;
        $('afloat').hidden=true;cue('notch',time);
      }
      story.advanceFrame(dt);
      if(n<288){
        const yaw=.365+.129*s(.12,2.46,time)+.179*s(3.2,5.91,time)+.846*s(5.64,7.72,time);
        const pitch=-.016+.151*s(.26,2.1,time)-.217*s(2.03,4.65,time)-.526*s(5.48,7.74,time)+.47*s(8,8.54,time);
        const pace=.784*s(3.12,3.71,time)*(1-s(6.873,7.52,time));
        point(yaw,pitch,heading,pace,false,false,time);
      }else if(n<484){
        const turn=s(10.12,11.94,time),recover=s(11.87,13.63,time);
        const yaw=1.519-2.211*turn+.69*recover;
        const lower=s(14.49,15.36,time);
        const pitch=-.082+.104*turn+.044*recover-1.439*lower;
        const pace=s(11.23,11.886,time)*(1-s(14.15,14.88,time));
        point(yaw,pitch,yaw,pace,time>12.16&&time<14.25,false,time);
      }else if(n<659){
        const a=time-484/fps;
        const yaw=.144+.174*s(1.51,4.24,a)-.279*Math.sin(a*1.361);
        const pitch=-.136+.242*s(.3,1.98,a)-.427*s(2.12,3.58,a)+.445*s(3.617,5.488,a);
        point(yaw,pitch,.048+.169*s(.7,5.07,a),.716*s(.124,1.211,a),false,false,time);
      }else if(n<752){
        const a=time-659/fps;
        steer(.008*Math.sin(a*1.19),-.728+.854*s(.443,2.974,a));
      }else{
        const a=time-752/fps;
        steer(.061+.749*s(0,3.72,a),.055+.094*s(0,3.67,a));
      }
      r.draw(time,false);
      const helm=river.helm;
      poses.push({...r.pose(),story:v.uniforms.storyStep.value,grid:v.uniforms.gridPower.value,
        boat:helm?{rpm:helm.rpm,speed:helm.speed,turn:helm.turn}:null});
      for(const a of document.getAnimations()){
        if(!animStart.has(a))animStart.set(a,time);
        a.pause();a.currentTime=(time-animStart.get(a))*1000;
      }
      if([0,63,136,224,239,268,279,322,341,375,409,457,505,520,616,647,690,733,792,839].includes(n)){
        const {mode,form,stage}=story.snapshot(),player=v.survivor.stats();
        marks.push({n,mode,form,stage,from:[w.x,w.z],camera:v.camera.position.toArray(),view:lens.actual,triangles:player.shown,
          held:player.holding,radio:player.receiver,line:$('interact').hidden?'':$('interact').textContent});
      }
    };
    window.takeInfo=()=>({steps,cues,marks,gl:v.renderer.getContext().getError()});
    window.takeAudio=seconds=>r.offlineAudio(poses,steps,seconds,cues);
  },{fps});
  const encoder=movie?spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),'-i','pipe:0',
    '-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-c:v','libx264','-threads','7','-preset','medium','-crf','15','-movflags','+faststart',silent],{stdio:['pipe','ignore','inherit'],windowsHide:true}):null;
  const closed=encoder&&once(encoder,'close');
  try{
    for(let n=0;n<frames;n++){
      await page.evaluate(n=>window.takeFrame(n),n);
      if(!movie&&!shots.has(n))continue;
      const frame=await page.screenshot({type:'jpeg',quality:97,timeout:15000});
      if(shots.has(n))writeFileSync(out+'/'+shots.get(n)+'.jpg',frame);
      if(movie&&!encoder.stdin.write(frame))await once(encoder.stdin,'drain');
      if(n%120===0)console.log(n+'/'+frames);
    }
  }finally{if(encoder)encoder.stdin.end()}
  const info=await page.evaluate(()=>window.takeInfo());
  assert.ok(info.marks.some(m=>m.stage===1&&m.held));
  assert.ok(info.marks.some(m=>m.stage===1&&m.view==='third'&&m.radio));
  assert.ok(info.marks.some(m=>m.view==='boat')&&info.marks.some(m=>m.view==='helm'));
  assert.ok(info.marks[0].view==='first'&&info.marks[0].triangles===0);
  assert.equal(info.gl,0);assert.deepEqual(errors,[]);
  if(!movie){console.log(info.marks.map(m=>[m.n,m.stage,m.view,m.line]));return}
  const audio=await page.evaluate(seconds=>window.takeAudio(seconds),seconds);
  const bytes=Buffer.from(audio.data,'base64');delete audio.data;
  assert.equal(bytes.length,seconds*audio.rate*4);
  assert.ok(audio.peak<1&&audio.rms>.0007&&audio.stereo>.0001,JSON.stringify(audio));
  writeFileSync(sound,bytes);assert.equal((await closed)[0],0);
  run('ffmpeg',['-v','error','-y','-i',silent,'-f','s16le','-ar','48000','-ac','2','-i',sound,'-c:v','copy','-c:a','aac','-b:a','224k',
    '-metadata','title=청명역 · 두 번의 불빛','-movflags','+faststart',path]);
  run('ffmpeg',['-v','error','-xerror','-i',path,'-f','null','-']);
  const streams=JSON.parse(run('ffprobe',['-v','error','-of','json','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,channels',path])).streams;
  assert.equal(+streams[0].nb_frames,frames);assert.equal(streams[1].channels,2);
  writeFileSync(out+'/Doyun.json',JSON.stringify({source:hash(file),video:hash(path),audio,streams,...info},null,2)+'\n');
  console.log(streams);
},{width:W,height:H});
