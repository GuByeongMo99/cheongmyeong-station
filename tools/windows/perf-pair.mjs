// GPU-side comparison of two real offline players with matched cameras.
// Each pair runs in alternating order in one Chromium session. The query
// encloses the entire 3D frame, including shadow, mipmaps, MSAA and post.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const [label='comparison',before='.work/opt/base/index.html',after='index.html',variant='quick',gpu='rtx']=process.argv.slice(2);
assert.ok(/^[\w-]+$/.test(label));
const low=gpu==='amd',stills=variant==='stills'||variant==='4k-stills',photo=variant==='photo'||variant==='steady'||stills,long=variant==='full',quick=variant==='quick';
const flood=variant==='4k-flood',walk=variant==='4k-walk';
const high=variant==='4k'||variant==='4k-stills'||flood||walk;
const width=high?3840:low?1280:1920,height=Math.round(width*9/16);
const quality=high?'native':low?'eco':'auto';
const dir='.work/opt/'+label;
mkdirSync(dir,{recursive:true});
const samples=walk?8:low?5:long?24:14,pairs=photo?0:quick?4:8;
const getHash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const results={hashes:[before,after].map(getHash),width,height,quality,samples,pairs,sites:[],issues:[]};
const write=()=>writeFileSync(dir+'/comparison.json',JSON.stringify(results,null,2)+'\n');
const args=['--enable-gpu','--mute-audio'];
if(low)args.push('--force_low_power_gpu');
const b=await chromium.launch({channel:'chrome',headless:true,args});
const api=await build({entryPoints:['src/engine/course.mjs'],format:'iife',globalName:'cmRoute',bundle:true,minify:true,write:false});
results.browser=b.version();
const median=arr=>{const t=[...arr].sort((a,b)=>a-b);return (t[Math.floor((t.length-1)/2)]+t[Math.floor(t.length/2)])/2};
const round=n=>Math.round(10000*n)/10000;
const sites=[
 ['platform',0,false],['wet',7,true],['stairs',4,false],['breach',6,true],
 ['track',-23,false],['switch',12,true],['flood',13,false],['lit-water',13,true],
 ['train',14,true],['nose',-38.5,true],['door',-41.25,true],['turn',-43,true],
 ['still-water',13,true,true],['still-platform',0,false,true]
];
const subset=low?['platform','wet','flood','lit-water','nose','door','still-water']:quick?
 ['platform','wet','stairs','switch','flood','lit-water','train','nose','door','still-water']:
 variant==='4k'?['platform','wet','lit-water','train','door','still-water']:null;
const cases=walk?Array.from({length:14},(_,i)=>['walk-second-'+(30+i),-30-i,i>=6]):flood?Array.from({length:6},(_,i)=>['flood-'+(30.5+i),-30.5-i,false]):photo?[
 ...Array.from({length:15},(_,i)=>['view-'+i,i,false]),
 ...Array.from({length:15},(_,i)=>['torch-'+i,i,true]),
 ...[3.6,6.7,10.8,12.32,19,24.6,31.5,34.15,35.98,37.25,38.5,39.9,41.25,42.1,43.1,44.2,50,56].map(t=>['walk-'+t,-t,t>=36&&t<44])
].filter(row=>!stills||['view-0','torch-6','view-9','torch-7','torch-13','walk-41.25','torch-14'].includes(row[0])):sites.filter(row=>!subset||subset.includes(row[0]));

