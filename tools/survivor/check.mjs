// Runs in disposable Chrome profiles. Only the review lens can seed mission
// states, the title and input checks use exactly the normal offline player.
import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {CM_SAVE,blank,items} from '../../src/game/mission.mjs';
import {scriptFor} from '../../src/survivor/dialogue.mjs';
import {encounter,facePoint} from '../../src/survivor/seat.mjs';

const [input='index.html',folder='review/survivor']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const before={...blank(),stage:3,found:3,seconds:86.2};
const url=fileLink(input);
const proof={html:createHash('sha256').update(readFileSync(input)).digest('hex'),states:[],touch:[],tests:[]};
const pass=name=>{proof.tests.push(name);console.log(name)};
const ready=async p=>{
  await p.waitForSelector('body[data-ready=yes],#loading.error',{timeout:90000});
  assert.equal(await p.locator('#loading.error').count(),0);
};
const id=(p,k)=>p.locator('#'+k);
const visible=(p,k,on=true)=>id(p,k).waitFor({state:on?'visible':'hidden',timeout:4800});
const photo=(page,name)=>page.screenshot({path:folder+'/'+name+'.jpg',quality:96});
const drive=(page,code)=>page.keyboard.press(code);
const save=p=>p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+'.photo0')],CM_SAVE);

