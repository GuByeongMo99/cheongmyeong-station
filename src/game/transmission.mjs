import {clamp} from '../engine/navigation.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {dialRange,CALL} from './mission.mjs';
const $=id=>document.getElementById(id);
const set=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg};
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function point(w){
  const [x,y,z]=QUAY.beacon;
  return [Math.atan2(w.x-x,w.z-z),Math.atan2(y-w.eyeY,Math.hypot(w.x-x,w.z-z))];
}
// A pointing loss measured at the real optical axis, and a second, much
// narrower component at the radio carrier. Neither test reads screen colour.
export function reception(azimuth,elevation,dial,radius){
  const error=Math.hypot(azimuth,elevation),df=Math.abs(dial-CALL);
  const bearing=error<radius;
  const locked=bearing&&df===0;
  const antenna=Math.exp(-Math.max(0,error-radius)/.0598);
  const tuning=.18+.81/(1+df*.197);
  return {bearing,locked,level:locked?1:clamp(.03+tuning*antenna,.03,.95)};
}
export function transmitter({walker:w,camera,magnify,state,save,play,end,touch,wake}){
  let sent=0,age=0,notice='',expires=0,assist=0,zoom=2.62,quality=0,entry,hold=new Set(),active=false;
  const dial=$('dial'),send=$('pulse').querySelector('span');
  const boxes=Array.from({length:14},()=>{const e=document.createElement('i');$('strength').append(e);return e});
  dial.min=dialRange[0];dial.max=dialRange[1];
  function sample(){
    const [yaw,pitch]=point(w);
    const dx=delta(w.yaw-yaw)*Math.cos(pitch),dy=pitch-w.pitch;
    const size=innerWidth<=530?.36*innerWidth:Math.min(.22*innerWidth,.27*innerHeight);
    const radius=Math.max(.0114, .399*size/innerHeight/camera.projectionMatrix.elements[5]);
    return {...reception(dx,dy,state().frequency,radius),dx,dy};
  }
  function brief(msg,seconds=3){notice=msg;expires=age+seconds}
  function paint(){
    const {dx,dy,bearing,locked,level}=sample(),f=state().frequency;
    quality=level;
    set($('hz'),(f/10).toFixed(1));
    set($('level'),Math.round(100*level)+'%');
    if(+dial.value!==f)dial.value=f;
    set(send,sent+' / 2');
    for(const [i,b] of boxes.entries())b.classList.toggle('lit',i<Math.round(boxes.length*level));
    $('sight').classList.toggle('locked-on',bearing);
    const dir=Math.abs(dx)>Math.abs(dy)?dx>0?'오른쪽 →':'← 왼쪽':dy>0?'위쪽 ↑':'아래쪽 ↓';
    set($('find-tower'),bearing?(locked?'신호 일치':'송신탑 포착'):'탑 끝의 불빛　'+dir);
    const standard=locked?(sent?'한 번 더 보내자.':'주파수가 맞았다. 두 번 송신하자.'):
      !bearing?(touch?'화면을 밀어 원 안에 탑의 불빛을 맞추세요.':'마우스 드래그나 방향키로 탑 끝을 조준하세요.'):
      (touch?'주파수 조절　·　멈춘 시각은 10시 15분':'A · D 또는 휠로 조절　/　멈춘 시각은 10시 15분');
    set($('listen'),expires>age?notice:standard);
    set($('radio-hint'),!bearing?'탑 맞추기':'힌트');
  }
  function open(){
    active=true;sent=age=expires=assist=0;entry=[w.yaw,w.pitch,camera.zoom];hold.clear();
    zoom=clamp(2.69*Math.tan(camera.fov*Math.PI/360)/.461,2.38,4.6);
    paint();play('tune');wake();
  }
  function finish(){
    active=false;hold.clear();quality=0;
  }
  function align(){
    if(!sample().bearing){
      const [yaw,pitch]=point(w);
      w.yaw=yaw;w.pitch=pitch;w.brake();age=Math.max(age,1.3);
      magnify(zoom,false);
    }else{
      assist++;brief('10시 15분　→　101.5 MHz'+(assist>=2?'　·　주파수 조정 완료':''),5);
      if(assist>=2){tune(CALL);brief('101.5 MHz　·　두 번 송신하세요.',3)}
    }
    paint();wake();
  }
  function pulse(){
    if(!active)return;
    const {bearing,locked}=sample();
    if(!locked){
      play('noise');
      brief(!bearing?'원 안에 송신탑 맨 위의 불빛을 맞추자.':state().frequency<CALL?'잡음이 심하다. 주파수를 조금 올려 보자.':'주파수를 조금 낮춰 보자.');
    }else{
      sent++;play('pulse');expires=0;
      if(sent===2){finish();end();return}
    }
    paint();wake();
  }
  function tune(f){
    const n=clamp(Math.round(f),...dialRange);
    if(!active||n===state().frequency)return;
    state().frequency=n;expires=0;
    save();paint();play(n===CALL&&sample().bearing?'lock':'notch');wake();
  }
  function drag(dx,dy){
    if(age<.8)return;
    w.turn(dx*.00126/zoom,dy*.00126/zoom);expires=0;
    paint();wake();
  }
  function advance(dt){
    age+=dt;
    if(age<.88+dt){
      const [yaw,pitch]=point(w);
      const t=ease(age/.839);
      w.yaw=entry[0]+delta(yaw+.053-entry[0])*t;
      w.pitch=entry[1]+(pitch-.035-entry[1])*t;
      magnify(entry[2]+(zoom-entry[2])*t,false);
    }
    if(age>=.84){
      const s=dt*(hold.has('ShiftLeft')?.063:.167);
      w.turn(s*(hold.has('ArrowRight')-hold.has('ArrowLeft')),
        s*((hold.has('ArrowDown')||hold.has('KeyS'))-(hold.has('ArrowUp')||hold.has('KeyW'))));
    }
    paint();
  }
  function key(c,repeat){
    if(c.startsWith('Arrow')||c==='KeyW'||c==='KeyS'||c==='ShiftLeft'){hold.add(c);expires=0}
    if(c==='KeyA'||c==='Minus')tune(state().frequency-1);
    if(c==='KeyD'||c==='Equal')tune(state().frequency+1);
    if(c==='Slash'&&!repeat)align();
    if((c==='Enter'||c==='Space')&&!repeat)pulse();
    wake();
  }
  addEventListener('keyup',e=>hold.delete(e.code));
  addEventListener('blur',()=>hold.clear());
  addEventListener('wheel',e=>{
    if(!active||!e.deltaY)return;
    e.preventDefault();tune(state().frequency-Math.sign(e.deltaY));
  },{passive:false});
  dial.oninput=()=>tune(+dial.value);
  $('minus').onclick=()=>tune(state().frequency-1);
  $('plus').onclick=()=>tune(state().frequency+1);
  $('pulse').onclick=pulse;$('radio-hint').onclick=align;
  return {open,finish,advance,drag,key,get reception(){return quality}};
}

export function panorama(w){
  const [yaw,pitch]=point(w);
  const fromYaw=w.yaw,fromPitch=w.pitch;
  return function(age,zoom){
    const settle=ease(age/1.67),pull=ease((age-2.74)/9.4);
    w.yaw=fromYaw+delta(yaw-fromYaw)*settle+.094*pull;
    w.pitch=fromPitch+(pitch-.037-fromPitch)*settle-.115*pull;
    return zoom+(Math.min(zoom,2.75)-zoom)*settle+(1-Math.min(zoom,2.75))*pull;
  };
}
export const script=[
  [.21,2.23,'여울아, 듣고 있어?'],
  [3.2,5.79,'…청명역? 한 번만 더 불러 줘.'],
  [6.41,8.77,'여울아. 나야.'],
  [9.38,12.6,'알아. 두 번씩 켜는 사람은 너밖에 없잖아.'],
  [13.05,16.84,'강 위를 봐. 다들 네 신호를 들었어.'],
  [17.39,21.3,'해 질 때 해솔호를 타고 와. 내가 등표를 켤게.']
];
