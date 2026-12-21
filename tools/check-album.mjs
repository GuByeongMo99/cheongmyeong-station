// Uses two on-foot checkpoints. Apply the actual zoom, movement and look
// controls. Test readback, persistence and the user's confirmed reset flow.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {CM_SAVE,blank,discoveries,spawns} from '../src/game/mission.mjs';
const [file='index.html',folder='.work/relay/album',wide='1366',height='768']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:+wide,height:+height}});
const errors=[],entries=[];
// Record a displayed pose through the player's P command. A private
// clipboard stand-in keeps this diagnostic out of the user's clipboard.
await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{async writeText(t){window.pose=t}}}));
async function measure(){
 await press('p');const s=await page.evaluate(()=>window.pose);
 console.log(s);
 const [x,y,z,left,up]=s.match(/위치 (.*)°/)[1].match(/-?\d+(?:\.\d+)?/g).map(Number);
 yaw=left*Math.PI/180;pitch=up*Math.PI/180;
 return [x,y,z];
}
const wait=ms=>page.waitForTimeout(ms),press=c=>page.keyboard.press(c),click=id=>page.locator('#'+id).click({timeout:4500});
const visible=id=>page.locator('#'+id).waitFor({state:'visible',timeout:5200});
const shot=async name=>{await wait(126);await page.screenshot({path:folder+'/'+name+'.jpg',quality:96})};
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('request '+r.url())});
const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='yes'||document.querySelector('.error'),null,{timeout:90000});
const save=()=>page.evaluate(id=>JSON.parse(localStorage.getItem(id)),CM_SAVE);
async function checkpoint(value,first=false){
 if(first){
  await page.addInitScript(([id,data])=>{if(!localStorage.getItem(id))localStorage.setItem(id,JSON.stringify(data))},[CM_SAVE,value]);
  await page.goto(pathToFileURL(resolve(file)).href);
 }else{
  await click('menu-return');
  await page.evaluate(([id,data])=>localStorage.setItem(id,JSON.stringify(data)),[CM_SAVE,value]);
  await page.reload();
 }
 await ready();await click('play');await visible('overlay');
 await page.mouse.click(+wide*.57,+height*.57);await wait(165);
 assert.ok(await page.evaluate(()=>!!document.pointerLockElement));
}
const direction=([x,y,z],[a,b,c])=>[Math.atan2(x-a,z-c),Math.atan2(b-y,Math.hypot(x-a,z-c))];
let yaw,pitch;
async function turn([a,b],factor=1){
 const scale=.00215/factor;
 const dx=Math.round((yaw-a)/scale),dy=Math.round((pitch-b)/scale);
 await page.evaluate(([x,y])=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:x,movementY:y})),[dx,dy]);
 yaw-=dx*scale;pitch-=dy*scale;
}
async function inspect(i,at){
 const item=discoveries[i];
 await turn(direction(at,item.at),4);
 await page.waitForFunction(([id,i])=>localStorage.getItem(id+'.photo'+i)?.startsWith('data:image/jpeg;base64,'),[CM_SAVE,i],{timeout:3300});
 const src=await page.evaluate(key=>localStorage.getItem(key),CM_SAVE+'.photo'+i);
 const jpg=Buffer.from(src.split(',')[1],'base64');
 assert.ok(jpg.length>6000);
 writeFileSync(folder+'/plate-'+i+'.jpg',jpg);
 entries.push({i,bytes:jpg.length,name:item.name,found:(await save()).found});
 console.log(entries.at(-1));await shot('at-'+i);
}
try{
 await checkpoint({...blank(),stage:1},true);
 const a=spawns[1],p=[-1.45,1.63,-17.1];
 [yaw,pitch]=direction(a.p,a.look);await turn(direction(a.p,p));
 await wait(315);await page.keyboard.down('w');
 await wait(Math.hypot(p[0]-a.p[0],p[2]-a.p[2])*1000/2.34);
 await page.keyboard.up('w');await wait(485);await press('z');await press('z');await inspect(0,await measure());
 await press('Tab');await visible('journal');
 await checkpoint({...await save(),stage:7,frequency:1015,angles:Array(12).fill(0)});
 const b=spawns[7];[yaw,pitch]=direction(b.p,b.look);
 await press('z');await press('z');
 for(const i of [1,2,3])await inspect(i,await measure());
 assert.equal((await save()).found,15);await press('Tab');await visible('journal');await shot('journal');
 await press('v');await visible('album');await shot('album');
 for(const i of [1,2,3,0]){
  await press('ArrowRight');assert.equal(await page.textContent('#print-title'),discoveries[i].name);
  if(i===1)await shot('bus');
 }
 await press('Escape');await click('menu-return');await page.reload();await ready();await click('play');await press('Tab');
 assert.equal(await page.locator('#contact-sheet button:enabled').count(),4);
 await page.setViewportSize({width:390,height:805});await shot('vertical');
 await page.locator('#contact-sheet button').nth(2).click();await shot('vertical-image');
 await click('print-prev');assert.equal(await page.textContent('#print-title'),discoveries[1].name);
 await click('album-close');await click('menu-return');await click('restart');await click('never');
 assert.equal((await save()).found,15);
 await click('restart');await click('again');await visible('overlay');assert.equal((await save()).found,0);
 assert.equal(await page.evaluate(id=>Object.keys(localStorage).some(k=>k.startsWith(id+'.photo')),CM_SAVE),false);
 assert.deepEqual(errors,[]);console.log('pass');
}catch(e){await shot('failure').catch(()=>{});console.error(errors);throw e}
finally{
 writeFileSync(folder+'/album.json',JSON.stringify({app:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),entries,errors},null,2)+'\n');
 await browser.close();
}
