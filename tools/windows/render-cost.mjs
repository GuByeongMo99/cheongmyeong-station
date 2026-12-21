// Repeat identical camera sweeps with one feature changed per pass. This measures
// steady rendering cost including a final readback, never the monitor's FPS.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const adapter=process.argv[2]||'rtx';
assert.ok(['rtx','amd'].includes(adapter));
const amd=adapter==='amd',label='cost-'+adapter,folder='.work/win/data/';
const html=createHash('sha256').update(readFileSync('index.html')).digest('hex');
const {html:expected}=JSON.parse(readFileSync('.work/win/build.json','utf8'));
assert.equal(html,expected);
const entry=await build({entryPoints:['src/engine/course.mjs'],format:'iife',globalName:'cmRoute',minify:true,bundle:true,write:false});
const args=['--enable-gpu','--mute-audio'];
if(amd)args.push('--force_low_power_gpu');
const browser=await chromium.launch({channel:'chrome',args,headless:true});
const warnings=[];
try{
 const p=await browser.newPage({viewport:amd?{width:1280,height:720}:{width:1920,height:1080},offline:true});
 p.on('pageerror',e=>warnings.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')warnings.push(m.text())});
 p.on('request',r=>{if(/^https?:/.test(r.url()))warnings.push(r.url())});
 await p.goto(pathToFileURL('index.html').href+'#review',{timeout:90000});
 await p.waitForFunction(()=>window.review&&document.body.dataset.ready==='yes',null,{timeout:90000});
 await p.addScriptTag({content:entry.outputFiles[0].text});
 const data=await p.evaluate(async amd=>{
   const {jump,walker:w,draw,setQuality,view}=window.review,u=view.uniforms;
   const next=()=>new Promise(a=>requestAnimationFrame(a));
   const gl=view.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
   const gpu=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
   const pixel=new Uint8Array(4);
   const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   setQuality(amd?'eco':'auto');jump(0);
   const {drive,torchAt}=window.cmRoute;
   const samples=amd?10:32,poses=[];
   let tick=0;
   // The normal approach to the train and the view alongside it, both during the lit section.
   for(const sec of [38.5,41.25]){
     while(tick<Math.round(sec*60)){
       tick++;const err=drive(w,tick/60,1/60,()=>{});
       if(err>.34)throw Error('course tracking failed');
     }
     if(!torchAt(sec))throw Error('not a lit pose');
     const yaw=w.yaw,base={yaw,pitch:w.pitch,x:w.x,y:w.eyeY,z:w.z};
     const create=(v,j)=>{
       u.reflections.value=v!=='noReflection';
       u.showLitter.value=v!=='noDebris';
       view.torch.intensity=v==='unlit'?0:48;
       // Smooth small movement prevents reuse of an unchanged water reflection.
       w.yaw=yaw+Math.sin((j/samples)*Math.PI*2)*.044;
       draw(sec+j/120);
     };
     for(let k=0;k<32;k++)create('base',k);
     fence();await next();
     const variants=['base','unlit','noReflection','noDebris'];
     const order=[[0,1,3,2],[1,2,0,3],[2,3,1,0],[3,0,2,1]];
     const rounds=[];
     // A warm-up round plus two balanced sets of four. Each variant occurs
     // twice at each ordinal position. Keep the eight observations individually.
     for(let pass=-1;pass<8;pass++){
       const costs={},ids=order[pass===-1?0:pass<4?pass:7-pass];
       for(const id of ids){
         const key=variants[id];
         for(let j=0;j<3;j++)create(key,j);
         fence();
         const before=view.mirror.stats();
         const t=performance.now();
         for(let j=0;j<samples;j++)create(key,j);
         fence();
         const cost=(performance.now()-t)/samples;
         const after=view.mirror.stats();
         if(gl.getError()||gl.isContextLost()||document.hidden)throw Error('invalid WebGL capture');
         costs[key]={ms:Math.round(cost*1e4)/1e4,decks:after.decks-before.decks,faces:after.faces-before.faces};
         await next();
       }
       if(pass>=0)rounds.push(costs);
     }
     w.yaw=yaw;u.reflections.value=u.showLitter.value=true;view.torch.intensity=48;
     poses.push({sec,base,rounds});
   }
   return {gpu,render:[gl.drawingBufferWidth,gl.drawingBufferHeight],samples,poses};
 },amd);
 assert.deepEqual(warnings,[]);
 assert.ok(data.gpu.includes(amd?'AMD Radeon':'RTX 5080'));
 assert.deepEqual(data.render,amd?[960,540]:[1920,1080]);
 data.browser=browser.version();data.html=html;
 console.log(label,data.gpu,data.samples);
 const median=values=>{const v=[...values].sort((a,b)=>a-b);return(v[3]+v[4])/2};
 for(const pose of data.poses){
   const rounds=pose.rounds;
   assert.equal(rounds.length,8);
   const stats={};
   for(const key of Object.keys(rounds[0])){
     const m=rounds.map(x=>x[key].ms);
     assert.ok(m.every(n=>Number.isFinite(n)&&n>0));
     const delta=rounds.map(r=>100*(1-r[key].ms/r.base.ms));
     stats[key]={ms:+median(m).toFixed(2),savedPct:+median(delta).toFixed(1),lower:delta.filter(f=>f>0).length};
   }
   pose.stats=stats;console.log(pose.sec,stats);
 }
 writeFileSync(folder+label+'.json',JSON.stringify(data,null,2)+'\n');
}finally{await browser.close()}
