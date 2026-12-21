import {STOPS} from './navigation.mjs';
import {drive,parts,partAt,torchAt} from './course.mjs';
import {distribution} from './frame-stats.mjs';
import {modes} from './display.mjs';

const names=['승강장','계단','선로 진입','침수 터널','열차 · 손전등','돌아오는 길'];
const el=id=>document.getElementById(id);
const text=(id,msg)=>{el(id).textContent=msg};
const fps=x=>x.toFixed(1);
const keyframes=()=>parts.map(()=>[]);
export function playerTest(view,w,display,draw,stepsAt,begin,finish){
  const dialog=el('bench-results'),panel=el('measuring'),u=view.uniforms;
  const size=()=>[innerWidth,innerHeight,devicePixelRatio].join('/');
  let ticket=0,snapshot=null,intervals,base=0,last=0,elapsed=0,started=0;
  let samples=0,since=0,maxLag=0,soundStartTime=0,beginEpoch=0;
  let far=0,highest=0,litFrames=0;
  const props=['reflections','wet','showLitter','clayView','stage'];
  function end(reason){
    if(!snapshot)return;
    const old=snapshot;
    cancelAnimationFrame(ticket);
    ticket=0;
    panel.hidden=true;
    document.body.classList.remove('measuring');
    props.forEach((key,i)=>{u[key].value=old.flags[i]});
    u.layers.value.fromArray(old.light);
    view.torch.intensity=old.torch;
    view.camera.zoom=old.zoom;
    view.camera.updateProjectionMatrix();
    w.place(old.point);
    view.drops.reset();
    snapshot=null;
    finish(reason);
  }
  function present(){
    const endEpoch=performance.timeOrigin+performance.now();
    const all=distribution(intervals.flat());
    const q=modes.find(m=>m.key===display.mode);
    const gl=view.renderer.getContext();
    text('bench-info',q.name+'  ·  '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+'  ·  '+all.seconds.toFixed(1)+'초');
    text('avg-fps',fps(all.fps));
    text('slow-fps',fps(all.low));
    text('hitch-count',String(all.over50));
    const list=el('bench-areas');
    list.replaceChildren();
    for(const [j,a] of intervals.entries()){
      const d=distribution(a);
      const row=document.createElement('tr');
      for(const [i,s] of [names[j],fps(d.fps),fps(d.low),d.over50].entries()){
        const cell=document.createElement(i?'td':'th');cell.textContent=s;row.append(cell);
      }
      list.append(row);
    }
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const adapter=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
    text('bench-gpu',adapter.replace(/^ANGLE \([^,]+, /,'').split(/ \(0x| Direct3D|, D3D/)[0]);
    text('bench-foot',all.frames.toLocaleString('ko-KR')+'프레임  ·  가장 긴 간격 '+all.max.toFixed(1)+' ms');
    // The automated Windows check listens locally for the same intervals
    // as the dialog. No traces are sent over the network or stored in play.
    const report={startEpoch:beginEpoch,endEpoch,wall:endEpoch-beginEpoch,intervals,maxLag,far,highest,litFrames,end:[w.x,w.z]};
    end('');
    dialog.showModal();
    document.dispatchEvent(new CustomEvent('station-test-finished',{detail:report}));
  }
  function tick(now){
    if(!snapshot)return;
    if(document.hidden||size()!==snapshot.size){end('화면이 바뀌어 측정을 중단했습니다.');return}
    if(!base)base=now;
    if(now-base<1600){
      draw(soundStartTime+(now-base)*.001);
    }else if(!last){
      last=since=now;started=soundStartTime+(now-base)*.001;
      beginEpoch=performance.timeOrigin+performance.now();
    }else if(now>last){
      const d=now-last,dt=Math.min(.07,d*.001,64-elapsed);
      const part=partAt(elapsed+dt*.5);
      intervals[part].push(d);
      last=now;elapsed+=dt;
      const t=started+elapsed;
      view.torch.intensity=torchAt(elapsed)?48:0;
      view.drops.advance(t);
      maxLag=Math.max(maxLag,drive(w,elapsed,dt,stepsAt(t,null,true)));
      far=Math.max(far,-w.z);highest=Math.max(highest,w.floor);
      if(view.torch.intensity)litFrames++;
      draw(t);
      if(maxLag>.39){end('경로가 바뀌어 측정을 중단했습니다.');return}
      samples++;
      if(now-since>=500){
        text('bench-scene',names[part]);
        text('bench-speed',Math.round(samples*1000/(now-since))+' FPS');
        text('bench-time',Math.floor(elapsed)+' / 64초');
        el('bench-progress').style.transform='scaleX('+elapsed/64+')';
        since=now;samples=0;
      }
      if(elapsed>=64){present();return}
    }
    ticket=requestAnimationFrame(tick);
  }
  function start(){
    if(snapshot)return;
    if(dialog.open)dialog.close();
    const {x,eyeY:y,z,pitch,yaw}=w;
    snapshot={
      point:{p:[x,y,z],look:[x-Math.sin(yaw),y+Math.tan(pitch),z-Math.cos(yaw)]},
      flags:props.map(key=>u[key].value),torch:view.torch.intensity,
      light:u.layers.value.toArray(),zoom:view.camera.zoom,size:size()
    };
    soundStartTime=u.seconds.value;
    begin();
    w.place(STOPS[0]);view.drops.reset();
    view.camera.zoom=1;view.camera.updateProjectionMatrix();view.torch.intensity=0;
    u.layers.value.set(1,1,1);
    u.stage.value=0;u.clayView.value=false;
    u.reflections.value=u.wet.value=u.showLitter.value=true;
    document.body.classList.add('measuring');
    text('bench-scene','64초 코스 준비 중');text('bench-speed','');text('bench-time','');
    el('bench-progress').style.transform='scaleX(0)';
    panel.hidden=false;
    intervals=keyframes();
    far=highest=litFrames=maxLag=base=last=elapsed=samples=0;
    ticket=requestAnimationFrame(tick);
  }
  function stop(){end('측정을 중단했습니다.')}
  el('bench-button').onclick=start;
  el('bench-again').onclick=start;
  el('bench-exit').onclick=()=>dialog.close();
  el('bench-stop').onclick=stop;
  return {start,stop,get running(){return !!snapshot},get results(){return dialog.open}};
}
