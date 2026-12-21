// A single take in the shipped offline game. The walker starts at the normal
// story spawn. Its input, collisions, mission HUD, lens, responses, and
// footfalls come from the player. Audio uses the same offline Web Audio graph.
import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const [file='index.html',out='review/survivor',mode='movie']=process.argv.slice(2);
const movie=mode==='movie';
const base='.work/survivor/video';
for(const d of [out,base])mkdirSync(d,{recursive:true});
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const fps=30,seconds=20,frames=seconds*fps;
const [W,H]=mode==='preview'?[1120,630]:[1920,1080];
const shots=new Map([[24,'walk'],[93,'seat'],[119,'near'],[135,'offer'],[189,'meeting'],[215,'opening'],[313,'listening'],[378,'reply'],[466,'return'],[504,'receiver'],[561,'story']]);
const silent=base+'/picture.mp4',sound=base+'/foley.pcm',path=out+'/encounter.mp4';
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
    r.manualFrames();r.setQuality('native');story.travel(true);
    const dt=1/fps,$=id=>document.getElementById(id);
    const key=code=>{
      for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    };
    const clamp=x=>Math.min(1,Math.max(0,x));
    const s=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
    const steps=[],poses=[],cues=[],marks=[];
    const heading=Math.atan2(4.022,5.902);
    const speed=Math.hypot(4.022,5.902)/3.35;
    key('KeyH');
    if(!document.body.classList.contains('clear'))throw Error('HUD switch unavailable');
    const animStart=new WeakMap();
    window.takeFrame=n=>{
      const time=n/fps;
      if(n===120)key('KeyH');
      if(n===147){
        if(!$('interact').innerText.includes('말 걸기'))throw Error('Missed the speaker at '+[w.x,w.z,w.yaw,w.pitch]);
        key('Space');
      }
      if(n===282){
        if($('dialogue').hidden)throw Error('No encounter');
        key('Digit2');cues.push({id:'notch',time});
      }
      if(n===462)key('Escape');
      if(n===522){
        if(!$('interact').innerText.includes('수신기 집기'))throw Error('Receiver unreachable');
        key('Space');cues.push({id:'take',time});
      }
      story.advanceFrame(dt);
      if(story.moving){
        const lower=s(16.08,17.05,time)-s(18.32,19.88,time)*.66;
        const yaw=.371+.278*s(.12,2.06,time)+.595*s(1.8,4.03,time)+lower*.427;
        const pitch=-.01-.11*s(.28,2.05,time)-.217*s(2.12,4.05,time)-lower*.304;
        const rel=heading-(yaw+w.yaw)*.5;
        const magnitude=speed/2.34*s(.2,.7,time)*(1-s(3.55,4.05,time));
        w.yaw=yaw;w.pitch=pitch;
        w.update(dt,magnitude*Math.cos(rel),-magnitude*Math.sin(rel),false,false,1,r.stepsAt(time,steps));
      }
      r.draw(time,false);poses.push({...r.pose(),story:v.uniforms.storyStep.value,grid:0});
      // Match the time of the captured browser frame even if encoding stalls.
      for(const a of document.getAnimations()){
        if(!animStart.has(a))animStart.set(a,time);
        a.pause();a.currentTime=(time-animStart.get(a))*1000;
      }
      if([0,120,147,189,282,462,505,522,599].includes(n)){
        const {mode,form,stage}=story.snapshot();
        marks.push({n,mode,form,stage,from:[w.x,w.z],camera:v.camera.position.toArray(),zoom:v.camera.zoom,
          line:form==='dialogue'?$('reply').innerText:$('interact').hidden?'':$('interact').innerText});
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
  assert.equal(info.marks.at(-1).stage,1);
  assert.equal(info.gl,0);assert.deepEqual(errors,[]);
  if(!movie){console.log(info.marks.map(m=>[m.n,m.stage,m.line]));return}
  const audio=await page.evaluate(seconds=>window.takeAudio(seconds),seconds);
  const bytes=Buffer.from(audio.data,'base64');delete audio.data;
  assert.equal(bytes.length,seconds*audio.rate*4);
  assert.ok(audio.peak<1&&audio.rms>.0007&&audio.stereo>.0001,JSON.stringify(audio));
  writeFileSync(sound,bytes);assert.equal((await closed)[0],0);
  run('ffmpeg',['-v','error','-y','-i',silent,'-f','s16le','-ar','48000','-ac','2','-i',sound,'-c:v','copy','-c:a','aac','-b:a','224k',
    '-metadata','title=청명역 · 승강장의 한도윤','-movflags','+faststart',path]);
  run('ffmpeg',['-v','error','-xerror','-i',path,'-f','null','-']);
  const streams=JSON.parse(run('ffprobe',['-v','error','-of','json','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,channels',path])).streams;
  assert.equal(+streams[0].nb_frames,frames);assert.equal(streams[1].channels,2);
  writeFileSync(out+'/encounter.json',JSON.stringify({source:hash(file),video:hash(path),audio,streams,...info},null,2)+'\n');
  console.log(streams);
},{width:W,height:H});
