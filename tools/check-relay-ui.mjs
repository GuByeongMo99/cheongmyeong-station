import {chromium} from 'playwright-core';
import {readFileSync as read,writeFileSync,mkdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root='review/relay/',report=JSON.parse(read(root+'measurements.json'));
const dest='.work/relay/report';
mkdirSync(dest,{recursive:true});
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:['--mute-audio']});
const offline=[],exceptions=[],results=[];
try{
 const page=await browser.newPage({offline:true,hasTouch:true});
 page.setDefaultTimeout(12000);
 page.on('console',m=>{if(m.type()==='error')exceptions.push(m.text())});
 page.on('pageerror',e=>exceptions.push(e.message));
 page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))offline.push(r.url())});
 const url=pathToFileURL(resolve(root+'index.html')).href;
 await page.goto(url);
 const $=query=>page.locator(query);
 const shot=async key=>page.screenshot({path:dest+'/'+key+'.jpg',quality:94});
 for(const href of await page.evaluate(()=>[...document.querySelectorAll('a,video,img')].flatMap(n=>[n.href,n.src,n.poster].filter(Boolean)))){
   const file=fileURLToPath(href);assert.ok(statSync(file).size>30,file);
   if(href.startsWith(url+'#'))assert.ok(await $(new URL(href).hash).count()>0,href);
 }
 await page.evaluate(async()=>{await Promise.all([...document.images].filter(i=>i.hasAttribute('src')).map(i=>{i.loading='eager';return i.decode()}))});
 assert.equal(await $('tbody tr').count(),4);
 assert.equal(await $('#allShots .shot').count(),23);
 const names=await $('#allShots .shot img').evaluateAll(images=>images.map(i=>i.alt));
 assert.ok(names.every(s=>s&&s!=='undefined'));assert.equal(new Set(names).size,names.length);
 const inspect=async(width,height)=>{
   await page.setViewportSize({width,height});
   await page.evaluate(()=>scrollTo(0,0));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   const layout=await page.evaluate(()=>{
     const extent=el=>el.getBoundingClientRect(),w=document.documentElement.clientWidth;
     const over=[...document.querySelectorAll('button,a,video,h1,h2,#segments>div,#allShots img')].filter(el=>{
       const b=extent(el);return b.width&&(b.left< -1||b.right>w+1)
     }).map(el=>el.id||el.innerText||el.tagName);
     const hero=extent(document.querySelector('.hero')),buttons=extent(document.querySelector('.hero .actions'));
     return {w,scroll:document.documentElement.scrollWidth,over,visible:buttons.bottom<=hero.bottom+1};
   });
   assert.equal(layout.w,layout.scroll,JSON.stringify(layout));assert.deepEqual(layout.over,[]);
   assert.ok(layout.visible);results.push({width,height,...layout});
   await shot('open-'+width);
   for(const [id,n] of [[1,10],[2,6],[3,7],[0,23]]){
     const b=$('#filters button').nth(id);
     if(width<=412)await b.tap();else await b.click();
     assert.equal(await $('#allShots figure:visible').count(),n);
     assert.equal(await b.getAttribute('aria-pressed'),'true');
   }
   if(width===1440||width===360){
     await $('#filters button').nth(2).click();
     await $('#allShots .shot:visible').first().click();
     await $('dialog img').evaluate(i=>i.decode());
     assert.match(await $('dialog img').getAttribute('src'),/exit.jpg/);
     await page.keyboard.press('ArrowLeft');assert.match(await $('dialog img').getAttribute('src'),/beacon.jpg/);
     await $('#right').click();await $('#right').click();
     assert.match(await $('dialog img').getAttribute('src'),/river.jpg/);
     await $('dialog img').evaluate(i=>i.decode());await shot('photo-'+width);
     await page.keyboard.press('Escape');assert.ok(await $('dialog').isHidden());
     await $('#filters button').first().click();
   }
   for(const [i,row] of report.results.entries()){
     await $('#choice button').nth(i).click();
     assert.equal(await $('#segments>div').count(),row.by.length);
     assert.ok((await $('#narrative').innerText()).includes('ms'));
     for(const [j,[,value]] of row.by.entries()){
       const t=await $('#segments small').nth(j).textContent();
       assert.equal(t,value.fps.toFixed(1)+' / '+value.low.toFixed(1));
     }
     assert.equal(await $('tbody tr').nth(i).locator('td').nth(5).innerText(),row.all.fps.toFixed(1));
     assert.equal(await $('tbody tr').nth(i).locator('td').nth(8).innerText(),row.present?.reported?row.present.displayRate.toFixed(1):'—');
   }
   await $('#drawMeasure summary').click();
   for(const [i,chip] of ['rtx','ig'].entries()){
     await $('#chip button').nth(i).click();
     const rows=$('#times>div');
     assert.equal(await rows.count(),26);
     const costs=report.profiles[chip];
     assert.equal(await rows.nth(1).locator('span').nth(2).textContent(),costs.after.toFixed(2)+' ms');
     assert.ok(await $('#times').evaluate(e=>e.clientWidth>=e.scrollWidth-1));
   }
   if(width===1440||width===360){
     await $('#drawMeasure').evaluate(n=>n.scrollIntoView());await shot('draws-'+width);
   }
   await $('#drawMeasure summary').click();
   await $('#repeatMeasure summary').click();
   assert.equal(await $('#reruns>div').count(),5);
   assert.ok(await $('#reruns').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   const repeats=await $('#reruns>div').evaluateAll(items=>items.slice(1).map(row=>Array.from(row.children,cell=>cell.textContent)));
   assert.deepEqual(repeats,report.reruns.map(({generation,all},i)=>[
     String(i+1)+'　'+(generation==='before'?'수정 전':'수정 후'),all.fps.toFixed(1),all.low.toFixed(1),all.over50+'회'
   ]));
   assert.ok((await $('#variance').innerText()).includes('FPS'));
   if(width===1440||width===360){
     await $('#repeatMeasure').evaluate(n=>n.scrollIntoView());await shot('reruns-'+width);
   }
   await $('#repeatMeasure summary').click();
   await $('#choice button').nth(1).click();
   await $('#perf').evaluate(n=>n.scrollIntoView());await shot('performance-'+width);
   if(width===1440||width===360){
     await $('#films').evaluate(n=>n.scrollIntoView());await shot('films-'+width);
     await $('#still').evaluate(n=>n.scrollIntoView());await shot('photos-'+width);
     await $('#files').evaluate(n=>n.scrollIntoView());await shot('files-'+width);
   }
   console.log('ok',width,height,layout.w);
 };
 for(const [width,height] of [[1440,900],[1024,768],[768,900],[844,390],[412,870],[360,740],[320,568]])await inspect(width,height);
 await page.setViewportSize({width:1280,height:800});await $('#films').evaluate(n=>n.scrollIntoView());
 for(const [i,len] of [[0,90],[1,36]]){
   const v=$('video').nth(i);
   await v.evaluate(async(video,t)=>{
     video.muted=true;video.preload='auto';
     await video.play();
     await new Promise((resolve,reject)=>{
       video.addEventListener('seeked',resolve,{once:true});video.addEventListener('error',reject,{once:true});video.currentTime=t;
     });
   },i===0?56:5);
   await page.waitForFunction(({i,t})=>document.querySelectorAll('video')[i].currentTime>t,{i,t:i===0?56.2:5.2});
   const meta=await v.evaluate(e=>[e.duration,e.videoWidth,e.videoHeight,e.paused,e.error?.code??0]);
   assert.ok(Math.abs(meta[0]-len)<.05,meta[0]);assert.deepEqual(meta.slice(1),[1920,1080,false,0]);
   if(i===1)assert.ok(await $('video').first().evaluate(e=>e.paused));
 }
 await shot('playback');
 await $('video').last().evaluate(e=>e.pause());
 assert.deepEqual(exceptions,[]);assert.deepEqual(offline,[]);
 writeFileSync(dest+'/ui.json',JSON.stringify({version:browser.version(),results,exceptions,offline},null,2));
 console.log('All gallery links, filters, controls, tables and both local movies passed');
}finally{await browser.close()}