async function init(file,id){
 const p=await b.newPage({viewport:{width,height},offline:true});
 p.on('pageerror',e=>results.issues.push('page '+id+' '+String(e)));
 p.on('console',m=>{if(m.type()==='error')results.issues.push(m.text().slice(0,500))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))results.issues.push(r.url())});
 const start=performance.now();
 await p.goto(pathToFileURL(file).href+'#review',{timeout:90000});
 await p.waitForFunction(()=>window.review&&document.body.dataset.ready==='yes',null,{timeout:90000});
 await p.addScriptTag({content:api.outputFiles[0].text});
 const device=await p.evaluate(({quality,samples,steady,walk})=>{
   const {view,walker:w,draw,jump,light,setQuality,restore}=window.review,gl=view.renderer.getContext();
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
   const end=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   const next=()=>new Promise(a=>requestAnimationFrame(a));
   if(quality!=='auto')setQuality(quality);
   let yaw=0,time=0,still=false,tick=0,lag=0;
   function step(show){
     const t=++tick/64;
     view.torch.intensity=(t>36&&t<=44)?48:0;
     view.drops.advance(t);
     lag=Math.max(lag,cmRoute.drive(w,t,1/64,window.review.stepsAt(t)));
     if(lag>.39)throw Error('route deviation');
     if(show)draw(t);
   }
   function position(){
     return [w.x,w.eyeY,w.z,w.yaw,w.pitch];
   }
   function frame(j){
     // An offset avoids repeating an identical angle at either extreme.
     w.yaw=yaw+(still?0:.065*Math.sin(2*Math.PI*(j+.234)/samples));
     draw(time+j/90);
   }
   window.placeCase=async([name,index,on,fixed])=>{
     if(walk){
       // Advance the real walking controller, contacts and ripples at a
       // fixed step. Change players every eight consecutive rendered frames.
       if(!tick){
         restore();jump(0);light(false);
         while(tick<30*64)step(tick>=30*64-24);
         end();await next();
       }
       if(tick!==-index*64)throw Error('route time mismatch');
       return {p:position(),glError:gl.getError(),hidden:document.hidden,lit:view.torch.intensity};
     }
     restore();jump(Math.max(0,index));
     if(index<0){
       for(let i=1;i<=Math.round(-index*60);i++){
         const t=i/60;
         const e=cmRoute.drive(w,t,1/60,()=>{});
         if(e>.36)throw Error('course changed');
       }
     }
     light(on);time=index<0?-index:2.773;yaw=w.yaw;still=!!fixed;
     draw(time);
     // Start measurements only once the shaders and both active probes are ready.
     for(let i=0;i<6;i++)frame(i);
     end();await next();frame(samples-1);end();
     const glError=gl.getError();
     return {p:[w.x,w.eyeY,w.z,w.yaw,w.pitch],glError,hidden:document.hidden,lit:view.torch.intensity};
   };
   window.runBatch=async()=>{
     const q=ext&&gl.createQuery();
     const m=view.mirror.stats(),l=view.torch.stats?.();
     if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
     const start=performance.now();
     for(let j=0;j<samples;j++)walk?step(true):frame(j);
     if(q)gl.endQuery(ext.TIME_ELAPSED_EXT);
     end();
     const wall=(performance.now()-start)/samples;
     let gpu=null;
     if(q){
       for(let j=0;j<80;j++){
         await next();
         if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
           if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6/samples;
           break;
         }
       }
       gl.deleteQuery(q);
     }
     if(gl.isContextLost()||gl.getError()||document.hidden)throw Error('invalid batch');
     return {wall,gpu,...(walk?{tick,pose:position(),lag}:{}),decks:view.mirror.stats().decks-m.decks,shadows:l?view.torch.stats().passes-l.passes:null};
   };
   window.comparePhoto=async()=>{
     w.yaw=yaw;draw(time);
     const pose=()=>view.uniforms.mirrorMap.value?view.uniforms.mirrorVP.value.toArray():null;
     const initialMirror=pose();
     // In economy mode both versions reproject the previous mirror at most
     // once. Compare again at the same pose and simulation time after that.
     if(steady)draw(time);
     const settledMirror=pose();
     const source=gl.canvas;
     const dest=document.createElement('canvas');dest.width=source.width;dest.height=source.height;
     const c=dest.getContext('2d',{willReadFrequently:true});
     c.drawImage(source,0,0);
     const im=c.getImageData(0,0,dest.width,dest.height);
     // Use lossless pixels for all measurements. JPEGs are for preview only.
     const packed=await new Response(new Blob([im.data]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
     const reader=new FileReader(),raw=await new Promise(a=>{reader.onload=()=>a(reader.result);reader.readAsDataURL(packed)});
     return {initialMirror,settledMirror,raw:raw.split(',')[1],jpg:dest.toDataURL('image/jpeg',.955).split(',')[1],err:gl.getError()};
   };
   return {gpu:gl.getParameter(info.UNMASKED_RENDERER_WEBGL),query:!!ext,size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
 },{quality,samples,steady:variant==='steady',walk});
 device.startMs=Math.round(performance.now()-start);
 assert.ok(device.gpu.includes(low?'AMD Radeon':'RTX 5080'),device.gpu);
 console.log('ready',id,device.gpu,device.size,device.startMs);
 return {p,device};
}
const start=Date.now();
try{
 const a=await init(before,0),c=await init(after,1);
 const pages=[a.p,c.p];results.devices=[a.device,c.device];
 assert.deepEqual(a.device.size,c.device.size);assert.equal(a.device.gpu,c.device.gpu);
 for(const test of cases){
   const [name,index,lamp,still=false]=test;
   const conf=[];
   for(const p of pages)conf.push(await p.evaluate(row=>window.placeCase(row),test));
   assert.deepEqual(conf[0],conf[1]);assert.equal(conf[0].glError,0);assert.equal(conf[0].hidden,false);
   const entry={name,index,lamp,still,pose:conf[0].p,runs:[]};
   if(photo){
     const {compare}=await import('./pixel-stats.mjs');
     const frames=[];
     for(let j=0;j<2;j++){
       const {raw,jpg,err,initialMirror,settledMirror}=await pages[j].evaluate(()=>window.comparePhoto());
       if(variant==='steady'){
         (entry.mirrors??=[]).push({initialMirror,settledMirror});
       }
       assert.equal(err,0);
       const path=dir+'/'+name+'-'+(j?'new':'old');
       frames.push(Buffer.from(raw,'base64'));
       writeFileSync(path+'.jpg',Buffer.from(jpg,'base64'));
       if(process.env.CM_KEEP_PIXELS)writeFileSync(path+'.rgba.gz',frames[j]);
     }
     if(entry.mirrors){
       const [a,c]=entry.mirrors;
       entry.firstAligned=JSON.stringify(a.initialMirror)===JSON.stringify(c.initialMirror);
       entry.steadyAligned=JSON.stringify(a.settledMirror)===JSON.stringify(c.settledMirror);
       entry.culled=c.settledMirror===null;
     }
     entry.stats=compare(frames[0],frames[1],...a.device.size);
     console.log(name,entry.stats.mean,entry.stats.max,entry.stats.ssim,entry.stats.over8);
   }else{
     for(let j=0;j<pairs;j++){
       const row=[];
       for(const k of j%2?[1,0]:[0,1])row[k]=await pages[k].evaluate(()=>window.runBatch());
       if(walk){
         assert.deepEqual(row[0].pose,row[1].pose);
         assert.equal(row[0].tick,row[1].tick);
         assert.equal(row[0].tick,-index*64+samples*(j+1));
       }
       entry.runs.push(row);
     }
     entry.valid=entry.runs.filter(pair=>pair.every(t=>t.gpu!==null&&t.gpu>0)).length;
     for(const field of ['gpu','wall']){
       const valid=entry.runs.filter(pair=>pair.every(t=>t[field]>0));
       if(!valid.length)continue;
       const deltas=valid.map(pair=>100*(1-pair[1][field]/pair[0][field]));
       entry[field]={old:round(median(valid.map(r=>r[0][field]))),now:round(median(valid.map(r=>r[1][field]))),
         saved:round(median(deltas)),faster:deltas.filter(x=>x>0).length};
     }
     const r=entry.gpu||entry.wall;
     console.log(name,r.old,r.now,r.saved+'%',r.faster+'/'+pairs,'decks',entry.runs[0][1].decks,'torch',entry.runs[0][1].shadows);
   }
   results.sites.push(entry);write();
 }
 assert.deepEqual(results.issues,[]);
 results.seconds=(Date.now()-start)/1000;
 results.finished=true;
 write();
}finally{await b.close()}
