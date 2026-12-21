// Exercise the same single HTML file opened from disk, with no server.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {returnTrip} from './tunnel-route.mjs';
import {STOPS as PLATFORM} from '../src/scene/plan.mjs';
import {SURFACE_VIEWS} from '../src/scene/quay-plan.mjs';
const STOPS=[...PLATFORM,...SURFACE_VIEWS];
import {checkLamps} from './check-lamps.mjs';
import {checkFinishes,finishViews} from './check-finish.mjs';
import {parseView,reproduce} from './replay-view.mjs';
import {checkLight,cameraState,checkCycle} from './check-light.mjs';
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const preview=process.argv[2];
if(preview&&!['test','detail'].includes(preview))throw Error('Use test, detail, or no argument for the offline release');
const url=pathToFileURL(process.env.CM_HTML||process.cwd()+'/'+(preview?'.work/'+preview+'.html':'index.html')).href;
const folder=process.env.CM_CHECK_FOLDER||(preview?'.work/check-'+preview:process.env.BROWSER==='msedge'?'.work/edge-release':'.work/relay/offline');
mkdirSync(folder,{recursive:true});mkdirSync('.work',{recursive:true});
const errors=[];
async function load(config,hash=''){
  const page=await browser.newPage(config);
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(url+hash);
  await page.waitForFunction(()=>document.body.dataset.ready==='yes'||document.querySelector('#loading')?.textContent.includes('열 수 없습니다'));
  assert.equal(await page.getAttribute('body','data-ready'),'yes',errors.join('\n')||'offline viewer did not start');
  return page;
}
try{
  const page=await load({viewport:{width:1672,height:941}},'#review');
  const info=await page.evaluate(()=>({
    hash:window.review.view.meta.hash,profile:window.review.view.meta.profile,
    exposure:window.review.view.uniforms.exposure.value
  }));
  assert.equal(info.profile.paths,preview==='test'?24:preview==='detail'?96:768);
  // Compare the original framebuffers before making any external captures.
  // Each switch is also exercised via the physical keyboard in the photo pass.
  const repeat=[],finishCases=[];
  for(const [i,s] of STOPS.entries()){
    await page.keyboard.press(s.key||String(i+1));
    repeat.push(await checkCycle(page,'G',s.name));
    if(i===0)repeat.push(await checkCycle(page,'L'));
  }
  for(const [view,button] of finishViews){
    await page.keyboard.press(view);
    finishCases.push(await checkCycle(page,button));
  }
  const metrics={...await checkLight(page,folder),repeat};
  const shots=['platform','name','light','pool','stairs','tunnel','breach','reflection','stair-ceiling','fixture','steel','mouth','panel','water','wreck','exit','river','relief'];
  for(const [i,s] of STOPS.entries()){
    await page.keyboard.press(s.key||String(i+1));
    const pose=await page.evaluate(()=>[...window.review.view.camera.position.toArray()]);
    assert.ok(pose.every((x,j)=>Math.abs(x-s.p[j])<.001),s.name);
    await page.screenshot({path:folder+'/'+shots[i]+'.jpg',quality:95});
    if(i!==0){
      const start=await cameraState(page);
      const original=await page.screenshot();
      await page.keyboard.press('g');
      assert.deepEqual(await cameraState(page),{...start,layers:[1,1,0]});
      await page.screenshot({path:folder+'/'+shots[i]+'-no-bounce.jpg',quality:95});
      assert.ok(!(await page.screenshot()).equals(original),'bounce missing from '+s.name);
      await page.keyboard.press('g');
      assert.deepEqual(await cameraState(page),start,'comparison moved the camera at '+s.name);
    }
  }
  // No access to the user's clipboard during checks. Verify the page's own
  // serialized position, heading, perspective and display options instead.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async text=>{window.reportedView=text}
  }}));
  await page.keyboard.press('[');
  const onPlatform=await cameraState(page);
  for(const zoom of [1.5,4,1]){
    await page.keyboard.press('z');
    assert.equal(await page.evaluate(()=>window.review.view.camera.zoom),zoom);
    const state=await cameraState(page);
    assert.deepEqual(state.fixed.slice(0,16),onPlatform.fixed.slice(0,16),'lens moved the walker');
    if(zoom===1)assert.deepEqual(state,onPlatform);
    else await page.screenshot({path:folder+'/fixture-'+zoom+'x.jpg',quality:95});
  }
  await page.keyboard.press('z');
  await page.keyboard.press('z');
  await page.keyboard.press('p');
  const closeReport=parseView(await page.evaluate(()=>window.reportedView));
  assert.equal(closeReport.zoom,4);
  const magnified=await cameraState(page);
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(()=>window.review.view.camera.zoom),1);
  await reproduce(page,closeReport);
  const replayed=await cameraState(page);
  assert.ok(magnified.fixed.every((v,i)=>Math.abs(v-replayed.fixed[i])<.00006));
  await page.keyboard.press('9');
  await page.keyboard.press('r');
  await page.keyboard.press('p');
  const savedView=parseView(await page.evaluate(()=>window.reportedView));
  const beforeReport=await cameraState(page);
  await page.keyboard.press('0');await page.keyboard.press('1');
  await reproduce(page,savedView);
  const afterReport=await cameraState(page);
  assert.ok(beforeReport.fixed.every((x,i)=>Math.abs(x-afterReport.fixed[i])<.00006));
  assert.ok(await page.evaluate(()=>!window.review.view.uniforms.reflections.value));
  await page.keyboard.press('0');await page.keyboard.press('1');
  const surfaces=await checkFinishes(page,folder,finishCases);
  const lampPoses=await checkLamps(page,folder);
  await page.keyboard.press('6');
  const dark=await page.screenshot();
  await page.keyboard.press('f');
  await page.waitForFunction(()=>window.review.view.torch.intensity>0);
  await page.waitForTimeout(220);
  const lit=await page.screenshot({path:folder+'/torch.jpg',quality:95,type:'jpeg'});
  assert.ok(lit.length>10000);
  const torch=await page.screenshot();
  assert.ok(!dark.equals(torch),'torch must change the view');
  await page.keyboard.press('g');
  assert.deepEqual(await page.evaluate(()=>[...window.review.view.uniforms.layers.value.toArray(),window.review.view.torch.intensity]),[1,1,0,48]);
  await page.keyboard.press('g');
  await page.keyboard.press('f');
  await page.keyboard.press('1');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>window.review.walker.z<-.46);
  await page.keyboard.up('w');
  await page.keyboard.down('c');
  await page.waitForFunction(()=>window.review.walker.eyeY<1.075);
  await page.keyboard.up('c');
  await page.waitForFunction(()=>window.review.walker.eyeY>1.55);
  await page.keyboard.press('1');
  await page.keyboard.press('e',{delay:350});
  assert.ok((await page.evaluate(()=>window.review.walker.yaw))<.27);
  await page.keyboard.press('1');
  const route=await page.evaluate(tunnel=>{
    const {walker:w}=window.review;
    return [[-1,3],[-1.6,12.8],[-14,12.8],[-.35,12.8],[-.35,47.4],...tunnel,[-.35,47.4],[-.35,0],[0,0]].map(([x,s])=>{
      w.walk(x-w.x,-s-w.z);
      return [w.x,w.floor,w.z,x,s];
    });
  },returnTrip);
  for(const [x,,z,a,b] of route)assert.ok(Math.hypot(x-a,z+b)<.005);
  console.log(STOPS.length,'bookmarks, round trip, flashlight, crouch and keyboard controls passed');
  await page.close();
  const desktop=await load({viewport:{width:1280,height:720}},'#free');
  await desktop.screenshot({path:'.work/welcome.png'});
  await desktop.click('#compare');
  await desktop.click('#effects button:nth-child(1)');
  assert.equal(await desktop.getAttribute('#effects button:nth-child(1)','aria-checked'),'false');
  await desktop.click('#effects button:nth-child(2)');
  assert.equal(await desktop.getAttribute('#effects button:nth-child(2)','aria-checked'),'false');
  await desktop.click('#finishes button:nth-child(2)');
  assert.equal(await desktop.getAttribute('#finishes button:nth-child(2)','aria-pressed'),'true');
  await desktop.click('#all');
  assert.equal(await desktop.getAttribute('#effects button:nth-child(1)','aria-checked'),'true');
  assert.equal(await desktop.getAttribute('#effects button:nth-child(2)','aria-checked'),'true');
  assert.equal(await desktop.getAttribute('#sound','aria-pressed'),'false');
  await desktop.click('#bounce');
  assert.equal(await desktop.getAttribute('#bounce','aria-pressed'),'false');
  await desktop.click('#compare');
  assert.ok(await desktop.isVisible('#lights'));
  assert.equal(await desktop.getAttribute('#switches div:last-child [role=switch]','aria-checked'),'false');
  await desktop.click('#switches div:nth-child(3) [aria-pressed]');
  await desktop.screenshot({path:'.work/lights.png'});
  assert.deepEqual(await desktop.locator('#switches [role=switch]').evaluateAll(rows=>rows.map(b=>b.getAttribute('aria-checked'))),['false','false','true']);
  await desktop.click('#all');
  assert.deepEqual(await desktop.locator('#switches [role=switch]').evaluateAll(rows=>rows.map(b=>b.getAttribute('aria-checked'))),['true','true','true']);
  await desktop.click('#location');
  assert.equal(await desktop.isVisible('#lights'),false);await desktop.click('#places button:nth-child(5)');
  assert.equal(await desktop.textContent('#place'),STOPS[4].name);
  await desktop.click('#help');
  assert.ok(await desktop.isVisible('#guide'));
  await desktop.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async()=>{throw new Error('Unavailable')}
  }}));
  await desktop.click('#copy-view');
  assert.ok(await desktop.isVisible('#manual-copy'));
  const fallback=parseView(await desktop.inputValue('#manual-copy'));
  assert.equal(fallback.width,1280);
  assert.ok(fallback.pos.every((n,i)=>Math.abs(STOPS[4].p[i]-n)<.0001));
  await desktop.keyboard.press('Escape');
  await desktop.click('#scene');
  await desktop.waitForTimeout(230);
  assert.equal(await desktop.getAttribute('#sound','aria-pressed'),'true');
  await desktop.keyboard.press('m');
  assert.equal(await desktop.getAttribute('#sound','aria-pressed'),'false');
  const locked=await desktop.evaluate(()=>!!document.pointerLockElement);
  if(locked){
    await desktop.keyboard.press('g');
    assert.equal(await desktop.getAttribute('#bounce','aria-pressed'),'false');
    await desktop.keyboard.press('0');
    await desktop.mouse.move(520,348);await desktop.mouse.move(640,400);
    await desktop.evaluate(()=>document.exitPointerLock());
    await desktop.waitForFunction(()=>!document.body.classList.contains('locked'));
    assert.equal(await desktop.textContent('#place'),'자유 이동');
  }
  console.log('desktop, location menu and mouse lock',locked);
  await desktop.close();
  const phone=await load({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1},'#free');
  await phone.screenshot({path:'.work/mobile-intro.png'});
  await phone.tap('#bounce');
  assert.equal(await phone.textContent('#bounce-state'),'끔');
  await phone.tap('#compare');
  await phone.screenshot({path:'.work/mobile-control.png'});
  await phone.tap('#switches div:last-child [role=switch]');
  assert.equal(await phone.textContent('#bounce-state'),'켬');
  await phone.tap('#compare');
  await phone.tap('#location');await phone.tap('#places button:last-child');
  assert.equal(await phone.textContent('#place'),STOPS.at(-1).name);
  await phone.tap('#location');await phone.tap('#places button:nth-child(7)');
  assert.equal(await phone.textContent('#place'),STOPS[6].name);
  await phone.tap('#location');await phone.tap('#places button:nth-child(4)');
  assert.equal(await phone.textContent('#place'),STOPS[3].name);
  await phone.tap('#duck');assert.equal(await phone.textContent('#duck'),'낮추기');
  await phone.tap('#torch');assert.equal(await phone.getAttribute('#torch','aria-pressed'),'true');
  await phone.tap('#location');await phone.tap('#places button:first-child');
  const cdp=await phone.context().newCDPSession(phone);
  const drag=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  const pad=await phone.locator('#pad').boundingBox();
  await drag('touchStart',[{x:pad.x+52,y:pad.y+14}]);
  await phone.waitForFunction(()=>document.querySelector('#place').textContent==='자유 이동');
  await drag('touchEnd',[]);
  await phone.screenshot({path:'.work/mobile.png'});
  await phone.setViewportSize({width:844,height:390});
  await phone.tap('#compare');
  await phone.screenshot({path:'.work/mobile-wide.png'});
  await phone.tap('#all');
  await phone.tap('#compare');
  for(const [width,height] of [[844,390],[320,568]]){
    await phone.setViewportSize({width,height});
    await phone.tap('#location');
    assert.ok(await phone.evaluate(()=>{
      const list=document.getElementById('places').getBoundingClientRect();
      return list.top>document.querySelector('header').getBoundingClientRect().bottom&&list.right<innerWidth;
    }),'locations menu overlaps the heading');
    await phone.tap('#places button:nth-child(10)');
    assert.equal(await phone.textContent('#place'),STOPS[9].name);
  }
  await phone.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async text=>{window.reportedView=text}
  }}));
  await phone.tap('#compare');
  await phone.tap('#lens button[data-zoom="4"]');
  assert.equal(await phone.isVisible('#lights'),false);
  await phone.tap('#help');await phone.tap('#copy-view');
  await phone.waitForFunction(()=>document.querySelector('#copy-state').textContent.includes('복사했습니다'));
  const touchReport=parseView(await phone.evaluate(()=>window.reportedView));
  assert.ok(touchReport.width===320&&touchReport.touch);
  assert.equal(touchReport.zoom,4);
  assert.ok(touchReport.pos.every((n,i)=>Math.abs(STOPS[9].p[i]-n)<.0001));
  await phone.screenshot({path:'.work/mobile-copy.png'});
  await phone.tap('#help');
  const fits=await phone.evaluate(()=>document.querySelector('header').getBoundingClientRect().right+4<=document.querySelector('nav').getBoundingClientRect().left);
  assert.ok(fits,'phone header overlap');
  assert.deepEqual(errors,[]);
  writeFileSync(folder+'/check.json',JSON.stringify({browser:browser.version(),...info,metrics,surfaces,lampPoses,locked,positionReplay:{savedView,closeReport,fallback,touchReport},stops:STOPS,networkRequestsAndErrors:errors},null,2)+'\n');
  writeFileSync('.work/walk-check.json',JSON.stringify(route));
  console.log('touch movement and controls passed, no network requests or browser errors');
}finally{await browser.close()}
