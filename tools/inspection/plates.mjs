// Comparison stills for discussion. Each row is a single, synchronised
// capture of the two panes of the release viewer with the labels hidden.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {frames} from './frames.mjs';
const folder=process.argv[2]||'.work/relay/plates';
const width=Number(process.argv[3]||1592);
const target=resolve('review/workshop/index.html');
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const size=Math.round(.44*width);
mkdirSync(folder,{recursive:true});
let bytes=0;
try{
  const page=await chrome.newPage({viewport:{width,height:size+156},offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(target).href+'?inspect');
  await page.waitForFunction(()=>window.testScene);
  await page.addStyleTag({content:'.tag,#tuning{visibility:hidden}main{height:'+size+'px}'});
  await page.locator('main').evaluate(n=>n.scrollIntoView());
  for(const id of Object.keys(frames)){
    await page.locator('#studio').click();
    await page.locator('[data-name='+id+']').click();
    await page.locator('#reset').click();
    let subtotal=0;
    for(const key of ['body','shape','part','place']){
      if(key==='shape')await page.locator('#clay').click();
      if(key==='part'){await page.locator('#clay').click();await page.locator('#detail').click()}
      if(key==='place'){
        await page.locator('#onsite').click();
        await page.evaluate(()=>Promise.all([...document.querySelectorAll('.rowPhotos img')].map(i=>i.decode())));
      }
      const ok=await page.evaluate(async id=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
        testScene.draw();
        const gl=testScene.renderer.getContext();
        return testScene.state.name===id&&gl.getError()===0&&!gl.isContextLost();
      },id);
      assert.ok(ok,id+' '+key);assert.deepEqual(errors,[]);
      const path=folder+'/'+id+'-'+key+'.jpg';
      await page.locator('main').screenshot({path,quality:94});
      subtotal+=statSync(path).size;
    }
    bytes+=subtotal;console.log(id,subtotal);
  }
  console.log(Object.keys(frames).length*4,bytes);
}finally{await chrome.close()}
