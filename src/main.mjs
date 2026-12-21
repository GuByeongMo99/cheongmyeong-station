import {playerTest} from './engine/playtest.mjs';
import {makeDisplay} from './engine/display.mjs';
import {director} from './game/controller.mjs';
import {SURFACE_VIEWS} from './scene/quay-plan.mjs';
import {Walker,STOPS as PLATFORM,clamp} from './engine/navigation.mjs';
import {Sound,listener,footfall,offlineAudio} from './engine/audio.mjs';
import {prepareReed} from './game/score.mjs';
import {study} from './engine/study.mjs';
import {viewpoint} from './engine/viewpoint.mjs';
const STOPS=[...PLATFORM,...SURFACE_VIEWS];
const $=id=>document.getElementById(id);
const canvas=$('scene'),body=document.body,keys=new Set();
async function start(){
  const view=await study(canvas,prepareReed);
  const reviewMode=location.hash==='#review';
  const walker=new Walker(view.meta.blocks);
  const u=view.uniforms,sound=new Sound();
  let time=0,idle=0,chosenAudio=false,relay,manualReview=false;
  let low=false,torch=false,active=0,last=performance.now(),deadline=0,request=0;
  let look=null,pad=null,forward=0,side=0;
  const display=makeDisplay(view,reviewMode,wake,draw,feedback);
  const trial=playerTest(view,walker,display,draw,stepsAt,()=>{
    if(document.pointerLockElement)document.exitPointerLock();
    release(false);menu();enter();sound.last=undefined;
  },reason=>{
    display.reset();sound.last=undefined;
    release(false);draw();wake();
    if(reason)feedback(reason);
  });
  const touch=matchMedia('(pointer:coarse)').matches;
  body.classList.toggle('touch',touch);
  $('tip').textContent=touch?'왼쪽 원으로 이동   ·   화면을 밀어 둘러보기':'클릭해서 시작　 ·　W A S D 이동　 ·　N 터널　 ·　F3 FPS　 ·　F8 측정';
  if(touch)$('guide').querySelector('p').textContent='왼쪽 원으로 걷고 화면을 밀어 둘러보세요. 아래 버튼으로 자세를 바꿀 수 있습니다.';
  if(touch)$('layer-help').textContent='오른쪽의 ‘이것만’을 누르면 한 가지 빛만 남습니다.';
  const has=(...codes)=>codes.some(c=>keys.has(c));
  function mark(i){
    active=i;
    $('place').textContent=STOPS[i]?.name||'자유 이동';
    [...$('places').children].forEach((b,j)=>b.setAttribute('aria-current',i===j));
  }
  async function audio(v){
    chosenAudio=true;
    $('sound').setAttribute('aria-pressed',v);
    try{
      await sound.enable(v);
      if(sound.enabled)sound.update(listener(view.camera,walker.rig,u.wet.value,time));
    }catch{
      $('sound').setAttribute('aria-pressed',false);
      sound.enabled=false;feedback('소리를 켜려면 소리 버튼을 다시 누르세요.');
    }
  }
  function enter(){if(!chosenAudio&&!reviewMode)audio(true)}
  function onIdle(){
    idle=0;
    if(!request&&!document.hidden&&!trial.running)request=requestAnimationFrame(frame);
  }
  function scheduleIdle(){
    if(idle){clearTimeout(idle);idle=0}
    if(trial.running||reviewMode||document.hidden||relay?.frozen)return;
    if(!relay?.free){idle=setTimeout(onIdle,relay?.preview?45:59);return}
    if(u.stage.value||u.clayView.value||(walker.z< -26&&walker.z> -47))return;
    if(!u.wet.value&&!u.showLitter.value&&!view.survivor.enabled)return;
    idle=setTimeout(onIdle,66);
  }
  function draw(t=time,queueIdle=true){
    time=t;
    view.drops.advance(t);
    walker.apply(view.camera);
    relay?.draw(t);
    view.draw();relay?.afterDraw();
    if(!$('guide').hidden)readView();
    sound.update(listener(view.camera,walker.rig,u.wet.value,t));
    if(queueIdle)scheduleIdle();
  }
  function stepsAt(t,record,live=false){
    return (x,y,z,hit)=>{
      const contact=footfall(x,y,z,hit,u.wet.value&&!u.clayView.value,t);
      if(contact.water>.055)view.drops.foot(x,z,contact.water*hit.power*1.48,hit.age);
      if(record)record.push(contact);
      if(live)sound.step(contact);
    };
  }
  function frame(now){
    request=0;
    if(document.hidden||trial.running)return;
    const elapsed=clamp((now-last)/1000,0,.256);
    const dt=Math.min(elapsed,.07);
    last=now;
    relay?.advanceFrame(elapsed);
    const f=Number(has('KeyW','ArrowUp'))-has('KeyS','ArrowDown')+forward;
    const s=Number(has('KeyD','ArrowRight'))-has('KeyA','ArrowLeft')+side;
    if(has('KeyQ','KeyE','PageUp','PageDown'))walker.turn((has('KeyE')-has('KeyQ'))*dt*1.65/view.camera.zoom,
      (has('PageDown')-has('PageUp'))*dt*1.048/view.camera.zoom);
    const next=reviewMode?time:time+elapsed;
    view.drops.advance(next);
    if(relay.moving)walker.control(dt,f,s,has('ShiftLeft','ShiftRight'),low||has('KeyC'),1,stepsAt(next,null,true));
    if(active>=0&&(walker.speed>.001||has('KeyQ','KeyE','KeyC')))mark(-1);
    draw(next,false);
    display.frame(now);
    const portrait=!reviewMode&&relay.moving&&view.survivor.active;
    if(!request&&(display.showing||now<deadline||relay.active||portrait||f||s||has('KeyQ','KeyE','PageUp','PageDown')||walker.rig.effort>.003))request=requestAnimationFrame(frame);
    else scheduleIdle();
  }
  function wake(ms=1000){
    if(trial.running||manualReview)return;
    const now=performance.now();
    deadline=Math.max(deadline,now+ms);
    if(!request&&!document.hidden){last=now;request=requestAnimationFrame(frame)}
  }
  function hideTip(){$('tip').hidden=true}
  function panel(id,button,open){
    $(id).hidden=!open;
    if(id==='places')$('jump').classList.toggle('open',open);
    // In a short viewport the train was at the bottom of a long list.
    // Show the actual set of neighbouring stops on a short phone screen.
    if(open){
      const list=$(id);
      const start=id==='places'?(walker.z< -48?11:walker.x< -15.54||-walker.z>39?15:0):0;
      list.scrollTop=start?list.children[start].offsetTop-list.firstElementChild.offsetTop:0;
    }
    $(button).setAttribute('aria-expanded',open);
  }
  function menu(id){
    hideTip();
    $('feedback').hidden=true;
    panel('guide','help',id==='guide'&&$('guide').hidden);
    $('manual-copy').hidden=true;
    $('copy-state').textContent='';
    if(!$('guide').hidden)readView();
    panel('places','location',id==='places'&&$('places').hidden);
    panel('video','graphics',id==='video'&&$('video').hidden);
    panel('lights','compare',id==='lights'&&$('lights').hidden);
  }
  // Read the displayed camera, including head movement on the stairs.
  function readView(){
    const current=viewpoint(view,$('place').textContent,innerWidth,innerHeight,mask,touch);
    const label=current.facing+' · '+current.pos;
    if($('bearing').textContent!==label)$('bearing').textContent=label;
    return current.text;
  }
  async function copyView(){
    const text=readView();
    const message='위치와 시선을 복사했습니다.';
    $('manual-copy').hidden=true;
    try{
      await navigator.clipboard.writeText(text);
      if($('guide').hidden)feedback(message);
      else $('copy-state').textContent=message;
    }catch{
      if(document.pointerLockElement){
        feedback('Esc를 누른 뒤 조작법에서 복사하세요.');
        return;
      }
      body.classList.remove('clear');
      if($('guide').hidden)menu('guide');
      const field=$('manual-copy');
      field.value=text;field.hidden=false;
      $('copy-state').textContent='선택된 내용을 복사하세요.';
      field.focus();field.select();
    }
  }
  $('copy-view').onclick=copyView;
  const layerNames=['햇빛','하늘빛','튕긴 빛'];
  const presets=[4,2,1,7]; // sun, sky, reflected light and the combined view
  let mask=7,feedbackTimer;
  const switches=layerNames.map((name,i)=>{
    const row=document.createElement('div'),bit=4>>i;
    const toggle=document.createElement('button'),solo=document.createElement('button');
    toggle.innerHTML='<i></i>'+name;
    toggle.setAttribute('role','switch');
    toggle.onclick=()=>setLayers(mask^bit);
    solo.textContent='이것만';
    solo.setAttribute('aria-label',name+'만 보기');
    solo.onclick=()=>setLayers(bit);
    row.append(toggle,solo);$('switches').append(row);
    return {bit,toggle,solo};
  });
  function feedback(text){
    if(reviewMode||body.classList.contains('clear'))return;
    clearTimeout(feedbackTimer);
    $('feedback').textContent=text;
    $('feedback').hidden=false;
    feedbackTimer=setTimeout(()=>{$('feedback').hidden=true},1600);
  }
  const options=[
    ['reflections','반사','R'],['wet','물기','V'],['showLitter','잔돌과 식물','J'],['clayView','회색 모형','B']
  ];
  const stageNames=['완성','기본색','요철'];
  const stages=stageNames.map((name,i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>stage(i);
    $('finishes').append(b);return b;
  });
  const switchesFX=options.map(([key,label,letter])=>{
    const b=document.createElement('button');
    b.innerHTML='<i></i>'+label+'<kbd>'+letter+'</kbd>';
    b.setAttribute('role','switch');b.setAttribute('aria-label',label);
    b.setAttribute('aria-keyshortcuts',letter.toLowerCase());
    b.onclick=()=>toggle(key);
    $('effects').append(b);
    return {key,label,letter,b};
  });
  const lenses=[...$('lens').querySelectorAll('button')];
  function magnify(zoom,announce=true){
    if(view.camera.zoom!==zoom){
      view.camera.zoom=zoom;
      view.camera.updateProjectionMatrix();
    }
    for(const b of lenses)b.setAttribute('aria-pressed',Number(b.dataset.zoom)===zoom);
    if(announce){
      menu();draw();feedback(zoom===1?'기본 시야':zoom+'배 확대');
    }
  }
  for(const b of lenses)b.onclick=()=>magnify(Number(b.dataset.zoom));
  function reflectUI(){
    for(const [i,b] of stages.entries())b.setAttribute('aria-pressed',i===u.stage.value&&!u.clayView.value);
    for(const {key,b} of switchesFX)b.setAttribute('aria-checked',u[key].value);
    $('compare').classList.toggle('partial',mask!==7||u.stage.value>0||u.clayView.value||!u.wet.value||!u.reflections.value||!u.showLitter.value);
  }
  function showChanges(message){
    hideTip();reflectUI();
    if($('lights').hidden)feedback(message);
    draw();
  }
  function stage(i){
    u.clayView.value=false;u.stage.value=i;
    showChanges(i===0?'완성 화면':stageNames[i]+'만 보기');
  }
  function toggle(key){
    const item=switchesFX.find(f=>f.key===key);
    if(!item)return;
    if(key!=='clayView'&&u.clayView.value)u.clayView.value=false;
    u.stage.value=0;
    u[key].value=!u[key].value;
    if(key==='wet'||key==='clayView')view.drops.reset();
    showChanges(item.label+(u[key].value?' 켬':' 끔'));
  }
  function restore(){
    magnify(1,false);
    u.clayView.value=false;u.stage.value=0;
    u.reflections.value=u.showLitter.value=u.wet.value=true;
    if(torch)light(false);
    setLayers(7,false);
    showChanges('완성 화면');
  }
  function setLayers(next,announce=true){
    const previous=mask;
    mask=next;
    const on=switches.map(({bit,toggle,solo})=>{
      toggle.setAttribute('aria-checked',!!(mask&bit));
      solo.setAttribute('aria-pressed',mask===bit);
      return Number(!!(mask&bit));
    });
    $('bounce').setAttribute('aria-pressed',!!on[2]);
    $('bounce-state').textContent=on[2]?'켬':'끔';
    const names=layerNames.filter((_,i)=>on[i]);
    const state=mask===7?'세 가지 빛 모두 켬':mask===6?'튕긴 빛 끔':!mask?'자연광 끔':
      names.length===1?names[0]+'만 켬':names.join(' + ');
    if(announce)u.stage.value=0;
    reflectUI();
    $('compare').title='장면 비교 · '+state;
    view.uniforms.layers.value.fromArray(on);
    if(announce){
      hideTip();
      if($('lights').hidden)feedback(mask===7&&previous===6?'튕긴 빛 켬':state);
      else $('feedback').hidden=true;
      draw(); // Redraw the current pose without stepping the walker or changing exposure.
    }
  }
  $('bounce').onclick=()=>{menu();setLayers(mask^1)};
  $('graphics').onclick=()=>menu('video');
  $('compare').onclick=()=>menu('lights');
  $('all').onclick=restore;
  $('sound').onclick=()=>{menu();audio(!sound.enabled)};
  setLayers(7,false);
  function light(on){
    torch=on;view.torch.intensity=on?48:0;
    view.torch.shadow.autoUpdate=on;
    if(on)u.stage.value=0;
    reflectUI();
    $('torch').setAttribute('aria-pressed',on);
    draw();wake(160);
  }
  function lower(v){
    low=v;$('duck').textContent=v?'일어서기':'낮추기';
  }
  function release(settle=true){
    keys.clear();side=forward=0;pad=look=null;
    $('pad').firstElementChild.style.transform='';
    if(settle)wake();
    else{
      // Bookmarks replace both the camera and the gait. No residual motion
      // needs integrating after the single, newly placed frame.
      clearTimeout(idle);cancelAnimationFrame(request);request=deadline=0;
    }
  }
  function jump(i){
    const stop=STOPS[i];
    if(!stop)return;
    release(false);menu();lower(!!stop.low);magnify(1,false);
    view.drops.reset();sound.last=undefined;
    if(reviewMode)time=0;
    last=performance.now();
    walker.place(stop);relay.lens.reset();mark(i);draw();
    if(display.showing)wake();
  }
  const shortcuts=new Map();
  STOPS.forEach((stop,i)=>{
    const {name,key=String(i+1)}=stop;
    const code=key==='['?'BracketLeft':key===']'?'BracketRight':/^[A-Z]$/.test(key)?'Key'+key:'Digit'+key;
    shortcuts.set(code,i);
    const b=document.createElement('button');
    b.setAttribute('aria-keyshortcuts',key);
    b.innerHTML='<span>'+name+'</span><kbd>'+key+'</kbd>';
    b.onclick=()=>jump(i);$('places').append(b);
  });
  $('location').onclick=()=>menu('places');$('help').onclick=()=>menu('guide');
  $('torch').onclick=()=>{menu();light(!torch)};
  $('duck').onclick=()=>{lower(!low);mark(-1);wake()};
  addEventListener('keydown',e=>{
    const c=e.code;
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(trial.results&&c!=='F8')return;
    if(trial.running){
      if(c==='Escape'||c==='F8'){if(!e.repeat)trial.stop()}
      if(!['Tab','Enter','Space'].includes(c))e.preventDefault();return;
    }
    const catchKey=relay.key(e);
    if(catchKey!==false){if(catchKey)e.preventDefault();return}
    if(c==='F8'&&!reviewMode&&!touch){e.preventDefault();if(!e.repeat)trial.start();return}
    if(trial.results)return;
    if(c==='Escape'){menu();body.classList.remove('clear');release();return}
    if(c==='Slash'&&!document.pointerLockElement){if(!e.repeat)menu('guide');return}
    if(e.repeat)return;
    if(c==='F3'){e.preventDefault();display.toggle();return}
    if(c==='F2'){e.preventDefault();display.next();return}
    if(shortcuts.has(c)){e.preventDefault();jump(shortcuts.get(c));return}
    if(c==='KeyZ'){
      const i=lenses.findIndex(b=>Number(b.dataset.zoom)===view.camera.zoom);
      magnify(Number(lenses[(i+1)%lenses.length].dataset.zoom));return;
    }
    if(c==='KeyP'){copyView();return}
    if(c==='KeyH'){menu();body.classList.toggle('clear');return}
    if(c==='KeyG'){setLayers(mask^1);return}
    if(c==='KeyL'){setLayers(presets[(presets.indexOf(mask)+1)%presets.length]);return}
    if(c==='Digit0'){restore();return}
    if(c==='KeyM'){audio(!sound.enabled);feedback(sound.enabled?'소리 켬':'소리 끔');return}
    if(c==='KeyT'){stage((u.stage.value+1)%stages.length);return}
    const control=switchesFX.find(f=>c==='Key'+f.letter);
    if(control){toggle(control.key);return}
    if(c==='KeyF'){light(!torch);return}
    if(!/^(Key[WASDCQE]|Arrow(Up|Down|Left|Right)|Page(Up|Down)|Shift(Left|Right))$/.test(c))return;
    e.preventDefault();if(c==='KeyC'&&low)lower(false);
    keys.add(c);menu();enter();wake();
  });
  addEventListener('keyup',e=>{if(keys.delete(e.code))wake()});
  addEventListener('blur',()=>{if(trial.running)trial.stop();release();sound.visibility(true).catch(()=>{})});
  addEventListener('focus',()=>{sound.visibility(document.hidden).catch(()=>{});last=performance.now();scheduleIdle()});
  document.addEventListener('visibilitychange',()=>{
    sound.visibility(document.hidden).catch(()=>{});
    if(document.hidden){if(trial.running)trial.stop();release(false)}
    else{last=performance.now();draw();if(display.showing)wake()}
  });
  function turn(x,y){
    if(relay.aiming){relay.turn(x,y);return}
    if(!relay.moving)return;
    const step=.00215/view.camera.zoom;
    walker.turn(x*step,y*step);
    if(active>=0&&(x||y))mark(-1);
    wake(80);
  }
  canvas.onpointerdown=e=>{
    if(trial.running||!relay.moving&&!relay.aiming)return;
    menu();
    if(e.button===1&&relay.moving){e.preventDefault();relay.key({code:'F4'});return}
    if(e.button!==0)return;
    if(document.pointerLockElement){if(relay.playing)relay.interact();return}
    enter();look={id:e.pointerId,x:e.clientX,y:e.clientY};
    // Establish drag fallback before the browser starts locking the pointer.
    canvas.setPointerCapture(e.pointerId);
    if(!relay.aiming&&e.pointerType==='mouse'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
    }
  };
  document.addEventListener('pointerlockchange',()=>{
    body.classList.toggle('locked',!!document.pointerLockElement);
    release();
  });
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement)turn(e.movementX,e.movementY)});
  canvas.onpointermove=e=>{
    if(document.pointerLockElement||look?.id!==e.pointerId)return;
    turn(e.clientX-look.x,e.clientY-look.y);
    look.x=e.clientX;look.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{look=null};
  const stick=$('pad');
  stick.onpointerdown=e=>{
    menu();enter();pad=e.pointerId;stick.setPointerCapture(pad);stick.onpointermove(e);
  };
  stick.onpointermove=e=>{
    if(e.pointerId!==pad)return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-53,y=e.clientY-r.top-53;
    const scale=Math.max(34,Math.hypot(x,y));
    side=x/scale;forward=-y/scale;
    stick.firstElementChild.style.transform='translate('+side*32+'px,'+(-forward*32)+'px)';
    wake();
  };
  stick.onlostpointercapture=()=>{side=forward=0;pad=null;stick.firstElementChild.style.transform='';wake()};
  function resize(){if(trial.running)trial.stop();display.resize();draw()}
  addEventListener('resize',resize);
  display.resize();
  relay=director({walker,view,display,sound,reviewMode,touch,release,wake,menu,enter,light,lightOn:()=>torch,
    axis:()=>[forward,side],lower,mark,magnify,audio,restore});
  relay.init(location.hash);
  if(location.hash==='#tunnel'){
    if(!touch)$('tip').textContent='클릭 후 W A S D 이동　 ·　F 손전등　 ·　1 승강장';
    const i=shortcuts.get('KeyN');
    walker.place(STOPS[i]);mark(i);draw();
  }else draw();
  $('loading').hidden=true;
  if(reviewMode){
    body.classList.add('clear');
    window.review={relay,manualFrames(value=true){
      manualReview=!!value;
      if(request){cancelAnimationFrame(request);request=0}
      if(!manualReview)wake();
    },jump,light,draw,walker,display,setQuality:display.setQuality,view,STOPS,setLayers,toggle,stage,restore,sound,offlineAudio,
      pose:()=>listener(view.camera,walker.rig,u.wet.value,time),stepsAt};
  }
  body.dataset.ready='yes';
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  const el=$('loading');el.classList.add('error');el.hidden=false;
  el.textContent='그래픽 장치 연결이 끊겼습니다. 창을 닫고 다시 실행해 주세요.';
  if(location.hostname==='cheongmyeong.invalid')window.chrome?.webview?.postMessage('context-loss');
  try{localStorage.removeItem('cm.video')}catch{}
});
start().catch(e=>{
  $('loading').classList.add('error');
  $('loading').textContent='화면을 열 수 없습니다. 그래픽 드라이버와 하드웨어 가속 설정을 확인해 주세요.';
  try{localStorage.removeItem('cm.video')}catch{}
  setTimeout(()=>{throw e},0);
});
