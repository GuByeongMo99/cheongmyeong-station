import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {poses,list} from './views.mjs';
import {digest} from './io.mjs';

export async function open(file,width,height,quality='native',args=[],init){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
   args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling',...args]});
 try{
  const page=await browser.newPage({viewport:{width,height},offline:true});
  const errors=[];
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,1073));console.warn(m.text().slice(0,520))}});
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e)});
  page.on('request',e=>{if(!/^(file|blob|data):/.test(e.url()))errors.push('Network access')});
  if(init)await page.addInitScript(init);
  await page.goto(pathToFileURL(resolve(file)).href+'#review');
  await page.waitForFunction(()=>window.review,null,{timeout:100000});
  const info=await page.evaluate(q=>{
    review.manualFrames();review.setQuality(q);
    const a=review.view,{renderer:r,camera:c,uniforms:u,torch,drops,valley,draw}=a;
    const gl=r.getContext(),w=r.domElement.width,h=r.domElement.height;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    window.testView={
     a,r,c,u,torch,drops,valley,draw,gl,canvas,ctx,w,h,
     pose(data){
      const {p,look,zoom=1,story=0,beam=0,boat,angle,t=8.121,clay=false,reflection=true,wet=true,power,gate}=data;
      u.storyStep.value=story;u.gridPower.value=power??Number(story>=5);u.gateTravel.value=gate??Number(story>=6);
      u.answerAge.value=boat?60:-1;u.homeSignal.value=boat?6:-1;u.clayView.value=clay;
      u.reflections.value=reflection;u.wet.value=wet;
      u.tunedNumber.value=1015;u.showLitter.value=true;
      if(!boat&&u.dusk.value)valley.boat.berth();
      u.dusk.value=boat?1:0;
      drops.advance(t);torch.intensity=beam===true?38:beam||0;c.zoom=zoom;c.updateProjectionMatrix();
      if(boat)valley.boat.frame(boat,c,angle??{yaw:0,pitch:0,chase:false},t,data.motion??.7);
      if(p){c.position.set(...p);c.rotation.order='YXZ';c.lookAt(...look)}
      c.updateMatrixWorld();
     },
     shot(data){
      this.pose(data);draw();draw();
      ctx.drawImage(r.domElement,0,0);
      const out=canvas.toDataURL(data.png?'image/png':'image/jpeg',.972).split(',')[1];
      return {out,snapshot:{gl:gl.getError(),lost:gl.isContextLost(),w,h,eye:c.position.toArray(),q:c.quaternion.toArray(),zoom:c.zoom,deck:a.mirror.stats(),river:valley.stats()}};
     }
    };
    return {renderer:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),w,h,msaa:r.capabilities.maxSamples};
  },quality);
  console.log('Ready',info);
  return {page,browser,errors,info};
 }catch(e){await browser.close();throw e}
}
export async function shoot(file,dir,selection='issues',w=1280,h=720,quality='native'){
 const html=digest(file);
 const {browser,page,info,errors}=await open(file,w,h,quality);
 try{
  mkdirSync(dir,{recursive:true});
  const record={info,quality,html,views:{}};
  const items=typeof selection==='object'?selection:selection.endsWith('.json')?JSON.parse(readFileSync(selection,'utf8')):Object.fromEntries(list(selection).map(id=>[id,poses[id]]));
  for(const [key,pose] of Object.entries(items)){
   if(!pose)throw Error('invalid shot '+key);
   const {out,snapshot}=await page.evaluate(p=>testView.shot(p),pose);
   if(errors.length||snapshot.gl||snapshot.lost)throw Error('Invalid '+key+' '+errors.join(' '));
   writeFileSync(join(dir,key+(pose.png?'.png':'.jpg')),Buffer.from(out,'base64'));
   record.views[key]={pose,snapshot};process.stdout.write(key+' ');
  }
  if(html!==digest(file))throw Error('player changed during capture');
  console.log('OK');
  writeFileSync(join(dir,'cameras.json'),JSON.stringify(record,null,2));
 }finally{await browser.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [file='index.html',dir='.work/craft/quick',ids='issues',width='1280',height='',quality='native']=process.argv.slice(2);
 await shoot(file,dir,ids,+width,+height||Math.round(width*9/16),quality);
}
