// An isolated A/B test. Hold the game state, step input, lighting and
// camera identical. Only the player mesh level is allowed to change.
import {session,fileLink} from '../face/node.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const [file='index.html',out='review/doyun',run='.work/win/data/doyun-route.json']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const meta={source:hash(file),abTest:'Native 1920x1080. Only actor triangle selection changes. Batch wall time includes CPU, GPU, readPixels barrier. This is not gameplay FPS.'};
const median=values=>{
  const s=values.slice().sort((a,b)=>a-b),n=s.length>>1;
  return +((s[n]+s[(s.length-1)>>1])*.5).toFixed(4);
};
await session(async(page,errors)=>{
  await page.goto(fileLink(file)+'#review');
  await page.waitForSelector('body[data-ready=yes]',{timeout:90000});
  meta.web=await page.evaluate(()=>{
    const r=review,v=r.view,w=r.walker,lens=r.relay.lens,a=v.survivor;
    r.manualFrames();r.setQuality('native');lens.set(true);r.relay.travel(false);r.jump(0);
    const gl=v.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    if(gl.drawingBufferWidth!==1920||gl.drawingBufferHeight!==1080||document.hidden)throw Error('Invalid resolution or visibility');
    const drain=new Uint8Array(4);
    const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,drain);
    const rows=[],block=24,dt=1/90;
    const start=forced=>{
      w.place({p:[-1.83,1.63,-5.16],look:[-1.53,1.79,-13.45]});
      lens.reset();
      r.draw(6,false);a.force(forced?0:-1);
    };
    const draw=i=>{
      w.update(dt,1,0,false,false,1);
      r.draw(6+i*dt,false);
    };
    for(let trial=0;trial<28;trial++){
      const forced=trial%4===0||trial%4===3;
      start(forced);
      for(let i=1;i<=8;i++)draw(i);
      fence();
      const t=performance.now();
      for(let i=9;i<=block+8;i++)draw(i);
      fence();
      const ms=(performance.now()-t)/block;
      const stats=a.stats();
      if(!stats.enabled||!stats.visible||stats.first||!stats.shown||gl.getError()||gl.isContextLost()||document.hidden)throw Error('invalid draw');
      if(trial>=4)rows.push({mode:forced?'full':'auto',tier:stats.tier,triangles:stats.shown,ms:+ms.toFixed(4),camera:v.camera.position.toArray(),gait:w.rig.gait});
    }
    // Measure the visible image error independently of time. Replay both
    // variants at the same simulation time without moving the camera.
    const sample=forced=>{
      start(forced);for(let i=1;i<=32;i++)draw(i);
      const p=new Uint8Array(4*1920*1080);
      gl.readPixels(0,0,1920,1080,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;
    };
    const full=sample(true),auto=sample(false);
    let total=0,diff=0,large=0,count=0,peak=0;
    // Full height in the horizontal band that contains the player.
    for(let y=0;y<1080;y++)for(let x=458;x<1022;x++){
      const i=(y*1920+x)*4;
      const delta=(Math.abs(full[i]-auto[i])+Math.abs(full[i+1]-auto[i+1])+Math.abs(full[i+2]-auto[i+2]))/3;
      total+=delta;if(delta>2)diff++;if(delta>15)large++;
      peak=Math.max(peak,delta);count++;
    }
    a.force();
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,browser:navigator.userAgent,block,order:'ABBA',rows,
      region:{rectangle:[458,0,564,1080],count,meanAbsoluteRGB:total/count,peak,aboveTwo:diff,aboveFifteen:large}};
  });
  assert.deepEqual(errors,[]);
},{width:1920,height:1080});
const {rows}=meta.web;
for(const r of rows){
  assert.deepEqual(r.camera,rows[0].camera);assert.equal(r.gait,rows[0].gait);
  assert.equal(r.tier,r.mode==='full'?0:2);
}
const modes=['full','auto'].map(k=>rows.filter(r=>r.mode===k));
const [full,adaptive]=modes.map(s=>median(s.map(r=>r.ms)));
const [a,b]=modes.map(s=>s[0].triangles);
meta.web.summary={fullMs:full,autoMs:adaptive,deltaPercent:+(100*(adaptive/full-1)).toFixed(2),fullTriangles:a,autoTriangles:b,removedPercent:+(100*(1-b/a)).toFixed(2)};
console.log(meta.web.summary,meta.web.region.meanAbsoluteRGB);
if(existsSync(run)){
  const data=JSON.parse(readFileSync(run,'utf8'));
  const r=data.records.find(row=>row.type==='run');
  const times=r.spans.flatMap(s=>s.raf).sort((a,b)=>a-b);
  const avg=v=>v.reduce((sum,t)=>sum+t,0)/v.length;
  const average=avg(times);
  assert.ok(!data.issues.length&&r.actor.enabled&&r.glError===0&&!r.lost&&!r.hiddenCount&&r.elapsed>63.9);
  meta.exe={sha256:hash('Cheongmyeong.exe'),fps:1000/average,mean:average,low1:1000/avg(times.slice(-Math.ceil(times.length*.01))),
    frames:times.length,p95:times[Math.ceil(times.length*.95)-1],peak:times.at(-1),over50:times.filter(t=>t>50).length,
    camera:r.camera,elapsed:r.elapsed,steps:r.steps,wetSteps:r.wet,litFrames:r.litFrames,glError:r.glError,
    gpu:r.gpu,source:data.config};
  console.log(meta.exe);
  writeFileSync(resolve(out,'walk.json'),JSON.stringify(data)+'\n');
}
writeFileSync(resolve(out,'performance.json'),JSON.stringify(meta,null,2)+'\n');
