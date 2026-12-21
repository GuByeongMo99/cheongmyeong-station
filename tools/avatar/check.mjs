import {session,fileLink} from '../face/node.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {blank,CM_SAVE} from '../../src/game/mission.mjs';

const [path='index.html',out='.work/avatar/controls',json=out+'/verification.json']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const report={html:createHash('sha256').update(readFileSync(path)).digest('hex'),inputs:[],screens:[]};
const url=fileLink(path);
await session(async(page,errors)=>{
  page.setDefaultTimeout(6800);
  const wait=ms=>page.waitForTimeout(ms);
  const press=key=>page.keyboard.press(key);
  const hold=async(key,ms)=>{await page.keyboard.down(key);await wait(ms);await page.keyboard.up(key)};
  const click=id=>page.locator('#'+id).click();
  const text=id=>page.locator('#'+id).textContent();
  const shown=id=>page.locator('#'+id).isVisible();
  const save=()=>page.evaluate(id=>localStorage.getItem(id),CM_SAVE);
  const camera=async view=>{
    await page.waitForFunction(v=>document.body.dataset.camera===v,view);
    report.inputs.push(view);
  };
  const ready=async()=>{
    await page.waitForSelector('body[data-ready=yes],#loading.error',{timeout:90000});
    assert.ok(!await page.locator('#loading.error').count(),'failed to load');
    assert.equal(await page.evaluate(()=>!!window.review),false);
  };
  const shot=async name=>{
    await wait(169);
    await page.screenshot({path:resolve(out,name+'.jpg'),quality:95});
    report.screens.push(name);
  };
  const checkTargets=async(...ids)=>{
    const failures=await page.evaluate(ids=>ids.filter(id=>{
      const item=document.getElementById(id);
      const r=item.getBoundingClientRect();
      const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.width<22||r.height<20||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!item.contains(top);
    }),ids);
    assert.deepEqual(failures,[],'unreachable targets '+failures.join(', '));
  };
  await page.goto(url);await ready();await wait(1200);await camera('title');
  assert.equal(await save(),null);
  await shot('start');await checkTargets('play','wander','find-survivor','cruise');
  await click('find-survivor');await camera('portrait');
  assert.equal(await text('outfit-title'),'한도윤');
  assert.equal(await page.locator('#meet,#dialogue').count(),0);
  await checkTargets('outfit-frame','outfit-close','outfit-play');
  await shot('face');
  await press('z');assert.equal(await text('outfit-next'),'얼굴');
  await page.mouse.move(420,330);await page.mouse.down();
  await page.mouse.move(805,330,{steps:14});await page.mouse.up();await shot('rear');
  for(let i=0;i<4;i++)await page.mouse.wheel(0,-180);
  await page.waitForFunction(()=>document.querySelector('#outfit-next').textContent==='전신');
  await press('Escape');await camera('title');assert.equal(await save(),null);
  await click('find-survivor');await click('outfit-play');
  await camera('first');assert.equal(JSON.parse(await save()).stage,0);
  await checkTargets('field-view','objective','field-torch','field-zoom');await shot('story');
  await press('v');await camera('third');await shot('follow');
  assert.ok(await shown('trainer')&&!await shown('feedback'),'view change overlaps the movement tutorial');
  assert.equal(await text('field-view span'),'3인칭');
  await press('v');await camera('first');assert.equal(await text('field-view').then(s=>s.trim().startsWith('1인칭')),true);
  await hold('PageDown',1480);await shot('down');
  await hold('c',610);await shot('rise');await wait(510);
  await hold('PageUp',1375);await press('f');await wait(480);await shot('lamp');
  assert.equal(await page.locator('#field-torch').getAttribute('aria-pressed'),'true');
  await press('F4');await camera('third');await press('f');
  await press('z');await camera('first');await press('z');await camera('first');
  await press('z');await camera('third');
  await page.mouse.click(570,310,{button:'middle'});await camera('first');
  await click('field-view');await camera('third');
  await hold('q',1739);await shot('orbit');await hold('e',1743);
  await page.keyboard.down('Shift');await hold('w',643);await page.keyboard.up('Shift');
  await wait(231);await shot('moved');
  await press('Tab');assert.equal(await shown('journal'),true);
  await click('menu-return');await camera('title');
  const progress=await save();assert.equal(JSON.parse(progress).stage,0);assert.ok(JSON.parse(progress).seconds>1);
  await click('wander');await camera('first');await checkTargets('backpack','free-view');
  await press('n');await wait(360);await camera('first');await press('F4');await camera('third');await shot('track');
  assert.ok(!await shown('feedback'),'view change overlaps exploration controls');
  await press('F4');await camera('first');await press('f');await wait(448);await shot('track-first');
  await press('f');await click('free-view');await camera('third');
  await press('Tab');await camera('title');await wait(1100);await shot('menu-return');assert.equal(await save(),progress);
  // Seed the same schema used before the playable avatar, in an isolated
  // browser profile. A portrait, free session and reload must leave it intact.
  const old={...blank(),stage:3,seconds:188,found:1};
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[CM_SAVE,JSON.stringify(old)]);
  await page.reload();await ready();await wait(1000);
  assert.equal(await save(),JSON.stringify(old));
  for(const [width,height] of [[320,568],[390,844],[844,390],[1024,576]]){
    const name=width+'x'+height;
    await page.setViewportSize({width,height});await wait(281);
    await shot(name+'-menu');await checkTargets('play','wander','find-survivor','cruise','restart');
    await click('find-survivor');await camera('portrait');
    await checkTargets('outfit-play','outfit-frame','outfit-close');await shot(name+'-portrait');
    await press('z');await shot(name+'-body');
    await click('outfit-close');await camera('title');
    await click('wander');await camera('first');await shot(name+'-free');
    await checkTargets('free-view','backpack','location');
    assert.ok(await page.evaluate(()=>{
      const boxes=['location','free-view','backpack'].map(id=>document.getElementById(id).getBoundingClientRect());
      return boxes[0].right<=boxes[1].left&&boxes[1].right<=boxes[2].left;
    }),name+' free controls overlap');
    await click('backpack');await camera('title');
    assert.equal(await save(),JSON.stringify(old));
  }
  await page.setViewportSize({width:1360,height:765});
  await click('find-survivor');assert.equal(await text('outfit-play'),'이어서 하기');
  await press('Enter');await camera('first');await wait(650);await shot('checkpoint');
  report.checkpoint=JSON.parse(await save());
  assert.deepEqual(report.checkpoint,old);
  await page.setViewportSize({width:390,height:844});await shot('narrow-story');
  await checkTargets('field-view','field-torch','field-zoom','objective');
  await click('field-view');await camera('third');await shot('narrow-follow');
  assert.ok(await shown('caption')&&!await shown('feedback'),'view change overlaps a saved checkpoint');
  await page.setViewportSize({width:844,height:390});await shot('wide-story');
  await checkTargets('field-view','field-torch','field-zoom','objective');
  report.errors=errors;
  assert.deepEqual(errors,[]);
  report.runtime=await page.evaluate(()=>navigator.userAgent);
  console.log('normal controls, orbit, old save format, checkpoints, 4 responsive layouts OK');
},{width:1360,height:765});
writeFileSync(json,JSON.stringify(report,null,2)+'\n');
