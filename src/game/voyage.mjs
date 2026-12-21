import {channel,launch,turnDelta,chartBounds,underway} from './channel.mjs';
import {modes} from '../engine/display.mjs';
import {PierWalker} from './pier.mjs';
import {nameplate,alongside,pierWorld} from '../scene/pier-plan.mjs';
const $=id=>document.getElementById(id);
const hide=(id,flag)=>{const node=$(id);if(node.hidden!==flag)node.hidden=flag};
const write=(id,t)=>{const node=$(id);if(node.textContent!==t)node.textContent=t};
const label=(id,t)=>{
  const el=$(id).firstChild;
  if(el.nodeValue!==t+' ')el.nodeValue=t+' ';
};
const {abs,sin,cos,max,min,atan2,PI}=Math;
const clamp=x=>min(1,max(x,0));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const steering=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyQ','KeyV','PageUp','PageDown'];
const ending=[
  [1.13,3.53,'여기야! 불빛 보이지?'],
  [4.04,7.42,'나, 그날 막차를 놓친 게 그렇게 다행일 수가 없더라.'],
  [7.97,10.17,'내일 첫 배는 몇 시야?'],
  [10.87,14.86,'열 시 십오 분. 이번엔 같이 타자.']
];
// Paint a pilot chart from collision data when opened. The player icon and
// the wet edges cannot drift away from the authored world by construction.
function drawChart(chart,boat){
  const canvas=$('waterways'),g=canvas.getContext('2d'),{lo,high,bottom,top}=chartBounds;
  const pad=31,W=canvas.width,H=canvas.height;
  const x=d=>pad+(W-pad*2)*(d-lo)/(high-lo),y=s=>pad+(H-pad*2)*(s-bottom)/(top-bottom);
  g.fillStyle='#102828';g.fillRect(0,0,W,H);
  for(let d=lo;d<=high;d++)for(let s=bottom;s<=top;s++){
    const m=chart.margin(d,s);
    if(m>8)continue;
    g.fillStyle=m<1?'#758572':m<3.34?'#40574b':m<5?'#294748':'#183636';
    g.fillRect(x(d-.51),y(s-.51),5.17,3.5);
  }
  g.strokeStyle='#cfeeda1a';g.lineWidth=1.3;g.beginPath();
  for(let d=40;d<high;d+=20){g.moveTo(x(d),pad);g.lineTo(x(d),H-pad)}
  for(let s=-40;s<top;s+=20){g.moveTo(pad,y(s));g.lineTo(W-pad,y(s))}
  g.stroke();
  g.lineWidth=17;g.strokeStyle='#a9a98835';g.beginPath();
  for(let d=40;d<=284;d+=2){
    const u=clamp((d-100)/50);
    const s=-17-.14*(d-49)+.40482*u*(d-100-25*u);
    if(d>92&&d<111)g.moveTo(x(d),y(s));else g.lineTo(x(d),y(s));
  }
  g.stroke();
  g.beginPath();g.setLineDash([8,9]);g.strokeStyle='#c1d6ba9e';g.lineWidth=2.4;
  g.moveTo(x(underway[0]),y(underway[1]));
  for(const {goal:[d,s]} of channel)g.lineTo(x(d),y(s));g.stroke();g.setLineDash([]);
  if(!boat.arrived){
    g.strokeStyle='#97e4c7';g.lineWidth=2.3;g.beginPath();g.moveTo(x(boat.d),y(boat.s));
    for(const [d,s] of chart.path(boat.d,boat.s,channel[boat.leg].goal))g.lineTo(x(d),y(s));
    g.stroke();
  }
  const textFont=canvas.clientWidth<552?'bold 31px Malgun Gothic':'bold 23px Malgun Gothic';
  g.font=textFont;g.textBaseline='middle';
  for(const [i,{name,goal:[d,s]}] of channel.entries()){
    const u=x(d),v=y(s),dy=i===1||i===4?42:-43;
    const ink=i>boat.leg?'#c2c6b9':i===boat.leg?'#9aefd5':'#ffd397';
    g.fillStyle=ink;g.beginPath();g.arc(u,v,17,0,PI*2);g.fill();
    g.fillStyle='#102328';g.textAlign='center';g.font='bold 21px Malgun Gothic';g.fillText(i+1,u,v+.4);
    g.fillStyle=ink;g.textAlign=i===4?'right':'center';g.font=textFont;
    g.lineJoin='round';g.strokeStyle='#12211fd9';g.lineWidth=6;
    g.strokeText(name,u+2,v+dy);g.fillText(name,u+2,v+dy);
  }
  g.fillStyle='#d9d7be';g.textAlign='left';g.fillText('청명역',x(40),y(underway[1]+17));
  g.save();g.translate(x(boat.d),y(boat.s));g.rotate(boat.yaw);
  g.lineWidth=5;g.strokeStyle='#0d231d';g.fillStyle='#fff8ca';
  g.beginPath();g.moveTo(23,0);g.lineTo(-16,13);g.lineTo(-9,0);g.lineTo(-16,-13);g.closePath();
  g.stroke();g.fill();g.restore();
}
export function voyage(env){
  const {view,state,scenic,save,play,wake,touch,audio,sound,display,change,cycle,axis,magnify,disembark,title,pictures}=env;
  const u=view.uniforms,ship=view.valley.boat,held=new Set();
  let deck=null,map=null,age=0,linesUntil=0,lastCall=-8,ringAt=-6;
  let lastGround=-9,finished=-1,quiet=false,menu=false,startPitch=0,startYaw=0;
  const seat=pierWorld(...nameplate);
  let foot=null,reading=false,entered=0,pulseAt=-1,flush=-1;
  let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let chase=touch,first=true,manual=false;
  const look={yaw:0,pitch:0,chase};
  const has=(...ids)=>Number(ids.some(id=>held.has(id)));
  const moving=()=>abs(deck.speed)>.11;
  const clear=()=>held.clear();
  addEventListener('keyup',e=>held.delete(e.code));
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  function say(text,length=4.3){
    write('callsign',text);linesUntil=age+length;
    hide('callsign',!text);hide('sail-tips',true);
  }
  function panel(){
    write('tide-volume','소리 '+(sound.enabled?'켬':'끔'));
    write('tide-quality','화면 품질　'+modes.find(m=>m.key===display.mode).name);
    write('steady-deck','배 흔들림 '+(motion?'켬':'끔'));
    write('chart-name',deck.arrived?'강나루 선착장':'다음 지점　'+channel[deck.leg].name);
    write('tide-report',deck.arrived?(finished>=0?'무사히 도착했다.':'기적을 두 번 울려 여울에게 알려 주자.'):
      '초록 불빛 가까이로 가세요.　'+deck.leg+' / '+channel.length+' 지점 통과');
    hide('last-buoy',deck.arrived);
    const current=!!foot;
    hide('shore-leave',scenic());hide('cruise-again',!scenic());
    $('chart').classList.toggle('berthed',current);
    write('return-deck',current?'계속 걷기':'운항 계속');
    hide('pier-chart',current||!deck.arrived||finished<0);
    if(current)write('tide-report',touch?'왼쪽 원으로 걷고 화면을 밀어 둘러보세요. 02번 벤치의 작은 수신기를 찾아보세요.':
      'WASD로 걷고 화면을 끌어 둘러보세요. 02번 벤치 앞에서 Space로 승선권을 살펴볼 수 있어요.');
    else drawChart(map,deck);
    if(scenic())write('tide-report',current?'강나루 선착장　·　화면을 끌어 반대편 청명역을 찾아보세요.':
      '노을 항해 중입니다. 이야기 진행 기록은 그대로 남습니다.');
  }
  function chart(open){
    clear();menu=open;
    change('story',open?'chart':'afloat');
    if(open){save();panel();play('page')}
  }
  function center(){
    if(foot){foot.aim(nameplate);magnify(1,false);wake();return}
    look.yaw=look.pitch=0;manual=false;
    magnify(1,false);wake();
  }
  function show(){
    const land=!!foot;
    write('which-bank',land?'강나루':'해솔호 07');
    hide('whistle',land);hide('knots',land);hide('aft-camera',land);
    hide('walk-pier',land||!deck.arrived||finished<0);
    hide('touch-pair',true);hide('shoal',true);
    $('open-chart').classList.toggle('foot',land);
    label('center-sail',land?'벤치':'정면');
    label('aft-camera',look.chase?'조종석':'외부 시점');
    label('auto-sail',deck.automatic?'직접 운전':'자동 운항');
    $('auto-sail').setAttribute('aria-pressed',String(deck.automatic));
    hide('auto-sail',deck.arrived);
    const ring=$('whistle');
    ring.classList.toggle('confirm',deck.arrived&&finished<0);
    label('whistle',deck.arrived&&finished<0?'기적 '+(age-ringAt<3.5?1:0)+' / 2':'기적');
  }
  function board(leg=0,afterArrival=false,ashore=false){
    foot=null;reading=false;hide('keepsake',true);flush=-1;u.flightAge.value=-1;
    play('skip');map=ship.route();deck=launch(map,leg);
    age=0;finished=-1;lastCall=ringAt=lastGround=-9;
    menu=false;quiet=false;first=true;clear();center();look.chase=chase;
    const data=state();data.leg=leg;data.aboard=true;data.ashore=false;
    u.passHeld.value=state().ticket;
    u.dusk.value=1;u.homeSignal.value=-1;u.answerAge.value=60;
    $('cross-fade').style.opacity='1';hide('roll-call',true);hide('pilothouse',false);
    change('story','afloat');
    if(deck.arrived&&afterArrival){
      finished=u.homeSignal.value=18;
      windowSeat();
    }else if(deck.arrived)say(channel.at(-1).text,5.4);
    else if(leg>0)say('이어서 항해　·　초록 등표를 따라가자.',3.85);
    else say('여울　/　“불을 켰어. 초록빛을 따라와.”',3.41);
    if(ashore&&afterArrival){lowerGangway();return}
    if(scenic()&&!deck.arrived){
      if(leg===0){look.chase=true;first=false;deck.pilot(true)}
      say(leg===0?'노을 항해　·　자동 운항 중　·　화면을 끌어 둘러보세요':'초록 등표로 향하세요.',4.1);
    }
    show();if(!afterArrival)play('unmoor');save();wake();
  }
  function stop(){
    if(!deck)return;
    clear();deck=null;foot=null;reading=false;hide('keepsake',true);ship.berth();play('skip');magnify(1,false);sound.motor?.(null);
  }
  function toggle(){
    if(!deck||deck.arrived||menu)return;
    clear();manual=false;
    const active=deck.pilot(!deck.automatic);
    say(active?'자동 운항　·　직접 조종하면 해제됩니다':'직접 운전　·　초록빛을 따라가세요',2.62);
    first=false;play('notch');show();wake();
  }
  function changeCamera(){
    if(!deck)return;
    chase=!look.chase;look.chase=chase;center();show();play('notch');
  }
  function call(){
    if(!deck||age-lastCall<.24||menu)return;
    play('horn');lastCall=age;
    if(flush<0&&!deck.arrived&&Math.hypot(deck.d-111,deck.s-51)<65){
      flush=age;play('flush');
    }
    if(!deck.arrived||finished>=0)return;
    if(age-ringAt>=3.5){
      ringAt=age;say('한 번 더.',2.43);show();return;
    }
    finished=0;quiet=false;
    state().home=true;save();clear();play('home');
    u.homeSignal.value=0;startPitch=look.pitch;startYaw=look.yaw;
    magnify(1,false);document.body.classList.remove('clear');
    hide('pilothouse',true);say('',0);wake();
  }
  function windowSeat(){
    quiet=true;hide('roll-call',true);hide('pilothouse',false);
    look.yaw=turnDelta(atan2(83.-deck.s,283.-deck.d)-deck.yaw);
    look.pitch=look.chase?.369:.221;
    show();say(scenic()?'강나루에 도착했습니다. 선착장에 내려 둘러보세요.':touch?
      '강나루 선착장　·　왼쪽 위에서 항해 일지를 여세요.':'강나루 선착장　·　Tab을 누르면 돌아갈 수 있어요.',3.42);
  }
  function lowerGangway(){
    if(!deck||!deck.arrived||finished<0)return;
    if(menu)chart(false);
    document.body.classList.remove('clear');
    clear();magnify(1,false);quiet=true;manual=false;
    hide('roll-call',true);hide('pilothouse',false);
    readTicket(false,false);foot=new PierWalker();
    entered=age;pulseAt=-1;
    state().ashore=true;
    deck.d=alongside[0];deck.s=alongside[2];deck.yaw=alongside[3];
    deck.speed=deck.helm=deck.rpm=deck.turn=deck.surge=deck.throttle=0;
    u.homeSignal.value=finished=19;
    show();save();play('page');wake();
    $('cross-fade').style.opacity='1';
    say(scenic()?'강나루 선착장　·　난간에서 청명역을 찾아보자.':state().ticket?'강나루　·　난간에서 청명역이 보인다.':'여울　/　“두 번째 벤치에 두고 왔어.”',3.57);
  }
  function readTicket(on,respond=true){
    reading=on;clear();
    hide('keepsake',!on);hide('pilothouse',on);
    if(on){
      hide('callsign',true);
      write('pocket-label',scenic()||state().ticket?'계속 걷기':'수첩에 넣기');
      hide('pocket-leave',scenic());
      if(!scenic()){state().ticket=true;u.passHeld.value=true;save()}
      play('paper');
      document.body.classList.remove('clear');
    }else if(respond){play('page');if(!scenic())say('첫 배는 열 시 십오 분.　·　두 장의 표를 수첩에 넣었다.',3.4)}
    wake();
  }
  function discover(){
    const what=foot?.item();
    if(what==='tickets')readTicket(true);
    if(what==='counter'){
      play('bell');say('초인종 옆 메모　/　“첫 배 승선권은 두 번째 벤치에.”',3.62);
    }
  }
  function onFoot(dt){
    if(reading)return;
    const [go,side]=axis(),dx=has('KeyV','KeyE')-has('KeyQ'),dy=has('PageDown')-has('PageUp');
    if(dx||dy)drag(dx*dt*427,dy*dt*319);
    foot.update(Math.min(.07,dt),go+has('KeyW','ArrowUp')-has('KeyS','ArrowDown'),
      side+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),has('ShiftLeft','ShiftRight'),has('KeyC'),motion?1:0,
      ()=>play(foot.v>2.44?'timber':'concrete'));
    const x=nameplate[0]-foot.u,v=nameplate[2]-foot.v,dist=Math.hypot(x,v);
    const brief=foot.item();
    const explore=state().ticket||scenic();
    write('light-name',explore?'강나루 산책':'02번 벤치 찾기');
    hide('rudder',explore);
    if(!explore){
      const desired=Math.atan2(foot.x-seat[0],foot.z-seat[2]);
      $('rudder').style.transform='rotate('+turnDelta(foot.yaw-desired).toFixed(3)+'rad)';
      if(dist<6&&age>pulseAt){play('pager');pulseAt=age+3.176}
    }
    write('passage',scenic()?'노을 항해':state().ticket?'승선권 2매':(brief==='tickets'?'도착':dist.toFixed(1)+' m'));
    label('lens-sail',view.camera.zoom===1?'확대':view.camera.zoom+'×');
    hide('touch-pair',!brief);
    if(brief)write('action-pier',brief==='counter'?'초인종 누르기':state().ticket?'승선권 다시 보기':'승선권 살펴보기');
    hide('callsign',age>=linesUntil||brief==='tickets');
    const advice=age>=linesUntil&&age<entered+11.3&&!brief;
    hide('sail-tips',!advice);
    if(advice)write('sail-tips',touch?'왼쪽 원으로 이동　·　화면을 밀어 둘러보기':'WASD 이동　·　화면 끌어 둘러보기　·　R 벤치 방향');
  }
  function film(dt){
    finished+=dt;u.homeSignal.value=finished;
    if(finished>=3.62&&finished-dt<3.62)pictures.request(5);
    if(quiet)return;
    const e=smooth(finished/2.41),rise=smooth((finished-3.21)/10.94);
    const face=atan2(82.74-deck.s,282.39-deck.d);
    look.yaw=startYaw+turnDelta(face-deck.yaw-startYaw)*e-(motion?.319*rise:0);
    look.pitch=startPitch+( (look.chase?.399:.338)-startPitch)*e+(motion?.218*rise:0);
    const text=ending.find(([a,b])=>finished>=a&&finished<b)?.[2];
    if(text)say(text,.09);
    if(finished>=15.72){
      hide('roll-call',false);
      const found=state().found;
      const n=found.toString(2).replaceAll('0','').length;
      write('both-banks',n===4?'네 조각의 기억과 멈췄던 시계가 다시 움직인다.':
        '여울에게 닿았다.　·　관찰 기록 '+n+' / 4');
    }
  }
  function tellPlayer(){
    const arrive=deck.arrived,target=channel[min(deck.leg,channel.length-1)];
    const turn=turnDelta(atan2(target.goal[1]-deck.s,target.goal[0]-deck.d)-deck.yaw);
    write('light-name',arrive?(finished>=0?'강나루 도착':'여울에게 두 번 알리기'):
      (deck.leg+1)+' / 5　'+target.name);
    $('rudder').style.transform='rotate('+turn.toFixed(3)+'rad)';
    hide('rudder',arrive);
    write('passage',arrive?'선착장':Math.ceil(deck.distance)+' m');
    write('knots',(deck.speed*3.6).toFixed(0)+' km/h');
    const caution=!arrive&&!!deck.limit;
    hide('shoal',!caution);
    if(caution)write('shoal',deck.limit+'　·　방향을 바꾸거나 자동 운항을 켜세요');
    const talking=age<linesUntil;
    hide('callsign',!talking);
    let advice='';
    if(!talking&&!arrive&&!deck.automatic){
      if(first&&!moving())advice=touch?'왼쪽 원으로 운전하거나 자동 운항을 누르세요':'W 가속　·　A D 방향　·　S 감속　·　Space 자동 운항';
      else if(age<13)advice=touch?'화면을 밀어 강 양쪽을 살펴보세요':'화면을 끌어 둘러보기　·　C 시점 변경　·　Tab 항로';
      else if(!moving()&&!caution)advice=touch?'왼쪽 원으로 전진':'W 전진　·　Space 자동 운항';
    }
    if(!talking&&deck.automatic&&age<16)advice='자동 운항 중　·　화면을 끌어 둘러보기';
    if(!talking&&arrive&&finished<0)advice=touch?'기적 버튼을 두 번 누르세요':'E를 두 번 눌러 기적 울리기';
    hide('sail-tips',!advice);if(advice)write('sail-tips',advice);
    if(arrive&&finished<0)show();
    label('lens-sail',view.camera.zoom===1?'확대':view.camera.zoom+'×');
  }
  function advance(dt){
    if(!deck||menu)return;
    age+=dt;
    if(flush>=0)u.flightAge.value=age-flush;
    const opacity=1.-smooth((age-(foot?entered:0))/(motion?1.18:.2));
    if(opacity>0||$('cross-fade').style.opacity!=='0')$('cross-fade').style.opacity=String(opacity);
    if(foot){onFoot(dt);return}
    if(finished>=0)film(dt);
    if(finished<0||quiet){
      const [go,side]=axis();
      const thrust=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')+go;
      const helm=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+side;
      const dx=has('KeyV')-has('KeyQ'),dy=has('PageDown')-has('PageUp');
      if(dx||dy)drag(dx*dt*322,dy*dt*255);
      const before=deck.leg,auto=deck.automatic;
      deck.step(dt,thrust,helm);
      if(thrust)first=false;
      if(deck.impact>.184&&age-lastGround>1.33){play('bump');lastGround=age}
      if(deck.leg!==before){
        state().leg=deck.leg;save();play('buoy');
        if(scenic())say(channel[before].name+'　·　'+deck.leg+' / 5',2.18);
        else say(channel[before].text,deck.arrived?5.86:4.37);
        if(deck.arrived){
          manual=false;magnify(1,false);
          if(scenic()){finished=u.homeSignal.value=19;windowSeat()}
        }
      }
      if(auto!==deck.automatic||deck.leg!==before)show();
      if(deck.arrived&&!manual&&finished<0){
        const face=atan2(82.74-deck.s,282.39-deck.d);
        const k=1-Math.exp(-dt*1.731);
        look.yaw+=turnDelta(face-deck.yaw-look.yaw)*k;
        look.pitch+=((look.chase?.351:.239)-look.pitch)*k;
      }
    }
    tellPlayer();
  }
  function drag(x,y){
    if(menu||reading||finished>=0&&!quiet)return;
    if(foot){foot.turn(x*.00309/view.camera.zoom,y*.00309/view.camera.zoom);wake();return}
    manual=true;
    const s=.00309/view.camera.zoom;
    look.yaw=turnDelta(look.yaw+x*s);
    look.pitch=max(look.chase?-.85:-1.17,min(1.39,look.pitch-y*s));wake();
  }
  function paint(t){
    if(deck){
      ship.frame(deck,view.camera,look,t,motion?1:0);
      if(foot)foot.apply(view.camera,motion?1:0);
      sound.motor?.(!menu&&finished<0?deck:null);
    }
  }
  function key(c,repeat){
    if(c==='KeyM'||c==='F2'||c==='F3'){if(menu)queueMicrotask(panel);return false}
    if(reading){
      if(!repeat&&['Enter','Space','Escape','Tab'].includes(c))readTicket(false);
      return true;
    }
    if(c==='Tab'||c==='Escape'){if(!repeat)chart(!menu);return true}
    if(menu){
      if(c==='Enter'&&!repeat)chart(false);
      return true;
    }
    if(foot){
      if(['ShiftLeft','ShiftRight','KeyC'].includes(c)||steering.includes(c)){held.add(c);wake();return true}
      if(c==='KeyH'||c==='KeyP')return false;
      if(repeat)return true;
      if(c==='Space'||c==='Enter')discover();
      if(c==='KeyR')center();
      if(c==='KeyZ')cycle();
      return true;
    }
    if(finished>=0&&!quiet){
      if(!repeat&&(c==='Enter'||c==='Space')&&finished>15.72)lowerGangway();
      return true;
    }
    if(steering.includes(c)){held.add(c);wake();return true}
    if(repeat)return true;
    if(c==='KeyH')return false;
    if(c==='Space'){if(deck.arrived&&quiet)lowerGangway();else if(deck.arrived)call();else toggle()}
    if(c==='KeyE'||c==='Enter')call();
    if(c==='KeyC')changeCamera();
    if(c==='KeyB'&&quiet)lowerGangway();
    if(c==='KeyZ')cycle();
    if(c==='KeyR')center();
    return true;
  }
  $('first-boat').onclick=$('walk-pier').onclick=$('pier-chart').onclick=lowerGangway;
  $('touch-pair').onclick=discover;
  $('pocket').onclick=()=>readTicket(false);
  $('pocket-leave').onclick=disembark;
  $('open-chart').onclick=()=>chart(true);
  $('return-deck').onclick=$('close-chart').onclick=()=>chart(false);
  $('lens-sail').onclick=cycle;$('center-sail').onclick=center;
  $('auto-sail').onclick=toggle;$('whistle').onclick=call;$('aft-camera').onclick=changeCamera;
  $('last-buoy').onclick=()=>board(deck.leg);
  $('land').onclick=$('shore-leave').onclick=disembark;
  $('rerun').onclick=$('cruise-again').onclick=()=>board(0);
  $('see-river').onclick=windowSeat;
  $('harbour-menu').onclick=title;
  $('steady-deck').onclick=()=>{motion=!motion;panel()};
  $('tide-volume').onclick=()=>{audio(!sound.enabled);panel()};
  $('tide-quality').onclick=()=>{display.next();panel()};
  return {board,stop,key,paint,advance,drag,get helm(){return deck},get passenger(){return foot},
    get ship(){return ship.ship},get chase(){return look.chase},get menu(){return menu}};
}
