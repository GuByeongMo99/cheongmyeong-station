import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const dir='.work/motion';
const path=pathToFileURL(resolve(process.argv[2]||'review/motion/index.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync(dir,{recursive:true});
const errors=[];
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  page.on('pageerror',x=>errors.push(String(x)));
  page.on('requestfailed',r=>{if(!r.url().startsWith('file:')||!r.url().endsWith('.mp4'))errors.push(r.url())});
  await page.goto(path);
  await page.waitForFunction(()=>document.querySelector('video').readyState>=2,null,{timeout:15000});
  assert.equal(await page.locator('nav button').count(),6);
  assert.ok((await page.locator('video').getAttribute('poster')).endsWith('walk.jpg'));
  assert.ok((await page.locator('nav [aria-current=true]').innerText()).includes('걷기'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:dir+'/player-'+width+'.jpg',quality:90,fullPage:true});
  await page.click('[data-rate=".25"]');
  assert.equal(await page.locator('video').evaluate(v=>v.playbackRate),.25);
  await page.click('#loop');
  for(const i of [0,1,2,3,4,5]){
    await page.locator('nav button').nth(i).click();
    await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.seeking&&!v.paused&&v.readyState>=2});
    await page.click('#play');
    assert.equal(await page.locator('nav button').nth(i).getAttribute('aria-current'),'true');
    assert.equal(await page.locator('#stat').isVisible(),i!==5);
    const start=await page.locator('video').evaluate(v=>v.currentTime);
    await page.click('#next');await page.waitForFunction(()=>!document.querySelector('video').seeking);
    const step=await page.locator('video').evaluate(v=>v.currentTime);
    assert.equal(Math.floor(step*60),Math.floor(start*60)+1);
    await page.click('#prev');await page.waitForFunction(()=>!document.querySelector('video').seeking);
    const back=await page.locator('video').evaluate(v=>v.currentTime);
    assert.equal(Math.floor(start*60),Math.floor(back*60));
  }
  await page.click('[data-rate="1"]');
  await page.locator('nav button').nth(1).click();
  await page.locator('#seek').evaluate(el=>{el.value=458;el.dispatchEvent(new Event('input'))});
  await page.waitForFunction(()=>{const v=document.querySelector('video');return v.currentTime>=4.2&&v.currentTime<5.1},null,{timeout:4500});
  await page.click('#play');
  await page.locator('details summary').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(!await page.locator('#error').isVisible());
  console.log(width,height,'video, six chapters, rate, frame stepping and loop verified');
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
