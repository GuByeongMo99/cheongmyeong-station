import {blank,CM_SAVE,loadSave,spawns,stageName,prompt,sequence,notes} from './mission.mjs';
import {switchboard} from './switchboard.mjs';
import {transmitter,panorama,script} from './transmission.mjs';
import {voyage} from './voyage.mjs';
import {album} from './album.mjs';
import {field} from './field.mjs';
import {shoulderCamera} from '../survivor/camera.mjs';

const $=id=>document.getElementById(id);
const body=document.body;
const step=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const forms=['journal','album','ledger','switchroom','scope','coda','afloat','chart','portrait'];
const actions=['Space','Enter','NumpadEnter'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
export function director(env){
  const {walker:w,view,display,sound,reviewMode,touch,release,wake,menu,enter,light,lightOn,lower,mark,magnify,audio,restore}=env;
  const camera=view.camera,u=view.uniforms;
  let scenic=false,mode='',form='',data=blank(),saved=null,writable=!reviewMode,readFrom='';
  let entryYaw=0,entryPitch=0,coverTime=0,gridAt=-1,liftAt=-1,age=-1,pullback,zoom=1;
  let shown=-1,lag=0,persistAt=0,canMove=true,zoomAt=1;
  const state=()=>data,play=(id,v)=>sound.effect?.(id,v);
  if(writable)try{saved=loadSave(localStorage.getItem(CM_SAVE))}catch{writable=false}
  function save(){
    if(mode!=='story'||scenic)return;
    const doc=JSON.stringify(data);saved=loadSave(doc);
    persistAt=data.seconds;
    if(!writable||!saved)return;
    try{localStorage.setItem(CM_SAVE,doc)}catch{writable=false}
  }
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  const pictures=album({canvas:view.renderer.domElement,state,reviewMode,play,
    open:()=>change('story','album'),close:()=>change('story','journal')});
  const hud=field({w,camera,state,play,touch,save,sound,display,lightOn,pictures,canSee:view.canSee});
  const board=switchboard({state,save,play,powered(){
    advance(5);gridAt=data.seconds+.48;
  }});
  const radio=transmitter({walker:w,camera,magnify,state,play,save,touch,wake,end:ending});
  const river=voyage({...env,scenic:()=>scenic,state,save,play,change,cycle,title,disembark,pictures});
  const lens=shoulderCamera(camera,view.survivor,view.finish.focus.value,reviewMode);
  function visit(){
    if(lightOn())light(false);
    magnify(1,false);lens.inspect();question(false);
    change('title','portrait');
    $('outfit-play').textContent=saved?'이어서 하기':'이야기 시작';
    $('outfit-next').textContent='전신';
    wake();
  }
  function changeLens(){
    if(camera.zoom!==1)magnify(1,false);
    lens.set(!lens.third);
    // The view buttons announce the change. Keep the tutorial and dialogue clear.
    showLens();wake();
  }
  function showLens(){
    const label=lens.third?'3인칭':'1인칭';
    for(const id of ['field-view','free-view']){
      const button=$(id),value=button.querySelector('span');
      if(value.textContent!==label)value.textContent=label;
      button.setAttribute('aria-label',label+' · 시점 전환');
    }
  }
  function outfitFrame(){
    const wide=lens.range<1.57;lens.frame(wide);
    $('outfit-next').textContent=wide?'얼굴':'전신';wake();
  }
  $('portrait').onwheel=e=>{
    if(form!=='portrait')return;
    e.preventDefault();
    const d=lens.dolly(clampWheel(e.deltaY)*.00186);
    $('outfit-next').textContent=d<1.57?'전신':'얼굴';wake();
  };
  const clampWheel=n=>Math.max(-180,Math.min(180,n));
  const stage=$('outfit-stage');
  let pointer=null;
  stage.onpointerdown=e=>{
    if(e.button!==0)return;
    pointer=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(!pointer)return;
    lens.orbit(e.clientX-pointer[0],e.clientY-pointer[1]);pointer=[e.clientX,e.clientY];wake(120);
  };
  stage.onlostpointercapture=()=>{pointer=null};
  showLens();
  function embark(){
    if(data.stage!==7)return;
    if(lightOn())light(false);
    lower(false);age=gridAt=liftAt=-1;
    river.board(data.leg>=0&&(data.leg<5||!data.home)?data.leg:0);
  }
  function disembark(){
    if(scenic){title();return}
    data.aboard=data.ashore=false;
    if(data.leg>=5&&data.home)data.leg=-1;
    travel(true,data);hud.say(data.home?'출항 전의 청명역　·　기록을 찾아 자유롭게 걸을 수 있습니다.':'다음 항해는 마지막으로 지난 등표에서 시작합니다.',4.8);
  }
  $('book-pier').onclick=()=>{
    if(data.home){
      if(lightOn())light(false);
      lower(false);age=gridAt=liftAt=-1;
      river.board(5,true,true);
    }
  };
  function lift(v){u.gateTravel.value=v;w.shutter(v)}
  function sync(){
    const stage=mode==='free'?-1:data.stage;
    u.storyStep.value=stage;u.tunedNumber.value=data.frequency;
    u.gridPower.value=Number(stage>=5);
    lift(Number(stage<0||stage>=6));
    u.answerAge.value=stage===7?60:-1;
    gridAt=liftAt=age=-1;
  }
  function change(target,next=''){
    if(document.pointerLockElement)document.exitPointerLock();
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    release(false);menu();
    if(form==='scope')radio.finish();
    if(next!=='afloat'&&next!=='chart')river.stop();
    mode=target;form=next;
    body.classList.toggle('at-sea',form==='afloat');
    body.dataset.mode=mode;
    if(mode==='title')play('skip');
    body.classList.remove('clear');
    body.classList.toggle('modal',!!form||mode==='title');
    canMove=mode!=='title'&&!form;
    if(!canMove)w.brake();
    for(const id of forms)$(id).hidden=form!==id;
    $('cover').hidden=mode!=='title'||form==='portrait';
    $('overlay').hidden=mode!=='story'||!!form;
    $('backpack').hidden=$('free-view').hidden=mode!=='free'||reviewMode;
    if(form==='journal'){hud.journal();save()}
    // The helm has no scrolling pane. Writing scrollTop forces layout
    // while the new controls are still being populated.
    if(form&&form!=='afloat')$(form).scrollTop=0;
    if(form==='switchroom')board.open();
    if(!reviewMode||mode!=='free')wake(330);
  }
  function question(flag){
    $('overwrite').hidden=!flag;
    $('cover').querySelector('.options').hidden=flag;
  }
  function title(){
    save();scenic=false;data=blank();
    if(!reviewMode){lens.set(false);showLens()}
    const card=$('play');
    card.querySelector('strong').textContent=saved?'이어서 하기':'이야기 시작';
    card.querySelector('small').textContent=saved?(saved.ashore?'강나루 선착장':saved.aboard?'해솔호　'+saved.leg+' / 5':saved.home?'귀항 완료':'0'+(saved.stage+1)+'　'+stageName[saved.stage]):'';
    $('restart').hidden=!saved;
    if(!writable)$('store-notice').textContent='창을 닫으면 진행 기록이 사라집니다';
    question(false);change('title');
    sync();lower(false);magnify(1,false);
    if(lightOn())light(false);
    w.place({p:[-1.61,1.53,-1.53],look:[-7.12,1.785,-11.94]});mark(0);sound.last=undefined;
    entryYaw=w.yaw;entryPitch=w.pitch;coverTime=0;
    w.yaw=entryYaw;w.pitch=entryPitch;w.brake();
  }
  function travel(story,from=null){
    if(story&&!from)pictures.reset();
    if(!story)save();
    change(story?'story':'free');
    data=from?structuredClone(from):blank();
    persistAt=data.seconds;
    sync();hud.reset();lower(false);magnify(1,false);
    if(lightOn())light(false);
    w.place(spawns[data.stage]);lens.reset();showLens();mark(story?-1:0);
    view.drops.reset();sound.last=undefined;
    if(!reviewMode&&!['#tunnel','#free','#story','#survivor'].includes(location.hash))enter();
    if(story){
      save();
      if(data.aboard){river.board(data.leg,data.home&&data.leg===5,data.ashore);return}
      if(data.stage>=2&&data.stage<=4)light(true);
      if(from){
        hud.say(data.stage===7?'해솔호는 교신소 왼쪽 난간 아래에 있다.　·　B 배 타기':'마지막 저장 지점　·　'+stageName[data.stage],2.62);
      }
    }else{
      $('tip').hidden=false;
      if(!touch)$('tip').textContent='WASD 이동　·　F4 시점　·　F 손전등　·　N 터널　·　F8 측정';
    }
    if(!reviewMode)wake();
  }
  function cruise(){
    // This shortcut never touches the story, its prints or a pending
    // checkpoint, even across a reload or if the player visits the pier.
    scenic=true;
    travel(true,{...blank(),stage:7,leg:0,aboard:true,angles:Array(12).fill(0),frequency:1015});
  }
  function init(hash){
    if(reviewMode||hash==='#free'||hash==='#tunnel')travel(false);
    else if(hash==='#survivor'){title();visit()}
    else if(hash==='#river')cruise();
    else if(hash==='#story')travel(true,saved);
    else title();
  }
  function advance(stage){
    data.stage=stage;u.storyStep.value=stage;save();wake();
  }
  function cycle(){
    const z=camera.zoom===1?1.5:camera.zoom===1.5?4:1;
    magnify(z,false);wake();
  }
  function book(from){
    readFrom=from;
    if(from==='field'&&data.stage===1)advance(2);
    change('story','ledger');play('page');
  }
  function close(){
    if(form==='scope'){magnify(zoomAt,false);w.brake()}
    if(form==='coda'){
      if(age<2)return;
      age=-1;play('skip');
      $('coda').classList.remove('ending');
      magnify(1,false);w.brake();
      hud.say('교신소 왼쪽 난간으로 가자.　·　B 해솔호 타기',4.1);
    }
    if(form==='ledger'){
      play('page');
      if(readFrom==='journal'){change('story','journal');return}
      if(data.stage===2)hud.say('터널로 가야 한다. 어두울 땐 손전등을 켜자.',5.4);
    }
    if(form==='switchroom'&&data.stage===5){
      play('power');hud.say('전기가 들어왔다. 이제 1번 출구로.',4.7);
    }
    change('story');
  }
  const lockedHints={
    desk:'장부 틈에 메모가 있다. 먼저 벤치에 있는 수신기를 찾자.',
    gate:'철문이 잠겼다. 터널의 B-17 배전함에서 전원을 복구해야 한다.',
    fuse:'맨 오른쪽이 비었다. 4107호에서 예비 퓨즈를 찾아야 한다.',
    train:'보관함에 구호소 표시가 있다. 먼저 근무 일지를 확인하자.'
  };
  function interact(){
    if(form)return;
    if(mode!=='story')return;
    const use=prompt(data.stage,w);
    if(!use){hud.say(notes[data.stage],5.2);wake();return}
    const {key}=use;
    if(key==='desk'&&data.stage>=1){book('field');return}
    if(key==='boat'&&data.stage===7){embark();return}
    if(key==='radio'&&data.stage===7){ending();return}
    if(key!==sequence[data.stage]){
      hud.say(key==='fuse'&&data.stage>=5?'두 회로 모두 정상이다.':lockedHints[key],4.84);wake();return;
    }
    if(key==='bench'){
      advance(1);play('take');
      view.survivor.take(u.seconds.value);
      hud.say('여울이 거다. 뒷면에 쪽지가 있다. “구호소 장부를 봐.”',6.13);
    }else if(key==='train'){
      advance(3);play('fuse');hud.say('예비 퓨즈를 챙겼다. 돌아가는 길 오른쪽 벽이 B-17이다.',5.22);
    }else if(key==='fuse'){
      if(data.stage===3){
        advance(4);play('insert');hud.say('규격이 맞는다. 아래 회전판도 손봐야겠다.',3.4);
      }else{change('story','switchroom');play('cabinet')}
    }else if(key==='gate'){
      advance(6);liftAt=data.seconds;play('lift');
      hud.say('바람이 들어온다. 강 냄새가 난다.',3.46);
    }else if(key==='radio'){
      zoomAt=camera.zoom;
      change('story','scope');radio.open();
    }
  }
  function ending(){
    if(data.stage!==7)advance(7);
    if(lightOn())light(false);
    age=0;shown=-1;u.answerAge.value=0;
    change('story','coda');
    $('credit').hidden=true;$('subtitle').textContent='';
    $('coda').classList.remove('ending');
    const n=Array.from({length:4},(_,i)=>(data.found>>i)&1).reduce((a,b)=>a+b,0);
    $('coda-note').textContent='청명역　 ·　교신 완료　 ·　관찰 기록 '+n+' / 4';
    $('walk-on').hidden=true;$('put-out').hidden=true;
    zoom=camera.zoom;pullback=panorama(w);
    play('answer');
  }
  function advanceFrame(dt){
    lag=dt;
    if(mode==='title'){
      coverTime+=dt;
      if(!reduced){w.yaw=entryYaw+.032*Math.sin(coverTime*.103);w.pitch=entryPitch+.007*Math.sin(coverTime*.174)}
      return;
    }
    if(mode!=='story')return;
    if(form==='chart'||form==='album'||form==='journal'||form==='ledger'||form==='switchroom'&&data.stage===4)return;
    data.seconds+=dt;
    if(data.seconds-persistAt>25)save();
    if(form==='afloat'){river.advance(dt);return}
    if(gridAt>=0){
      const delta=data.seconds-gridAt;
      if(form==='switchroom'&&delta>=0)close();
      u.gridPower.value=Math.min(1,Math.max(0,delta/4.1));
      if(delta>=4.1)gridAt=-1;
    }
    if(liftAt>=0){
      const t=(data.seconds-liftAt-.17)/2.93;
      lift(step(t));if(t>=1)liftAt=-1;
    }
    if(form==='scope')radio.advance(dt);
    if(age>=0){
      age+=dt;
      if(form==='coda'){
        if(age>=13.46&&age-dt<13.46)pictures.request(4);
        if(age<12.65)magnify(pullback(age,zoom),false);
        const i=script.findIndex(([start,end])=>age>=start&&age<end);
        if(i!==shown){shown=i;$('subtitle').textContent=script[i]?.[2]||''}
        $('put-out').hidden=age<18.4;
        $('credit').hidden=age<21.7;$('walk-on').hidden=age<2;
        $('coda').classList.toggle('ending',age>=21.6);
        if(age>=28.3)close();
      }
      if(age>55)age=-1;
    }
    u.answerAge.value=age<0?(data.stage===7?60:-1):age;
  }
  function draw(t){
    u.tunedNumber.value=data.frequency;
    if(river.helm)river.paint(t);
    lens.update(w,t,{mode,form,lit:view.torch.intensity>.001,river,stage:u.storyStep.value});
    if(body.dataset.camera!==lens.actual)body.dataset.camera=lens.actual;
    if(mode==='story'&&!form)hud.draw(lag);
    lag=0;
    sound.scenario?.(mode==='story'?data.stage:-1,w,t,form==='scope'?radio.reception:0,u.gridPower.value);
  }
  function key(e){
    const c=e.code;
    if(form==='portrait'){
      if(['KeyM','F2','F3'].includes(c))return false;
      if(c==='Tab')return null;
      if(c==='KeyQ'||c==='ArrowLeft')lens.orbit(-16,0);
      else if(c==='KeyE'||c==='ArrowRight')lens.orbit(16,0);
      else if(c==='ArrowUp')lens.dolly(-.091);
      else if(c==='ArrowDown')lens.dolly(.091);
      else if(!e.repeat){
        if(c==='Escape')title();
        else if(c==='KeyZ')outfitFrame();
        else if(actions.includes(c)&&document.activeElement?.closest('#portrait'))document.activeElement.click();
        else if(actions.includes(c)||c==='KeyW')travel(true,saved);
      }
      wake(100);return true;
    }
    if((!form&&mode!=='title'||form==='afloat'&&river.passenger&&!river.menu)&&
       (c==='F4'||c==='KeyV'&&mode==='story')){
      if(!e.repeat)changeLens();
      return true;
    }
    if(river.helm)return river.key(c,e.repeat);
    if(reviewMode&&mode==='free')return false;
    if(mode==='title'){
      if(c==='Tab')return null;
      if(e.repeat)return true;
      if(!$('overwrite').hidden){
        if(c==='Escape')question(false);
        if(actions.includes(c)&&document.activeElement?.closest('#overwrite'))document.activeElement.click();
        return true;
      }
      if(c==='F8'&&!touch){travel(false);return false}
      if(c==='F2'||c==='F3'||c==='KeyM')return false;
      if(actions.includes(c)&&document.activeElement?.closest('.options')){document.activeElement.click();return true}
      if(actions.includes(c)||c==='KeyW')travel(true,saved);
      else if(['KeyI','KeyO','KeyN','KeyX','KeyY','KeyK','KeyU'].includes(c)||/^Digit[1-9]$/.test(c)){travel(false);return false}
      return true;
    }
    if(mode==='free'){
      if(c==='Tab'&&!e.repeat&&!$('manual-copy').matches(':focus')){restore();title();return true}
      return false;
    }
    if(c==='F2'||c==='F3'||c==='KeyM'){
      if(form==='journal')queueMicrotask(hud.journal);
      return false;
    }
    if(c==='KeyB'&&data.stage===7&&(!form||form==='coda'||form==='journal')){
      if(!e.repeat)embark();return true;
    }
    if(form){
      if(form==='album'){if(!e.repeat)pictures.keydown(c);return true}
      if(form==='journal'&&!e.repeat){
        if(c==='KeyV'){pictures.first();return true}
        if(/^Digit[1-6]$/.test(c)){pictures.keydown(c);return true}
      }
      if(form==='coda'){
        if(!e.repeat&&(actions.includes(c)||c==='Escape'))close();
        return true;
      }
      if(c==='Escape'||c==='Tab'){if(!e.repeat)close();return true}
      if(form==='ledger'&&actions.includes(c)&&!e.repeat)close();
      else if(form==='journal'&&actions.includes(c)&&!e.repeat)close();
      else if(form==='switchroom')board.key(c,e.repeat);
      else if(form==='scope')radio.key(c,e.repeat);
      return true;
    }
    if(c==='Tab'||c==='Slash'||c==='KeyJ'){
      if(!e.repeat)change('story','journal');return true;
    }
    if(actions.includes(c)){
      if(!e.repeat)interact();return true;
    }
    if(c==='KeyZ'){if(!e.repeat)cycle();return true}
    if(c==='F8'){if(!e.repeat)hud.say('처음 화면에서 자유 탐색을 선택한 뒤 F8로 측정하세요.');return true}
    if(c==='Escape'&&!document.pointerLockElement&&!body.classList.contains('clear')){
      if(!e.repeat)change('story','journal');return true;
    }
    // Lighting studies, jumps and benchmark routes belong to free mode.
    if(/^Digit|^Bracket|^Key[BGINOKXUYTLVR]$/.test(c))return true;
    return false;
  }
  $('play').onclick=()=>travel(true,saved);
  $('wander').onclick=()=>travel(false);
  $('find-survivor').onclick=visit;
  $('outfit-play').onclick=()=>travel(true,saved);
  $('outfit-close').onclick=title;
  $('outfit-frame').onclick=outfitFrame;
  $('field-view').onclick=$('free-view').onclick=changeLens;
  $('cruise').onclick=cruise;
  $('restart').onclick=()=>question(true);$('never').onclick=()=>question(false);
  $('again').onclick=()=>travel(true);
  $('objective').onclick=()=>change('story','journal');
  $('field-torch').onclick=()=>{light(!lightOn());wake()};
  $('field-zoom').onclick=cycle;
  $('interact').onclick=interact;
  $('field-guide').onclick=hud.toggle;
  $('field-audio').onclick=()=>{audio(!sound.enabled);hud.journal()};
  $('field-quality').onclick=()=>{display.next();hud.journal()};
  $('book-sail').onclick=$('put-out').onclick=embark;
  $('review-log').onclick=()=>book('journal');
  $('to-checkpoint').onclick=()=>travel(true,data);
  $('backpack').onclick=()=>{restore();title()};
  $('menu-return').onclick=title;
  for(const id of ['ledger-close','resume-story','journal-close','fuse-close','scope-close','walk-on'])$(id).onclick=close;
  return {init,key,draw,afterDraw(){hud.checkSight();pictures.flush()},interact,advanceFrame,turn:(x,y)=>river.helm?river.drag(x,y):radio.drag(x,y),
    get free(){return mode==='free'&&!form},get playing(){return mode==='story'},
    lens,
    get moving(){return canMove},get aiming(){return form==='scope'||form==='afloat'},
    get active(){return form==='portrait'&&!reduced||mode==='story'&&(form==='scope'||form==='afloat'||form==='coda'&&age<21.8||gridAt>=0||liftAt>=0)},
    get preview(){return mode==='title'},get frozen(){return form==='chart'||form==='album'||form==='ledger'||form==='journal'||form==='switchroom'&&data.stage===4},
    ...(reviewMode?{river,embark,snapshot:()=>({mode,form,...structuredClone(data)}),seed:d=>{const s=loadSave(JSON.stringify(d));if(s)travel(true,s)},title,travel}:{}),
  };
}
