import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {blank,CM_SAVE,loadSave} from '../src/game/mission.mjs';
const [infile='index.html',folder='.work/relay/landing',w='1440',h='810',touch='']=process.argv.slice(2);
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
  const checkpoint={...blank(),stage:7,seconds:329,frequency:1015,angles:Array(12).fill(0),
    leg:5,aboard:true,home:true};
  await page.addInitScript(({id,checkpoint})=>{if(!localStorage.getItem(id))localStorage.setItem(id,JSON.stringify(checkpoint))},{id:CM_SAVE,checkpoint});
  await page.goto(pathToFileURL(resolve(infile)).href);await ready();
  await click('play');await visible('afloat');await visible('walk-pier');
  if(touch){await click('open-chart');await click('pier-chart')}else await press('b');
  await shot('arrival',1523);assert.ok((await save()).ashore);
  if(touch){
    const pad=page.locator('#pad'),box=await pad.boundingBox();
    assert.ok(box);
    const session=await page.context().newCDPSession(page);
    const point={x:box.x+box.width*.5,y:box.y+11,radiusX:3,radiusY:3,force:.74,id:0};
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await visible('touch-pair');
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await page.keyboard.down('w');await visible('touch-pair');await page.keyboard.up('w');
  }
  await shot('pair',235);
  if(touch)await click('center-sail');else await press('r');
  await shot('near',264);
  assert.equal(await page.textContent('#action-pier'),'승선권 살펴보기');
  if(touch)await page.tap('#touch-pair');else await press('Space');
  await visible('keepsake');await shot('ticket',1061);assert.ok((await save()).ticket);
  if(touch)await click('pocket');else await press('Enter');
  await shot('pocket',310);await click('open-chart');await shot('break');
  await click('harbour-menu');await page.reload();await ready();await shot('title',580);await click('play');await visible('afloat');
  await shot('resume',1551);assert.equal(await page.innerText('#which-bank'),'강나루');
  assert.ok((await save()).ashore&&(await save()).ticket);
  await click('open-chart');await click('shore-leave');await visible('overlay');await click('objective');await visible('book-pass');
  await shot('journal');const s=await save();assert.ok(!s.ashore&&!s.aboard&&s.home&&s.ticket);
  await click('book-pier');await visible('afloat');await shot('from-journal',1583);
  await click('open-chart');await click('shore-leave');await visible('overlay');await click('objective');
  await click('book-sail');await visible('afloat');assert.equal((await save()).leg,0);
  assert.ok(!(await save()).ashore&&(await save()).ticket);
  assert.deepEqual(errors,[]);console.log('pass');
}catch(e){await shot('failure').catch(()=>{});throw e}
finally{
  writeFileSync(folder+'/landing.json',JSON.stringify({app:createHash('sha256').update(readFileSync(infile)).digest('hex'),browser:browser.version(),touch:!!touch,width:+w,height:+h,events,errors},null,2)+'\n');
  await browser.close();
}
