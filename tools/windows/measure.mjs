import {smoke,switches,storyCheck} from './qa.mjs';
import {drive,parts,partAt,torchAt} from './course.mjs';
const clock=()=>performance.now();
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const rnd=n=>Math.round(n*1000)/1000;
const delay=n=>new Promise(resolve=>setTimeout(resolve,n));
const blocked=[];
addEventListener('error',e=>blocked.push(String(e.message)));
addEventListener('unhandledrejection',e=>blocked.push(String(e.reason)));
addEventListener('webglcontextlost',()=>blocked.push('context lost'),true);
let hidden=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden++});
function details(gl){
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  return {
    gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',userAgent:navigator.userAgent,
    viewport:[innerWidth,innerHeight],ratio:devicePixelRatio,
    render:[gl.drawingBufferWidth,gl.drawingBufferHeight],screen:[screen.width,screen.height],
    hidden:document.hidden,crossOriginIsolated:window.crossOriginIsolated
  };
}
async function run(cfg,send) {
  while(!document.body?.dataset.ready){
    if(clock()>100000||document.getElementById('loading')?.textContent.includes('열 수 없습니다'))throw Error('loading failed or timed out');
    await delay(35);
  }
  const app=window.review;
  const gl=document.getElementById('scene').getContext('webgl2');
  const pixel=new Uint8Array(4);
  const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const ready=clock();
  fence();
  const firstComplete=clock();
  send({type:'boot',...details(gl),ready:rnd(ready),firstComplete:rnd(firstComplete),hash:app?.view.meta.hash,assembly:app?.view.assembly});
  if(cfg.task==='story'||cfg.task==='resume'){
    await storyCheck(cfg.task,send,gl);
    if(hidden||blocked.length)throw Error('unhandled event');
    send({type:'end',errors:blocked});return;
  }
  if(cfg.task==='smoke')return smoke(cfg,send,gl);
  if(cfg.task==='live')return liveCheck(cfg,send,gl);
  if(!app)throw Error('missing test entry point');
  const {draw,jump,view,walker:w,stepsAt}=app;
  // Exercise the same player as the default game including shadow and boom.
  if(cfg.task==='walk'||cfg.task==='river'||cfg.task==='follow')app.relay?.lens?.set(cfg.task==='follow');
  if(cfg.quality&&cfg.quality!=='auto'){
    if(!app.setQuality)throw Error('no quality options');
    app.setQuality(cfg.quality);
  }
  jump(0);fence();
  if(document.hidden)throw Error('hidden document');
  if(cfg.task==='switch')return switches(cfg,send,app,gl,fence);
  if(cfg.task==='river')return riverCheck(cfg,send,app,gl,fence);
  if(cfg.task==='probe')return probe(cfg,send,app,gl,fence);
  let panel;
  if(cfg.display){
    const host=document.createElement('div');
    host.style.cssText='position:fixed;inset:16px 16px auto 16px;z-index:10;display:flex;justify-content:space-between;align-items:center;pointer-events:none';
    panel=document.createElement('div');
    panel.style.cssText='color:#c4f4df;background:#0e2022df;padding:12px 16px;border-radius:10px;font:600 15px system-ui;font-variant-numeric:tabular-nums';
    panel.textContent='청명역  ·  프레임 측정 준비 중';
    const exit=document.createElement('button');
    exit.textContent='측정 종료  ×';
    exit.style.cssText='pointer-events:auto;background:#112324e3;border-radius:10px;height:40px';
    exit.onclick=()=>window.chrome?.webview?.postMessage('cancel');
    host.append(panel,exit);document.body.append(host);
  }
  const start=await next();
  let tick=start;
  do{draw((tick-start)/1000);tick=await next()}while(tick-start<(cfg.warm??1600));
  // Run the player's regular audio engine. Both bench hosts mute output,
  // leaving the user's volume unchanged while synthesising the steps and drips.
  await Promise.race([app.sound.enable(true),delay(800)]);
  const audio=app.sound.ctx;
  const first=await next();
  let total=0;
  for(let run=0;run<(cfg.runs||1);run++){
    if(run>0){jump(0);fence();await next()}
    const spans=parts.map(()=>({raf:[],cpu:[],entry:[]}));
    const frames=cfg.duration||64;
    const before=view.mirror.stats();
    let last=0,begin=0,previous=0,elapsed=0,error=0,steps=0,wet=0;
    let far=0,highest=0,litFrames=0;
    let lastSecond=-1,previousSample=0,sampleStart=clock();
    const startEpoch=performance.timeOrigin+clock(),audioStart=audio.currentTime;
    send({type:'start',run,...details(gl),startEpoch});
    const collect=(x,y,z,h)=>{
       steps++;if(y< -1.1&&z< -56&&z> -64)wet++;
       stepsAt(total+elapsed,null,true)(x,y,z,h);
    };
    while(elapsed<frames){
      const raf=await next(),now=clock();
      if(!last){last=raf;begin=now;previous=now;continue}
      const d=raf-last;
      if(d<=0)continue;
      const dt=Math.min(d/1000,.07,frames-elapsed);
      const s=spans[partAt(elapsed+dt*.5)];
      s.raf.push(rnd(d));s.entry.push(rnd(now-previous));
      previous=now;last=raf;
      elapsed+=dt;
      const t=elapsed+total;
      if(panel&&Math.floor(elapsed)!==lastSecond){
        const count=spans.reduce((n,b)=>n+b.raf.length,0);
        const fps=lastSecond<0?'측정 중':Math.round(1000*(count-previousSample)/Math.max(now-sampleStart,1))+' FPS';
        lastSecond=Math.floor(elapsed);previousSample=count;sampleStart=now;
        panel.textContent='청명역   /   '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+'   ·   '+fps+'   ·   '+Math.max(0,frames-lastSecond)+'초 남음';
      }
      const lamp=cfg.lamp==='always'||(cfg.lamp!=='off'&&torchAt(elapsed));
      view.torch.intensity=lamp?48:0;
      if(lamp)litFrames++;
      view.drops.advance(t);
      error=Math.max(error,drive(w,elapsed,dt,collect));
      far=Math.max(far,-w.z);highest=Math.max(highest,w.floor);
      draw(t);
      s.cpu.push(rnd(clock()-now));
    }
    const end=clock(),endEpoch=performance.timeOrigin+end;
    fence();
    const after=view.mirror.stats();
    const record={type:'run',run,...details(gl),parts,spans,startEpoch,endEpoch,wall:rnd(end-begin),steps,wet,litFrames,elapsed,
      audio:audio.state,audioSeconds:rnd(audio.currentTime-audioStart),maxLag:rnd(error),far:rnd(far),highest:rnd(highest),end:[w.x,w.z].map(rnd),
      faces:after.faces-before.faces,decks:after.decks-before.decks,
      glError:gl.getError(),lost:gl.isContextLost(),hiddenCount:hidden,errors:blocked,
      actor:view.survivor?.stats?.(),camera:app.relay?.lens?.actual,
      heapMB:rnd((performance.memory?.usedJSHeapSize||0)/1048576),
      mem:{...view.renderer.info.memory,programs:view.renderer.info.programs.length}};
    send(record);
    if(error>.39||record.glError||record.lost||blocked.length||hidden||document.hidden)throw Error('run validation failed');
    total+=elapsed;
  }
  send({type:'end',seconds:rnd((clock()-first)/1000),errors:blocked});
}
async function probe(cfg,send,app,gl,fence){
  const {view,jump,walker:w,draw,light}=app;
  const results=[];
  for(const [index,lamp] of [[0,false],[6,false],[4,false],[11,false],[13,false],[14,true]]){
    const t=clock();jump(index);light(lamp);fence();
    const jumpMs=clock()-t;
    for(let i=0;i<12;i++){w.turn(.001,0);draw(i/60)}
    fence();
    const timing=[];
    const n=cfg.batch||60;
    for(let k=0;k<4;k++){
      const a=clock();
      for(let i=0;i<n;i++){w.turn(k%2?-.0008:.0008,0);draw((k*n+i)/90)}
      fence();timing.push(rnd(1000*n/(clock()-a)));
      await next();
    }
    results.push({index,lamp,jumpMs:rnd(jumpMs),timing});
  }
  send({type:'probe',...details(gl),results,errors:blocked,glError:gl.getError()});
  send({type:'end',errors:blocked});
}
async function liveCheck(cfg,send,gl){
  if(window.review)throw Error('live runs must use the normal player');
  const tap=code=>{
    for(const event of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(event,{code,bubbles:true,cancelable:true}));
  };
  const find=id=>document.getElementById(id);
  const selected={auto:0,native:1,eco:2}[cfg.quality];
  const buttons=[...find('quality').children];
  for(let i=0;i<3&&buttons[selected].getAttribute('aria-pressed')!=='true';i++)tap('F2');
  const start=find('place').textContent;
  let data;
  document.addEventListener('station-test-finished',e=>{data=e.detail},{once:true});
  tap('F8');
  if(find('measuring').hidden)throw Error('F8 did not start');
  const t=clock();
  while(!data&&clock()-t<165000){
    if(find('measuring').hidden)throw Error('test interrupted');
    await delay(180);
  }
  if(!data||!find('bench-results').open)throw Error('benchmark dialog missing');
  const {intervals,...rest}=data;
  const result={type:'run',run:0,...details(gl),...rest,parts,
    spans:intervals.map(ds=>({raf:ds.map(rnd)})),glError:gl.getError(),lost:gl.isContextLost(),hiddenCount:hidden,errors:blocked,
    start,position:find('place').textContent,displayed:[find('avg-fps').textContent,find('slow-fps').textContent,find('hitch-count').textContent],
    audio:find('sound').getAttribute('aria-pressed')};
  send(result);
  if(start!==result.position||result.glError||result.lost||blocked.length||hidden||result.maxLag>.39)throw Error('failed interactive run');
  if(cfg.display)await delay(2000);
  find('bench-exit').click();
  send({type:'end',errors:blocked});
}
export const measure=(cfg,send)=>run(cfg,send).catch(e=>send({type:'failure',error:String(e.stack||e),events:blocked}));

