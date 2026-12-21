import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {blank,CM_SAVE,loadSave} from '../src/game/mission.mjs';
const [infile='index.html',folder='.work/relay/sea-check',w='1440',h='810',touch='']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:+w,height:+h},hasTouch:!!touch});
const errors=[],events=[],start=performance.now(),wait=ms=>page.waitForTimeout(ms);
const time=()=>Math.round((performance.now()-start)/10)/100;
const press=c=>page.keyboard.press(c),click=id=>page.locator('#'+id).click({timeout:4250});
const visible=id=>page.locator('#'+id).waitFor({state:'visible',timeout:5910});
const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='yes'||document.querySelector('.error'),null,{timeout:90000});
const save=async()=>loadSave(await page.evaluate(id=>localStorage.getItem(id),CM_SAVE));
const at=i=>page.waitForFunction(n=>JSON.parse(localStorage.getItem('cm.two-lights.v1')).leg>=n,i,{timeout:34600});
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
  // Start with an old on-foot save. Subsequent loads use only what the
  // game writes through its normal checkpoint path.
  const checkpoint={...blank(),stage:7,seconds:236,frequency:1015,angles:Array(12).fill(0)};
  for(const old of ['leg','aboard','home'])delete checkpoint[old];
  await page.addInitScript(({id,checkpoint})=>{if(!localStorage.getItem(id))localStorage.setItem(id,JSON.stringify(checkpoint))},{id:CM_SAVE,checkpoint});
  await page.goto(pathToFileURL(resolve(infile)).href);await ready();await click('play');
  await visible('overlay');await shot('radio',485);
  if(touch){await click('objective');await click('book-sail')}
  else await press('b');
  await visible('afloat');await shot('sea',1595);
  assert.equal((await save()).aboard,true);
  if(touch){
    const pad=page.locator('#pad');assert.ok(await pad.isVisible());
    const b=await pad.boundingBox();await page.mouse.move(b.x+b.width*.5,b.y+9);await page.mouse.down();await wait(1109);await page.mouse.up();
    await click('aft-camera');await click('lens-sail');await click('center-sail');
  }else{
    await page.keyboard.down('w');await page.keyboard.down('a');await wait(324);
    await page.keyboard.up('a');await wait(1389);await page.keyboard.up('w');
    await page.mouse.move(+w*.46,+h*.65);await page.mouse.down();
    await page.mouse.move(+w*.48,+h*.53,{steps:10});await page.mouse.up();await shot('helm');
    await press('c');await press('r');await press('h');await shot('photo');await press('h');
  }
  assert.notEqual(await page.innerText('#knots'),'0 km/h');
  await click('open-chart');await shot('chart');await click('steady-deck');await click('steady-deck');
  await click('return-deck');await click('auto-sail');
  await at(1);await shot('one',1233);
  await click('open-chart');await visible('chart');await click('harbour-menu');
  await page.reload();await ready();await click('play');await visible('afloat');
  assert.equal((await save()).leg,1);await shot('resume',1543);
  await click('open-chart');await click('last-buoy');await visible('afloat');
  if(!touch)await press('c');await click('auto-sail');
  await at(2);await shot('ferry',553);
  await shot('span',7300);
  await at(3);await shot('three',2900);
  await at(4);await shot('four',3200);
  await at(5);await shot('home',2438);
  await click('whistle');await wait(690);await click('whistle');
  assert.ok((await save()).home);await shot('answered',1651);await shot('sister',9056);
  await page.locator('#roll-call').waitFor({state:'visible',timeout:12600});await shot('roll',1696);
  await click('see-river');await visible('open-chart');
  const lastFrame=await page.evaluate(id=>localStorage.getItem(id+'.photo5'),CM_SAVE);
  assert.ok(lastFrame?.startsWith('data:image/jpeg;base64,')&&lastFrame.length>8000);
  writeFileSync(folder+'/last-frame.jpg',Buffer.from(lastFrame.split(',')[1],'base64'));
  await page.reload();await ready();await click('play');await visible('afloat');await shot('reunion',1580);
  assert.ok((await save()).home);
  assert.equal(await page.textContent('#light-name'),'강나루 도착');
  assert.equal(await page.evaluate(id=>localStorage.getItem(id+'.photo5'),CM_SAVE),lastFrame);
  await click('open-chart');await click('shore-leave');
  await visible('overlay');await shot('station');await click('objective');await shot('journal');
  const data=await save();
  assert.equal(data.home,true);assert.equal(data.aboard,false);assert.equal(data.found,0);
  await click('book-sail');await wait(137);assert.equal((await save()).leg,0);
  assert.deepEqual(errors,[]);console.log('pass');
}catch(e){await shot('failure').catch(()=>{});throw e}
finally{
  writeFileSync(folder+'/voyage.json',JSON.stringify({app:createHash('sha256').update(readFileSync(infile)).digest('hex'),browser:browser.version(),touch:!!touch,width:+w,height:+h,events,errors},null,2)+'\n');
  await browser.close();
}
