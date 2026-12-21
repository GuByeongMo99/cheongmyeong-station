// Capture the offline station with the installed browser. The game and its
// saved lighting are read-only. Every frame is a fresh perspective render.
import {chromium} from 'playwright-core';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {shots,take,digest,total,FPS,preroll} from './sequence.mjs';

const base='.work/film/';
const args=process.argv.slice(2),proof=args.includes('--proof'),audioOnly=args.includes('--audio');
const selected=new Set(args.filter(a=>!a.startsWith('--')));
const overview=proof,tracks=[];
const width=proof?960:1920,height=width*9/16;
for(const kind of ['proof','clips'])mkdirSync(base+kind,{recursive:true});
const currentHash=JSON.parse(readFileSync('assets/bake.json')).hash;
const errors=[];
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
  const page=await browser.newPage({viewport:{width,height},offline:true});
  page.setDefaultTimeout(120000);
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(args.includes('--debug'))console.error(m.type(),m.text().slice(0,1100))});
  page.on('pageerror',e=>errors.push(String(e.message)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(resolve('index.html')).href+'#review');
  await page.waitForFunction(()=>window.review||document.body.innerText.includes('열 수 없습니다'));
  assert.deepEqual(errors,[]);
  const info=await page.evaluate(({proof,lens})=>{
    const {view}=window.review;
    const {camera,uniforms:u}=view;
    const src=document.getElementById('scene');
    const w=src.width,h=src.height;
    const make=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      return canvas.getContext('2d',{alpha:false,colorType:'float16'});
    };
    const image=make(),next=make();
    // The camera iris acts after all the mirrors and shadow calculations.
    // This only changes the exposure of the film camera, never the game.
    const gain={value:1},oldRender=view.renderer.render.bind(view.renderer);
    let calibrated=false;
    view.renderer.render=(scene,camera)=>{
      if(!calibrated&&camera.isOrthographicCamera){
        const m=scene.children[0]?.material;
        if(m?.uniforms?.colorMap&&m.uniforms?.zMap){
          if(!m.fragmentShader.includes('photo(c)'))throw Error('Unknown station film curve');
          m.uniforms.filmGain=gain;
          m.fragmentShader='uniform float filmGain; '+m.fragmentShader.replace('photo(c)','photo(c*filmGain)');
          m.needsUpdate=true;
          calibrated=true;
        }
      }
      oldRender(scene,camera);
    };
    const offsets=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]];
    // Paired disk samples keep the entrance pupil centred. Spread them
    // evenly over a half-frame shutter. Static sampling prevents shimmer.
    function aperture(diameter){
      if(proof&&!lens)return [[0,0,0,0,0]];
      const n=diameter?24:8;
      const samples=[];
      for(let i=0;i<n;i++){
        const k=(i*5)%(n/2),a=k*2.39996323+(i>=n/2?Math.PI:0);
        const r=.5*diameter*Math.sqrt((k+.5)/(n/2));
        const [dx,dy]=offsets[i%4];
        samples.push([dx,dy,2*(i+.5)/n-1,r*Math.cos(a),r*Math.sin(a)]);
      }
      return samples;
    }
    let taps=aperture(0);
    const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
    // A motion-controlled pass for each state uses identical sub-frame
    // positions. The two changes of finish are comparisons in the viewer.
    function state(mode){
      u.clayView.value=mode===0;
      u.layers.value.set(1,1,mode===1?0:1);
    }
    function expose(c,frame,layer){
      state(layer);
      for(let j=0;j<taps.length;j++){
        const [dx,dy,dt,ax,ay]=taps[j],a=frame[1],b=frame[dt<0?0:2];
        const [x,y,z,pitch,yaw,roll,zoom,time,focus]=a.map((p,i)=>p+Math.abs(dt)*(b[i]-p));
        camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,roll,'YXZ');
        camera.zoom=zoom;
        view.drops.advance(time);
        const k=.5*h*zoom/(focus*Math.tan(camera.fov*Math.PI/360));
        camera.translateX(ax);camera.translateY(ay);
        camera.setViewOffset(w,h,dx-k*ax,dy+k*ay,w,h);
        view.draw();
        c.globalAlpha=1/(j+1);c.drawImage(src,0,0,w,h);
      }
      camera.clearViewOffset();c.globalAlpha=1;
    }
    window.beginShot=diameter=>{
      taps=aperture(diameter||0);
      view.drops.reset();view.torch.intensity=0;state(2);
    };
    window.shoot=({frame,footsteps,layers,flash,i,count,ev})=>{
      gain.value=ev?2**(ev[0]+(ev[1]-ev[0])*smooth(i/(count-1))):1;
      view.drops.advance(frame[0][7]);
      for(const hit of footsteps){
        if(hit.water>.055)view.drops.foot(hit.x,hit.z,hit.water*hit.power*1.48,Math.max(0,frame[0][7]-hit.time));
      }
      view.torch.intensity=flash!=null&&i>=flash?48:0;
      const index=layers?i<86?0:i<163?1:2:2;
      expose(image,frame,index);
      if(layers&&((i>=52&&i<86)||(i>=129&&i<163))){
        expose(next,frame,index+1);
        const f=smooth((i-(index===0?52:129)+.5)/34);
        const x=Math.round(f*w),line=Math.round(w/960);
        image.drawImage(next.canvas,0,0,x||1,h,0,0,x||1,h);
        image.fillStyle='rgba(237,248,232,.81)';
        image.fillRect(x,0,line,h);
      }
      if(!calibrated)throw Error('Missing camera response');
      const gl=view.renderer.getContext();
      const fault=gl.getError();
      if(fault!==0||gl.isContextLost())throw Error('WebGL context error '+fault);
      return image.canvas.toDataURL('image/jpeg',proof?.96:1).split(',')[1];
    };
    return {width:w,height:h,blocks:view.meta.blocks,hash:view.meta.hash};
  },{proof,lens:args.includes('--lens')});
  assert.equal(width,info.width);assert.equal(height,info.height);assert.equal(info.hash,currentHash);
  for(const s of shots){
    const {frames,steps,listener,peakStep,maxLag}=take(s,info.blocks);
    tracks.push({id:s.id,start:s.start,count:s.frames,steps,listener,maxLag,peakStep,signature:digest(s)});
    if(audioOnly||(selected.size&&!selected.has(s.id)))continue;
    const path=base+'clips/'+s.id;
    if(!proof&&args.includes('--resume')&&existsSync(path+'.json')&&existsSync(path+'.mp4')){
      const metadata=JSON.parse(readFileSync(path+'.json'));
      if(metadata.hash===currentHash&&metadata.sequence===digest(s)){console.log('Keeping',s.id);continue}
    }
    await page.evaluate(d=>window.beginShot(d),s.pupil);
    const began=Date.now();
    const encoder=proof?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(FPS),'-i','pipe:0',
      '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv444p','-an','-c:v','libx264','-threads','7','-crf','12','-preset','fast',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',path+'-take.mp4'],
      {stdio:['pipe','ignore','inherit'],windowsHide:true});
    const done=encoder?once(encoder,'close'):null;
    let j=0;
    const marks=Array.from({length:5},(_,i)=>Math.round((s.frames-1)*i/4));
    try{
      for(const [i,frame] of frames.entries()){
        if(overview&&!marks.includes(i))continue;
        const footsteps=[];
        while(j<steps.length&&steps[j].time<=frame[1][7])footsteps.push(steps[j++]);
        const jpg=await page.evaluate(x=>window.shoot(x),{i,frame,footsteps,layers:s.layers,flash:s.flash,count:s.frames,ev:s.ev});
        if(errors.length)throw Error(errors[0].slice(0,1800));
        const pixels=Buffer.from(jpg,'base64');
        if(proof)writeFileSync(base+'proof/'+s.id+'-'+marks.indexOf(i)+'.jpg',pixels);
        else if(!encoder.stdin.write(pixels))await once(encoder.stdin,'drain');
      }
    }finally{if(encoder)encoder.stdin.end()}
    if(done){
      assert.equal((await done)[0],0,'ffmpeg capture failed');
      const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path+'-take.mp4'],{windowsHide:true})).streams[0];
      assert.equal(+stream.nb_frames,s.frames);assert.equal(stream.width,width);assert.equal(stream.height,height);
      renameSync(path+'-take.mp4',path+'.mp4');
      const signature={width,height,fps:FPS,frames:s.frames,position:s.start,sequence:digest(s),hash:currentHash,steps:steps.length,maxLag};
      writeFileSync(path+'.json',JSON.stringify(signature,null,2)+'\n');
    }
    console.log(s.id,proof?marks.length:frames.length,'frames',steps.length,'steps',((Date.now()-began)/1000).toFixed(1)+' s');
  }
  if(audioOnly){
    const poses=tracks.flatMap(t=>t.listener),steps=tracks.flatMap(t=>t.steps);
    const t=preroll+total/FPS+.75;
    const report=await page.evaluate(async ({poses,steps,t})=>{
      const {data,...stats}=await window.review.offlineAudio(poses,steps,t);
      window.soundtrack=data;
      return stats;
    },{poses,steps,t});
    const n=await page.evaluate(()=>window.soundtrack.length),parts=[];
    for(let j=0;j<n;j+=1048576)parts.push(Buffer.from(await page.evaluate(i=>window.soundtrack.slice(i,i+1048576),j),'base64'));
    const bed=Buffer.concat(parts),at=Math.round(preroll*report.rate)*4;
    assert.equal(bed.length,Math.round(t*report.rate)*4);assert.ok(report.peak<.985);
    writeFileSync(base+'station.pcm',bed.subarray(at,at+total/FPS*report.rate*4));
    const events={seconds:total/FPS,hash:currentHash,preroll,report,tracks:tracks.map(({listener,...details})=>details)};
    writeFileSync(base+'events.json',JSON.stringify(events,null,2)+'\n');
    console.log('Continuous ambience',report,'Footfalls',steps.length);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
