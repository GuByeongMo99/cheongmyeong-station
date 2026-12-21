// Local micro-test for comparing render work at controlled poses. This is
// wall time via a forced fence on each batch, not a presented FPS estimate.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {STOPS} from '../src/scene/plan.mjs';
import {SURFACE_VIEWS as views} from '../src/scene/quay-plan.mjs';
import {xyz} from '../src/scene/bore-plan.mjs';
const [file='index.html',out='.work/relay/headroom.json',pixels='1920',rounds='4']=process.argv.slice(2);
const width=+pixels,height=Math.round(width*9/16),low=process.argv.includes('--integrated');
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist',...(low?['--force_low_power_gpu']:[])]});
const second=process.argv.find(a=>a.startsWith('--pair='))?.slice(7);
const sources=second?[file,second]:[file],pages=[];
try{
 const init=async path=>{
   const page=await browser.newPage({viewport:{width,height},offline:true});
   page.on('pageerror',e=>console.error(e));page.on('console',e=>{if(e.type()==='error')console.error(e.text())});
   await page.goto(pathToFileURL(resolve(path)).href+'#review',{timeout:85000});
   await page.waitForFunction(()=>window.review,null,{timeout:90000});
   const tests=[
     ['platform',STOPS[0]],['platformLight',STOPS[0],1],['platformDry',STOPS[0],0,0],
     ['puddle',STOPS[7],1],['stairs',STOPS[4]],['stairsLamp',STOPS[9],1],['roof',STOPS[2]],['brokenWall',STOPS[6]],
     ['dark',STOPS[11],1],['tunnelMirror',STOPS[13],1],['tunnelDry',STOPS[13],1,0],['train',STOPS[14],1],
     ['towardGate',{p:xyz(58,.573,.41),look:xyz(50,.221,.48)},1,1,1],
     ['outpost',views[2],1,1,1],['above',views[0]],['river',views[1]],['riverDry',views[1],0,0],
     ['bridge',{p:views[1].p,look:[-171,22.43,14.6]},0,1,1,4],
     ['ferry',{p:views[1].p,look:[-112,8,-53]},0,1,1,4],
     ['reply',views[1],0,1,1,1,12.7],
     ['wake',{sail:[69,6,.452,1,1]}],['lookBack',{sail:[138,4,3.04,2,0]}],
     ['sunset',{sail:[183,-27,1.27,3,1]}],['evening',{sail:[269,80,.278,5,0]}]
   ];
   if(process.argv.includes('--craft')||process.argv.includes('--docks')){
     const {poses}=await import('./craft/views.mjs');
     if(process.argv.includes('--docks'))tests.splice(0);
     const extra=['whiteout','strip','puddle','panel','handrail','daytime','parked','market','helm','underway',
       'ferryClose','pierApproach','desk','ladder','chain','pontoons','pierSun','pierBench','shopWide','blocks','estate'];
     for(const key of (process.argv.includes('--docks')?extra.slice(7):extra)){
       const pose=poses[key];
       tests.push(['craft-'+key,{craft:pose},Number(!!pose.beam),1,Number(pose.story>=5),pose.zoom??1]);
     }
   }
   const take=process.argv.find(k=>k.startsWith('--only='))?.slice(7).split(',');
   if(take){
     const selected=take.map(k=>tests.find(x=>x[0]===k));
     if(selected.some(x=>!x))throw Error('Invalid cost probe: '+take.join(', '));
     tests.splice(0,tests.length,...selected);
   }
   const size=await page.evaluate(({tests,low})=>{
     const {walker:w,view:v,draw}=review,{camera:c,renderer:r,uniforms:u}=v;
     review.manualFrames?.();
     review.setQuality(low?'eco':'native');
     const gl=r.getContext(),byte=new Uint8Array(4),sync=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,byte);
     const log={},n=low?6:13;let seconds=7;
     const cycle=([name,p,torch=0,wet=1,grid=0,z=1,response=-1])=>{
       const record=log[name]??={batches:[]};
       const ship=v.valley?.boat;
       if(!p.sail&&!p.craft)w.place(p);
       c.zoom=z;c.updateProjectionMatrix();
       u.reflections.value=!!wet;
       if(v.valley){
         u.gridPower.value=grid;u.answerAge.value=response;
         if(!p.sail)ship.berth();
         u.storyStep.value=p.craft?.story??0;u.gateTravel.value=Number((p.craft?.story??0)>=6);
       }
       v.torch.intensity=torch?48:0;
       r.info.autoReset=false;
       function render(t,i){
         if(p.craft){
           const a=p.craft;
           if(a.boat){
             u.dusk.value=1;u.homeSignal.value=6;u.answerAge.value=60;
             ship.frame(a.boat,c,a.angle??{yaw:0,pitch:0,chase:false},t,.7);
           }
           if(a.p){
             c.position.set(...a.p);c.rotation.order='YXZ';c.lookAt(...a.look);
             c.rotation.y+=.00873*Math.sin(i*4.85/n);
             c.position.x+=.014*Math.sin(i*2.19/n);
             c.position.z-=.018*Math.cos(i*2.19/n);
           }
           c.updateMatrixWorld();v.drops.advance(t);
           return v.draw();
         }
         if(!p.sail)return draw(t,false);
         const [d,s,yaw,leg,chase]=p.sail,speed=leg===5?0:5.2;
         u.dusk.value=1;u.homeSignal.value=speed?-1:19;
         u.answerAge.value=57;
         v.drops.advance(t);
         ship.frame({d:d+i*speed*.011*Math.cos(yaw),s:s+i*speed*.011*Math.sin(yaw),
           yaw,leg,turn:.05,surge:0,helm:.1,speed,rpm:.6,throttle:.8},
           c,{yaw:.012*Math.sin(i*.23),chase,pitch:leg===5?.188:0},t);
         v.draw();
       }
       render(seconds,0);sync();
       const angle=w.yaw,t=performance.now();
       for(let i=0;i<n;i++){
         if(!p.sail&&!p.craft){
           w.yaw=angle+.00873*Math.sin(i*4.85/n);
           w.x=p.p[0]+.014*Math.sin(i*2.19/n);
           w.z=p.p[2]-.018*Math.cos(i*2.19/n);
         }
         r.info.reset();render(seconds+=.011,i+1);
       }
       sync();record.batches.push((performance.now()-t)/n);
       record.triangles=r.info.render.triangles;record.draws=r.info.render.calls;
       if(gl.getError())throw Error(name);
     };
     if(!v.valley)tests.splice(12);
     window.photoBatch=i=>cycle(tests[i]);
     window.takeMeasurements=()=>{
       const ext=gl.getExtension('WEBGL_debug_renderer_info');
       return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,n,log};
     };
     return tests.length;
   },{tests,low});
   return {page,path,size};
 };
 // Both games live in one browser and use the same GPU process. Run
 // adjacent pairs, waiting on the same readback before stopping the timer.
 // Alternate which game goes first and reverse the route on each round.
 for(const path of sources)pages.push(await init(path));
 const count=pages[0].size;
 if(!pages.every(item=>item.size===count))throw Error('Different number of lenses');
 for(let turn=0;turn<=+rounds;turn++){
   const order=Array.from({length:count},(_,j)=>turn%2?count-1-j:j);
   for(const index of order)for(const {page} of ((index+turn)%2?[...pages].reverse():pages)){
     await page.evaluate(i=>window.photoBatch(i),index);
   }
 }
 for(const [id,{page,path}] of pages.entries()){
   const result=await page.evaluate(()=>window.takeMeasurements());
   const dest=second?out+'-'+(id?'after':'before')+'.json':out;
   if(second)result.interleaved=true;
   result.sha256=createHash('sha256').update(readFileSync(path)).digest('hex');
   result.browser=browser.version();
   mkdirSync(dirname(dest),{recursive:true});
   for(const [name,samples] of Object.entries(result.log)){
     const a=samples.batches.slice(1).sort((a,b)=>a-b);
     samples.median=(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])*.5;
     console.log(name,samples.median.toFixed(2)+'ms',samples.triangles,samples.draws);
   }
   writeFileSync(dest,JSON.stringify(result,null,2)+'\n');
 }
}finally{await browser.close()}
