// A black-box rehearsal. Navigation follows the publicly displayed compass,
// never reads the walker's coordinates or edits the save. --third uses V.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {CM_SAVE,CALL,loadSave} from '../src/game/mission.mjs';
import {circuit,initial,fixed} from '../src/game/circuit.mjs';
const [file='index.html',folder='.work/relay/adventure',wide='1440',height='810']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:+wide,height:+height}});
const errors=[],status=[],captures=[];
const start=Date.now(),seconds=()=>Math.round((Date.now()-start)/10)/100;
const pause=ms=>page.waitForTimeout(ms),press=c=>page.keyboard.press(c),click=id=>page.locator('#'+id).click({timeout:3500});
const visible=id=>page.locator('#'+id).waitFor({state:'visible',timeout:5500});
const camera=mode=>page.waitForFunction(m=>document.body.dataset.camera===m,mode,{timeout:5500});
const save=async()=>loadSave(await page.evaluate(id=>localStorage.getItem(id),CM_SAVE));
const shot=async name=>{await pause(88);await page.screenshot({path:folder+'/'+name+'.jpg',quality:96});captures.push(name)};
const log=(caption,data='')=>{status.push([seconds(),caption,data]);console.log(seconds(),caption,data)};
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('request '+r.url())});
const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='yes'||document.querySelector('.error'),null,{timeout:90000});
async function navigate(expect){
  if(!await page.evaluate(()=>!!document.pointerLockElement)){
    await page.mouse.click(+wide*.51,+height*.44);await pause(152);
  }
  const lock=await page.evaluate(()=>!!document.pointerLockElement);
  if(!lock)throw Error('Need pointer lock for this desktop test');
  const trip=await page.evaluate(async expect=>{
    const $=id=>document.getElementById(id),begin=performance.now(),history=[];
    const event=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    function steer(start){
      const deg=parseFloat($('bearing-arrow').style.transform.slice(7)),rad=deg*Math.PI/180;
      const delta=Math.atan2(Math.sin(rad),Math.cos(rad));
      const dx=Math.round(Math.max(-280,Math.min(280,delta/.00215)));
      if(dx)document.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,movementY:0}));
      return Math.abs(delta);
    }
    const tick=()=>Math.round((performance.now()-begin)/10)/100;
    let last='',success=false,go=false,run=false,settled=0;
    try{
      while(performance.now()-begin<26500){
        const label=$('course-name').textContent,d=$('course-range').textContent;
        if(label!==last){
          history.push([label,d,tick()]);last=label;
        }
        const canUse=!$('interact').hidden&&$('interact').textContent.includes(expect);
        const angle=steer();
        // Keep facing the object until the player's momentum has settled.
        // A one-frame glimpse on the edge of the view is not a usable stop.
        if(canUse&&angle<.065){
          if(!settled)settled=performance.now();
          if(performance.now()-settled>=220){success=true;break}
        }else settled=0;
        if(go!==(!canUse&&angle<.52)){go=!go;event(go?'keydown':'keyup','KeyW')}
        const sprint=go&&parseFloat(d)>3.5&&angle<.317;
        if(run!==sprint){run=sprint;event(run?'keydown':'keyup','ShiftLeft')}
        await frame();
      }
    }finally{event('keyup','KeyW');event('keyup','ShiftLeft')}
    await frame();return {history:history.slice(-12),success,distance:$('course-range').textContent,elapsed:tick()};
  },expect);
  log(expect,trip);await pause(316);
  assert.equal(trip.success,true,'did not reach '+expect);
  assert.ok((await page.locator('#interact').innerText()).includes(expect));
}
try{
  await page.goto(pathToFileURL(resolve(file)).href,{timeout:60000});
  await ready();assert.deepEqual(errors,[]);
  log('ready',browser.version());await pause(1190);await camera('title');await shot('title');
  await press('Enter');await visible('overlay');await camera('first');await shot('start');
  if(process.argv.includes('--third')){
    await press('v');await camera('third');await shot('follow');log('third');
  }
  await navigate('수신기');await shot('receiver');await press('Space');
  assert.equal((await save()).stage,1);await pause(166);
  await navigate('기록 읽기');await shot('post');await press('Space');await visible('ledger');await shot('paper');
  assert.equal((await save()).stage,2);await press('Space');
  await pause(223);await press('f');await visible('overlay');
  await navigate('퓨즈 꺼내기');await shot('spare');await press('Space');
  assert.equal((await save()).stage,3);await pause(257);
  await navigate('퓨즈 끼우기');await shot('insert');await press('Space');
  assert.equal((await save()).stage,4);await pause(321);await press('Space');
  await visible('switchroom');await shot('board');
  const cells=page.locator('#board button');
  assert.equal(await cells.count(),12);
  for(const i of fixed)assert.ok(await cells.nth(i).isDisabled());
  await press('Space');
  const partial=await save();assert.notDeepEqual(partial.angles,initial);
  await press('Escape');await press('Tab');await visible('journal');await shot('journal');
  await click('menu-return');await visible('cover');
  await page.reload();await ready();log('restart');await press('Enter');await visible('overlay');await pause(298);
  assert.deepEqual((await save()).angles,partial.angles);
  await press('Space');await visible('switchroom');
  for(const [i,q] of partial.angles.entries()){
    for(let j=0;j<(4-q)%4;j++)await cells.nth(i).click({timeout:2000});
  }
  const done=await save();
  assert.ok(circuit(done.angles).complete);
  assert.equal(done.stage,5);log('power');
  await shot('live');await visible('overlay');await pause(380);await press('f');
  await navigate('출구 열기');await shot('shutter');await press('Space');
  assert.equal((await save()).stage,6);await pause(1230);await shot('opening');
  await navigate('송신하기');await shot('radio');await press('Space');
  await visible('scope');await pause(1221);await shot('aim');
  await press('Space');assert.equal((await save()).stage,6);
  await click('radio-hint');
  const df=CALL-(await save()).frequency;
  for(let j=0;j<Math.abs(df);j++)await press(df>0?'d':'a');
  await pause(112);await shot('frequency');
  assert.equal((await save()).frequency,CALL);
  assert.equal(await page.textContent('#level'),'100%');
  await press('Space');await pause(384);await press('Space');await visible('coda');
  const from=Date.now();
  assert.equal((await save()).stage,7);log('transmission');
  for(const [name,t] of [['flare',4930],['city',13830],['reply',18980],['ending',23500]]){
    await pause(Math.max(0,from+t-Date.now()));await shot(name);
  }
  await press('Enter');await visible('overlay');await pause(236);await shot('after');log('epilogue');
  await press('Tab');await visible('journal');await shot('remember');
  const plate=page.locator('#contact-sheet button').nth(4);
  assert.ok(await plate.isEnabled(),'The answer is in the photo album');
  await plate.click();await visible('album');await shot('picture');
  await press('Escape');await click('menu-return');await click('wander');await visible('location');
  await camera('first');
  await press('i');await pause(400);
  assert.equal(await page.textContent('#place'),'강변 난간');await press('Tab');await visible('cover');await press('Enter');
  await visible('overlay');await camera('first');assert.equal((await save()).stage,7);
  await press('Tab');await visible('journal');await click('menu-return');await click('restart');await click('never');
  assert.equal((await save()).stage,7);
  await click('play');await visible('overlay');
  await navigate('해솔호');await shot('ladder');await press('Space');await visible('afloat');
  assert.ok((await save()).aboard);await pause(1360);await shot('onboard');
  await press('Tab');await click('shore-leave');await visible('overlay');
  assert.equal((await save()).aboard,false);
  assert.deepEqual(errors,[]);
  log('validated',await save());
}catch(e){
  await shot('failure').catch(()=>{});
  console.error(errors);throw e;
}finally{
  writeFileSync(folder+'/walk.json',JSON.stringify({app:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),status,captures,errors},null,2)+'\n');
  await browser.close();
}
