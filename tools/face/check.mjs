import {session,dest,tmp,fileLink} from './node.mjs'
import {resolve} from 'node:path'
import {existsSync,writeFileSync,readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'
const dir=process.argv.includes('--final')?dest:tmp
const index=resolve(dir,'index.html'),model=resolve(dir,'Cheongmyeong.glb')
const testing=process.argv.includes('--perf')
const validator=resolve(tmp,'validator/node_modules/gltf-validator')
const sum=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const log={html:sum(index),glb:sum(model),bytes:statSync(model).size,cpu:cpus()[0].model}
if(existsSync(validator)){
 const v=createRequire(import.meta.url)(validator)
 const report=await v.validateBytes(readFileSync(model),{maxIssues:30})
 log.validation={...report.issues,validator:report.validatorVersion}
 assert.equal(report.issues.numErrors,0)
 assert.equal(report.issues.numWarnings,0)
}
await session(async(page,errors)=>{
 const t0=performance.now()
 await page.goto(fileLink(index)+'?test')
 await page.waitForFunction(()=>window.portrait||document.querySelector('#loading.failed'),null,{timeout:25000})
 assert.deepEqual(errors,[])
 log.startupWallMs=Math.round(performance.now()-t0)
 log.build=await page.evaluate(()=>{
   const {studio,readyMs}=portrait
   const gl=studio.renderer.getContext(),r=gl.getExtension('WEBGL_debug_renderer_info')
   return {renderer:r?gl.getParameter(r.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),agent:navigator.userAgent,buffer:[view.width,view.height],visibility:document.visibilityState,readyMs,
    models:studio.models.map(({obj})=>[obj.name,obj.geometry.index.count/3]),total:studio.models.reduce((s,e)=>s+e.obj.geometry.index.count/3,0),clips:studio.clips.map(e=>e.name)}
 })
 assert.equal(log.build.models.length,10)
 assert.deepEqual(log.build.clips,['Blink','Listen'])
 console.log(log.build.renderer,log.build.buffer,'ready',log.startupWallMs)
 if(testing){
  log.perf=await page.evaluate(async (sampleWidth)=>{
    const api=portrait,{renderer,draw,size}=api.studio
    api.stop()
    size(sampleWidth,Math.round(sampleWidth*9/16))
    const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const wait=()=>new Promise(r=>requestAnimationFrame(r))
    const values=[]
    for(let round=0;round<2;round++){
     const ts=[],samples=[]
     const count=150
     for(let i=-36;i<count;i++){
        const t=await wait()
        let q
        if(i>=0){ts.push(t);if(ext){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}}
        const pose={...api.settings(),yaw:-27+55*i/(count-1),headZ:1.2*Math.cos(.047*i),blink:Math.max(.04,Math.exp(-(((i-64)/5)**2))),dx:11*Math.sin(i*.112)}
        draw(pose)
        if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);samples.push(q)}
     }
     const elapsed=ts.at(-1)-ts[0]
     const ms=ts.slice(1).map((t,i)=>t-ts[i]).sort((a,b)=>a-b)
     await wait();await wait();await wait()
     const gpu=[]
     if(ext&&!gl.getParameter(ext.GPU_DISJOINT_EXT)){
      for(const q of samples){
       if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)*.000001)
       gl.deleteQuery(q)
      }
     }
     gpu.sort((a,b)=>a-b)
     const p=(a,x)=>a.length?Number(a[Math.floor((a.length-1)*x)].toFixed(3)):null
     const element=renderer.domElement
     values.push({round:round+1,buffer:[element.width,element.height],fps:Number(((ts.length-1)*1000/elapsed).toFixed(2)),intervalMsP50:p(ms,.5),intervalMsP95:p(ms,.95),over33:ms.filter(t=>t>33.5).length,gpuMsP50:p(gpu,.5),gpuMsP95:p(gpu,.95),gpuSamples:gpu.length,gpuTimer:Boolean(ext),frames:ts.length,warmup:36,drawCalls:renderer.info.render.calls,trianglesIncludingShadow:renderer.info.render.triangles,glError:gl.getError(),visibility:document.visibilityState})
    }
    return values
  },process.argv.includes('--4k')?3840:1920)
  for(const info of log.perf){
    assert.equal(info.glError,0);assert.equal(info.visibility,'visible')
    assert.deepEqual(info.buffer,process.argv.includes('--4k')?[3840,2160]:[1920,1080])
  }
  console.log('frame sample',log.perf)
 }else{
  const get=()=>page.evaluate(()=>({...portrait.settings(),...portrait.state,visible:portrait.studio.models.filter(({obj})=>obj.visible).length,gl:portrait.studio.renderer.getContext().getError()}))
  const click=sel=>page.locator(sel).click()
  const snap=name=>page.screenshot({path:resolve(tmp,'ui-'+name+'.jpg'),quality:94})
  const wait=ms=>page.waitForTimeout(ms)
  const pose0=await get()
  assert.equal(pose0.light,'station')
  await click('#moving')
  const held=await get();await wait(135);assert.equal((await get()).headY,held.headY)
  await snap('main')
  for(const name of ['tunnel','dusk','neutral','station']){
    await click('button[value="'+name+'"]')
    await wait(85);const item=await get()
    assert.equal(item.light,name);assert.equal(item.gl,0)
  }
  await click('button[value=front]')
  await page.waitForFunction(()=>Math.abs(portrait.now.yaw)<.1)
  await click('button[value=warning]');await page.waitForFunction(()=>portrait.now.focus>.92)
  await click('button[value=eyes]');await page.waitForFunction(()=>portrait.now.height<575)
  await snap('eyes')
  await click('#eyes');await page.waitForFunction(()=>portrait.now.closed>.995)
  await snap('shut');await click('#eyes')
  await click('button[value=relief]')
  await click('button[value=three]');await page.waitForFunction(()=>portrait.now.calm>.93&&Math.abs(Math.abs(portrait.now.yaw)-45)<.3)
  await click('#solid');await wait(190)
  assert.equal((await get()).visible,7)
  await snap('clay')
  await click('#solid')
  await click('button[value=side]');await page.waitForFunction(()=>Math.abs(Math.abs(portrait.now.yaw)-90)<.3);await snap('profile')
  await page.mouse.move(867,455);await page.mouse.down()
  await page.mouse.move(582,403,{steps:9});await page.mouse.up()
  assert.ok(Math.abs((await get()).yaw-90)>24)
  await page.mouse.wheel(0,-172);await wait(240)
  assert.ok((await get()).height<1600)
  await click('#auto');const a=await get();await wait(300);assert.ok((await get()).yaw>a.yaw+1)
  await click('#reset');await wait(690)
  assert.equal((await get()).pose,'idle')
  await click('#hide');assert.equal(await page.locator('#show').isVisible(),true)
  await click('#show');assert.equal(await page.locator('#hide').isVisible(),true)
  await page.mouse.click(1260,320);await wait(210);assert.ok((await get()).dx>0)
  const save=page.waitForEvent('download',{timeout:4500})
  await click('#save')
  const download=await save
  const dump=await download.path()
  const bytes=readFileSync(dump)
  assert.equal(bytes.toString('ascii',1,4),'PNG')
  log.saved=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]
  log.layouts=[]
  for(const [w,h] of [[1920,1080],[1280,720],[900,580],[720,400],[620,400],[390,844],[360,760],[320,640]]){
    await page.setViewportSize({width:w,height:h})
    await wait(157)
    const layout=await page.evaluate(()=>{
      const rects=[...document.querySelectorAll('#controls button')].filter(b=>!!b.offsetWidth).map(b=>[b.id||b.value,b.getBoundingClientRect()])
      const outside=rects.filter(([name,r])=>r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5).map(([n])=>n)
      const overlap=[]
      for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
       const [a,A]=rects[i],[b,B]=rects[j]
       if(Math.min(A.right,B.right)-Math.max(A.left,B.left)>1&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1)overlap.push([a,b])
      }
      return {width:innerWidth,height:innerHeight,outside,overlap,gl:portrait.studio.renderer.getContext().getError()}
    })
    log.layouts.push(layout)
    if([390,620,320].includes(w))await snap('dim'+w)
    assert.deepEqual(layout.outside,[]);assert.deepEqual(layout.overlap,[]);assert.equal(layout.gl,0)
  }
  log.actions=['light','hold','front','warning','eyes','blink','relief','45','clay','profile','drag','wheel','spin','reset','hide','show','look','save']
  console.log('controls',log.actions.length, 'layouts',log.layouts.length)
 }
 log.errors=errors;assert.deepEqual(errors,[])
},{width:testing?1920:1490,height:testing?1080:906})
writeFileSync(resolve(tmp,testing?(process.argv.includes('--4k')?'performance-4k.json':'performance.json'):'verification.json'),JSON.stringify(log,null,2)+'\n')
