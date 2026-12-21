// Observe the release build before its first WebGL call. No #review, no
// changes to application state. Run in a separate process from benchmarks.
import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [file='index.html',dest='review/doyun']=process.argv.slice(2);
const proof={html:createHash('sha256').update(readFileSync(file)).digest('hex')};
function observe(){
  const gl=WebGL2RenderingContext.prototype;
  const shaders=new WeakSet(),human=new WeakSet(),active=new WeakMap(),targets=new WeakMap();
  const report=window.entryTrace={programs:0,warm:0,warmCanvas:0,titleDraws:0,titleActor:0,
    firstFrames:0,firstModes:[],unexpected:[],portrait:0,third:0};
  let hold=true;
  function on(name,observe){
    const original=gl[name];
    gl[name]=function(...a){observe(this,...a);return original.apply(this,a)};
  }
  on('shaderSource',(_,shader,source)=>{
    if(source.includes('uniform mat4 joints[16]')&&source.includes('uniform vec3 emotion'))shaders.add(shader);
  });
  on('attachShader',(_,program,shader)=>{
    if(shaders.has(shader)&&!human.has(program)){human.add(program);report.programs++}
  });
  on('useProgram',(ctx,p)=>active.set(ctx,human.has(p)));
  on('bindFramebuffer',(ctx,kind,fbo)=>{if(kind!==ctx.READ_FRAMEBUFFER)targets.set(ctx,!!fbo)});
  function draw(ctx){
    const body=document.body,mode=body?.dataset.camera;
    const actor=active.get(ctx);
    if(!mode&&actor){
      report.warm++;
      if(!targets.get(ctx))report.warmCanvas++;
    }
    if(mode==='title'){
      report.titleDraws++;
      if(actor)report.titleActor++;
    }
    if(actor&&mode==='third')report.third++;
    if(actor&&mode==='portrait')report.portrait++;
    if(hold&&mode&&report.firstModes.at(-1)!==mode)report.firstModes.push(mode);
  }
  for(const fn of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements'])on(fn,draw);
  function frame(){
    if(!hold)return;
    const view=document.body?.dataset;
    if(view?.ready==='yes'){
      report.firstFrames++;
      if(view.camera!=='title'||document.getElementById('cover').hidden||!document.getElementById('portrait').hidden)
        report.unexpected.push([report.firstFrames,view.camera,view.mode]);
    }
    requestAnimationFrame(frame);
  }
  window.releaseEntryTrace=()=>{hold=false};
  requestAnimationFrame(frame);
}
await session(async(page,errors)=>{
  await page.addInitScript(observe);
  const wait=mode=>page.waitForFunction(m=>document.body?.dataset.ready==='yes'&&document.body.dataset.camera===m,mode,{timeout:60000});
  const key=k=>page.keyboard.press(k);
  const click=id=>page.locator('#'+id).click();
  const read=()=>page.evaluate(()=>window.entryTrace);
  async function checkMenu(name){
    await wait('title');
    await page.waitForFunction(()=>window.entryTrace.firstFrames>=24);
    await page.waitForTimeout(470);
    assert.ok(await page.locator('#cover').isVisible()&&!await page.locator('#portrait').isVisible());
    const summary=await page.evaluate(()=>{
      window.releaseEntryTrace();
      return window.entryTrace;
    });
    assert.deepEqual(summary.firstModes,['title']);
    assert.deepEqual(summary.unexpected,[]);
    assert.ok(summary.warm>0&&summary.programs>0&&summary.titleDraws>0);
    assert.equal(summary.warmCanvas,0);assert.equal(summary.titleActor,0);
    console.log(name,summary.firstFrames,'frames, actor draws on title',summary.titleActor);
  }
  await page.goto(fileLink(file));
  await checkMenu('fresh');
  await key('Enter');await wait('first');
  await key('v');await wait('third');await page.waitForTimeout(280);
  await key('Tab');await click('menu-return');await wait('title');
  await click('find-survivor');await wait('portrait');await page.waitForTimeout(280);
  await key('Escape');await wait('title');await page.waitForTimeout(320);
  proof.fresh=await read();
  assert.ok(proof.fresh.third>0&&proof.fresh.portrait>0,'validation needs both positive controls');
  assert.equal(proof.fresh.titleActor,0);
  await page.reload();
  await checkMenu('saved');
  assert.equal(await page.locator('#play strong').textContent(),'이어서 하기');
  await key('Enter');await wait('first');
  proof.saved=await read();assert.deepEqual(errors,[]);
},{width:1440,height:810});
mkdirSync(dest,{recursive:true});
writeFileSync(resolve(dest,'startup.json'),JSON.stringify(proof,null,2)+'\n');
