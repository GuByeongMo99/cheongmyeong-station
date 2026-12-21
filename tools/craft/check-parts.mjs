import {chromium} from 'playwright-core';
import {gunzipSync} from 'node:zlib';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {home,work,read,json,digest,playerStamp} from './io.mjs';
import {library} from './register.mjs';

const directory=join(work,'inventory');
const file=join(home,'parts.html');
const url=pathToFileURL(resolve(file)).href;
mkdirSync(directory,{recursive:true});
const geometry=join(work,'mesh8c/equipment.json');
const models=existsSync(geometry)?read(geometry):JSON.parse(gunzipSync(readFileSync(join(home,'evidence/geometry.json.gz'))));
const output={source:playerStamp(),page:digest(file),entries:{}};
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const errors=[];
async function page(width,height,part,audit=false,touch=false){
  const p=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text().slice(0,650))}});
  await p.goto(url+(audit?'?audit':'')+'#'+part);
  await ready(p,part);
  return p;
}
async function ready(p,id){
  await p.waitForFunction(v=>document.getElementById('viewer').dataset.active===v,id,{timeout:24000});
  assert.deepEqual(errors,[]);
}
const pic=(p,id)=>p.screenshot({path:join(directory,id+'.jpg'),quality:96});
async function fits(p){
  const metrics=await p.evaluate(()=>{
    const doc=document.documentElement;
    const box=id=>document.getElementById(id).getBoundingClientRect();
    const v=box('viewer');
    const outside=Array.from(document.querySelectorAll('.head, .tool, .actions, .facts, .legend, .search, #viewer, .float')).filter(k=>{
      const r=k.getBoundingClientRect();return r.x< -1||r.right>doc.clientWidth+1;
    });
    return {excess:doc.scrollWidth-doc.clientWidth,canvas:[v.width,v.height],outside:outside.length};
  });
  assert.ok(metrics.excess<=1&&metrics.canvas[0]>240&&metrics.canvas[1]>220&&!metrics.outside,JSON.stringify(metrics));
}
try{
  const p=await page(564,834,library[0].id,true);
  const mismatch=[];
  for(const [j,item] of library.entries()){
    const {id}=item;
    const {images,indices,buffers,photo}=await p.evaluate(k=>window.inspectPart(k),id);
    writeFileSync(join(directory,id+'.webp'),Buffer.from(photo,'base64'));
    const reference=models.rows[id];
    assert.ok(reference,id);
    assert.equal(images.length,4);
    for(const [n,shot]of images.entries()){
      if(!(shot.coverage>55&&shot.brightness>3&&shot.brightness<254&&shot.error===0&&shot.clipped===0)){
        console.log('check projection',id,n,shot);mismatch.push(id+' image '+n);
      }
      if(indices[n]!==reference.indices[n])mismatch.push(id+' indices '+n);
    }
    for(const [key,v]of Object.entries(reference.buffers)){
      if(buffers[key]!==v)mismatch.push(id+' '+key);
    }
    output.entries[id]={images,indices,buffers};
    assert.equal(await p.textContent('#title'),item.title);
    assert.equal(await p.getAttribute('#photo','href'),'index.html#'+item.photo);
    assert.equal(await p.locator('#list [aria-current=true]').count(),1);
    await fits(p);
    if((j+1)%10===0)console.log('verified',j+1,'objects');
    assert.deepEqual(errors,[]);
  }
  await p.close();
  json(join(directory,'audit.json'),output);
  if(mismatch.length)console.log('review required',mismatch.length,mismatch.slice(0,20));
  const d=await page(1576,972,'closedNotice');
  await fits(d);await pic(d,'desktop');
  assert.equal(await d.locator('#list button').count(),library.length);
  await d.click('#side');
  assert.equal(await d.getAttribute('#side','aria-pressed'),'true');
  assert.equal(await d.textContent('#chosen'),'원경');
  await d.keyboard.press('4');
  assert.equal(await d.textContent('#chosen'),'최원경');
  await pic(d,'pair');
  await d.keyboard.press('1');
  assert.equal(await d.getAttribute('#side','aria-pressed'),'false');
  await d.fill('#find','타공');
  await ready(d,'settee');
  await d.fill('#find','라디오');
  await ready(d,'harbour');
  const area=library.find(u=>u.id==='headlights').area;
  await d.selectOption('#area',area);
  assert.equal(await d.locator('#list button').count(),library.filter(k=>k.area===area).length);
  await d.locator('#list button').filter({hasText:'전조등'}).click();await ready(d,'headlights');
  await d.click('#next');await ready(d,'wipers');
  await d.keyboard.press('ArrowLeft');await ready(d,'headlights');
  await d.click('#light');
  const color=[];
  for(const option of await d.locator('#surface button').all()){
    await option.click();color.push((await d.locator('#canvas').screenshot()).length);
  }
  assert.equal(new Set(color).size,4);
  await d.locator('#surface button').first().click();
  await d.click('#full');await d.waitForFunction(()=>document.fullscreenElement?.id==='viewer');
  await d.click('#full');await d.waitForFunction(()=>!document.fullscreenElement);
  await d.click('#in');await d.click('#spin');
  assert.equal(await d.getAttribute('#spin','aria-pressed'),'true');
  const c=await d.locator('#canvas').boundingBox();
  await d.mouse.move(c.x+c.width*.4,c.y+c.height*.73);await d.mouse.down();
  await d.mouse.move(c.x+c.width*.56,c.y+c.height*.49,{steps:12});await d.mouse.up();
  assert.equal(await d.getAttribute('#spin','aria-pressed'),'false');
  await d.click('#out');await d.keyboard.press('0');
  await d.close();
  const m=await page(390,844,'switchboard',false,true);
  await m.tap('#next');await ready(m,'hydrant');
  await m.tap('#prev');await ready(m,'switchboard');
  await fits(m);await pic(m,'phone');
  await m.selectOption('#selector','consoleDesk');await ready(m,'consoleDesk');
  await m.tap('#side');
  for(const width of [320,360,375,414,512,640,820,1000,1008,1200,1540]){
    await m.setViewportSize({width,height:822});
    await fits(m);
  }
  await m.close();
  assert.deepEqual(errors,[]);assert.deepEqual(mismatch,[]);
  output.ok=true;
  json(join(directory,'audit.json'),output);
  console.log('3D inspection OK',library.length,'items',library.length*4,'views and index sets');
}finally{await browser.close()}
