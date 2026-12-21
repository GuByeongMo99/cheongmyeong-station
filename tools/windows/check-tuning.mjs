// Integration checks for invalidation, stationary water, reflected geometry,
// resolution changes, spot shadows and the camera walking off the water.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [file='index.html',label='final']=process.argv.slice(2);
const dir='.work/opt';mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--mute-audio']});
const issues=[];
try{
 const p=await b.newPage({viewport:{width:1600,height:900},offline:true});
 p.on('pageerror',e=>issues.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
 await p.goto(pathToFileURL(file).href+'#review');
 await p.waitForFunction(()=>window.review&&document.body.dataset.ready==='yes',null,{timeout:90000});
 const sample=await p.evaluate(()=>{
   const {jump,draw,light,view,walker:w,setQuality,setLayers}=window.review;
   const {uniforms:u,renderer:r,mirror:m,torch:l}=view,gl=r.getContext();
   const ok=(valid,msg)=>{if(!valid)throw Error(msg)};
   const capture=()=>{
     const image=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
     gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,image);
     ok(!gl.getError()&&!gl.isContextLost(),'lost graphics context');
     return image;
   };
   const delta=(a,b)=>{
     ok(a.length===b.length,'wrong size');
     let large=0,max=0;
     for(let i=0;i<a.length;i+=4){
       const gap=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
       if(gap>10)large++;
       max=Math.max(gap,max);
     }
     return {large,max};
   };
   const counts=()=>({decks:m.stats().decks,faces:m.stats().faces,shadows:l.stats().passes});
   const run=(key,fn)=>{
     const before=counts();fn();const after=counts();
     for(const k of Object.keys(after))after[k]-=before[k];
     metrics[key]=after;return after;
   };
   const metrics={};
   jump(13);light(true);draw(0);
   const A=capture();
   const idle=run('fixed',()=>{for(let j=0;j<44;j++)draw((j+1)/60)});
   ok(idle.decks===0&&idle.shadows===0&&idle.faces===0,'fixed view was re-rendered');
   const water=delta(A,capture());
   ok(water.large>100,'water froze');
   const rotate=run('rotate',()=>{w.turn(.008,0);draw(.8)});
   ok(rotate.decks===1&&rotate.shadows===1,'small camera rotation was not reflected');
   const move=run('move',()=>{w.z+=.025;draw(.8)});
   ok(move.decks===1&&move.shadows===1,'small translation was not reflected');
   const B=capture();
   const force=run('fresh',()=>{light(false);light(true);draw(.8)});
   ok(force.shadows===1&&force.decks>=2,'lamp toggle did not refresh water');
   const restored=delta(B,capture());
   ok(restored.max<4,'lighting drift on reloading shadow');
   const focal=run('zoom',()=>{view.camera.zoom=1.5;view.camera.updateProjectionMatrix();draw(.8)});
   ok(focal.decks===1&&focal.shadows===0,'lens changed without reprojecting water');
   view.camera.zoom=1;view.camera.updateProjectionMatrix();draw(.8);
   const layers=run('lights',()=>{setLayers(3,false);draw(.8);setLayers(7,false);draw(.8)});
   ok(layers.faces===36&&layers.decks>=2,'changed light state did not invalidate reflections');
   const dry=run('dry',()=>{u.wet.value=false;draw(.9)});
   ok(dry.decks===0&&dry.shadows===1,'dry mode');
   u.wet.value=true;draw(.9);
   const debris=run('debris',()=>{u.showLitter.value=false;draw(.9)});
   ok(debris.decks===1&&debris.shadows===1,'debris visibility not reflected');
   u.showLitter.value=true;draw(.9);
   jump(9);draw(1);
   const prior=m.stats().outside;
   const dryWall=run('ceiling',()=>{for(let i=0;i<7;i++){w.turn(.01,0);draw(1)}});
   ok(!dryWall.decks&&m.stats().outside-prior===7&&dryWall.shadows===7,'ceiling mirror culling');
   jump(13);draw(2);
   const C=capture();
   const sizing=run('resize',()=>{setQuality('eco');draw(2);setQuality('native');draw(2);setQuality('auto');draw(2)});
   ok(sizing.shadows===3&&sizing.decks>=3,'quality switch left stale targets');
   const cycle=delta(C,capture());
   ok(cycle.max<5,'quality change failed to restore image');
   const changes=run('alternate',()=>{for(let i=0;i<12;i++){jump(i%2?13:0);draw(2)}});
   ok(changes.decks>=12&&changes.shadows>=12,'travel retained stale lighting');
   const trip=delta(C,capture());
   ok(trip.max<5,'lighting across station transition');
   return {metrics,water,restored,cycle,trip,cache:m.stats(),torch:l.stats(),
    memory:r.info.memory,programs:r.info.programs.length};
 });
 assert.deepEqual(issues,[]);
 const info={html:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:b.version(),sample,issues};
 writeFileSync(dir+'/'+label+'-tuning.json',JSON.stringify(info,null,2)+'\n');
 console.log(JSON.stringify(info));
}finally{await b.close()}
