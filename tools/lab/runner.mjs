import {displays,unpack,scenes} from './design.mjs';
import {pathFor,applyPose} from './motion.mjs';
import {difference,order,intervalStats} from './protocol.mjs';

const next=()=>new Promise(done=>requestAnimationFrame(done));
const warm=4;
export async function initialize(canvas){
  const {study,poses,sha}=globalThis.cmSource;
  const v=await study(canvas);
  const {renderer:r,mirror,torch,valley}=v;
  const paths=Object.fromEntries(Object.keys(scenes).map(k=>[k,pathFor(k,poses)]));
  r.info.autoReset=false;
  const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),sync=new Uint8Array(4);
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const info={sha,core:LAB_CORE,gpu,agent:navigator.userAgent,multi:!!v.props.gear.batch,
    touch:matchMedia('(pointer:coarse)').matches,dpr:devicePixelRatio,lead:warm,simHz:60};
  let display,path,w,h,mode,paused=0;
  const sets=[v.props.gear,valley.boat.dockside,valley.boat.aboard];
  document.addEventListener('visibilitychange',()=>{if(document.hidden)paused++});
  function check(){
    const err=gl.getError();
    if(err||gl.isContextLost())throw Error('WebGL 오류 '+err+' · 창을 새로 고쳐 주세요.');
  }
  function waitGPU(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sync)}
  function image(){
    const bytes=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    check();return bytes;
  }
  const snapshot=()=>{
    const t=torch.stats(),a=mirror.stats(),b=valley.stats();
    return {shadows:t.passes,shadowHit:t.hits,cube:a.faces,mirrors:a.decks,mirrorHit:a.hits,skip:a.reprojected,
      area:a.drawn,target:a.available,offscreen:a.outside,river:b.shots,riverHit:b.reused};
  };
  function render(i){applyPose(v,path(i));v.draw()}
  function reset(scene,mask){
    path=paths[scene];globalThis.__cmOff=mask;
    const eco=mode==='eco';
    torch.economy(eco);mirror.resize(w,h,eco);valley.resize(w,h,eco);
    v.historyReset();v.drops.reset();valley.boat.berth();
    for(const set of sets)for(const entry of set.list)entry.levels.fill(-1);
    for(let i=-warm;i<0;i++)render(i);
  }
  function resize(key){
    if(key===display)return;
    const d=displays[key];
    if(!d)throw Error('Unknown resolution');
    mode=d.mode;
    const factor=mode==='eco'?Math.min(devicePixelRatio,1.55):Math.min(devicePixelRatio,4);
    v.resize(d.width/factor,d.height/factor,mode);
    w=gl.drawingBufferWidth;h=gl.drawingBufferHeight;
    if(w!==d.width||h!==d.height)throw Error('실제 화면 크기 '+w+' × '+h+' · 더 낮은 해상도를 골라 주세요.');
    display=key;
    // Complete both static probe rooms under the release settings *before*
    // any variants. No probe creation or first uploads in timed samples.
    globalThis.__cmOff=0;
    valley.boat.berth();v.drops.reset();
    // The shipped free-exploration entry pose captures the first 18 faces
    // before the player tunes the radio or closes the story shutter.
    applyPose(v,{story:-1,gate:1,p:[0,1.63,0],look:[-.39,1.619,-1],t:0});
    v.uniforms.tunedNumber.value=997;
    v.camera.rotation.set(-.01025130744213993,.37098779993526965,0,'YXZ');
    v.draw();waitGPU();check();
    for(const scene of ['platform','hold']){reset(scene,0);render(0);waitGPU();check()}
    return {w,h,mode};
  }
  function getCase(id){
    const d=unpack(id);
    if((d.method==='batch'||d.method==='isolated')&&!info.multi)throw Error('이 기기에서 WEBGL_multi_draw를 사용할 수 없습니다.');
    return d;
  }
  function prime(id,n){
    const {scene,m}=getCase(id);
    for(let i=-warm;i<n;i++)paths[scene](i);
    for(const mask of new Set([m.also,m.off])){
      reset(scene,mask);
      for(let i=0;i<Math.min(n,4);i++)render(i);
      waitGPU();check();
    }
  }
  function block(id,letter,n){
    const {scene,m}=getCase(id);
    const mask=letter==='A'?m.off:m.also;
    reset(scene,mask);
    const counts=snapshot();r.info.reset();waitGPU();check();
    const start=performance.now();
    for(let i=0;i<n;i++)render(i);
    // WebGL submission is asynchronous. Drain once per block, not per frame.
    waitGPU();
    const elapsed=performance.now()-start;
    check();const end=snapshot();
    for(const k of Object.keys(counts))counts[k]=end[k]-counts[k];
    counts.calls=r.info.render.calls;counts.tris=r.info.render.triangles;
    if(!counts.calls||!counts.tris||counts.cube||elapsed<=0)throw Error('준비 단계가 측정에 섞였습니다. 다시 시도해 주세요.');
    return {ms:elapsed/n,elapsed,frames:n,mask,counts};
  }
  function pair(id,n,i,round=0){
    const sequence=order(i,round),row={order:sequence};
    for(const letter of sequence)row[letter]=block(id,letter,n);
    return row;
  }
  // Separate, untimed snapshots, taken at the SAME frames after a fresh history.
  function shots(id,letter,indices,consume){
    const {scene,m}=getCase(id);
    reset(scene,letter==='A'?m.off:m.also);
    for(let i=0;i<=indices.at(-1);i++){
      render(i);
      if(indices.includes(i))consume(image(),i,w,h);
    }
  }
  function compare(id,indices=[0,3,8],show=null){
    const frames=[],left=new Map();
    shots(id,'A',indices,(pixels,i)=>left.set(i,pixels));
    shots(id,'B',indices,(pixels,i)=>{
      const a=left.get(i),d=difference(a,pixels);
      if(!(d.brightness>1&&d.brightness<254))throw Error('빈 화면이 감지되었습니다.');
      frames.push({i,...d});
      if(show)show(a,pixels,i,w,h);
      left.delete(i);
    });
    return frames;
  }
  // Complementary *visible* pacing test. No readback during the interval.
  // Record callback intervals, not GPU timestamps or physical presentation.
  async function cadence(id,letter,n,stop=()=>false){
    const {scene,m}=getCase(id);
    const token=paused;
    reset(scene,letter==='A'?m.off:m.also);
    for(let i=0;i<12;i++){await next();render(i)}
    let now=await next();
    const dt=[];
    for(let i=0;i<n;i++){
      if(stop())throw Error('측정을 중지했습니다.');
      if(token!==paused||document.hidden)return null;
      render(12+i);
      const t=await next();dt.push(t-now);now=t;
    }
    if(token!==paused||document.hidden)return null;
    waitGPU();check();
    return {dt,...intervalStats(dt)};
  }
  function inspect(id,which,indices){
    const rows=[];shots(id,which,indices,(bytes,i)=>rows.push({bytes,i}));
    return rows;
  }
  return {info,resize,prime,pair,block,compare,shots,cadence,inspect,check,interrupted:()=>paused,
    size:()=>({display,w,h,mode}),memory:()=>({...r.info.memory,programs:r.info.programs.length})};
}
