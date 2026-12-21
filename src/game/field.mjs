import {Vector3} from 'three';
import {waypoint,prompt,stageName,targets,notes,discoveries,sequence} from './mission.mjs';
import {modes} from '../engine/display.mjs';
const $=id=>document.getElementById(id);
const write=(el,t)=>{if(el.textContent!==t)el.textContent=t};
const show=(el,v)=>{if(el.hidden===!!v)el.hidden=!v};
const tally=bits=>discoveries.filter((_,i)=>bits&(1<<i)).length;
const clock=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join('′ ')+'″';
const context=['승강장 · 임시 구호소로 가는 길','끊어진 다리의 끝','강 위에 남은 배','두 번 반짝이는 먼 송신탑'];
export function field({w,camera,state,play,touch,save,sound,display,lightOn,pictures,canSee}){
  const p=new Vector3(),course=$('course'),arrow=$('bearing-arrow'),mark=$('route-pointer');
  const interact=$('interact'),label=interact.querySelector('span'),reticle=$('crosshair'),trainer=$('trainer'),caption=$('caption');
  const loupe=$('field-zoom').querySelector('span'),led=$('field-torch');
  const clippings=discoveries.map(()=>{
    const div=document.createElement('div');
    div.innerHTML='<b></b><span></span>';$('memories').append(div);return div;
  });
  let hold=-1,watch=0,until=-1,signs=true,intro=-1,seenZoom=1;
  let sight=null,hintPhoto='',nextAdvice=0,lastSight=-1;
  const aperture=[[.21,.48],[1.14,6.94],[2.1,14],[4,22]];
  function checkSight(){
    const query=sight;
    if(!query||query.sent)return;
    query.sent=true;
    canSee(discoveries[query.id].at,...aperture[query.id]).then(clear=>{
      if(sight===query)query.clear=clear;
    }).catch(()=>{if(sight===query)query.clear=true});
  }
  function journal(){
    const {stage,found,seconds,leg,home}=state();
    show($('book-sail'),stage===7);show($('book-pier'),home);
    show($('book-pass'),state().ticket);
    write($('book-sail'),leg>=0&&leg<5?'항해 이어하기':'해솔호 타기');
    write($('journal-title'),home?'여울과의 약속':targets[stage]);
    write($('journal-note'),home?(state().ticket?'두 장의 승선권을 챙겼다. 내일 첫 배는 오전 열 시 십오 분이다.':'해솔호가 강을 건넜다. 건너편 선착장에 남은 벤치를 살펴보자.'):notes[stage]);
    write($('count'),tally(found)+' / '+discoveries.length);
    pictures.strip();
    discoveries.forEach(({name,text},i)=>{
      const row=clippings[i],has=!!(found&1<<i);
      row.classList.toggle('pending',!has);
      write(row.firstChild,has?name:'기록 0'+(i+1));
      write(row.lastChild,has?text:context[i]);
    });
    show($('review-log'),stage>=2);
    write($('field-guide'),'길 안내 '+(signs?'켬':'끔'));
    write($('field-audio'),'소리 '+(sound.enabled?'켬':'끔'));
    write($('field-quality'),'화면 품질　'+modes.find(m=>m.key===display.mode).name);
    write($('time-played'),clock(seconds));
  }
  function say(msg,duration=4.8){
    write(caption,msg);
    until=state().seconds+duration;
  }
  function project(at){
    // Three's underground lens clips beyond 125 m. The bank camera
    // shares X and Y projection with it but has its own 4.5 km depth range.
    p.fromArray(at).applyMatrix4(camera.matrixWorldInverse);
    if(p.z>=-.015)return false;
    p.applyMatrix4(camera.projectionMatrix);
    return Math.abs(p.x)<.952&&Math.abs(p.y)<.908;
  }
  function inspect(dt){
    const data=state();
    let active=-1,hint=-1;
    const bank=w.x< -25.18,lens=camera.zoom>=3.98;
    if(bank||w.z>-45&&w.z< -6){
      for(let i=bank?1:0;i<(bank?4:1);i++){
        const d=discoveries[i];
        if(data.found&(1<<i))continue;
        const r=Math.hypot(w.x-d.at[0],w.z-d.at[2]);
        if(d.min>r||d.max<r||!bank&&(w.x< -3.48||Math.abs(w.z-d.at[2])<1.1))continue;
        if(!project(d.at))continue;
        const gap=Math.hypot(p.x*camera.aspect,p.y);
        if(!lens&&gap<(bank?.35:.55))hint=i;
        if(lens&&gap<=.236){active=i;break}
      }
    }
    if(hold!==active){
      hold=active;watch=0;
      sight=active<0?null:{id:active,x:w.x,z:w.z};
    }
    if(active>=0&&sight&&Math.hypot(w.x-sight.x,w.z-sight.z)>.19){
      sight={id:active,x:w.x,z:w.z};
      watch=0;
    }
    const visible=sight?.clear===true;
    reticle.classList.toggle('watch',visible);
    if(sight?.clear===false)hintPhoto='시야가 가려져 있다. 조금 옆으로 이동하자.';
    else if(lens)hintPhoto='';
    else if(hint>=0&&hint!==lastSight&&data.seconds>nextAdvice&&signs&&data.seconds>=until){
      hintPhoto=(touch?'오른쪽 위 돋보기로':'Z로')+' 4배 확대　·　가운데에 잠깐 맞추면 사진이 남는다';
      lastSight=hint;nextAdvice=data.seconds+5.2;
    }else if(hint<0||data.seconds>=nextAdvice)hintPhoto='';
    if(visible&&(watch+=dt)>=.54){
      data.found|=1<<active;
      save();pictures.request(active);play('memory');
      say(tally(data.found)===4?'네 조각의 기억을 모두 찾았다.　·　수첩에서 사진 보기':
        '기록 '+tally(data.found)+' / 4　·　'+discoveries[active].name+'　—　수첩에 사진을 남겼다.');
      watch=0;
    }
  }
  function draw(dt=0){
    const {stage,seconds,found,home,leg}=state();
    const use=prompt(stage,w);
    camera.updateMatrixWorld();inspect(dt);
    write($('chapter'),stage<7?('0'+(stage+1)+'　'+stageName[stage]):home?'귀항 완료':'08　해솔호');
    write($('task'),!home?targets[stage]:tally(found)===4?'모든 기억을 되찾았다':'관찰 기록　'+tally(found)+' / 4');
    const next=signs&&!home&&waypoint(stage,w.x,w.z);
    show(course,next);
    let marker=false;
    if(next){
      const [x,,z]=next.at,dx=x-w.x,dz=z-w.z,distance=Math.hypot(dx,dz);
      const dest=(stage===7?'boat':sequence[stage])===use?.key;
      const direction=180/Math.PI*(Math.atan2(dx,-dz)+w.yaw);
      arrow.style.transform='rotate('+direction.toFixed(1)+'deg)';
      write($('course-name'),next.point);
      write($('course-range'),dest?'도착':distance>9.94?Math.round(distance)+' m':distance.toFixed(1)+' m');
      if(!dest&&distance>.81&&project(next.at)&&camera.zoom<3.99){
        const x=.5+.5*p.x,y=.5-.5*p.y;
        if(y>.21||x>.29&&x<.72){
          marker=true;
          mark.style.left=(x*100).toFixed(2)+'%';
          mark.style.top=(y*100).toFixed(2)+'%';
        }
      }
    }
    show(mark,marker);
    show(interact,!!use);if(use)write(label,use.key==='boat'&&leg>=0&&leg<5?'항해 이어하기':use.label);
    show(reticle,camera.zoom>1||!!document.pointerLockElement);
    show(caption,seconds<until);
    const hint=hintPhoto||(seconds<intro&&stage===0? (touch?'왼쪽 원으로 이동　·　화면을 밀어 둘러보기':'WASD 이동　·　Shift 달리기　·　V 시점 전환　·　클릭 후 마우스로 둘러보기'):
      (seconds<intro&&stage>0)?(touch?'왼쪽 위 목표를 누르면 수첩이 열립니다':'Tab 수첩　·　F 손전등　·　Z 확대　·　H 안내 숨기기'):'');
    show(trainer,!!hint&&!use&&seconds>=until);
    if(hint)write(trainer,hint);
    if(seenZoom!==camera.zoom){seenZoom=camera.zoom;write(loupe,seenZoom+'×')}
    const on=String(lightOn());
    if(led.getAttribute('aria-pressed')!==on)led.setAttribute('aria-pressed',on);
  }
  function reset(){
    until=-1;intro=state().seconds+10.3;hold=-1;watch=0;sight=null;lastSight=-1;hintPhoto='';nextAdvice=-1;
  }
  return {draw,reset,say,journal,checkSight,toggle(){signs=!signs;journal()}};
}
