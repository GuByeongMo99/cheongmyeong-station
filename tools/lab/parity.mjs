// Compare raw RGBA8 output of the instrumented B stream with the unchanged
// release, rendered in a second clean browser. No JPEG or canvas conversions.
import {open} from '../craft/probe.mjs';
import {harness} from './harness.mjs';
import {mkdirSync} from 'node:fs';
if(!process.env.CM_LAB_FILE){
  mkdirSync('.work/lab',{recursive:true});
  process.env.CM_LAB_FILE='.work/lab/audit.html';
  harness('review/lab/bench.html',process.env.CM_LAB_FILE);
}
const {launch,digest,save,read,file}=await import('./driver.mjs');
import {scenes,displays} from './design.mjs';
import {pathFor} from './motion.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {difference} from './protocol.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const buffers=new Map();
const [tag='proof',adapter='fast',display='high']=process.argv.slice(2);
const {width,height,mode}=displays[display],low=adapter==='low';
const {cameras,core,sha}=read('.work/lab/engine.json');
assert.equal(digest('index.html'),sha);
const indices=[0,1,6,11],order=Object.keys(scenes);
const packed={game:sha,html:digest(file),core,display,adapter,indices,tested:new Date().toISOString(),rows:{}};
const prod=await open('index.html',width,height,mode,low?['--force_low_power_gpu']:[]);
try{
 assert.equal(prod.info.w,width);assert.equal(prod.info.h,height);
 packed.gpu=prod.info.renderer;
 await prod.page.evaluate(()=>{
   const {a}=testView;a.valley.boat.berth();a.drops.reset();
 });
 // Bake both probe rooms with identical gate, story and light state.
 for(const scene of ['platform','hold']){
   const p=pathFor(scene,cameras);
   await prod.page.evaluate(data=>{testView.pose(data);testView.draw();testView.draw()},p(-4));
 }
 for(const scene of order){
   const p=pathFor(scene,cameras);
   const data=Array.from({length:indices.at(-1)+5},(_,i)=>p(i-4));
   const encoded=await prod.page.evaluate(async({data,indices,width,height,mode})=>{
     const {a,gl}=testView,shas=[];
     a.resize(width,height,mode);a.valley.boat.berth();a.drops.reset();
     for(const set of [a.props.gear,a.valley.boat.dockside,a.valley.boat.aboard])for(const e of set.list)e.levels.fill(-1);
     for(let j=0;j<data.length;j++){
       testView.pose(data[j]);testView.draw();
       if(!indices.includes(j-4))continue;
       const x=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,x);
       if(gl.getError()||gl.isContextLost())throw Error('Release WebGL error');
       shas.push(x.toBase64());
     }
     return Promise.all(shas);
   },{data,indices,width,height,mode});
   const bytes=encoded.map(s=>Buffer.from(s,'base64'));
   buffers.set(scene,bytes);packed.rows[scene]={expected:bytes.map(hash)};
 }
 assert.deepEqual(prod.errors,[]);
}finally{await prod.browser.close()}
const lab=await launch(low);
try{
 assert.equal(lab.info.gpu,packed.gpu);assert.equal(lab.info.core,core);
 packed.version=lab.version;packed.protocol=lab.info.protocol;
 await lab.page.evaluate(d=>cmBench.resize(d),display);
 for(const scene of order){
   // Make stale switches visible by exercising A just before B.
   const encoded=await lab.page.evaluate(async({scene,indices})=>{
     const b=cmBench,id='route/'+scene;
     b.prime(id,12);
     const shas=[];
     b.shots(id,'B',indices,bytes=>shas.push(bytes.toBase64()));
     return Promise.all(shas);
   },{scene,indices});
   const bytes=encoded.map(s=>Buffer.from(s,'base64')),actual=bytes.map(hash);
   const e=packed.rows[scene],ref=buffers.get(scene);
   e.errors=bytes.map((x,i)=>difference(ref[i],x));buffers.delete(scene);
   e.actual=actual;e.same=actual.filter((x,i)=>x===e.expected[i]).length;
   console.log(scene,e.same+'/'+indices.length,'peak',Math.max(...e.errors.map(x=>x.peak)),'mae',Math.max(...e.errors.map(x=>x.mae)).toFixed(7));
 }
 lab.check();save('.work/lab/'+tag+'-'+adapter+'-'+display+'.json',packed);
 const frames=Object.values(packed.rows).flatMap(r=>r.errors);
 assert.equal(frames.length,indices.length*order.length);
 console.log('Exact RGBA matches',Object.values(packed.rows).reduce((n,r)=>n+r.same,0),'of',frames.length);
 // Allow one display code of rounding in the final framebuffer. Never
 // suppress, blur, realign or discard divergent pixels before this check.
 assert.ok(frames.every(d=>d.peak<=1&&d.mae<.01&&d.pixels===width*height));
 console.log('Within one display step',frames.length);
}finally{await lab.browser.close()}
