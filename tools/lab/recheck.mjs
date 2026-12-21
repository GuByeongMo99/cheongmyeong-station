// Independent replicate of both builds for the scenes where the strict
// raw-frame comparison differed. Use the same route and setup as parity.mjs.
// Do not widen the original parity threshold or discard failed samples.
import {open} from '../craft/probe.mjs';
import {scenes,displays} from './design.mjs';
import {pathFor} from './motion.mjs';
import {sha} from './frames.mjs';
import {difference} from './protocol.mjs';
import assert from 'node:assert/strict';
const [tag='field',adapter='low',display='eco',rounds='3']=process.argv.slice(2);
process.env.CM_LAB_FILE??='.work/lab/'+tag+'/snapshot.html';
const {launch,read,save,digest,file}=await import('./driver.mjs');
const {width,height,mode}=displays[display],low=adapter==='low';
const {cameras,core,sha:game}=read('.work/lab/engine.json');
const original=read('.work/lab/parity-'+adapter+'-'+display+'.json');
assert.equal(digest('index.html'),game);assert.equal(digest(file),original.html);
const {indices}=original,all=Object.keys(scenes),test=all.filter(s=>original.rows[s].errors.some(q=>q.peak>1));
if(!test.length)test.push('platform','stair');
const data={game,adapter,display,rounds:+rounds,core,gpu:original.gpu,indices,test,launches:[],results:{}};
const scheduled={};
for(const s of test)for(const i of indices)scheduled[s+'/'+i]={release:[],lab:[]};
const store=(scene,capture,side,log)=>{
  for(const [k,base64] of capture.entries()){
    const bytes=Buffer.from(base64,'base64');
    assert.equal(bytes.length,width*height*4);
    const id=scene+'/'+indices[k];
    scheduled[id][side].push(bytes);log.hashes[id]=sha(bytes);
  }
};
async function release(log){
  const run=await open('index.html',width,height,mode,low?['--force_low_power_gpu']:[]);
  try{
    assert.equal(run.info.renderer,original.gpu);
    await run.page.evaluate(()=>{const {a}=testView;a.valley.boat.berth();a.drops.reset()});
    for(const scene of ['platform','hold']){
      const p=pathFor(scene,cameras);
      await run.page.evaluate(data=>{testView.pose(data);testView.draw();testView.draw()},p(-4));
    }
    for(const scene of all){
      const p=pathFor(scene,cameras),keep=test.includes(scene);
      const poses=Array.from({length:indices.at(-1)+5},(_,i)=>p(i-4));
      const bytes=await run.page.evaluate(({poses,indices,width,height,mode,keep})=>{
        const {a,gl}=testView,captures=[];
        a.resize(width,height,mode);a.valley.boat.berth();a.drops.reset();
        for(const set of [a.props.gear,a.valley.boat.dockside,a.valley.boat.aboard])for(const e of set.list)e.levels.fill(-1);
        for(let j=0;j<poses.length;j++){
          testView.pose(poses[j]);testView.draw();
          if(!indices.includes(j-4))continue;
          const x=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,x);
          if(gl.getError()||gl.isContextLost())throw Error('Release WebGL error');
          if(keep)captures.push(x.toBase64());
        }
        return captures;
      },{poses,indices,width,height,mode,keep});
      if(keep)store(scene,bytes,'release',log);
      if(scene===test.at(-1))break;
    }
    assert.deepEqual(run.errors,[]);
  }finally{await run.browser.close()}
}
async function lab(log){
  const run=await launch(low);
  try{
    assert.equal(run.info.gpu,original.gpu);assert.equal(run.info.protocol,original.protocol);
    await run.page.evaluate(d=>cmBench.resize(d),display);
    for(const scene of all){
      const keep=test.includes(scene);
      const bytes=await run.page.evaluate(({scene,indices,keep})=>{
        const b=cmBench,id='route/'+scene;
        b.prime(id,12);
        const rgba=[];
        b.shots(id,'B',indices,bytes=>{if(keep)rgba.push(bytes.toBase64())});
        return rgba;
      },{scene,indices,keep});
      if(keep)store(scene,bytes,'lab',log);
      if(scene===test.at(-1))break;
    }
    run.check();
  }finally{await run.browser.close()}
}
for(let i=0;i<+rounds;i++)for(const side of (i%2?['lab','release']:['release','lab'])){
  const log={side,round:i,hashes:{},started:new Date().toISOString()};
  await (side==='release'?release(log):lab(log));
  data.launches.push(log);console.log('DONE',i,side);
}
function compare(a,b){
  const d=difference(a,b),outliers=[];
  for(let i=0;i<a.length;i+=4){
    const distance=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    if(distance>20)outliers.push({x:(i/4)%width,y:height-1-Math.floor(i/4/width),distance});
  }
  return {peak:d.peak,mae:d.mae,changed:Math.round(d.changed*d.pixels/100),outliers};
}
function self(bytes){
  return bytes.flatMap((a,i)=>bytes.slice(i+1).map(b=>compare(a,b)));
}
for(const [id,r] of Object.entries(scheduled)){
 const rows={release:self(r.release),lab:self(r.lab),cross:r.release.flatMap(a=>r.lab.map(b=>compare(a,b)))};
 data.results[id]=rows;
 console.log(id,...Object.values(rows).map(d=>'peak '+Math.max(...d.map(q=>q.peak))+' / over20 '+d.reduce((n,x)=>n+x.outliers.length,0)));
}
save('.work/lab/recheck-'+adapter+'-'+display+'.json',data);