await session(async(page,errors)=>{
  proof.browser=page.context().browser().version();
  await page.addInitScript(([k,v])=>{
    if(location.protocol!=='file:')return;
    if(!localStorage.getItem(k)){localStorage.setItem(k,v);localStorage.setItem(k+'.photo0','untouched')}
  },[CM_SAVE,JSON.stringify(before)]);
  await page.goto(url);await ready(page);
  const original=await save(page);
  assert.deepEqual(original,[JSON.stringify(before),'untouched']);
  await page.waitForTimeout(1150);
  await photo(page,'menu');
  await id(page,'find-survivor').click();await visible(page,'dialogue');
  assert.equal(await id(page,'reply').innerText(),scriptFor(0).opening);
  await page.waitForTimeout(1320);
  assert.equal(await id(page,'overlay').isVisible(),false);
  await drive(page,'1');
  assert.equal(await id(page,'reply').innerText(),scriptFor(0).choices[0][1]);
  await drive(page,'2');
  assert.equal(await id(page,'reply').innerText(),scriptFor(0).choices[1][1]);
  await drive(page,'Escape');await visible(page,'meet');
  await drive(page,'Space');await visible(page,'dialogue');
  await drive(page,'Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'ask-one');
  await drive(page,'Enter');await visible(page,'farewell');
  await drive(page,'Space');await visible(page,'meet');
  await drive(page,'Tab');await visible(page,'cover');
  assert.deepEqual(await save(page),original);
  pass('Keyboard, two questions, repeat visit and existing story/album unchanged');
  await drive(page,'Enter');await visible(page,'overlay');
  assert.ok((await id(page,'chapter').innerText()).includes('예비 퓨즈'));
  pass('Resume from the saved checkpoint after leaving the bench');
  // A full navigation, not just a hash change within the running game.
  await page.goto('about:blank');await page.goto(url+'#survivor');await ready(page);
  await visible(page,'dialogue');await page.waitForTimeout(1120);
  await id(page,'ask-two').click();
  await id(page,'farewell').click();await visible(page,'meet');
  await page.mouse.click(935,423);
  await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:3500});
  await page.mouse.click(933,423);await visible(page,'dialogue');
  await page.waitForFunction(()=>!document.pointerLockElement,null,{timeout:3500});
  await id(page,'conversation-close').click();await visible(page,'meet');
  pass('Deep link and pointer-lock click, release and close');
  await page.goto('about:blank');await page.goto(url+'#review');await ready(page);
  const run=await page.evaluate(({encounter,facePoint,receiver,before})=>{
    const r=review,v=r.view,w=r.walker,$=id=>document.getElementById(id);
    r.manualFrames();r.setQuality('native');
    const rows=[];let t=0;
    const tick=(dt=.05)=>{t+=dt;r.relay.advanceFrame(dt);r.draw(t,false)};
    const turnTo=look=>{w.place({p:encounter.p,look});tick()};
    const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
    for(let i=0;i<=8;i++){
      const stage=Math.min(7,i),home=i===8;
      r.relay.seed({...before,stage,home,angles:Array(12).fill(0)});
      if(v.torch.intensity)r.light(false);
      turnTo(facePoint);
      const prompt=$('interact').innerText,zoom=i===4?4:i===2?1.5:1;
      v.camera.zoom=zoom;v.camera.updateProjectionMatrix();
      const from=[w.x,w.z,w.yaw,w.pitch];
      press('Space');const opening=$('reply').textContent;
      for(let j=0;j<21;j++)tick();
      const beforeTalk=r.relay.snapshot(),focus=v.finish.focus.value.x,actor=v.survivor.stats();
      const eye=v.camera.position.toArray();
      press('Digit1');tick();const one=$('reply').textContent;
      press('Digit2');tick();const two=$('reply').textContent;
      press('Escape');for(let j=0;j<11;j++)tick();
      const after=r.relay.snapshot(),where=[w.x,w.z,w.yaw,w.pitch];
      rows.push({stage,home,opening,prompt,one,two,eye,focus,tier:actor.tier,triangles:actor.shown,
        restored:v.camera.zoom===zoom&&v.finish.focus.value.x===0&&where.every((q,k)=>q===from[k]),
        held:beforeTalk.form==='dialogue'&&after.form===''&&after.stage===stage&&after.home===home});
      if(i===0){
        turnTo(receiver);
        rows[0].receiverPrompt=$('interact').innerText;
        press('Space');tick();rows[0].next=r.relay.snapshot().stage;
        turnTo(facePoint);press('Space');tick();
        rows[0].nextIntro=$('reply').textContent;
        press('Escape');tick();
      }
    }
    r.relay.travel(false);w.place(encounter);tick();
    const samples=[];
    for(const d of [.85,1.43,3.4,8.6]){
      const p=[facePoint[0]+d,1.55,facePoint[2]];
      w.place({p,look:facePoint});v.camera.zoom=d===.85?2:1;v.camera.updateProjectionMatrix();
      v.survivor.reset();tick();const {tier,shown,visible}=v.survivor.stats();
      samples.push({metres:d,tier,shown,visible});
    }
    w.place({p:encounter.p,look:[0,1.6,-5]});tick();
    const away=v.survivor.stats();
    const gl=v.renderer.getContext();
    return {rows,samples,away,error:gl.getError(),lost:gl.isContextLost()};
  },{encounter,facePoint,receiver:items.bench.at,before});
  assert.ok(!run.lost&&!run.error);
  for(const row of run.rows){
    const data=scriptFor(row.stage,row.home);
    assert.ok(row.prompt.includes('말 걸기')&&row.focus===1&&row.held&&row.restored&&row.tier===0,JSON.stringify(row));
    assert.deepEqual([row.opening,row.one,row.two],[data.opening,...data.choices.map(v=>v[1])]);
  }
  assert.equal(run.rows[0].next,1);
  assert.ok(run.rows[0].receiverPrompt.includes('수신기 집기'));
  assert.equal(run.rows[0].nextIntro,scriptFor(1).opening);
  proof.states=run.rows;
  pass('Eight checkpoints and homecoming, pickup before/after dialogue, position and lens restore');
  assert.deepEqual(run.samples.map(s=>s.tier),[0,1,2,3],JSON.stringify(run.samples));
  assert.ok(run.samples.every(s=>s.visible&&s.shown>0));
  assert.equal(run.away.visible,false);assert.equal(run.away.shown,0);
  proof.geometry=run.samples;proof.outOfView=run.away.shown;
  pass('Four real camera tiers and zero submitted actor triangles behind the lens');
  await page.goto('about:blank');
  const mobile=await page.context().browser().newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  mobile.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  mobile.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  mobile.on('pageerror',e=>errors.push(String(e)));
  try{
    await mobile.goto(url);await ready(mobile);
    await id(mobile,'find-survivor').tap();await visible(mobile,'dialogue');
    await id(mobile,'ask-two').tap();await visible(mobile,'farewell');
    for(const [width,height]of [[390,844],[320,568],[667,375],[844,390],[768,1024],[935,704]]){
      await mobile.setViewportSize({width,height});await mobile.waitForTimeout(340);
      const layout=await mobile.evaluate(()=>{
        const box=id=>document.getElementById(id).getBoundingClientRect();
        const edges=['speaker','reply','ask-one','farewell','conversation-close'].map(box);
        return [edges.every(b=>b.width>0&&b.top>=0&&b.bottom<=innerHeight+.5&&b.left>=0&&b.right<=innerWidth+.5),
          box('reply').right<=box('ask-one').left||box('reply').bottom<=box('ask-one').top,
          document.body.classList.contains('touch')];
      });
      assert.ok(layout.every(Boolean),JSON.stringify({width,height,layout}));
      proof.touch.push([width,height]);
      if(width===390)await photo(mobile,'portrait');
    }
    await id(mobile,'farewell').tap();await visible(mobile,'meet');
    await id(mobile,'meet').tap();await visible(mobile,'dialogue');
    await id(mobile,'conversation-close').tap();await visible(mobile,'meet');
    pass('Touch on six viewport sizes, long reply, reduced motion, re-entry');
  }finally{await mobile.close()}
  assert.deepEqual(errors,[]);
},{width:1920,height:1080});
writeFileSync(folder+'/verification.json',JSON.stringify(proof,null,2)+'\n');
