import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {blank,CM_SAVE,loadSave} from '../src/game/mission.mjs';
const [infile='index.html',folder='.work/relay/cruise',w='1440',h='810',touch='']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:+w,height:+h},hasTouch:!!touch});
const errors=[],events=[],start=performance.now(),wait=ms=>page.waitForTimeout(ms);
const time=()=>Math.round((performance.now()-start)/10)/100;
const press=c=>page.keyboard.press(c),click=id=>page.locator('#'+id).click({timeout:4250});
const visible=id=>page.locator('#'+id).waitFor({state:'visible',timeout:5910});
const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='yes'||document.querySelector('.error'),null,{timeout:90000});
const save=async()=>loadSave(await page.evaluate(id=>localStorage.getItem(id),CM_SAVE));
async function shot(name,ms=137){
  await wait(ms);
  const log=await page.evaluate(()=>[...document.querySelectorAll('.cm:not([hidden])')].map(e=>e.id));
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:96});
  const data=await save();
  events.push([time(),name,log,data?.leg]);
  console.log(time(),name,log,data?.leg);
  assert.deepEqual(errors,[]);
}
page.on('pageerror',e=>{errors.push(e.message);console.log('page',e)});
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('request '+r.url())});
try{
  const checkpoint=touch?null:JSON.stringify({...blank(),stage:1,seconds:55,found:1});
  const unchanged=async()=>assert.equal(await page.evaluate(id=>localStorage.getItem(id),CM_SAVE),checkpoint);
  if(checkpoint)await page.addInitScript(({id,checkpoint})=>{
    if(localStorage.getItem('cruise-tested'))return;
    localStorage.setItem(id,checkpoint);localStorage.setItem('cruise-tested','1');
  },{id:CM_SAVE,checkpoint});
  await page.goto(pathToFileURL(resolve(infile)).href);await ready();await shot('cover',500);
  await click('cruise');await visible('afloat');await shot('open',3123);await unchanged();
  const auto=()=>page.getAttribute('#auto-sail','aria-pressed');
  assert.equal(await auto(),'true');
  await click('auto-sail');assert.equal(await auto(),'false');
  if(touch)await page.tap('#auto-sail');else await press('Space');
  assert.equal(await auto(),'true');
  await page.waitForFunction(()=>document.querySelector('#light-name').textContent.startsWith('2 /'),null,{timeout:39000});
  await wait(1906);
  if(touch)await page.tap('#whistle');else await press('e');
  await shot('birds',1840);await unchanged();
  await click('aft-camera');await shot('cockpit',1137);await click('aft-camera');
  await page.locator('#walk-pier').waitFor({state:'visible',timeout:92000});
  await shot('docked',903);await unchanged();
  if(touch)await page.tap('#walk-pier');else await press('b');
  await visible('afloat');await shot('ashore',1293);assert.equal(await page.innerText('#which-bank'),'강나루');
  await page.keyboard.down('w');await visible('touch-pair');await page.keyboard.up('w');
  await click('touch-pair');await visible('keepsake');await shot('inspect');await click('pocket');
  await click('open-chart');await shot('options');
  assert.ok(await page.isHidden('#shore-leave'));
  await click('cruise-again');await visible('afloat');await shot('restart',1478);
  await unchanged();assert.equal(await auto(),'true');
  await click('open-chart');await click('harbour-menu');await visible('cover');await shot('title');
  await unchanged();await page.reload();await ready();await unchanged();
  await click('play');await visible('overlay');await shot('continue');
  assert.equal((await save()).stage,touch?0:1);
  assert.deepEqual(errors,[]);console.log('pass');
}catch(e){await shot('failure').catch(()=>{});throw e}
finally{
  writeFileSync(folder+'/cruise.json',JSON.stringify({app:createHash('sha256').update(readFileSync(infile)).digest('hex'),browser:browser.version(),touch:!!touch,width:+w,height:+h,events,errors},null,2)+'\n');
  await browser.close();
}
