// Internal diagnostic. Skip one class of draw calls at a time and fence
// each batch to isolate expensive stages on the integrated GPU. Omissions
// change occlusion; these timings must never be published as game FPS.
import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {STOPS} from '../../src/scene/plan.mjs';
import {SURFACE_VIEWS} from '../../src/scene/quay-plan.mjs';
import {writeFileSync} from 'node:fs';
const [file='.work/finish.html',target='.work/craft/bottlenecks.json',keys='platform,whiteout,train,above,outpost,blocks,pontoons',skip='full,gear,batch,scatter,station,post,mirror,background,depth,none',n='3']=process.argv.slice(2);
const modes=skip.split(',');
const {page,browser,errors,info}=await open(file,1280,720,'eco',['--force_low_power_gpu']);
const cameras={...poses,platform:STOPS[0],train:{...STOPS[14],beam:48},dark:{...STOPS[11],beam:48},outpost:{...SURFACE_VIEWS[2],power:1,beam:48},above:SURFACE_VIEWS[0],river:SURFACE_VIEWS[1]};
const log={info,modes,rows:{}};
try{
 await page.evaluate(()=>{
   const {a,gl,r,u,c,draw}=testView;
   const render=r.renderBufferDirect;
   const byte=new Uint8Array(4);
   const sync=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,byte);
   let omit;
   r.renderBufferDirect=function(camera,scene,g,m,object,group){
     const gear=!!g.attributes.alloy,post=camera.isOrthographicCamera;
     if(omit==='none'||omit==='gear'&&gear||omit==='batch'&&object.isBatchedMesh||
       omit==='scatter'&&g.attributes.itemType||omit==='station'&&g.attributes.surfaceID||
       omit==='post'&&post||omit==='background'&&scene===a.valley.background||
       omit==='mirror'&&u.passID.value!==0||omit==='depth'&&!m.colorWrite||
       omit==='light'&&u.passID.value===2||omit==='deck'&&u.passID.value===1||
       omit==='normal'&&gear&&!object.isBatchedMesh||omit==='main'&&camera===c||
       omit==='leaves'&&object.isInstancedMesh&&g.attributes.itemType&&object.name!=='BALLAST'||
       omit==='stones'&&object.isInstancedMesh&&object.name==='BALLAST'||
       omit===m.name||omit===object.name)return;
     return render.apply(r,arguments);
   };
   r.info.autoReset=false;
   window.drawCost=(p,N,name)=>{
     testView.pose(p);omit=name;
     draw();sync();
     const t=performance.now();
     for(let i=1;i<=N;i++){
       r.info.reset();
       c.position.x+=.00226;c.rotation.y+=.00062;
       c.updateMatrixWorld();a.drops.advance(8.247+i*.011);
       draw();
     }
     sync();
     return [(performance.now()-t)/N,r.info.render.triangles,r.info.render.calls,gl.getError()];
   };
 });
 for(const key of keys.split(',')){
   if(!cameras[key])throw Error('Invalid shot '+key);
   const row=log.rows[key]={};
   await page.evaluate(p=>drawCost(p,2,'full'),cameras[key]);
   for(const mode of modes){
     const q=await page.evaluate(([p,n,s])=>drawCost(p,n,s),[cameras[key],Number(n),mode]);
     if(q[3]||errors.length)throw Error(JSON.stringify([errors,q]));
     row[mode]=q;
   }
   console.log(key,Object.entries(row).map(([k,v])=>k+'='+v[0].toFixed(1)+'@'+Math.round(v[1]/1000)).join(' '));
   writeFileSync(target,JSON.stringify(log,null,2));
 }
}finally{await browser.close()}
