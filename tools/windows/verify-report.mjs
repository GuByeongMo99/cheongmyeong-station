import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
const preview=process.argv.includes('--preview'),root='.work/win';
const out=root+'/verify';mkdirSync(out,{recursive:true});
const path=preview?root+'/inline.preview.html':readFileSync(root+'/inline.path','utf8').trim();
const expectedData=JSON.parse(readFileSync('review/performance/measurements.json','utf8'));
const realRuns=expectedData.table['win-default']?4:3;
const report=preview?root+'/performance.preview.html':'review/performance/index.html';
const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu','--mute-audio'],headless:true});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:875},offline:true});
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const shot=async name=>page.screenshot({path:out+'/'+name+'.jpg',quality:90});
 const noOverflow=async label=>{
   const dims=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
   assert.ok(dims[0]<=dims[1]+1,label+' horizontal overflow '+dims);
 };
 await page.goto(pathToFileURL(report).href);
 assert.equal(await page.locator('#display tr').count(),realRuns);
 assert.equal(await page.locator('#inside tr').count(),realRuns+5);
 if(!preview)assert.equal(await page.locator('#cycles tr').count(),10);
 assert.ok((await page.innerText('#summary')).includes('129.5'));
 assert.equal(await page.locator('#sections tr').count(),6);
 assert.equal(await page.locator('#chart button').count(),64);
 const links=await page.locator('a').evaluateAll(nodes=>nodes.map(e=>e.href));
 for(const href of links){if(href.startsWith('file:'))assert.ok(existsSync(fileURLToPath(href)),href)}
 await shot('desktop');await noOverflow('desktop');
 for(const i of [...(realRuns===4?[3]:[]),2,0,1]){
   await page.locator('#views button').nth(i).click();
   await page.locator('#chart button').nth(20).focus();
   await page.keyboard.press('ArrowRight');
   assert.ok((await page.textContent('#readout')).includes('21–22초'));
   assert.equal(await page.locator('#sections tr').count(),6);
 }
 await page.locator('#screen .box').screenshot({path:out+'/segments.jpg',quality:90});
 for(let i=0;i<5;i++){
   await page.locator('#spots button').nth(i).click();
   await page.locator('#photograph').evaluate(img=>img.decode());
   assert.equal(await page.locator('#photograph').evaluate(img=>img.naturalWidth),960);
 }
 const photos=await page.locator('img').evaluateAll(nodes=>nodes.map(e=>e.naturalWidth));
 assert.ok(photos.every(n=>n===960));
 if(!preview){
   await page.locator('#cost-views button').last().click();
   assert.equal(await page.locator('#cost tr').count(),2);
   assert.ok((await page.innerText('#description')).includes('960 × 540'));
   await page.locator('#lab').screenshot({path:out+'/cost-amd.jpg',quality:88});
   await page.locator('#cost-views button').first().click();
   await page.locator('#lab').screenshot({path:out+'/cost-rtx.jpg',quality:88});
   assert.ok((await page.innerText('#recover')).includes('터널'));
   await page.locator('section').nth(2).screenshot({path:out+'/reliability.jpg',quality:88});
   await page.locator('details').first().locator('summary').click();
   assert.ok((await page.innerText('#long-title')).includes('10회'));
   assert.ok((await page.innerText('#normal')).includes('일반 실행'));
   assert.equal(await page.locator('#memory polyline').count(),1);
 }
 await page.locator('details').last().locator('summary').click();
 assert.ok((await page.textContent('#hash')).includes(expectedData.build.sha256));
 for(const width of [832,425,360,320]){
   await page.setViewportSize({width,height:835});
   await noOverflow('report'+width);
   if(width===360){
     await page.evaluate(()=>scrollTo(0,0));
     await shot('phone');await page.locator('#screen .box').screenshot({path:out+'/phone-segments.jpg',quality:89});
   }
 }
 await page.goto(pathToFileURL(path).href);
 for(const width of [790,566,390,320]){
   await page.setViewportSize({width,height:720});
   for(const i of [0,1,2]){
     await page.locator('button').nth(i).click();
     assert.equal(await page.locator('#rows .row').count(),[realRuns,6,3][i]);
     await noOverflow('chat'+width);
     if(i===0)assert.ok((await page.innerText('#rows')).includes('22.09'));
     if(i===2)assert.ok((await page.innerText('#rows')).includes('39.8'));
     if(width===566||width===320)await page.locator('body').screenshot({path:out+'/chart-'+width+'-'+i+'.png'});
   }
 }
 assert.deepEqual(errors,[]);
 console.log('Offline report and chat OK. All traces, navigation, photos, captions, keyboard, links, widths and errors checked.');
}finally{await browser.close()}
