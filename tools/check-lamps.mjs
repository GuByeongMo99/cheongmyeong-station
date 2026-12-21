// All close views use the walking capsule's actual eye height. The lens
// changes without moving the observer through the ceiling or the handrail.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {floorAt,validFooting} from '../src/engine/navigation.mjs';
import {lampFrame,fitting} from '../src/scene/fixture-plan.mjs';
import {EYE,STOPS} from '../src/scene/plan.mjs';

const views={
  flank:[-2.004,7.349,-.41,4.306,7.55,2.71],
  below:[-.92,6.56,-.41,4.23,7.55,1.63],
  sockets:[-1.07,5.25,-.41,4.25,6.97,5.85],
  damaged:[-1.60,12.89,-.41,4.267,13.12,2.58],
  profile:[-7.21,12.873,-.41,4.31,13.12,5.3],
  closeup:[-1.01,6.43,-.466,4.222,7.138,9.27],
  approach:[-1.87,6.284,-.41,4.30,7.55,2.41],
  crossing:[-4.12,6.205,-.41,4.49,7.55,3.26],
  normal:[-2.004,7.349,-.41,4.306,7.55,1]
};
// Measure only the inside of each projected glass cylinder. The same test
// would catch an accidental emissive material, clipped white strip or glass
// that no longer responds to the torch. No chrome or JPEG data is involved.
async function inspectGlass(page,bay){
  const config={frame:lampFrame(bay).toArray(),centres:fitting.centres,radius:fitting.radius,
    sides:bay===2?[1]:[-1,1]};
  const result=await page.evaluate(({frame,centres,radius,sides})=>{
    const {view,setLayers,draw,light}=window.review;
    const {camera,renderer,uniforms}=view;
    const gl=renderer.getContext();
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const projected=(x,z)=>{
      const world=camera.position.clone().set(x,0,z).applyMatrix4(camera.matrixWorld.clone().fromArray(frame));
      const depth=-world.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const p=world.project(camera);
      return [(1+p.x)*w*.5,(1+p.y)*h*.5,h*.5*camera.projectionMatrix.elements[5]*radius/depth];
    };
    const bands=sides.map(side=>{
      const x=centres*side;
      const a=projected(x,-.3),b=projected(x,.3);
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      const pixels=[];
      for(let i=-54;i<=54;i++){
        const [cx,cy,r]=projected(x,i*.01);
        for(let j=-8;j<=8;j++){
          const px=Math.floor(cx-j*.11*r*dy/length),py=Math.floor(cy+j*.11*r*dx/length);
          if(px<0||py<0||px>=w||py>=h)throw Error('Tube left the test view');
          pixels.push([4*(py*w+px),Math.abs(i)]);
        }
      }
      return pixels;
    });
    function read(){
      draw(0);
      const bytes=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return bands.map(strip=>strip.map(([i])=>(54*bytes[i]+183*bytes[i+1]+19*bytes[i+2])/256));
    }
    setLayers(0,false);const dark=read();
    setLayers(7,false);const on=read();
    uniforms.reflections.value=false;const matte=read();
    uniforms.reflections.value=true;
    light(true);const flash=read();
    light(false);draw(0);
    const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
    return bands.map((band,t)=>{
      const mid=on[t].filter((_,i)=>band[i][1]<32);
      const ends=on[t].filter((_,i)=>band[i][1]>=50);
      return {points:band.length,off:Math.max(...dark[t]),mid:mean(mid),ends:mean(ends),
        clipped:on[t].filter(x=>x>254.5).length,glint:Math.max(...on[t].map((v,i)=>v-matte[t][i])),
        torch:mean(flash[t])-mean(on[t])};
    });
  },config);
  for(const tube of result){
    assert.equal(tube.off,0,'fluorescent tube is emitting light');
    assert.ok(tube.mid>tube.ends&&tube.clipped<tube.points*.01,'tube lost its tonal range '+JSON.stringify(tube));
    assert.ok(tube.glint>2&&tube.torch>2,'missing reflection or torch response '+JSON.stringify(tube));
  }
  return result;
}

export async function checkLamps(page,folder,previous=false){
  const suffix=previous?'-before':'';
  const poses={},glass={};
  const {blocks,hash}=await page.evaluate(()=>{
    const {blocks,hash}=window.review.view.meta;
    return {blocks,hash};
  });
  async function photo(name){
    return page.screenshot({path:folder+'/'+name+suffix+'.jpg',quality:96,type:'jpeg'});
  }
  await page.keyboard.press('0');
  try{
    for(const [key,v] of Object.entries(views)){
      const [x,s,tx,ty,t,zoom]=v;
      const floor=floorAt(x,-s);
      assert.ok(validFooting(x,-s,floor,blocks),'unreachable view '+key);
      const pos={p:[x,floor+EYE,-s],look:[tx,ty,-t],zoom};
      const actual=await page.evaluate(p=>{
        const {view:{camera},walker,draw}=window.review;
        camera.zoom=p.zoom;
        camera.updateProjectionMatrix();
        walker.place(p);draw(0);
        return {p:camera.position.toArray(),q:camera.quaternion.toArray(),zoom:camera.zoom};
      },pos);
      assert.ok(actual.p.every((q,i)=>Math.abs(q-pos.p[i])<1e-5));
      assert.equal(actual.zoom,zoom);
      poses[key]=actual;
      const finished=await photo(key);
      if(previous)continue;
      if(key==='flank'||key==='damaged')glass[key]=await inspectGlass(page,key==='flank'?1:2);
      if(['flank','below','sockets','damaged','profile'].includes(key)){
        await page.keyboard.press('b');
        const model=await photo(key+'-model');
        assert.ok(!finished.equals(model),'no model switch for '+key);
        await page.keyboard.press('b');
      }
      if(['flank','damaged','sockets'].includes(key)){
        await page.keyboard.press('f');
        const lit=await photo(key+'-torch');
        assert.ok(!finished.equals(lit),'no torch for '+key);
        await page.keyboard.press('f');
      }
    }
  }finally{
    await page.evaluate(()=>{
      const {view:{camera},jump,restore}=window.review;
      camera.zoom=1;camera.updateProjectionMatrix();
      restore();jump(0);
    });
  }
  if(previous){
    for(const [key,num] of [['platform',0],['fixture',9]]){
      await page.keyboard.press(STOPS[num].key||String(num+1));
      await photo(key);
    }
  }
  const glError=await page.evaluate(()=>window.review.view.renderer.getContext().getError());
  assert.equal(glError,0);
  writeFileSync(folder+'/lamp-poses'+suffix+'.json',JSON.stringify({hash,poses,glass},null,2)+'\n');
  console.log('Photographed',Object.keys(poses).length,'accessible views of the luminaires');
  return poses;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const previous=process.argv.includes('--previous');
  const folder=process.env.OUTPUT||'review/fixtures';
  const src=previous?(process.env.STATION_PREVIOUS||'.work/prior-light'):'.';
  const file=process.env.PAGE||resolve(src,'index.html');
  mkdirSync(folder,{recursive:true});
  const b=await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
  const errors=[];
  try{
    const page=await b.newPage({viewport:{width:1672,height:941}});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.goto(pathToFileURL(resolve(file)).href+'#review');
    await page.waitForFunction(()=>window.review);
    if(!process.env.PAGE){
      const hash=JSON.parse(readFileSync(resolve(src,'assets/bake.json'),'utf8')).hash;
      assert.equal(await page.evaluate(()=>window.review.view.meta.hash),hash);
    }
    await checkLamps(page,folder,previous);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
}
