import {chromium} from 'playwright-core';
import {existsSync,mkdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir='.work/win/opt-report';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--mute-audio']});
const issues=[];
try{
 const p=await b.newPage({viewport:{width:1440,height:943},offline:true});
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,170))});
 p.on('pageerror',e=>issues.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
 const shot=(id,selector)=>selector?p.locator(selector).screenshot({path:dir+'/'+id+'.jpg',quality:91}):p.screenshot({path:dir+'/'+id+'.jpg',quality:91});
 const screen=async width=>{
  await p.setViewportSize({width,height:885});
  const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(extra<=1,'overflow '+width+' by '+extra);
  assert.equal(await p.locator('.scroll:visible').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+2).length),0,'table overflow '+width);
 };
 await p.goto(pathToFileURL('review/optimization/index.html').href);
 assert.deepEqual(issues,[]);
 await shot('desktop');
 const checkLinks=async()=>{
   for(const href of await p.locator('a').evaluateAll(a=>a.map(t=>t.href))){
    assert.ok(href.startsWith('file:')&&existsSync(fileURLToPath(href)),href);
   }
 };
 await checkLinks();
 for(const i of [2,1,0]){
  await p.locator('#modes button').nth(i).click();
  assert.equal(await p.locator('#course .datum').count(),6);
  assert.equal(await p.isVisible('#rain'),i===1);
  if(i===1){
   await p.click('#rain summary');
   assert.equal(await p.locator('#water-gpu tbody tr').count(),6);
   await shot('fourk','#play');
  }
  await p.locator('#devices button').nth(i).click();
  assert.equal(await p.locator('#milliseconds .datum').count(),[14,6,7][i]);
 }
 await p.click('#trace summary');
 await p.locator('#at').fill('36');assert.ok((await p.innerText('#time-sample')).includes('손전등'));
 await p.focus('#at');await p.keyboard.press('ArrowLeft');assert.ok((await p.innerText('#time-sample')).includes('침수'));
 await shot('timeline','#trace');await p.click('#trace summary');
 await shot('display','#play');await shot('gpu','#cost');
 for(const mode of [1,2,3,0]){
  await p.locator('#photoMode button').nth(mode).click();
  const width=[1920,3840,960,960][mode];
  for(const i of [1,2,3,4,5,0]){
  await p.locator('#views button').nth(i).click();
  const widths=await p.locator('#wipe img').evaluateAll(els=>Promise.all(els.map(async el=>{await el.decode();return el.naturalWidth})));
  assert.deepEqual(widths,[width,width]);await checkLinks();
  }
 }
 await p.focus('#slider');await p.keyboard.press('End');
 assert.equal(await p.inputValue('#slider'),'100');
 await p.keyboard.press('Home');assert.equal(await p.inputValue('#slider'),'0');
 await p.locator('#slider').fill('48');await shot('images','#image');
 await p.evaluate(()=>document.querySelectorAll('details').forEach(e=>e.open=true));
 for(const w of [1100,768,430,375,320])await screen(w);
 await screen(390);await p.evaluate(()=>scrollTo(0,0));await shot('mobile');
 await shot('mobile-images','#image');await shot('mobile-perf','#play');
 assert.ok(!/\b(NaN|undefined|Infinity|null)\b/.test(await p.innerText('body')));
 if(process.argv[2]){
  const filename=process.argv[2];assert.match(filename,/^cheongmyeong-fps-[0-9a-f]+\.html$/);
  await p.goto(pathToFileURL(join(process.env.ORCA_CHAT_SCRATCH_DIR,filename)).href);
  await screen(638);
  for(const i of [1,2,3,0]){
   await p.locator('#tabs button').nth(i).click();
   assert.ok(await p.locator('.item').count()>=4);
   assert.ok(!/\b(NaN|undefined|Infinity|null)\b/.test(await p.innerText('body')));
   if(i===1)await shot('inline-gpu','body');
  }
  await shot('inline-exe','body');
  for(const w of [520,430,375,320])await screen(w);
  await shot('inline-narrow','body');
 }
 assert.deepEqual(issues,[]);
 console.log('No errors or outside requests. Tabs, links, original captures, slider and responsive widths passed.');
}finally{await b.close()}
