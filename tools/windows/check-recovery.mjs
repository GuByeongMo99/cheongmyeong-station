// Validate failure UI in a disposable browser context. Does not reset a
// system driver, change the user's settings, or affect other WebGL contexts.
import {chromium} from 'playwright-core';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const mode=process.argv[2]||'unsupported';
assert.ok(['unsupported','loss'].includes(mode));
const blocked=mode==='unsupported';
const label=process.argv[3]||mode;
assert.match(label,/^[\w-]+$/);
const args=blocked?['--disable-gpu','--disable-webgl']:['--enable-gpu'];
const result={html:createHash('sha256').update(readFileSync('index.html')).digest('hex'),mode,requests:[],exceptions:[]};
const b=await chromium.launch({headless:true,channel:'msedge',args:[...args,'--mute-audio']});
result.browser=b.version();
try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true});
 p.on('request',r=>{if(/^https?:/.test(r.url()))result.requests.push(r.url())});
 p.on('pageerror',e=>result.exceptions.push(e.message));
 const href=pathToFileURL('index.html').href;
 const open=async()=>{
   await p.goto(href,{timeout:60000});
   await p.waitForFunction(()=>document.body.dataset.ready==='yes'||document.getElementById('loading')?.classList.contains('error'),null,{timeout:60000});
 };
 const hasWebgl=()=>p.evaluate(()=>!!document.getElementById('scene').getContext('webgl2'));
 await open();
 if(blocked){
   assert.equal(await hasWebgl(),false);
 }else{
   assert.equal(await hasWebgl(),true);
   await p.keyboard.press('F2');
   assert.equal(await p.evaluate(()=>localStorage.getItem('cm.video')),'native');
   await p.reload({waitUntil:'load'});
   await p.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:60000});
   assert.equal(await p.getAttribute('#quality button:nth-child(2)','aria-pressed'),'true');
   result.settingRetained=true;
   await p.evaluate(()=>{
      const ext=document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context');
      if(!ext)throw Error('Context loss extension unavailable');
      ext.loseContext();
   });
   await p.waitForSelector('#loading.error',{state:'visible'});
   assert.equal(await p.evaluate(()=>localStorage.getItem('cm.video')),null);
   result.settingCleared=true;
 }
 const message=p.locator('#loading.error');
 assert.ok(await message.isVisible());
 result.message=await message.textContent();
 assert.ok(result.message.includes(blocked?'하드웨어 가속':'다시 실행'));
 await p.screenshot({path:'.work/win/ui/'+mode+'.jpg',quality:91});
 if(!blocked){
   await open();
   assert.ok(await hasWebgl());
   await p.keyboard.press('n');
   assert.equal(await p.textContent('#place'),'터널 안쪽');
   assert.equal(await p.getAttribute('#quality button:first-child','aria-pressed'),'true');
   result.recovered=true;
 }
 assert.deepEqual(result.requests,[]);
 // src/main.mjs deliberately exposes the original initialization error to diagnostics
 // after showing the Korean recovery message. No other error should be present.
 assert.deepEqual(result.exceptions,blocked?['THREE.WebGLRenderer: Error creating WebGL context.']:[]);
 writeFileSync('.work/win/data/'+label+'.json',JSON.stringify(result,null,2)+'\n');
 console.log(result);
}finally{await b.close()}
