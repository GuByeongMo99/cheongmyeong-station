// Isolate work in a moving view. Omission runs measure an upper bound
// because removing geometry also changes occlusion and the shadow map.
// Never publish these as frame rates of the actual player.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {open} from './probe.mjs';
import {routeSections} from './walk-samples.mjs';
import {digest} from './io.mjs';
const [file='index.html',out='.work/craft/cost-walk.json',modes='full',n='5',s='',ticks='7',q='eco']=process.argv.slice(2);
const skip=modes.split(','),rounds=Number(n);
const aboard=s==='river'||s.startsWith('river:');
const starts=s.replace(/^river:?/,'');
const ticksAt=starts?starts.split(',').map(Number):undefined;
let poses=aboard?null:routeSections(ticksAt,Number(ticks));
const {page,browser,info,errors}=await open(file,1280,720,q,q==='eco'?['--force_low_power_gpu']:[]);
const results={file:digest(file),info,rounds,frames:Number(ticks),rows:[]};
try{
  if(aboard)poses=await page.evaluate(({ticksAt,count})=>{
    // Use the automatic pilot and keystrokes used in the packaged run.
    // Avoid exporting any functions over the test bridge.
    const {relay}=review;
    const {c}=testView;
    relay.seed({stage:7,angles:Array(12).fill(0),frequency:1015,seconds:121,leg:-1,home:false,aboard:false,found:0});
    relay.embark();
    const tap=code=>relay.key({code,repeat:false});
    tap('Space');
    let cam=0;
    const indices=ticksAt||[150,350,535,676,793,914,1097,1326,1532,1687,1812,2052];
    const div=40,frames=[];
    for(let i=0;i<=Math.max(...indices)+count;i++){
      const d=relay.river.helm;
      if(d.leg>=1&&cam===0||d.leg>=3&&cam===1){tap('KeyC');cam++}
      relay.advanceFrame(1/div);
      if(!indices.some(k=>i>=k&&i<k+count))continue;
      const t=20+i/div;
      relay.draw(t);
      const boat=Object.fromEntries(Object.entries(d).filter(([k,x])=>typeof x==='number'));
      frames[i]={p:c.position.toArray(),look:[0,0,0],rotation:c.quaternion.toArray(),t,boat,motion:1,story:7,part:'leg'+d.leg};
    }
    return indices.map(i=>frames.slice(i,i+count));
  },{ticksAt,count:Number(ticks)});
  await page.evaluate(()=>{
    const {a,c,u,draw,r,gl,pose}=testView;
    const original=r.renderBufferDirect,buf=new Uint8Array(4);
    let omit='full',passes={},geometry=false;
    const gear=new Map((a.props?.gear?.list||[]).map(x=>[x.mesh,x]));
    const stop=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    r.renderBufferDirect=function(camera,scene,g,m,o,group){
      const pass=u.passID.value,model=Boolean(g.attributes.alloy);
      const section=Boolean(g.attributes.surfaceID);
      const lamp=pass===2,mirror=pass===1||pass===3;
      if(omit!=='full'&&(
        omit==='gear'&&model||omit==='actor'&&model&&!lamp&&!mirror||omit==='batch'&&o.isBatchedMesh||
        omit==='tiny'&&o.isInstancedMesh||omit==='crown'&&o.name.startsWith('station crown')||
        omit==='sky'&&scene===a.valley.background||omit==='station'&&section||
        omit==='riverMirror'&&pass===4||omit==='mainGear'&&model&&pass===0||
        omit==='mirrorGear'&&model&&pass===4||omit==='water'&&o.name==='river'||
        omit==='boat'&&o.parent===a.valley.boat.ship||
        omit==='boatMirror'&&pass===4&&o.parent===a.valley.boat.ship||
        omit==='boatGear'&&o.parent===a.valley.boat.ship&&model||
        omit==='landingGear'&&/^강나루 설비 /.test(o.name)||
        omit==='landing'&&m.name==='강나루'||omit==='grove'&&o.name.startsWith('Estuary quay')||
        omit==='city'&&o.parent===a.valley.background.children[2]||
        omit==='bridge'&&o.parent===a.valley.background.children[3]||
        omit==='shore'&&o.parent===a.valley.background.children[4]||
        omit==='stations'&&section&&!mirror&&!lamp||omit==='secondary'&&model&&(lamp||mirror)||
        omit==='lamp'&&lamp||omit==='beamGear'&&lamp&&model||omit==='beamStone'&&lamp&&section||
        omit==='post'&&camera.isOrthographicCamera&&pass===0||omit==='depth'&&!m.colorWrite||
        omit==='mirror'&&mirror||omit===m.name||omit===o.name))return;
      if(!geometry)return original.apply(this,arguments);
      const entry=gear.get(o);
      const name=pass+' '+(entry?entry.id+'-'+entry.row.indexOf(g):o.name||g.name||m.name||'-');
      const before=r.info.render.triangles;
      const result=original.apply(this,arguments);
      const tris=r.info.render.triangles-before;
      if(tris)passes[name]=(passes[name]??0)+tris;
      return result;
    };
    r.info.autoReset=false;
    window.instrumentWalk=(poses,mode,detail=false)=>{
      const render=p=>{
        pose(p);c.quaternion.fromArray(p.rotation);c.updateMatrixWorld();
        if(omit==='nobeam')a.torch.intensity=0;
        if(omit==='dry')u.reflections.value=false;
        draw();
      };
      omit='full';render(poses[0]);render(poses[0]);stop();
      omit=mode;geometry=detail;passes={};
      r.info.reset();
      const begin=performance.now();
      for(const p of poses)render(p);
      stop();
      const time=(performance.now()-begin)/poses.length;
      const r0={time,err:gl.getError(),calls:r.info.render.calls/poses.length,tri:r.info.render.triangles/poses.length};
      geometry=false;
      if(detail){
        r0.draws=passes;
        if(poses[0].boat)r0.pilot=a.valley.boat.ship.worldToLocal(c.position.clone()).toArray();
      }
      return r0;
    };
  });
  const take=async (pose,mode,detail=false)=>{
    const r=await page.evaluate(a=>window.instrumentWalk(...a),[pose,mode,detail]);
    if(errors.length)throw Error(errors[0]);
    assert.equal(r.err,0);
    return r;
  };
  const median=v=>{const z=v.toSorted((a,b)=>a-b);return .5*(z[Math.floor(z.length/2)]+z[Math.floor((z.length-1)/2)])};
  const stats={};
  for(const [i,section]of poses.entries()){
    const state={time:section[0].t,name:section[0].part,begin:section[0].p,
      baseline:await take(section,'full',true),samples:{},median:{}};
    for(const mode of skip)state.samples[mode]=[];
    for(let j=0;j<rounds;j++){
      for(const mode of (i+j)%2?skip.toReversed():skip){
        state.samples[mode].push((await take(section,mode)).time);
      }
    }
    const note=[];
    for(const [mode,items] of Object.entries(state.samples)){
      state.median[mode]=median(items);
      stats[mode]=(stats[mode]||0)+median(items);
      note.push(mode+' '+median(items).toFixed(1));
    }
    console.log(state.name,state.time.toFixed(2),Math.round(state.baseline.tri/1000)+'k',note.join(' '));
    results.rows.push(state);
    writeFileSync(out,JSON.stringify(results));
  }
  console.log(Object.keys(stats).map(k=>k+' '+stats[k].toFixed(1)).join(' '));
}finally{await browser.close()}
