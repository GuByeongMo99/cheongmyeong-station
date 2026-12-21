// Native UHD brief encounter check. Use the same diagnostics as the main
// test, but let Chrome schedule the 4K frames including lamp shadows.
import {session,fileLink} from '../face/node.mjs';
import {distribution} from '../../src/engine/frame-stats.mjs';
import {facePoint} from '../../src/survivor/seat.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base='review/survivor/';
mkdirSync(base,{recursive:true});
await session(async page=>{
 await page.goto(fileLink('index.html')+'#review');
 await page.waitForSelector('body[data-ready=yes]',{timeout:90000});
 const init=await page.evaluate(facePoint=>{
  const r=review,w=r.walker,v=r.view;
  r.manualFrames();r.setQuality('native');r.relay.travel(true);
  w.place({p:[-4.256,1.63,-5.248],look:facePoint});r.draw(0,false);r.relay.interact();
  for(let i=1;i<=49;i++){r.relay.advanceFrame(1/30);r.draw(i/30,false)}
  const gl=v.renderer.getContext();
  return {form:r.relay.snapshot().form,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),cam:v.camera.position.toArray()};
 },facePoint)
 assert.deepEqual(init.buffer,[3840,2160]);assert.equal(init.form,'dialogue');
 await page.waitForTimeout(600);
 await page.screenshot({path:base+'meeting-4k.jpg',quality:96});
 const summary={html:createHash('sha256').update(readFileSync('index.html')).digest('hex'),...init,runs:[]};
 for(const lamp of [false,true,true,false]){
  const data=await page.evaluate(async lamp=>{
   const r=review,v=r.view,g=v.renderer.getContext();
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   r.light(lamp);
   const t0=v.uniforms.seconds.value,first=await next();
   let last=first,n=0,deltas=[];
   for(;deltas.length<214;n++){
    const now=await next();const d=now-last;last=now;
    if(n===45)document.querySelector('#answers button:not([hidden])').click();
    r.relay.advanceFrame(d/1000);r.draw(t0+(now-first)/1000,false);
    if(n>=72&&d>0)deltas.push(+d.toFixed(3))
   }
   if(g.getError()||g.isContextLost()||document.hidden||r.relay.snapshot().form!=='dialogue')throw Error('invalid run');
   return {lamp,actor:v.survivor.stats(),deltas}
  },lamp)
  console.log(lamp,distribution(data.deltas))
  summary.runs.push(data);
 }
 summary.off=distribution(summary.runs.filter(v=>!v.lamp).flatMap(r=>r.deltas));
 summary.on=distribution(summary.runs.filter(v=>v.lamp).flatMap(r=>r.deltas));
 writeFileSync(base+'uhd.json',JSON.stringify(summary,null,2)+'\n')
},{width:3840,height:2160})
