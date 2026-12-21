import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {writeFileSync,mkdirSync} from 'node:fs';

const dir=process.env.CM_CHECK_FOLDER||'.work/win/ui';mkdirSync(dir,{recursive:true});
const channel=process.env.BROWSER||'msedge';
const browser=await chromium.launch({channel,headless:true,args:['--enable-gpu','--mute-audio']});
const issues=[];
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},offline:true});
  page.on('pageerror',e=>issues.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  await page.goto(pathToFileURL(process.env.CM_HTML||'index.html').href);
  await page.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:90000});
  const key=s=>page.keyboard.press(s);
  const shot=s=>page.screenshot({path:dir+'/'+channel+'-'+s+'.jpg',quality:91});
  const size=()=>page.evaluate(()=>[scene.width,scene.height]);
  await shot('start');
  assert.ok(await page.isVisible('#cover'));await page.click('#wander');
  await page.waitForSelector('#location',{state:'visible'});
  assert.equal(await page.locator('#places button').count(),18);
  await key('i');assert.equal(await page.textContent('#place'),'강변 난간');await shot('river');
  await key('1');
  await key('F3');await page.waitForFunction(()=>+document.getElementById('rate-number').textContent>0);
  await shot('rate');
  await key('F2');assert.deepEqual(await size(),[1366,768]);
  await key('F2');assert.deepEqual(await size(),[960,540]);
  await key('k');await page.click('#graphics');await shot('menu');
  await page.click('#bench-button');
  assert.ok(await page.isVisible('#measuring'));
  await key('y');await key('F2');await key('Escape');
  assert.equal(await page.textContent('#place'),'침수 선로');
  assert.deepEqual(await size(),[960,540]);
  await key('F2');assert.deepEqual(await size(),[1366,768]);
  await key('F3');assert.equal(await page.isVisible('#rate'),false);
  await key('F8');
  await page.setViewportSize({width:1280,height:720});
  await page.waitForSelector('#measuring',{state:'hidden'});
  assert.equal(await page.textContent('#place'),'침수 선로');
  await key('n');await key('f');
  await page.click('#scene');await page.waitForTimeout(220);
  const locked=await page.evaluate(()=>!!document.pointerLockElement);
  await key('F8');await page.waitForSelector('#measuring',{state:'visible'});
  if(process.argv.includes('--short')){await page.waitForTimeout(2250);await shot('run')}
  const state=await page.evaluate(()=>({locked:!!document.pointerLockElement,errors:document.querySelector('#loading').hidden}));
  assert.equal(state.locked,false);
  console.log('FPS, settings, resume from cancellation and resize passed',locked);
  if(process.argv.includes('--short')){await key('Escape');assert.deepEqual(issues,[])}
  else{
    await page.waitForSelector('#bench-results[open]',{timeout:145000});
    assert.equal(await page.textContent('#place'),'터널 안쪽');
    assert.equal(await page.getAttribute('#torch','aria-pressed'),'true');
    const shown=await page.evaluate(()=>({summary:document.querySelector('#bench-summary').innerText,meta:document.querySelector('#bench-info').textContent,
      count:document.querySelectorAll('#bench-areas tr').length,stats:document.querySelector('#bench-areas').innerText,
      graphics:document.querySelector('#bench-gpu').textContent,info:document.querySelector('#bench-foot').textContent}));
    assert.equal(shown.count,6);
    await shot('result');
    await key('Escape');await page.waitForSelector('#bench-results',{state:'hidden'});
    await key('F8');await page.click('#bench-stop');assert.equal(await page.isVisible('#measuring'),false);
    assert.deepEqual(issues,[]);
    writeFileSync(dir+'/'+channel+'.json',JSON.stringify({channel,locked,issues,shown},null,2));
    console.log(shown);
  }
} finally{await browser.close()}
