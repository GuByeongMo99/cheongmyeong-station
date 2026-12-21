// Exercise the delivered static comparison offline using file://, including
// image pairs, timeline jumps, controls, mobile touch and the measurements.
import {chromium} from 'playwright-core';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {existsSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {items,keys} from './catalogue.mjs';
import {home,work,read,videoName} from './io.mjs';
import {chapters,seconds,fps} from './tour.mjs';
const groups=[...new Set(items.map(q=>q.group))];
const data=read(join(home,'results.json'));
const url=pathToFileURL(resolve(home,'index.html')).href;
const dir=join(work,'ui');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome'});
const errors=[];
const check=(a,b,msg='')=>assert.deepEqual(a,b,msg||undefined);
const screen=(p,name)=>p.screenshot({path:join(dir,name+'.png')});
async function page(width,height,touch=false){
  const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(10000);
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())});
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  p.on('pageerror',err=>errors.push(err.message));
  return p;
}
async function view(p,i){
  const v=items[i];
  const current=await p.evaluate(async()=>{
    const a=id=>document.getElementById(id),text=id=>a(id).textContent;
    const pic=async(id,link)=>{
      const img=a(id);
      await img.decode();
      return [img.naturalWidth,img.naturalHeight,img.alt,img.getAttribute('src'),img.src===a(link).href];
    };
    return {
      title:text('title'),area:text('area'),caption:text('desc'),count:text('count'),
      active:document.querySelector('#thumbnails [aria-current=true]').title,
      old:await pic('old','oldFile'),now:await pic('now','newFile')
    };
  });
  check(current,{title:v.title,area:v.group,caption:v.text+(['blocks','apartments','tall'].includes(v.id)?'이동 장면 보기 ↘':''),count:String(i+1).padStart(2,'0')+' / '+items.length,
    active:v.title,old:[1920,1080,v.title+' 수정 전','before/'+v.id+'.jpg',true],
    now:[1920,1080,v.title+' 수정 후','after/'+v.id+'.jpg',true]});
  await fits(p);
}
async function fits(p){
  const err=await p.evaluate(()=>{
    const doc=document.documentElement;
    const result=[];
    if(doc.scrollWidth>doc.clientWidth+1)result.push('page width '+doc.scrollWidth+' for '+doc.clientWidth);
    for(const el of document.querySelectorAll('header, #tools, .caption, #pair, #groups, #thumbnails, #topics, .actions, #desc')){
      const rect=el.getBoundingClientRect();
      if(rect.width>0&&(rect.left< -1||rect.right>doc.clientWidth+1))result.push(el.id+' overflows');
    }
    return result;
  });
  check(err,[]);
}
async function links(p){
  const {a,ids}=await p.evaluate(()=>({
    a:Array.from(document.links,x=>x.href),
    ids:Array.from(document.querySelectorAll('[id]'),x=>x.id)
  }));
  check(ids.length,new Set(ids).size);
  check(ids.filter(k=>keys.includes(k)),[]);
  assert.ok(a.some(k=>k.endsWith(videoName)));
  for(const s of a){
    const u=new URL(s);
    check(u.protocol,'file:');
    assert.ok(existsSync(fileURLToPath(u)),s);
    if(s.split('#')[0]===url&&u.hash)assert.ok([...ids,...keys].includes(u.hash.slice(1)),s);
  }
}
async function report(p){
  check(await p.locator('#metrics .metric').count(),3);
  check(await p.locator('#rates>tr').count(),data.game.length);
  check(await p.locator('#parts>tr').count(),data.game.flatMap(g=>g.after.by).length);
  check(await p.locator('#peaks>tr').count(),data.game.length*4);
  check(await p.locator('#again>tr').count(),data.followup.length*4);
  for(const [i,g]of data.game.entries()){
    const values=await p.locator('#rates>tr').nth(i).locator('td').allTextContents();
    check(values,[g.resolution,g.before.all.fps.toFixed(2),g.after.all.fps.toFixed(2),g.before.all.low.toFixed(2),g.after.all.low.toFixed(2)]);
  }
  for(const elem of await p.locator('details>summary').all())await elem.click();
  const memory=[...data.game,...data.followup].flatMap(g=>[g.before,g.after].flatMap(s=>s.memory.map(m=>[
    ...[m.privateMiB,m.workingMiB].map(n=>Math.round(n).toLocaleString('ko-KR')+' MiB'),m.samples+'개'
  ])));
  check(await p.locator('#peaks tr,#again tr').evaluateAll(list=>list.map(row=>Array.from(row.cells,c=>c.textContent).slice(-3))),memory);
  await fits(p);
  const body=await p.locator('#data').innerText();
  assert.ok(!/NaN|undefined|null|object Object/.test(body));
  assert.ok(body.includes(data.note));
  for(const b of data.batches){
    await p.selectOption('#choiceDevice',b.quality);
    assert.ok((await p.textContent('#costNote')).includes(b.total.after.toFixed(1)+'ms'));
    const delta=v=>v.after.ms-v.before.ms,order={route:null,slow:(a,b)=>delta(b)-delta(a),
      fast:(a,b)=>delta(a)-delta(b),long:(a,b)=>b.after.ms-a.after.ms};
    for(const [sort,compare]of Object.entries(order)){
      await p.selectOption('#choiceSort',sort);
      const rows=await p.locator('#costRows tr').evaluateAll(list=>list.map(row=>[
        row.dataset.key,row.cells[0].textContent,row.cells[1].textContent,row.cells[2].textContent,
        row.cells[5].textContent,row.cells[6].textContent]));
      const result=compare?b.views.toSorted(compare):b.views;
      check(rows.length,45);
      const num=v=>v.toLocaleString('ko-KR');
      for(const [i,{key,before:a,after:q}]of result.entries()){
        const [id,title,...values]=rows[i];
        assert.ok(title.trim().length>0);
        check(id,key);
        check(values,[a.ms.toFixed(2),q.ms.toFixed(2),num(a.draws)+' → '+num(q.draws),num(a.triangles)+' → '+num(q.triangles)]);
      }
    }
  }
  await p.selectOption('#choiceDevice','native');await p.selectOption('#choiceSort','route');
  await p.locator('#data').evaluate(q=>q.scrollIntoView());
  await screen(p,'measurements');
  for(const [i,key]of ['whiteout','windows','blocks'].entries()){
    await p.locator('#metrics a').nth(i).click();
    if(key==='windows'){
      await p.waitForFunction(()=>location.hash==='#windows'&&document.getElementById('windows').open);
      await p.waitForSelector('#windows[open] #windowPair[aria-busy="false"]');
      continue;
    }
    await p.waitForFunction(id=>document.getElementById('now').src.endsWith(id+'.jpg')&&document.getElementById('stage').getBoundingClientRect().top<40,key);
    await view(p,keys.indexOf(key));
  }
}
async function windows(p,mobile=false){
  const go=id=>mobile?p.tap('#'+id):p.click('#'+id);
  await p.goto(url+'#blocks');await view(p,keys.indexOf('blocks'));
  if(mobile)await p.tap('#desc a');else await p.click('#desc a');
  await p.waitForSelector('#windows[open] #windowPair[aria-busy="false"]');
  await p.locator('#windows').evaluate(m=>m.scrollIntoView({block:'center'}));
  await fits(p);
  check(await p.inputValue('#walkSlider'),'0');
  check(await p.isDisabled('#walkLeft'),true);
  await go('walkRight');
  check(await p.inputValue('#walkSlider'),'1');
  await go('walkLeft');await go('walkPlay');
  await p.waitForFunction(()=>+document.getElementById('walkSlider').value>=3);
  await go('walkPlay');
  const k=+await p.inputValue('#walkSlider');
  assert.ok(k>=3&&k<40);
  check(await p.textContent('#walkPlay'),'재생');
  const strip=data.windows;
  for(const [j,q]of strip.pair.entries()){
    check(await p.textContent(j?'#stepNew':'#stepOld'),(100*q.changed[k-1]/(strip.width*strip.height)).toFixed(2)+'%');
    assert.ok((await p.textContent('#walkPulse')).includes(q.ratio.toFixed(3)+'%'));
  }
  await p.focus('#walkSlider');
  await p.keyboard.press('End');
  check(await p.inputValue('#walkSlider'),'40');
  check(await p.isDisabled('#walkRight'),true);
  check(await p.textContent('#walkPlay'),'다시 재생');
  await p.keyboard.press('ArrowLeft');
  check(await p.inputValue('#walkSlider'),'39');
  await go('walkMarks');
  check(await p.getAttribute('#walkMarks','aria-pressed'),'true');
  check(await p.inputValue('#walkSlider'),'39');
  for(const [j,q]of strip.pair.entries())check(await p.textContent(j?'#stepNew':'#stepOld'),
    (100*q.returns[38]/(strip.width*strip.height)).toFixed(3)+'%');
  const positions=await p.evaluate(()=>{
    const results=[];
    const canvases=[...document.querySelectorAll('#windowPair canvas')];
    const range=document.getElementById('walkSlider');
    const proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;
    let coordinates;
    proto.fillRect=function(x,y,w,h){
      if(w===1&&h===1&&this.fillStyle==='#ff9635'){
        coordinates[canvases.indexOf(this.canvas)].push(y*this.canvas.width+x);
      }
      return fill.apply(this,arguments);
    };
    try{
      for(const i of [0,1,20,40,39]){
        coordinates=[[],[]];
        range.value=i;range.dispatchEvent(new Event('input'));
        results.push(coordinates);
      }
      return results;
    }finally{proto.fillRect=fill}
  });
  for(const [n,f]of [0,1,20,40,39].entries())for(let side=0;side<2;side++){
    const hits=Buffer.from(data.markers[side][f-1]||'','base64');
    check(positions[n][side],Array.from({length:hits.length/3},(_,i)=>hits.readUIntBE(i*3,3)));
  }
  await p.locator('#windows').evaluate(m=>m.scrollIntoView({block:'center'}));
  await screen(p,'pulses'+(mobile?'-touch':''));
  await go('walkMarks');
  check(await p.getAttribute('#walkMarks','aria-pressed'),'false');
  await go('walkZoom');
  check(await p.getAttribute('#walkZoom','aria-pressed'),'true');
  const at=()=>p.locator('#windowPair canvas').evaluateAll(list=>list.map(q=>q.offsetLeft));
  const old=await at();
  const a=await p.locator('#windowPair figure>div').first().boundingBox();
  await p.mouse.move(a.x+a.width*.57,a.y+113);await p.mouse.down();
  await p.mouse.move(a.x+a.width*.2,a.y+110,{steps:5});await p.mouse.up();
  const fresh=await at();
  check(fresh[0],fresh[1]);assert.ok(fresh[0]<old[0]-15);
  await fits(p);await screen(p,'windows'+(mobile?'-touch':''));
  await go('walkZoom');
  await p.click('#windows summary');
  check(await p.isVisible('#windowPair'),false);
  // Clicking the same jump after closing a details element must reopen it,
  // even if the URL was already #windows. Test inside and outside fullscreen.
  if(!mobile){
    await p.click('#full');
    await p.waitForFunction(()=>document.fullscreenElement?.id==='stage');
    await p.click('#desc a');
    await p.waitForFunction(()=>!document.fullscreenElement&&document.getElementById('windows').open);
    check(await p.inputValue('#walkSlider'),'39');
    await p.click('#windows summary');
  }
  if(mobile)await p.tap('#desc a');else await p.click('#desc a');
  await p.waitForSelector('#windows[open] #windowPair[aria-busy="false"]');
  check(await p.inputValue('#walkSlider'),'39');
}
async function video(p){
  await p.click('header a[href="#film"]');
  check(await p.locator('#topics button').count(),chapters.length);
  await p.locator('#reel').evaluate(el=>{el.muted=true});
  for(const i of [2,1,chapters.length-1,0]){
    const start=chapters[i].frame/fps;
    await p.locator('#topics button').nth(i).click();
    await p.waitForFunction(t=>{
      const v=document.getElementById('reel');
      return !v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>t+.05&&v.currentTime<t+2;
    },start);
    await p.waitForSelector('#topics button:nth-child('+(i+1)+')[aria-current=true]');
    const r=await p.locator('#reel').evaluate(v=>{v.pause();return [v.videoWidth,v.videoHeight,Math.round(v.duration),v.error===null]});
    check(r,[1920,1080,seconds,true]);
  }
}
try{
  const p=await page(1632,1010);
  await p.goto(url);
  await view(p,0);
  await links(p);
  await screen(p,'desktop');
  await p.keyboard.press('ArrowLeft');await view(p,items.length-1);
  await p.click('#next');
  for(let i=0;i<items.length;i++){
    if(i)await p.keyboard.press('ArrowRight');
    await view(p,i);
    check(p.url(),url+'#'+keys[i]);
  }
  check(await p.locator('#groups button').count(),groups.length);
  for(const [i,g]of groups.entries()){
    await p.locator('#groups button').nth(i).click();
    const start=items.findIndex(a=>a.group===g);
    await view(p,start);
    const n=items.filter(a=>a.group===g).length;
    check(await p.locator('#thumbnails button').count(),n);
    await p.locator('#thumbnails button').last().click();await view(p,start+n-1);
    check(await p.locator('#thumbnails img').evaluateAll(async images=>Promise.all(images.map(async pic=>{
      await pic.decode();return pic.naturalWidth===320&&pic.naturalHeight===180;
    }))),Array(n).fill(true));
  }
  await p.locator('.brand').click();await view(p,0);
  await p.click('#next');await view(p,1);
  await p.keyboard.press('2');
  check(await p.getAttribute('#pair','data-style'),'split');
  const b=await p.locator('#wipe').boundingBox();
  await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.down();
  await p.mouse.move(b.x+b.width*.31,b.y+b.height*.5,{steps:9});await p.mouse.up();
  const cut=Number(await p.inputValue('#wipe'));
  assert.ok(Math.abs(cut-31)<1);
  await p.keyboard.press('ArrowRight');
  assert.ok(Number(await p.inputValue('#wipe'))>cut);
  await view(p,1);await screen(p,'split');
  await p.click('#only');
  check(await p.isVisible('#left'),false);
  await p.keyboard.press('1');check(await p.getAttribute('#pair','data-style'),'dual');
  await p.click('#right',{position:{x:125,y:146}});
  check(await p.getAttribute('#pair','data-zoom'),'true');
  const origins=await p.locator('.pic img').evaluateAll(img=>img.map(i=>{
    const st=getComputedStyle(i);return [st.transform,st.transformOrigin];
  }));
  check(origins[0],origins[1]);assert.match(origins[0][0],/^matrix\(2,/);
  await p.keyboard.press('Escape');
  check(await p.getAttribute('#pair','data-zoom'),'false');
  await p.click('#full');await p.waitForFunction(()=>document.fullscreenElement?.id==='stage');
  await p.keyboard.press('3');check(await p.isVisible('#left'),false);
  await p.click('#full');await p.waitForFunction(()=>!document.fullscreenElement);
  await p.click('#dual');
  await video(p);await report(p);await windows(p);
  await p.close();
  const phone=await page(390,844,true);
  await phone.goto(url+'#blocks');await view(phone,keys.indexOf('blocks'));
  await phone.tap('#prev');await view(phone,1);
  await phone.tap('#split');await screen(phone,'phone-split');
  await phone.tap('#only');await phone.tap('#closer');
  check(await phone.getAttribute('#pair','data-zoom'),'true');
  await phone.tap('#dual');await phone.tap('#prev');await view(phone,0);
  await phone.evaluate(()=>scrollTo(0,0));await screen(phone,'phone');
  for(const width of [320,360,375,411,540,768,820,1024,1280]){
    await phone.setViewportSize({width,height:810});await fits(phone);
  }
  await phone.setViewportSize({width:390,height:844});await windows(phone,true);
  await phone.goto(url+'#runs');
  await phone.waitForSelector('#runs[open]');
  await fits(phone);
  const scroll=await phone.locator('#peaks').evaluate(el=>{
    const box=el.closest('.table'),th=el.rows[0].cells[0],left=th.getBoundingClientRect().left;
    box.scrollLeft=box.scrollWidth;box.scrollTop=box.scrollHeight;
    return {moved:box.scrollLeft>0&&box.scrollTop>0,left,now:th.getBoundingClientRect().left,width:th.offsetWidth,maxRow:Math.max(...Array.from(el.rows,row=>row.offsetHeight))};
  });
  assert.ok(scroll.moved&&Math.abs(scroll.left-scroll.now)<2);
  assert.ok(scroll.width>=109&&scroll.width<=160&&scroll.maxRow<150,JSON.stringify(scroll));
  const last=phone.locator('#peaks tr').last().locator('.runLabel');
  check(await last.innerText(),'0.8.0 · 2회');
  check(await last.isVisible(),true);
  await screen(phone,'phone-runs');
  await phone.close();
  for(const [slug,picture] of [['windows','blocks'],['runs','pontoons'],['byScene','pontoons']]){
    const q=await page(1280,825);
    await q.goto(url+'#'+slug);
    await q.waitForSelector('#'+slug+'[open]');
    if(slug==='windows')await q.waitForSelector('#windowPair[aria-busy="false"]');
    await view(q,keys.indexOf(picture));
    await q.waitForFunction(id=>{
      const box=document.getElementById(id).getBoundingClientRect();
      return box.top>-20&&box.top<innerHeight*.45;
    },slug);
    if(slug==='byScene'){
      await q.selectOption('#choiceDevice','eco');
      await q.selectOption('#choiceSort','slow');
    }
    await screen(q,'link-'+slug);
    await q.close();
  }
  check(errors,[]);
  console.log('offline, no errors;',keys.length,'photo pairs,',groups.length,'groups,',chapters.length,'chapters, desktop, touch and narrow layouts OK');
}finally{await browser.close()}
