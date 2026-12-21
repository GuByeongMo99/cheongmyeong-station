// Visual and functional checks for the portable workshop notebook.
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,statSync,mkdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir='.work/prop-method/run/';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const target=resolve('review/workshop/making-of.html');
const url=pathToFileURL(target).href, errors=[], network=[],tested=[];
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
try{
 const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:1440,height:924}});
 page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))network.push(r.url())});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1024))});
 page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(8000);
 const $=q=>page.locator(q);
 await page.goto(url+'?check');
 await page.waitForFunction(()=>window.tour);
 // Verify optical behaviour with actual WebGL pixels, independent of
 // buttons or overlay labels. Read in linear space from an offscreen target.
 const lightCheck=await page.evaluate(()=>{
   const {renderer:r,probe:p}=tour;
   const scene=new p.Scene(),cam=new p.Camera(-3,3,1,-1,.1,30);cam.position.z=2;
   const target=new p.Target(180,20),previous=r.getRenderTarget();
   const ambient=new p.Ambient(0xffffff,2.15),key=new p.Direct(0xffffff,0);
   key.position.set(0,0,1);scene.add(key,ambient);
   const g=new p.Plane(.98,1.98),m=new p.Standard({color:0xdddddd,roughness:1,metalness:0});
   const samples=new Map();
   for(let j=0;j<6;j++){
     const o=new p.Mesh(g,m);o.position.x=j-2.5;
     scene.add(o);if(j<5)samples.set(o,new Uint8Array(4).fill([0,64,128,191,255][j]));
   }
   const shade=p.attach(samples);
   function row(k){
     shade.setIntensity(k);r.setRenderTarget(target);r.clear();r.render(scene,cam);
     const pixels=new Uint8Array(180*4);
     r.readRenderTargetPixels(target,0,10,180,1,pixels);
     return Array.from({length:6},(_,i)=>pixels[4*(i*30+15)]);
   }
   try{
     const indirect=row(1),plain=row(0);
     ambient.intensity=0;key.intensity=1.3;
     return {indirect,plain,direct:row(1),directPlain:row(0)};
   }finally{
     r.setRenderTarget(previous);shade.dispose();g.dispose();m.dispose();target.dispose();
     tour.draw();
   }
 });
 console.log('WebGL · ambient and direct',JSON.stringify(lightCheck));
 const {indirect,plain,direct,directPlain}=lightCheck;
 assert.ok(plain[5]>60&&direct[5]>50);
 for(let j=0;j<6;j++){
   assert.ok(Math.abs(indirect[j]-plain[5]*([0,64,128,191,255,255][j]/255))<=2,'visibility sample '+j);
   assert.ok(Math.abs(plain[j]-plain[5])<=1,'AO disabled '+j);
   assert.ok(Math.abs(direct[j]-directPlain[j])<=1,'direct stable '+j);
 }
 const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 const shot=name=>page.screenshot({path:dir+name+'.jpg',quality:92});
 const select=(item,n)=>page.evaluate(([id,i])=>tour.select(id,i),[item,n]);
 const control=(i,j)=>$('#controls .row').nth(i).locator('button').nth(j);
 const slide=(key,n)=>page.evaluate(([key,n])=>{
   const i=document.querySelector('#'+key);i.value=String(n);i.dispatchEvent(new Event('input',{bubbles:true}));
 },[key,n]);
 const checkImage=async()=>{
   await tick();
   const state=await page.evaluate(()=>{
      tour.draw();
      const gl=tour.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const rgba=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      let visible=0,hash=1021,lo=255,hi=0;
      for(let j=0;j<rgba.length;j+=4){
        if(rgba[j+3]>100){visible++;lo=Math.min(lo,rgba[j]);hi=Math.max(hi,rgba[j])}
        hash=Math.imul(hash^rgba[j]^rgba[j+2]<<8^rgba[j+1]<<16,16777619);
      }
      const s=tour.state;
      return {gl:gl.getError(),lost:gl.isContextLost(),visible,hash,lo,hi,id:s.id,lesson:s.lesson,width:w,height:h};
   });
   assert.equal(state.gl,0);assert.equal(state.lost,false);
   assert.ok(state.visible>12&&state.hi>state.lo+4,JSON.stringify(state));tested.push(state);return state;
 };
 assert.equal(await $('#loading').isHidden(),true);
 assert.equal(await $('#text article').count(),8);
 await page.evaluate(()=>Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode()})));
 const files=await page.evaluate(()=>[...document.links].map(a=>a.href));
 for(const href of files) {
    const file=fileURLToPath(href);assert.ok(statSync(file).size>25,href);
    const anchor=new URL(href).hash;
    if(anchor&&href.startsWith(url))assert.equal(await $(anchor).count(),1);
 }
 assert.equal(await page.evaluate(()=>document.querySelectorAll('img').length),3);
 for(const id of ['harbour','chest','ration']){
   await select(id,0);await slide('motion',0);
   const base=await checkImage();
   await slide('motion',100);
   assert.notEqual((await checkImage()).hash,base.hash);
   await slide('motion',0);assert.equal((await checkImage()).hash,base.hash);
   const partCount=await $('#controls .row button').count();
   for(let j=1;j<partCount;j++){
     await control(0,j).click();const active=await page.evaluate(()=>tour.state.focus);
     assert.ok(active>=0);assert.ok((await $('#note').innerText()).length>14);
     await checkImage();
   }
   await control(0,0).click();
   for(let l=1;l<5;l++){
     await $('#steps button').nth(l).click();assert.equal(await page.evaluate(()=>tour.state.lesson),l);
     const q=await checkImage();
     if(l===1){
       assert.ok(await $('#split').isVisible());
       await control(0,1).click();assert.notEqual(q.hash,(await checkImage()).hash);
       await control(1,1).click();await checkImage();
     }
     if(l===2){
       await control(0,0).click();const no=await checkImage();
       await control(0,2).click();const raw=await checkImage();
       assert.equal(new Set([q.hash,no.hash,raw.hash]).size,3);
     }
     if(l===3){
       await control(0,0).click();const clean=await checkImage();
       await control(0,1).click();const wear=await checkImage();
       await control(0,2).click();await control(1,1).click();const unprinted=await checkImage();
       await control(2,1).click();const warm=await checkImage();
       assert.equal(new Set([q,clean,wear,unprinted,warm].map(x=>x.hash)).size,5);
     }
     if(l===4){
       const counts=[];
       for(let j=0;j<4;j++){
         await control(0,j).click();await checkImage();
         const tri=await page.evaluate(()=>tour.create(tour.state.id).mesh.geometry.index.count/3);
         assert.equal(await control(0,j).locator('small').textContent(),tri.toLocaleString('ko-KR'));
         if(counts.length)assert.ok(tri<counts.at(-1));
         counts.push(tri);
       }
       if(id==='harbour'){
         await control(1,1).click();await checkImage();
         assert.ok(await $('#split').isVisible());
         assert.equal(await page.evaluate(()=>tour.create(tour.state.id).mesh.geometry.index.count/3),778);
         await control(0,2).click();await checkImage();
         assert.equal(await page.evaluate(()=>tour.create(tour.state.id).mesh.geometry.index.count/3),2025);
         await control(0,3).click();await shot('antenna');
         await control(1,0).click();await checkImage();assert.ok(await $('#split').isHidden());
       }
       const index=id==='harbour'?2:1;
       await control(index+1,1).click();await checkImage();await control(index+1,0).click();
       await control(index,1).click();let prev=Infinity;
       for(let j=0;j<4;j++){
         await control(0,j).click();const active=await checkImage();
         assert.ok(active.visible<prev);prev=active.visible;
       }
       await control(index,0).click();await control(0,0).click();
       assert.equal((await checkImage()).hash,q.hash);
     }
   }
   console.log(id,'assembly, identification, appearance, visibility, surfaces, four rendered levels OK');
 }
 await $('#forward').click();assert.equal(await page.evaluate(()=>tour.state.id),'gauge');
 const meter=[];
 for(const n of [0,2.9,5,7.5,10]){
   await slide('reading',n);
   const s=await checkImage();meter.push(s.hash);
   const actual=await page.evaluate(()=>tour.pressure().parts.hand.rotation.z);
   assert.ok(Math.abs((.5-n/10)*Math.PI*1.5-actual)<1e-6);
 }
 assert.equal(new Set(meter).size,5);
 await slide('motion',0);
 const withAO=await checkImage();
 // Repeated draws of the same specular surface can round individual
 // channels up or down by one. Compare bytes as well as the model state.
 const meterPixels=(reset=false)=>page.evaluate(reset=>{
   tour.draw();const gl=tour.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
   const u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);
   if(reset)window.contactBase=u;
   if(u.length!==window.contactBase.length)throw Error('meter canvas size changed');
   let d=0,top=0,n=0;
   for(let j=0;j<u.length;j++){
     const a=Math.abs(u[j]-window.contactBase[j]); d+=a;top=Math.max(a,top);if(a>0)n++;
   }
   return {w,h,n,top,d,enabled:tour.state.ambient,value:tour.pressure().face.material.aoMapIntensity};
 },reset);
 const base=await meterPixels(true);
 assert.equal(base.value,.94);
 await control(1,1).click();assert.notEqual((await checkImage()).hash,withAO.hash);
 const off=await meterPixels();
 assert.ok(off.value===0&&off.top>20&&off.n>1000);
 await control(1,0).click();await checkImage();const on=await meterPixels();
 assert.equal(on.value,.94);
 assert.ok(on.top<=1&&on.n<.01*on.w*on.h,JSON.stringify(on));
 await slide('motion',90);await checkImage();await meterPixels(true);
 await control(1,1).click();await checkImage();const apart=await meterPixels();
 assert.ok(apart.value===0&&apart.top<=1&&apart.n<.01*apart.w*apart.h,JSON.stringify(apart));
 console.log('Standard AO max channel change · off, restored, apart',off.top,on.top,apart.top);
 await page.evaluate(()=>{delete window.contactBase});
 await control(1,0).click();await slide('motion',0);
 await control(0,1).click();assert.notEqual((await checkImage()).hash,meter.at(-1));
 await slide('motion',95);await checkImage();await $('#closeup').click();assert.equal(await $('#motion').inputValue(),'0');
 await $('#forward').click();
 assert.equal(await page.evaluate(()=>tour.state.id),'harbour');
 for(const el of await $('[data-open]').all()){
   const [id,l]=String(await el.getAttribute('data-open')).split('-');
   await el.click();const snap=await checkImage();assert.equal(snap.id,id);assert.equal(snap.lesson,+l);
 }
 await select('harbour',0);
 await $('#text details').evaluate(d=>{d.open=true});
 const layouts=[];
 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[876,648],[844,390],[768,982],[430,900],[360,800],[320,568]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>scrollTo(0,0));await tick();
   const layout=await page.evaluate(()=>{
     const w=document.documentElement.clientWidth;
     const bad=[...document.querySelectorAll('button,a,img,table,span,input')].filter(el=>{
       const b=el.getBoundingClientRect();return b.width&&(b.left< -1||b.right>w+1);
     }).map(el=>el.id||el.textContent);
     return {w,scroll:document.documentElement.scrollWidth,bad};
   });
   assert.equal(layout.w,layout.scroll);assert.deepEqual(layout.bad,[]);layouts.push(layout);
   await shot('start-'+width);
   await select('gauge',0);await tick();
   assert.ok(await page.evaluate(()=>document.documentElement.clientWidth===document.documentElement.scrollWidth));
   assert.equal(await control(1,1).isVisible(),true);
   await shot('meter-'+width);
   await select('harbour',0);await tick();
   if(width===320||width===1440||width===768){
    for(const i of [0,3,6,7]){
      await $('#text article').nth(i).evaluate(el=>el.scrollIntoView());await tick();await shot('article-'+i+'-'+width);
    }
   }
   await page.evaluate(()=>scrollTo(0,0));await tick();
   if(width===360){
      await $('#items button').nth(1).tap();
      const box=await $('canvas').boundingBox();
      const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height*.5);
      const cdp=await page.context().newCDPSession(page);
      const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      const before=await page.evaluate(()=>tour.state.yaw);
      await send('touchStart',[{id:0,x,y}]);await send('touchMove',[{id:0,x:x+46,y:y+4}]);await send('touchEnd',[]);
      assert.ok(Math.abs(await page.evaluate(()=>tour.state.yaw)-before)>.05);
      await send('touchStart',[{id:0,x:x-20,y},{id:1,x:x+20,y}]);
      await send('touchMove',[{id:0,x:x-36,y},{id:1,x:x+44,y}]);await send('touchEnd',[]);
      assert.ok(await page.evaluate(()=>tour.state.zoom)>1.2);
      await cdp.detach();await $('#home').tap();await $('#steps button').nth(3).tap();await control(0,1).tap();
      await checkImage();
      await select('harbour',0);
   }
 }
 await page.setViewportSize({width:1420,height:900});
 await page.evaluate(()=>scrollTo(0,0));await tick();
 const box=await $('canvas').boundingBox();
 const mid=[box.x+box.width/2,box.y+box.height/2];
 const a=await checkImage();await page.mouse.move(...mid);await page.mouse.down();
 await page.mouse.move(mid[0]+67,mid[1]+17,{steps:4});await page.mouse.up();
 await page.mouse.wheel(0,-135);await tick();
 const b=await checkImage();assert.notEqual(a.hash,b.hash);
 await $('canvas').press('0');const c=await checkImage();assert.equal(c.hash,a.hash);
 for(const id of ['rear','whole','closeup','home']){
   await $('#'+id).click();await checkImage();
 }
 await page.goto(url+'#chest-2');await page.waitForFunction(()=>document.getElementById('loading').hidden);
 assert.equal(await $('#items [aria-pressed=true]').innerText(),'공구함');
 assert.equal(await $('#steps [aria-pressed=true]').innerText(),'그늘');
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 const proof={lightCheck,meterContact:{off,on,apart},page:sha(target),skill:sha('review/workshop/realistic-3d-props.zip'),browser:browser.version(),files:files.length,layouts,tested,network,errors};
 writeFileSync(dir+'review.json',JSON.stringify(proof,null,2));
 console.log(tested.length+' renderer checks passed, '+layouts.length+' screen sizes, '+files.length+' links. Mouse, keyboard, touch, pinch and initial hash OK.');
}finally{
 if(errors.length)console.log('Page errors',errors);
 await browser.close();
}
