import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {edits,frames,fps,seconds,cues,reel} from './relay-camera.mjs';
import {footfall} from '../src/engine/audio.mjs';

const [file='index.html',format='preview',folder,widthOption]=process.argv.slice(2);
const preview=format==='preview',shots=format==='shots',film=format==='film';
assert.ok(preview||shots||film);
const base=folder||(preview?'.work/relay/cut':shots?'review/relay/shots':'review/relay');
const video=base+'/Cheongmyeong-Two-Lights.mp4',work='.work/relay/footage';
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const width=+(widthOption||(preview?768:shots?2560:1920)),height=Math.round(width*9/16);
assert.equal(width*9,height*16);
for(const dir of [base,work])mkdirSync(dir,{recursive:true});
const reelFrames=reel(),timing=edits.map(({pose,...v})=>v);
const names=process.env.TAKES?.split(',');
const selected=new Map();
for(const {name,first,frames} of edits){
  if(!film&&names&&!names.includes(name))continue;
  const times=shots?[({platform:.53,receiver:.88,gate:.19,exit:.42,beacon:.83,bus:.86,flight:.426,tickets:.85,power:.87,arrival:.72,stores:.732,spare:.566,dial:.436})[name]??.51]:[.051,.494,.944];
  for(const [i,t] of times.entries())selected.set(first+Math.floor(t*frames),name+(shots?'':'-'+i));
}
const steps=[];
for(const [name,stride,count] of [['platform',.763,5],['outpost',.562,5],['tunnel',.53,6],['train',.616,4],['exit',.441,9]]){
  const shot=edits.find(c=>c.name===name);
  for(let j=0;j<count;j++){
    const t=shot.start+.22+stride*j;
    const [x,y,z]=reelFrames[Math.round(t*fps)].p;
    const hit=footfall(x,y-1.63,z,{age:0,side:j%2?1:-1,power:.68+.103*Math.sin(j)},true,t);
    if(name==='exit')hit.surface='stair';
    steps.push(hit);
  }
}
const chrome=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const errors=[],poses=[];
const run=(exe,params)=>execFileSync(exe,params,{windowsHide:true,encoding:'utf8'});
try{
 const page=await chrome.newPage({viewport:{width,height}});
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(0,1100))}});
 page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('external resource')});
 await page.goto(pathToFileURL(resolve(file)).href+'#review',{timeout:65000});
 await page.waitForFunction(()=>window.review||document.querySelector('.error'),null,{timeout:97000});
 const stage=await page.evaluate(({preview,shots,width,height,steps})=>{
   const {view:v}=review;
   review.manualFrames();review.setQuality('native');
   const {renderer:r,camera:c,uniforms:u,valley,torch}=v;
   const canvas=r.domElement,out=document.createElement('canvas'),ctx=out.getContext('2d',{alpha:false});
   if(width!==canvas.width||height!==canvas.height)throw Error('resolution mismatch');
   const W=out.width=canvas.width,H=out.height=canvas.height;
   const gl=r.getContext(),samples=preview?[[0,0]]:[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]];
   let step=0;
   function type(line,y,size,spacing,font,color){
     const chars=[...line];
     ctx.font='600 '+size+'px '+font;ctx.textAlign='left';ctx.textBaseline='middle';
     const advance=chars.map(l=>ctx.measureText(l).width+spacing);
     let x=.5*(W-advance.reduce((a,b)=>a+b,0)+spacing);
     ctx.fillStyle=color;
     chars.forEach((l,j)=>{ctx.fillText(l,x,y*H);x+=advance[j]});
   }
   function finish(s){
     if(shots)return;
     if(s.title>0){
       const a=s.title;
       const shade=ctx.createLinearGradient(0,0,0,H);
       shade.addColorStop(0,'#08191835');shade.addColorStop(.5,'#071311af');shade.addColorStop(1,'#06131165');
       ctx.globalAlpha=a;ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
       ctx.shadowBlur=H*.024;ctx.shadowColor='#06110fcc';
       type('청명역',.432,H*.114,W*.014,'"Noto Serif KR","Batang",serif','#fffbed');
       type('두 번의 불빛',.571,H*.033,W*.008,'"Noto Serif KR","Batang",serif','#f2d6b0');
       ctx.shadowBlur=0;
       ctx.fillStyle='#e5b579';
       for(const x of [-.004,.004])ctx.fillRect(W*(.498+x),H*.651,.0036*W,.022*H);
     }
     if(s.shade>0){
       ctx.globalAlpha=s.shade;ctx.fillStyle='#060d0c';ctx.fillRect(0,0,W,H);
     }
   }
   window.rollFrame=s=>{
     const t=s.t;
     u.storyStep.value=s.story;u.gridPower.value=s.power;u.gateTravel.value=s.gate;
     u.answerAge.value=s.answer;u.dusk.value=Number(!!s.boat);
     u.homeSignal.value=s.home;u.flightAge.value=s.flight;u.tunedNumber.value=s.channel;
     torch.intensity=s.beam===true?48:s.beam||0;
     while(step<steps.length&&steps[step].time<=t){
       const f=steps[step++];
       if(t-f.time<.15&&f.water>.055)v.drops.foot(f.x,f.z,f.water*f.power*1.48,t-f.time);
     }
     v.drops.advance(t);
     c.zoom=s.zoom;c.updateProjectionMatrix();
     if(s.boat)valley.boat.frame(s.boat,c,s.angle||{yaw:0,pitch:0,chase:false},t);
     if(s.p){
       c.position.set(...s.p);c.rotation.order='YXZ';c.lookAt(...s.look);
     }
     for(const [i,[x,y]] of samples.entries()){
       if(!preview)c.setViewOffset(W,H,x,y,W,H);
       v.draw();
       ctx.globalAlpha=1/(i+1);ctx.drawImage(canvas,0,0);
     }
     if(!preview)c.clearViewOffset();
     ctx.globalAlpha=1;finish(s);
     const err=gl.getError();
     if(err||gl.isContextLost())throw Error('WebGL '+err);
     const {x,y,z}=c.position;
     return {jpg:out.toDataURL('image/jpeg',preview?.887:.974).split(',')[1],pose:{x,y,z,time:s.t,yaw:c.rotation.y,
       story:s.story,grid:s.power,wet:true,boat:s.boat,tune:s.name==='dial'?Math.max(0,1-Math.abs(1015-s.channel)/24):s.name==='beacon'?.85:0}};
   };
   return {hash:v.meta.hash,width:W,height:H,samples:samples.length};
 },{preview,shots,width,height,steps});
 assert.deepEqual(errors,[]);
 const silent=work+'/track.mp4',track=work+'/stereo.pcm';
 const ff=!film?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),
   '-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
   '-c:v','libx264','-threads','7','-preset','medium','-crf','16','-movflags','+faststart',silent],
   {stdio:['pipe','ignore','inherit'],windowsHide:true});
 const complete=ff&&once(ff,'close');
 try{
   for(const s of reelFrames){
     if(!film&&!selected.has(s.frame))continue;
     const {jpg,pose}=await page.evaluate(s=>window.rollFrame(s),s);
     poses.push(pose);
     assert.ok(Number.isFinite(pose.x+pose.y+pose.z));
     const bytes=Buffer.from(jpg,'base64');
     if(!film)writeFileSync(base+'/'+selected.get(s.frame)+'.jpg',bytes);
     else if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
     if(s.frame%90===0||!film&&selected.get(s.frame).endsWith('-1')||shots)console.log(s.frame,s.name);
   }
 }finally{if(ff)ff.stdin.end()}
 const meta={source:digest(file),stage,chrome:chrome.version(),segments:timing};
 if(film){
   assert.equal(poses.length,frames);
   const audio=await page.evaluate(async({poses,steps,seconds,cues})=>review.offlineAudio(poses,steps,seconds,cues),
     {poses,steps,seconds,cues});
   const raw=Buffer.from(audio.data,'base64');delete audio.data;
   assert.equal(raw.length,Math.round(audio.rate*seconds)*4);
   assert.ok(audio.rms>.002&&audio.peak<1&&audio.stereo>.0003,JSON.stringify(audio));
   writeFileSync(track,raw);
   assert.equal((await complete)[0],0);
   run('ffmpeg',['-loglevel','error','-y','-i',silent,'-f','s16le','-ar','48000','-ac','2','-i',track,
     '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-metadata','title=청명역 · 두 번의 불빛',
     '-movflags','+faststart',video]);
   const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,channels,duration','-of','json',video]));
   assert.ok(streams.some(s=>s.codec_name==='h264'&&+s.nb_frames===frames&&s.width===width&&s.height===height));
   assert.ok(streams.some(s=>s.codec_name==='aac'&&s.channels===2&&Math.abs(+s.duration-seconds)<.04));
   Object.assign(meta,{video:digest(video),fps,frames,seconds,steps:steps.length,cues,audio,streams});
   console.log('encoded',video,frames,seconds,audio);
 }
 assert.deepEqual(errors,[]);
 writeFileSync(base+'/'+(film?'film':'plates')+'.json',JSON.stringify(meta,null,2)+'\n');
}finally{await chrome.close()}
