// Integration check for the packaged, offline viewer. The same shots exercise
// two water levels, the walking rig, mobile controls, droplets and material modes.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {BORE,BORE_STOPS,point,xyz} from '../src/scene/bore-plan.mjs';
import {returnTrip} from './tunnel-route.mjs';

const [file='index.html',folder='.work/relay/underground']=process.argv.slice(2);
const url=pathToFileURL(file).href;
mkdirSync(folder,{recursive:true});
const errors=[];
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const report={browser:browser.version(),errors};
const create=async(hash,mobile=false)=>{
  const p=await browser.newPage(mobile?{viewport:{width:412,height:844},hasTouch:true,isMobile:true}:
    {viewport:{width:1440,height:810}});
  p.on('pageerror',e=>errors.push(e.toString()));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(url+hash);
  await p.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:60000});
  assert.deepEqual(errors,[]);
  return p;
};
try{
  const p=await create('#review');
  report.hash=await p.evaluate(()=>review.view.meta.hash);
  const jump=async key=>{
    await p.keyboard.press(key.toLowerCase());
    assert.equal(await p.textContent('#place'),BORE_STOPS.find(s=>s.key===key).name);
  };
  for(const bookmark of BORE_STOPS){
    await jump(bookmark.key);
    const pos=await p.evaluate(()=>review.view.camera.position.toArray());
    assert.ok(pos.every((v,i)=>Math.abs(v-bookmark.p[i])<.001));
  }
  // Behind the driver's chair the six louvres are under the cab roof.
  // Look for an exterior sky reflection leaking onto this unlit vent.
  report.cab=await p.evaluate(()=>{
    const {view,draw}=review,{renderer,camera,uniforms}=view;
    draw(3.307);
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const cab=uniforms.carInverse.value.clone().invert();
    const px=new Uint8Array(4),samples=[];
    for(let k=0;k<6;k++)for(const x of [.761,.798,.829]){
      const q=camera.position.clone().set(x,2.267+.03*k,-1.811).applyMatrix4(cab).project(camera);
      const u=Math.floor((q.x+1)*w/2),v=Math.floor((q.y+1)*h/2);
      if(u<1||u>=w-1||v<1||v>=h-1)throw Error('Cab sample outside view');
      for(let j=-1;j<=1;j++){
        gl.readPixels(u,v+j,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
        samples.push((px[0]+px[1]+px[2])/3);
      }
    }
    samples.sort((a,b)=>a-b);
    return {count:samples.length,median:samples[27],p90:samples[48],peak:samples.at(-1),torch:uniforms.lampOn.value};
  });
  assert.ok(!report.cab.torch&&report.cab.p90<94&&report.cab.peak<142,'cab vent reflects bright sky through roof');
  await jump('K');
  report.effects=await p.evaluate(([x,s])=>{
    const {view,draw,toggle,light}=review;
    const {mirror,uniforms:u,camera,renderer,accents}=view;
    const gl=renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
    function pixels(t){
      draw(t);
      const rgb=new Uint8Array(4*W*H);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
      return rgb;
    }
    function delta(original,b){
      let n=0,sum=0,max=0;
      for(let i=0;i<original.length;i+=4){
        const d=Math.abs(original[i]-b[i])+Math.abs(original[i+1]-b[i+1])+Math.abs(original[i+2]-b[i+2]);
        n+=d>12;max=Math.max(max,d);sum+=d;
      }
      return {n,max,mean:sum/(3*W*H)};
    }
    const A=pixels(1.041),t=pixels(1.6);
    const animated=delta(A,t);
    view.drops.foot(x,-s,1.44,.43);
    const steps=delta(t,pixels(1.6));
    view.drops.reset();
    const height=u.waterY.value,planeError=mirror.mirror.position.y+camera.position.y-2*height;
    const pose=camera.matrixWorld.clone();
    const changes={};
    for(const k of ['wet','showLitter','reflections','clayView']){
      toggle(k);changes[k]=delta(A,pixels(1.041));toggle(k);
    }
    light(true);changes.flashlight=delta(A,pixels(1.041));light(false);
    const restored=delta(A,pixels(1.041));
    const fixed=pose.equals(camera.matrixWorld);
    const start=performance.now(),prior=mirror.stats();
    for(let i=0;i<18;i++)draw(4+i/60);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    return {animated,steps,changes,height,planeError,fixed,restored,
      glError:gl.getError(),cells:accents.cells,tally:accents.tally,instances:accents.instances,
      sameProbes:prior.faces===mirror.stats().faces,msPerFrame:(performance.now()-start)/18};
  },point(59.88,.99));
  const r=report.effects;
  console.log(JSON.stringify(r));
  assert.ok(r.animated.n>250&&r.steps.n>80,'expected ripples on the track');
  assert.ok(Object.values(r.changes).every(e=>e.n>1000),'dry, mirror, litter, model or flashlight');
  assert.ok(r.fixed&&r.sameProbes&&r.restored.max<5);
  assert.equal(r.glError,0);assert.ok(Math.abs(r.planeError)<1e-6&&r.height===BORE.water);
  await p.keyboard.press('1');
  const near=await p.evaluate(()=>review.view.uniforms.waterY.value);
  assert.ok(Math.abs(near-.002)<1e-6,'platform reflection plane did not reset');
  // Walk across both handoffs at the actual forward and reverse headings.
  // In the dark, dry approach, changing reflection planes should be invisible.
  report.transfer=await p.evaluate(()=>{
    const {walker,view,draw}=review;
    const {renderer,mirror,uniforms:u}=view;
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const initial=mirror.stats().faces,shifts=[];
    for(const dir of [1,-1]){
      const capture=s=>{
        walker.place({p:[2.55,.41,-s],look:[2.55,.41,-s-dir*15]});
        draw(3.5);
        const rgb=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
        return {rgb,level:u.waterY.value};
      };
      const line=37.5-6.1*dir;
      const a=capture(line-.000008),b=capture(line+.000008);
      let changed=0,sum=0;
      for(let i=0;i<a.rgb.length;i+=4){
        const d=Math.abs(a.rgb[i]-b.rgb[i])+Math.abs(a.rgb[i+1]-b.rgb[i+1])+Math.abs(a.rgb[i+2]-b.rgb[i+2]);
        sum+=d;changed+=d>15;
      }
      shifts.push({dir,change:changed/(w*h),mean:sum/(3*w*h),levels:[a.level,b.level]});
    }
    return {shifts,extraFaces:mirror.stats().faces-initial};
  });
  assert.ok(report.transfer.shifts.every(s=>s.change<.002&&s.mean<.12&&s.levels[0]===.002&&s.levels[1]===BORE.water));
  assert.equal(report.transfer.extraFaces,0,'cached reflections should survive the return journey');
  await jump('N');
  report.movement=await p.evaluate(trip=>{
    const {walker:w,draw,view}=review;
    const errors=[];
    for(const [x,s] of trip){
      w.walk(x-w.x,-s-w.z);
      errors.push(Math.hypot(x-w.x,s+w.z));
    }
    draw(8);
    return {largest:Math.max(...errors),points:trip.length,floor:w.floor,glError:view.renderer.getContext().getError()};
  },returnTrip);
  assert.ok(report.movement.largest<.001&&report.movement.glError===0);
  await jump('U');await p.keyboard.press('f');
  await p.screenshot({path:folder+'/panel-lit.jpg',quality:95});
  await jump('Y');
  await p.screenshot({path:folder+'/wreck-lit.jpg',quality:95});
  await p.keyboard.press('f');
  await p.close();
  const mobile=await create('#tunnel',true);
  assert.equal(await mobile.textContent('#place'),BORE_STOPS[0].name);
  assert.equal(await mobile.isVisible('#tip'),true);
  await mobile.setViewportSize({width:360,height:640});
  await mobile.tap('#location');
  assert.equal(await mobile.isVisible('#tip'),false);
  const visibleStops=await mobile.evaluate(()=>{
    const places=document.getElementById('places'),bounds=places.getBoundingClientRect();
    return [...places.querySelectorAll('button')].filter(button=>{
      if(!['N','U','K','Y'].includes(button.getAttribute('aria-keyshortcuts')))return false;
      const r=button.getBoundingClientRect();
      return r.top>=bounds.top&&r.bottom<=bounds.bottom&&r.width>0;
    }).map(i=>i.getAttribute('aria-keyshortcuts'));
  });
  assert.deepEqual(visibleStops,BORE_STOPS.map(b=>b.key));
  await mobile.tap('#places button[aria-keyshortcuts="Y"]');
  await mobile.setViewportSize({width:412,height:844});
  assert.equal(await mobile.textContent('#place'),BORE_STOPS[3].name);
  await mobile.tap('#torch');
  assert.equal(await mobile.getAttribute('#torch','aria-pressed'),'true');
  await mobile.screenshot({path:folder+'/phone.jpg',quality:92});
  report.mobile={focus:await mobile.textContent('#place'),torch:true,visibleStops};
  await mobile.close();
  assert.deepEqual(errors,[]);
  writeFileSync(folder+'/tunnel-check.json',JSON.stringify(report,null,2)+'\n');
  console.log('Offline tunnel, keyboard, water, mirror, torch, round trip and mobile passed.');
}finally{await browser.close()}
