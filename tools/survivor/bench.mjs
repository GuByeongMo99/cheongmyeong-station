// Kept separate from the 64 s / 0.8 results. A-B-B-A on the same 8 s
// platform route in WebView2, then an isolated Chrome run for the encounter.
// Neither mode measures monitor presentation, and we never pool their data.
import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {brief,distribution} from '../windows/stats.mjs';
import assert from 'node:assert/strict';
const [old='.work/survivor/base/Cheongmyeong.exe',out='review/survivor',mode='all']=process.argv.slice(2);
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const exe='Cheongmyeong.exe';
mkdirSync(out,{recursive:true});
const file=out+'/performance.json';
const data={html:sha('index.html'),exe:sha(exe),platform:[],encounter:[]};
function store(){writeFileSync(file,JSON.stringify(data,null,2)+'\n')}
if(mode!=='browser'){
  assert.ok(existsSync(old),'Provide the previous standalone Cheongmyeong.exe as the first argument');
  assert.notEqual(sha(old),sha(exe));
  const plan=[old,exe,exe,old];
  const docs={old:[],new:[]};
  for(const [i,binary] of plan.entries()){
    const label='survivor-platform-'+(i+1);
    const key=binary===old?'old':'new';
    const args=['--task=walk','--width=1920','--duration=8','--quality=native','--runs=1'];
    if(mode!=='reuse'){
      const p=spawnSync(process.execPath,['tools/windows/run.mjs',label,...args],{
        windowsHide:true,encoding:'utf8',env:{...process.env,CM_EXE:resolve(binary)}});
      assert.equal(p.status,0,p.stderr+'\n'+p.stdout?.slice(-600));
    }
    const doc=JSON.parse(readFileSync('.work/win/data/'+label+'.json'));
    const stats=brief(doc.records),raw=doc.records.find(r=>r.type==='run');
    assert.deepEqual(doc.issues,[]);assert.equal(doc.config.exe,sha(binary));assert.deepEqual(doc.config.flags,args);
    assert.deepEqual(stats.render,[1920,1080]);
    assert.ok(raw.elapsed===8&&raw.glError===0&&!raw.lost&&raw.maxLag<.39&&raw.hiddenCount===0);
    const row={key,exe:doc.config.exe,gpu:stats.gpu,render:stats.render,runtime:doc.records.find(r=>r.type==='runtime')?.version,
      stats:stats.all,actualEntry:stats.entry,maxLag:stats.worstLag,end:raw.end,frames:raw.spans.flatMap(s=>s.raf)};
    data.platform.push(row);docs[key].push(raw);
    console.log('platform',key,stats.all.fps,stats.all.p95,stats.all.p99);store();
  }
  const a=brief(docs.old),b=brief(docs.new);
  assert.ok(data.platform.every(p=>p.gpu===a.gpu&&p.runtime===data.platform[0].runtime));
  assert.ok(a.ends.concat(b.ends).every(p=>Math.hypot(p[0]+1.64,p[1]+12.75)<.28));
  data.summary={old:a.all,new:b.all,fpsDeltaPercent:+(100*(b.all.fps/a.all.fps-1)).toFixed(2)};store();
}
await session(async page=>{
  await page.goto(fileLink('index.html')+'#review');
  await page.waitForSelector('body[data-ready=yes]',{timeout:95000});
  const info=await page.evaluate(()=>{
    const r=review;r.manualFrames();r.setQuality('native');
    const v=r.view,gl=v.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    if(document.hidden||gl.drawingBufferWidth!==1920||gl.drawingBufferHeight!==1080)throw Error('unexpected test size or hidden');
    window.probeActor=async name=>{
      const near=name.startsWith('talk'),lamp=name.endsWith('lamp');
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      if(near&&r.relay.snapshot().form!=='dialogue'){
        document.getElementById('find-survivor').click();
        r.relay.advanceFrame(1.21);
      }
      if(!near){
        r.walker.place({p:[-2.04,1.63,-4.58],look:[-5.33,1.06,-6.39]});
        v.survivor.reset();if(name==='full')v.survivor.force(0);
      }
      r.light(lamp);
      const start=await next(),t0=v.uniforms.seconds.value+.016;
      const draw=(t)=>{
        if(!near){
          r.walker.yaw=1.074+.079*Math.cos(1.6*t);
          r.walker.pitch=-.147+.031*Math.sin(.87*t);
        }
        r.relay.advanceFrame(1/60);r.draw(t0+t,false);
      };
      let last=start;
      while(last-start<820){draw((last-start)/1000);last=await next()}
      const intervals=[];
      const pose=v.survivor.stats();
      while(intervals.length<150){
        draw((last-start)/1000);
        const now=await next();
        if(now>last)intervals.push(+(now-last).toFixed(3));
        last=now;
      }
      if(gl.isContextLost()||gl.getError()||document.hidden)throw Error('invalid GPU timing');
      return {name,intervals,triangles:pose.shown,tier:pose.tier,shadows:v.survivor.stats().shadows-pose.shadows};
    };
    return {gpu:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),agent:navigator.userAgent,size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
  });
  data.browser=info;
  // When both versions reach the display limit, rAF alone cannot tell us
  // how much work the actor's LOD actually saves. Time paired blocks to a
  // completed readback. This is an end-to-end batch cost, never a game FPS.
  data.batches=await page.evaluate(()=>{
    const r=review,v=r.view,w=r.walker;
    const gl=v.renderer.getContext(),pixel=new Uint8Array(4);
    const drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    w.place({p:[-2.04,1.63,-4.58],look:[-5.33,1.06,-6.39]});
    const batch=18,log=[];
    let time=.01;
    for(let i=0;i<28;i++){
      const forced=i%4===0||i%4===3;
      v.survivor.force(forced?0:-1);
      const render=j=>{
        const t=j/batch;
        w.yaw=1.074+.079*Math.cos(Math.PI*2*t);
        w.pitch=-.147+.031*Math.sin(Math.PI*2*t);
        r.draw(time+=1/90,false);
      };
      for(let k=-4;k<0;k++)render(k);
      drain();
      const start=performance.now();
      for(let j=0;j<batch;j++)render(j);
      drain();
      const ms=(performance.now()-start)/batch;
      const {shown,tier}=v.survivor.stats();
      if(i>=4)log.push({name:forced?'full':'adaptive',shown,tier,batch,ms:+ms.toFixed(4)});
    }
    if(gl.getError()||gl.isContextLost())throw Error('invalid block');
    v.survivor.force();
    return log;
  });
  const median=name=>{
    const s=data.batches.filter(row=>row.name===name).map(row=>row.ms).sort((a,b)=>a-b);
    return +(s[5]*.5+s[6]*.5).toFixed(4);
  };
  data.medianBatchMsPerFrame={full:median('full'),adaptive:median('adaptive')};
  console.log('batch median ms',data.medianBatchMsPerFrame);store();
  for(const name of ['full','adaptive','adaptive','full','talk','talk-lamp','talk-lamp','talk']){
    const r=await page.evaluate(name=>window.probeActor(name),name);
    const stats=distribution(r.intervals);
    console.log(name,r.triangles,stats.fps,stats.p95,stats.max);
    if(name==='adaptive')assert.equal(r.tier,2);else assert.equal(r.tier,0);
    data.encounter.push({...r,stats});store();
  }
  data.close=Object.fromEntries(['full','adaptive','talk','talk-lamp'].map(n=>[n,distribution(data.encounter.filter(r=>r.name===n).flatMap(r=>r.intervals))]));
},{width:1920,height:1080});
store();
