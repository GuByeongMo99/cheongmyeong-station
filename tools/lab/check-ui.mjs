// Local automated acceptance tests for the two delivered pages.
// No network, remote debugging port or persistent Chrome profile.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,statSync} from 'node:fs';
import {argsFor} from './driver.mjs';
import {summarize,intervalStats} from './protocol.mjs';
import {home} from './frames.mjs';
import {inspectReceipt} from './receipt.mjs';
const dir='.work/lab/ui';
mkdirSync(dir,{recursive:true});
const target=process.argv[2]||'all';
const browser=await chromium.launch({headless:true,channel:'chrome',args:argsFor(false)});
const errors=[];
const path=(page,view)=>page.screenshot({path:dir+'/'+view+'.png'});
async function pageFor(file,search=''){
 const page=await browser.newPage({viewport:{width:1500,height:940},offline:true,acceptDownloads:true});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))});
 page.on('pageerror',e=>errors.push(e.message.slice(0,700)));
 page.on('request',q=>{if(!/^(file|data|blob):/.test(q.url()))errors.push('External request')});
 await page.goto(pathToFileURL(resolve(home,file)).href+search,{timeout:100000});
 return page;
}
async function fit(page,sizes,prefix){
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const issues=await page.evaluate(()=>{
    const problems=[];
    if(document.documentElement.scrollWidth>innerWidth+1)problems.push('page scrolls horizontally '+document.documentElement.scrollWidth+' > '+innerWidth);
    for(const e of document.querySelectorAll('h1,h2,h3,button, .nav, .readout, .answer, .cadence, .device-tabs, .options')){
      if(!e.offsetWidth||e.closest('.tablebox'))continue;
      if(e.scrollWidth>e.clientWidth+2)problems.push(e.tagName+' '+e.innerText.slice(0,60)+' width '+e.scrollWidth+' > '+e.clientWidth);
    }
    return problems;
  });
  if(issues.length)errors.push(prefix+' '+width+': '+issues.join('; '));
  await path(page,prefix+'-'+width);
 }
}
async function images(p){
 await p.evaluate(async()=>{for(const img of document.querySelectorAll('img')){await img.decode();if(!img.naturalWidth)throw Error('Empty image')}});
}
const click=(p,id)=>p.locator(id).click();
const sizes=[[1500,940],[1366,768],[1050,790],[800,920],[430,910],[360,780]];
async function report(){
 const p=await pageFor('index.html');
 await images(p);await fit(p,sizes,'journal');
 await p.setViewportSize({width:1440,height:960});
 assert.equal(await p.locator('#measurements tr').count(),60);
 await click(p,'#picks button >> nth=1');await images(p);
 assert.equal(await p.inputValue('#method'),'depth');assert.equal(await p.inputValue('#location'),'camp');
 await click(p,'#diff');await click(p,'#zoom');
 assert.equal(await p.locator('#reference').isVisible(),true);
 await p.locator('#pair .glass').first().hover({position:{x:134,y:116}});
 assert.ok(await p.locator('#pair').evaluate(e=>!!e.style.getPropertyValue('--focus-x')));
 await path(p,'journal-zoom');
 await click(p,'#zoom');await click(p,'#split');
 await click(p,'[data-device="eco"]');
 await p.selectOption('#method','lod');
 await p.selectOption('#location','camp');await images(p);
 await p.locator('#viewer').evaluate(e=>e.scrollIntoView({block:'start'}));await path(p,'journal-eco');
 for(const k of ['midFast','midLow','high']){
   await p.selectOption('#device',k);
   assert.equal(await p.locator('#measurements tr').count(),k==='high'?60:22);
 }
 await p.selectOption('#verdict','control');assert.equal(await p.locator('#measurements tr').count(),7);
 await p.selectOption('#verdict','all');await p.selectOption('#sort','ratio');
 await p.fill('#search','없는장면000');assert.equal(await p.locator('td.empty').count(),1);
 await p.fill('#search','승강장');assert.ok(await p.locator('#measurements tr').count()>4);
 await p.locator('#measurements button').first().click();await images(p);
 assert.equal(await p.inputValue('#location'),'platform');
 for(const k of ['eco','midLow','midFast']){await p.selectOption('#townDevice',k);await images(p)}
 await click(p,'#play');await p.waitForFunction(()=>Number(document.querySelector('#frame').value)>=3);
 await click(p,'#play');assert.equal((await p.textContent('#play')).includes('재생'),true);
 await p.locator('#city').evaluate(e=>e.scrollIntoView({block:'start'}));await path(p,'journal-city');
 await p.locator('#focus').evaluate(e=>e.scrollIntoView({block:'start'}));await path(p,'journal-focus');
 assert.equal(await p.locator('#focus-photos img').count(),4);
 for(const [i,k] of ['sign','shutter','bottle','shelf'].entries()){
   await p.locator('#zones button').nth(i+1).click();await path(p,'journal-'+k);
 }
 for(const name of ['cabin','stair','panel','track','camp']){
   await p.selectOption('#focus-view',name);await images(p);
   if(name==='panel')await path(p,'journal-distance');
 }
 assert.ok((await p.textContent('#focus-outcome')).includes('14개 시점'));
 await click(p,'#focus-test summary');
 assert.match(await p.textContent('#focus-extra'),/64프레임/);
 assert.ok(await p.locator('#focus-extra').isVisible());
 if(await p.locator('#live-check').isVisible()){
   assert.equal(await p.locator('#live-data tr').count(),5);
   assert.match(await p.textContent('#live-pace'),/FPS/);
   await p.locator('#live-check').evaluate(e=>e.scrollIntoView({block:'start'}));await path(p,'journal-live');
   if(await p.locator('#separate').isVisible()){
     await click(p,'#single-details summary');assert.equal(await p.locator('#single-data tr').count(),14);
     assert.equal(await p.locator('#lessons section').count(),3);assert.match(await p.textContent('#single-pace'),/P95/);
     await p.locator('#separate').evaluate(e=>e.scrollIntoView({block:'start'}));await path(p,'journal-tactics');
     await p.setViewportSize({width:390,height:830});
     await p.locator('#live-check').evaluate(e=>e.scrollIntoView({block:'start'}));
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     await path(p,'journal-live-mobile');
   }
 }
 const links=await p.locator('a[href]').evaluateAll(all=>all.map(el=>el.getAttribute('href')));
 assert.ok(links.some(s=>s.startsWith('bench.html?test=')));
 assert.ok(links.every(href=>!href.startsWith('http')));
 for(const url of links){
  if(url.startsWith('#'))assert.equal(await p.locator(url).count(),1,'Anchor '+url);
  else assert.ok(statSync(resolve(home,url.split(/[?#]/)[0])).isFile(),'Local file '+url);
 }
 await p.close();console.log('Report: controls, viewport, images and city player OK');
}
async function live(){
 const p=await pageFor('bench.html','?pairs=2&display=high');
 const ready=async()=>{
   await p.waitForFunction(()=>!document.querySelector('#run').disabled,null,{timeout:150000});
   if(await p.locator('#error').isVisible()){
     await path(p,'bench-issue');
     throw Error(await p.textContent('#phase')+' '+await p.textContent('#error'));
   }
 };
 await ready();await fit(p,sizes,'bench');
 await p.setViewportSize({width:1500,height:940});
 await click(p,'#run');await ready();
 assert.equal(await p.textContent('#online'),'측정 완료');
 assert.equal(await p.locator('#records tr').count(),5);
 assert.match(await p.textContent('#refresh'),/FPS/);
 await path(p,'bench-results');
 const [download]=await Promise.all([p.waitForEvent('download'),click(p,'#export')]);
 const pathOut=dir+'/export.json';
 await download.saveAs(pathOut);
 const data=JSON.parse(readFileSync(pathOut,'utf8'));inspectReceipt(data);
 assert.ok(data.finished);assert.equal(data.rows.length,5);assert.equal(data.layout.w,1920);
 assert.equal(data.rows[0].pace.map(t=>t.letter).join(''),'ABBA');
 for(const x of data.rows[0].pace){
  assert.equal(x.dt.length,90);assert.equal(intervalStats(x.dt).fps,x.fps);
 }
 for(const row of data.rows){
   const s=summarize(row.pairs);assert.equal(s.samples,2);assert.equal(row.quality.length,4);
   if(row.id==='control/platform')assert.ok(row.quality.every(q=>q.over20<.01));
 }
 await p.locator('#records button').nth(1).click();await ready();assert.match(await p.textContent('#scene-title'),/정지/);
 await click(p,'#diff');assert.equal(await p.textContent('#bLabel'),'색 차이 ×6');
 await click(p,'#zoom');await click(p,'#split');
 await p.selectOption('#suite','custom');await ready();
 await p.selectOption('#display','eco');await ready();
 await p.selectOption('#method','control');await ready();
 await p.selectOption('#location','camp');await ready();
 await p.uncheck('#cadence');await click(p,'#run');await ready();
 assert.equal(await p.locator('#records tr').count(),1);assert.match(await p.textContent('#metric-title'),/편차/);
 assert.equal(await p.locator('#refresh').isVisible(),false);
 assert.equal(await p.evaluate(()=>document.querySelector('#aImage').width),960);
 await p.evaluate(()=>window.scrollTo(0,0));
 await fit(p,[[1280,850],[390,830]],'bench-custom');
 await p.selectOption('#display','high');await ready();
 await p.selectOption('#display','mid');await ready();
 await p.selectOption('#display','eco');await ready();
 await p.selectOption('#suite','tactics');await ready();await click(p,'#run');await ready();
 assert.equal(await p.locator('#records tr').count(),14);
 assert.equal(await p.textContent('#aLabel'),'최고 정밀도');assert.equal(await p.textContent('#bLabel'),'화면 기준');
 await p.selectOption('#suite','quick');await ready();await click(p,'#run');await click(p,'#stop');await ready();
 assert.match(await p.textContent('#phase'),/중지/);
 await p.close();
 const near=await pageFor('bench.html','?near=1&display=eco&start=1&pairs=2&pace=0');
 await near.waitForFunction(()=>document.querySelector('#online').textContent==='측정 완료',null,{timeout:140000});
 assert.equal(await near.textContent('#aLabel'),'출시 설정');assert.equal(await near.textContent('#bLabel'),'근접 보호');
 assert.match(await near.textContent('#scene-title'),/배급대/);
 assert.ok(parseFloat(await near.textContent('#changes'))>0);
 await path(near,'bench-near');
 await near.close();
 const panel=await pageFor('bench.html','?refined=1&display=eco&pairs=2&pace=0&start=1');
 await panel.waitForFunction(()=>['측정 완료','확인 필요'].includes(document.querySelector('#online').textContent),null,{timeout:150000});
 assert.equal(await panel.textContent('#online'),'측정 완료',await panel.textContent('#error'));
 assert.equal(await panel.textContent('#bLabel'),'중간 정밀도');
 const [more]=await Promise.all([panel.waitForEvent('download'),click(panel,'#export')]);
 const fileOut=dir+'/refined.json';await more.saveAs(fileOut);
 const saved=inspectReceipt(JSON.parse(readFileSync(fileOut,'utf8')));
 assert.ok(saved.refinement&&saved.rows[0].A.tris===183194&&saved.rows[0].B.tris===270651);
 assert.ok(saved.rows[0].over20>1&&saved.rows[0].over20<9);
 await path(panel,'bench-refined');
 await panel.close();
 console.log('Live: real renderer, ABBA intervals, interactions, export and cancellation OK');
}
try{
 if(target!=='report')await live();
 if(target!=='bench')await report();
 assert.deepEqual(errors,[]);
 console.log('All local UI checks passed');
}finally{if(errors.length)console.error(errors.slice(0,10));await browser.close()}
