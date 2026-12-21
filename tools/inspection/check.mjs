import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {frames} from './frames.mjs';
const [path='review/workshop/index.html',folder='.work/foundry/inspect']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const log={angles:[],controls:[],layouts:[]};
try{
  const errors=[],requests=[];
  const page=await browser.newPage({viewport:{width:1536,height:892},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1400))});
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))requests.push(r.url())});
  await page.goto(pathToFileURL(resolve(path)).href+'?inspect');
  await page.waitForFunction(()=>window.testScene||document.querySelector('#status')?.textContent.includes('없습니다'),null,{timeout:15000});
  assert.deepEqual(errors,[]);
  await page.evaluate(()=>{
    window.current=()=>{const {state,renderer,draw}=testScene;draw();const gl=renderer.getContext();return {...state,err:gl.getError(),lost:gl.isContextLost()}};
    window.imageProbe=()=>{
      const {renderer,draw}=testScene;draw();
      const el=renderer.domElement,c=document.createElement('canvas');c.width=304;c.height=122;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(el,0,0,c.width,c.height);
      const bytes=i=>{
        const a=ctx.getImageData(i*152,0,152,122).data;
        let count=0,signature=0,low=255,high=0;
        for(let n=0;n<a.length;n+=4){
          const luma=a[n+1];signature=(signature*33+luma)>>>0;
          low=Math.min(low,luma);high=Math.max(high,luma);count+=Number(luma>4);
        }
        return {low,high,signature,count};
      };
      return [bytes(0),bytes(1)];
    };
  });
  async function capture(key){
    await page.screenshot({path:folder+'/'+key+'.jpg',quality:96});
  }
  async function layout(w,h){
    await page.setViewportSize({width:w,height:h});
    await page.waitForTimeout(88);
    const box=await page.evaluate(()=>{
      const buttons=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth);
      const width=document.documentElement.scrollWidth,height=document.documentElement.scrollHeight;
      const canvas=document.querySelector('canvas').getBoundingClientRect();
      return {width,height,canvas:[canvas.width,canvas.height],outside:buttons.filter(a=>{
        const p=a.getBoundingClientRect();return p.x<0||p.y<0||p.right>innerWidth+1||p.bottom>innerHeight+1;
      }).map(a=>a.id||a.textContent)};
    });
    log.layouts.push([w,h,box]);console.log(w,h,JSON.stringify(box));
    await capture('size-'+w);
    assert.equal(box.width,w);assert.ok(box.height<=h+1);
    assert.equal(box.outside.length,0);assert.ok(box.canvas[1]>=150);
  }
  const angle=()=>page.evaluate(()=>current());
  const probe=()=>page.evaluate(()=>imageProbe());
  const button=k=>page.locator('#'+k).click();
  async function mark(key,hand=false){
    const area=await page.locator('canvas').boundingBox();
    const point=(x,y)=>hand?page.touchscreen.tap(area.x+area.width*x,area.y+area.height*y):page.mouse.click(area.x+area.width*x,area.y+area.height*y);
    if(hand)await button('pin');else await page.keyboard.press('p');
    await point(.61,.523);await point(.336,.416);
    assert.equal(await page.locator('#pins i').count(),2);
    await button('clear');assert.equal(await page.locator('#pins i').count(),1);
    await point(.873,.635);
    const start=performance.now();
    const [saved]=await Promise.all([page.waitForEvent('download',{timeout:6500}),hand?button('saveImage'):page.keyboard.press('s')]);
    assert.match(saved.suggestedFilename(),/수정전후.png$/);
    (log.png??=[]).push({key,ms:Math.round(performance.now()-start)});
    await saved.saveAs(folder+'/'+key+'.png');
    const out=readFileSync(folder+'/'+key+'.png');
    assert.equal(out.readUInt32BE(0),0x89504e47);
    assert.ok(out.readUInt32BE(16)>1500&&out.readUInt32BE(20)>725);
    assert.ok(out.byteLength>150000);
    log.controls.push(hand?'touch export':'P / S');
    await button('reset');assert.equal(await page.locator('#pins i').count(),0);
    log.controls.push(key);
  }
  await capture('open');await mark('marked-studio');
  for(const id of Object.keys(frames)){
    await page.locator('[data-name='+id+']').click();
    const state=await angle(),[before,after]=await probe();
    assert.equal(state.name,id);assert.ok(!state.lost&&!state.err);
    assert.notEqual(before.signature,after.signature);
    for(const image of [before,after])assert.ok(image.high-image.low>50&&image.count>8500);
    for(const mode of ['front','back','all','detail','clay','light']){
      await button(mode);const now=await angle();
      assert.ok(!now.lost&&!now.err);assert.equal(now.name,id);
      if(mode==='detail')await capture('detail-'+id);
    }
    await button('reset');
    if(id==='station'){
      const position=await probe();
      const slider=page.locator('#tuning input');await slider.focus();await slider.press('End');
      assert.equal(await page.locator('#tuning output').innerText(),'104.8 MHz');
      const tuned=await probe();
      assert.deepEqual(position[0],tuned[0]);assert.notEqual(position[1].signature,tuned[1].signature);
      log.controls.push('dial');
    }
    await button('onsite');
    for(const [j,[key]] of frames[id].entries()){
      await page.locator('#lensButtons button').nth(j).click();
      await page.evaluate(async()=>Promise.all([...document.querySelectorAll('#field img')].map(i=>i.decode())));
      const pair=await page.evaluate(()=>[...document.querySelectorAll('#field img')].map(a=>[a.naturalWidth,a.naturalHeight,a.clientWidth,a.alt]));
      assert.equal(pair.length,2);assert.ok(pair[0][0]>750&&pair[0][1]>550);assert.deepEqual(pair[0].slice(0,3),pair[1].slice(0,3));
      assert.match(pair[0][3],/수정 전/);assert.match(pair[1][3],/수정 후/);
      log.angles.push(key);
      if(!j)await capture('scene-'+id);
    }
    await button('plus');await page.waitForTimeout(63);
    const transform=await page.evaluate(()=>[...document.querySelectorAll('#field img')].map(i=>i.style.transform));
    assert.equal(transform[0],transform[1]);assert.match(transform[0],/1.27/);
    await button('studio');
  }
  assert.equal(new Set(log.angles).size,16);
  await page.keyboard.press('Digit1');await page.waitForTimeout(50);
  const prev=await angle(),view=await page.locator('canvas').boundingBox();
  await page.mouse.move(view.width*.25,view.y+view.height*.5);await page.mouse.down();
  await page.mouse.move(view.width*.25+96,view.y+view.height*.5+42,{steps:7});await page.mouse.up();
  const turn=await angle();assert.ok(Math.abs(turn.yaw-prev.yaw)>.4);
  await page.mouse.wheel(0,-285);await page.waitForTimeout(83);
  const zoom=await angle();assert.ok(zoom.scale>turn.scale);
  await button('reset');assert.deepEqual(prev,await angle());log.controls.push('drag','wheel','reset');
  for(const [w,h] of [[1920,1080],[1366,768],[1155,680],[1024,768],[844,390],[768,1024],[412,892],[360,640],[320,568]])await layout(w,h);
  await page.setViewportSize({width:412,height:880});
  const nav=await page.locator('[data-name=receiver]').boundingBox();await page.touchscreen.tap(nav.x+18,nav.y+11);
  assert.equal((await angle()).name,'receiver');
  const client=await page.context().newCDPSession(page);
  const touches=async(type,pts)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  const before=await angle();
  await touches('touchStart',[[108,345]]);await touches('touchMove',[[174,396]]);await touches('touchEnd',[]);
  const rotated=await angle();assert.ok(Math.abs(before.yaw-rotated.yaw)>.26);
  await touches('touchStart',[[222,399],[267,399]]);await touches('touchMove',[[187,395],[294,395]]);await touches('touchEnd',[]);
  assert.ok((await angle()).scale>1.4);log.controls.push('tap','swipe','pinch');
  await button('onsite');
  const mobile=await page.evaluate(async()=>{
    await Promise.all([...document.querySelectorAll('.rowPhotos img')].map(i=>i.decode()));
    return [...document.querySelectorAll('.rowPhotos strong')].map(a=>[a.innerText,a.clientHeight]);
  });
  assert.equal(mobile.length,2);assert.ok(mobile.every(a=>a[1]>0));assert.notEqual(mobile[0][0],mobile[1][0]);
  await capture('mobile-game');await mark('marked-game',true);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  writeFileSync(folder+'/checks.json',JSON.stringify(log,null,2));console.log('Compared 8 objects and 16 game scenes',log.controls);
}finally{await browser.close()}