// Sample actual animation-frame intervals, including changes of lens,
// camera, shore and water passes, auto-pilot and the returned signal.
// No GPU readbacks within the measured span, no writing the player's save.
async function riverCheck(cfg,send,app,gl,fence){
  const {relay,walker:w,view,draw,sound}=app;
  const {camera}=view;
  const tap=code=>relay.key({code,repeat:false});
  app.manualFrames();
  await Promise.race([sound.enable(true),delay(830)]);
  const names=['1번 출구 계단','강변과 4배 관찰','해솔호 출항','좌초된 배','다리 아래','반대편 강변','선착장 접근','답신과 야경'];
  const story={stage:7,angles:Array(12).fill(0),frequency:1015,seconds:121,leg:-1,home:false,aboard:false,found:0};
  for(let run=0;run<(cfg.runs||1);run++){
    relay.seed(story);
    if(relay.snapshot().stage!==7)throw Error('studio checkpoint failed');
    w.place({p:[-15.58,6.05,-13.015],look:[-23.95,8.94,-13.015]});
    const warm=await next();let t=warm;
    do{draw((t-warm)/1000,false);t=await next()}while(t-warm<1350);
    fence();await next();
    const before=view.valley.stats(),spans=names.map(()=>({raf:[],cpu:[],entry:[]}));
    const startEpoch=performance.timeOrigin+clock();
    send({type:'start',run,...details(gl),startEpoch});
    let last=await next(),start=clock(),prev=start,elapsed=0,settled=0,part=0,passed=false;
    let top=0,walk=0,shots=0,horned=0;
    while(elapsed<111){
      const raf=await next(),now=clock();
      const d=raf-last;
      if(d<=0)continue;
      const dt=Math.min(d/1000,.07);
      const span=spans[part];span.raf.push(rnd(d));span.entry.push(rnd(now-prev));
      prev=now;last=raf;elapsed+=dt;
      const time=elapsed+3;
      if(elapsed<7.06){
        part=0;
        w.pitch=.338-.288*Math.min(1,Math.max(0,elapsed-3.68)/1.4);
        w.update(dt,1,0,false,false,1,app.stepsAt(time,null,true));
        walk=-w.x;top=Math.max(top,w.floor);
      }else if(elapsed<17){
        part=1;
        if(walk<30.55||top<8.8)throw Error('stairs blocked '+walk+' / '+top);
        const f=(elapsed-7.06)/9.94;
        w.yaw=Math.PI*.5+.71*Math.sin(f*Math.PI*2);
        w.pitch=.044+.068*Math.sin(f*11);
        w.update(dt,0,0,false,false,1);
        const z=f>.113&&f<.887?4:1;
        if(camera.zoom!==z){camera.zoom=z;camera.updateProjectionMatrix()}
      }else{
        if(!passed){relay.embark();tap('Space');passed=true}
        const boat=relay.river.helm;
        if(!boat||!boat.automatic&&!boat.arrived)throw Error('navigation interrupted');
        part=2+boat.leg;
        if(boat.leg>=1&&shots<1){tap('KeyC');shots++}
        if(boat.leg>=3&&shots<2){tap('KeyC');shots++}
        if(boat.arrived){
          settled+=dt;
          if(settled>1.47&&horned===0||settled>2.32&&horned===1){tap('KeyE');horned++}
        }
      }
      relay.advanceFrame(dt);draw(time,false);
      span.cpu.push(rnd(clock()-now));
      if(settled>=18.95)break;
    }
    const end=clock(),endEpoch=performance.timeOrigin+end;
    fence();
    const after=view.valley.stats(),s=relay.snapshot(),boat=relay.river.helm;
    const record={type:'run',run,...details(gl),parts:names,spans,startEpoch,endEpoch,wall:rnd(end-start),elapsed:rnd(elapsed),
      highest:rnd(top),walk:rnd(walk),shots,horned,home:s.home,leg:s.leg,end:boat?[rnd(boat.d),rnd(boat.s)]:null,
      audio:sound.ctx?.state,reflected:after.shots-before.shots,reused:after.reused-before.reused,
      glError:gl.getError(),lost:gl.isContextLost(),hiddenCount:hidden,errors:blocked,
      heapMB:rnd((performance.memory?.usedJSHeapSize||0)/1048576),
      mem:{...view.renderer.info.memory,programs:view.renderer.info.programs.length}};
    send(record);
    if(!s.home||s.leg!==5||horned!==2||shots!==2||spans.some(span=>span.raf.length<8)||
       record.glError||record.lost||blocked.length||hidden||document.hidden)throw Error('river run validation failed');
  }
  send({type:'end',errors:blocked});
}
