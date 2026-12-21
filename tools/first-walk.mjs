// Record the actual standalone viewer using its capsule, camera and sound.
// No keyframed camera flying through the wall. The original walk must still
// match the archived eye positions to less than one millimetre.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,readFileSync,mkdirSync,renameSync} from 'node:fs';
import assert from 'node:assert/strict';
import {EYE,FOV} from '../src/scene/plan.mjs';
import {SUN} from '../src/scene/daylight.mjs';
import {lamps} from './lamps-route.mjs';
import {overhead} from './ceiling-route.mjs';
import {inspection} from './breach-route.mjs';
import {tunnelWalk} from './tunnel-route.mjs';

const reference=JSON.parse(readFileSync('review/first-walk.json','utf8'));
const preview=process.argv.includes('--proof');
const previous=process.argv.includes('--previous');
const source=previous?(process.env.STATION_PREVIOUS||'.work/prior-light'):'.';
const isTunnel=process.argv.includes('--tunnel');
const out=isTunnel?(preview?'.work/tunnel/proof':'review/tunnel'):
  preview?'.work/proof':previous?'.work/before-lamp':'review/fixtures';
const file=preview?(process.env.PAGE||'.work/test.html'):previous?source+'/index.html':'index.html';
assert.equal(EYE,reference.eye);assert.ok(Math.abs(FOV-reference.verticalFov)<1e-5);
assert.deepEqual(SUN,reference.sun);assert.equal(reference.width/reference.height,16/9);
mkdirSync(out,{recursive:true});mkdirSync('.work',{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const errors=[];
const run=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y',...args],{windowsHide:true});
async function record(name,route){
  const {fps,frames}=route;
  const width=preview?1104:name==='walk'?1280:1920,height=width*9/16;
  const page=await browser.newPage({viewport:{width,height}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href+'#review');
  await page.waitForFunction(()=>!!window.review,undefined,{timeout:40000});
  const hash=await page.evaluate(start=>{
    if(start){
      const {walker,view,draw}=window.review;
      walker.place(start);view.drops.reset();draw(0);
    }
    window.take={steps:[],poses:[]};
    // Rotated-grid pixel samples of the same physical eye position keep the
    // fractured glaze, narrow grille bars and fine leaves stable in motion.
    const canvas=document.getElementById('scene');
    const film=document.createElement('canvas');
    const W=film.width=canvas.width,H=film.height=canvas.height;
    const context=film.getContext('2d',{alpha:false});
    const taps=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]];
    window.take.expose=()=>{
      const {view}=window.review;
      const camera=view.camera;
      for(const [i,[x,y]] of taps.entries()){
        camera.setViewOffset(W,H,x,y,W,H);view.draw();
        context.globalAlpha=1/(i+1);context.drawImage(canvas,0,0);
      }
      camera.clearViewOffset();
      return film.toDataURL('image/jpeg',.975).split(',')[1];
    };
    return window.review.view.meta.hash;
  },route.start);
  if(!preview)assert.equal(hash,JSON.parse(readFileSync(source+'/assets/bake.json','utf8')).hash);
  const work='.work/'+(previous?'previous-':'')+name;
  const ff=preview?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),
    '-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-c:v','libx264','-threads','7','-preset','medium','-crf','18','-movflags','+faststart',work+'-silent.mp4'],
    {stdio:['pipe','ignore','inherit'],windowsHide:true});
  const finished=ff?once(ff,'close'):null;
  let maxError=0,end;
  const routeEvidence=[];
  try{
    for(const [i,frame] of frames.entries()){
      const sample=!preview||i%(isTunnel?fps/2:fps)===0||i===frames.length-1;
      const {image,pose,q,floor,feet,zoom}=await page.evaluate(([input,rate,i,sample,proof,magnification,lamp])=>{
        const {walker:w,draw,view,stepsAt,pose}=window.review;
        const [forward,strafe,yaw,pitch,crouched=false]=input;
        const time=(i+1)/rate;
        w.yaw=yaw;w.pitch=pitch;
        if(lamp!==undefined)view.torch.intensity=lamp;
        if(view.camera.zoom!==magnification){
          view.camera.zoom=magnification;
          view.camera.updateProjectionMatrix();
        }
        view.drops.advance(time);
        w.update(1/rate,forward,strafe,false,crouched,1,stepsAt(time,window.take.steps));
        if(sample&&proof)draw(time);else w.apply(view.camera);
        window.take.poses.push({...pose(),time});
        const image=!sample?null:proof?document.getElementById('scene').toDataURL('image/jpeg',.971).split(',')[1]:window.take.expose();
        return {image,zoom:view.camera.zoom,pose:view.camera.position.toArray(),q:view.camera.quaternion.toArray(),floor:w.floor,feet:[w.x,-w.z]};
      },[frame.input,fps,i,sample,preview,frame.zoom||1,frame.torch]);
      if(name==='lamps'||isTunnel)routeEvidence.push([...pose,...q,zoom]);
      if(frame.pose){
        const err=Math.hypot(...pose.map((x,j)=>x-frame.pose[j]),floor-frame.floor);
        maxError=Math.max(maxError,err);
        assert.ok(err<.001,'camera path changed at frame '+i+' by '+err+' m');
      }else{
        const error=Math.hypot(feet[0]-frame.target[0],feet[1]-frame.target[1]);
        maxError=Math.max(maxError,error);
        assert.ok(error<.19,'capsule could not follow '+name+' route at '+i);
      }
      end={pose,floor};
      if(!sample)continue;
      const jpg=Buffer.from(image,'base64');
      if(preview)writeFileSync(out+'/'+name+'-'+i+'.jpg',jpg);
      else if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
      if(!preview&&i%(fps*3)===0)console.log(name,i,'of',frames.length);
    }
  }finally{if(ff)ff.stdin.end()}
  if(finished)assert.equal((await finished)[0],0,'encoder failed');
  assert.deepEqual(errors,[]);
  if(isTunnel)assert.equal(end.floor,-1.22);
  else assert.ok(end.floor>(name==='walk'?4.4:name==='ceiling'?2.7:.76));
  const {data,...audio}=await page.evaluate(async seconds=>{
    const {steps,poses}=window.take;
    const sound=await window.review.offlineAudio(poses,steps,seconds);
    return {...sound,steps:steps.length,waterSteps:steps.filter(e=>e.water>.08).length};
  },frames.length/fps);
  await page.close();
  assert.ok(audio.waterSteps>0&&audio.drops>0&&audio.rms>.006&&audio.peak<.979&&audio.stereo>.002);
  const raw=Buffer.from(data,'base64');
  assert.equal(raw.length,Math.round(audio.rate*frames.length/fps)*4);
  writeFileSync(work+'-audio.pcm',raw);
  if(!preview){
    run('-i',work+'-silent.mp4','-f','s16le','-ar',String(audio.rate),'-ac','2','-i',work+'-audio.pcm',
      '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',work+'-sound.mp4');
    const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',work+'-sound.mp4'],{windowsHide:true})).streams;
    assert.ok(streams.some(s=>s.codec_type==='video'&&s.codec_name==='h264'&&+s.nb_frames===frames.length&&s.width===width&&s.height===height));
    assert.ok(streams.some(s=>s.codec_type==='audio'&&s.codec_name==='aac'&&s.channels===2&&Math.abs(+s.duration-frames.length/fps)<.04));
    renameSync(work+'-sound.mp4',out+'/'+name+'.mp4');
  }
  if(!preview&&(name==='lamps'||isTunnel))writeFileSync(work+'-camera.json',JSON.stringify(routeEvidence));
  const summary={source:name==='walk'?'../first-walk.json':'../../tools/'+name+'-route.mjs',
    hash,fps,width,height,samplesPerFrame:preview?1:4,frames:frames.length,seconds:frames.length/fps,
    [name==='walk'?'maxErrorMetres':'maxInertialLagMetres']:maxError,end,audio};
  writeFileSync(out+'/'+name+'.json',JSON.stringify(summary,null,2)+'\n');
  console.log(name,summary);
}
try{
  const only=previous?'--lamp':process.argv.find(a=>['--original','--wall','--roof','--lamp','--tunnel'].includes(a));
  if(only==='--tunnel')await record('tunnel',tunnelWalk());
  if(!only||only==='--original')await record('walk',reference);
  if(!only||only==='--wall')await record('breach',inspection());
  if(!only||only==='--roof')await record('ceiling',overhead());
  if(!only||only==='--lamp')await record('lamps',lamps());
}finally{await browser.close()}
