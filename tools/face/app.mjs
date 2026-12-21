import {stage,deg} from './stage.mjs'
import {natural,clamp,composition,smooth} from './acting.mjs'
const by=id=>document.getElementById(id)
const canvas=by('view')
const loading=by('loading')
const host=by('studio')
const msg=by('message')
const lights=['station','tunnel','dusk','neutral']
const neutralMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const query=new URL(location.href).searchParams
const isTest=query.has('test')
const start=performance.now()
let studio
const assetUrls=[]
async function binary(tag,mime,compressed=false){
 const data=by(tag),s=data.textContent
 const arr=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):decode(s)
 if(isTest===false)data.remove()
 let file=new Blob([arr],{type:mime})
 if(compressed){
  const stream=file.stream().pipeThrough(new DecompressionStream('gzip'))
  file=new Blob([await new Response(stream).arrayBuffer()],{type:mime})
 }
 const path=URL.createObjectURL(file);assetUrls.push(path);return path
}
function decode(s){
 const raw=atob(s),a=new Uint8Array(raw.length)
 for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
 return a
}
const original=()=>({light:'station',pose:'idle',eyes:false,moving:!neutralMotion,auto:false,solid:false,view:'start',yaw:-19,pitch:-1.8,height:1680})
const state=original(),now={...state,focus:0,calm:0,closed:0}
let currentTime=0,old=0,prevInput=0,dirty=true
let raf=0,toastTimer,aimX=0,aimY=0
const pointers=new Map()
function note(text){
 msg.textContent=text;msg.classList.add('shown')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>msg.classList.remove('shown'),1400)
}
function announce(){
 for(const b of document.querySelectorAll('button[data-set]'))b.setAttribute('aria-pressed',String(state[b.dataset.set]===b.value))
 for(const key of ['eyes','auto','solid'])by(key).setAttribute('aria-pressed',String(state[key]))
 by('moving').setAttribute('aria-label',state.moving?'동작 멈춤':'동작 재생')
 by('moving').title=(state.moving?'동작 멈춤':'동작 재생')+'  Space'
 by('moving').classList.toggle('paused',!state.moving)
 by('eyes').textContent=state.eyes?'눈 뜨기':'눈 감기'
 by('solidLabel').textContent=state.solid?'피부 보기':'형태 보기'
 by('auto').title=state.auto?'회전 멈춤  A':'자동 회전  A'
 by('full').title=document.fullscreenElement?'전체 화면 종료  F':'전체 화면  F'
 by('full').setAttribute('aria-label',by('full').title)
 host.classList.toggle('matte',state.solid)
}
function wake(){
 dirty=true
 if(!raf&&studio)raf=requestAnimationFrame(frame)
}
function sync(){announce();wake()}
function motion(){
 const a=natural(currentTime,now.yaw,now.focus,now.calm)
 a.blink=Math.max(now.closed,a.blink)
 const follow=smooth(0.,.1,prevInput)*smooth(2.7,2.25,prevInput)
 if(follow>0){
  a.dx+=(aimX-a.dx)*follow
  a.dy+=(aimY-a.dy)*follow
 }
 return a
}
function settings(){
 const aspect=innerWidth/innerHeight
 const h=now.height*clamp(1,1.48,.601/aspect)
 const cam=composition(now.yaw,h,now.pitch,aspect)
 if(aspect<.61)cam.at[1]+=(.61-aspect)*165*smooth(900,1600,h)
 return {...cam,...motion(),solid:state.solid,light:state.light}
}
function frame(t){
 raf=0
 if(document.hidden&&!isTest)return
 const dt=old?clamp(0,.05,(t-old)*.001):1/60;old=t
 if(state.moving)currentTime+=dt
 if(prevInput>0){prevInput+=dt;if(prevInput>2.8)prevInput=0}
 if(state.auto)state.yaw+=dt*14
 let changing=false
 const drive=(key,target,rate=10.5)=>{
  const diff=target-now[key]
  if(Math.abs(diff)<.00075){now[key]=target;return}
  changing=true;now[key]+=diff*(1-Math.exp(-dt*rate))
 }
 if(pointers.size){now.yaw=state.yaw;now.pitch=state.pitch;now.height=state.height}
 else{drive('yaw',state.yaw,9);drive('pitch',state.pitch);drive('height',state.height)}
 drive('focus',state.pose==='warning'?1:0,7.2)
 drive('calm',state.pose==='relief'?1:0,6.3)
 drive('closed',state.eyes?1:0,state.eyes?29.:16.)
 if(dirty||state.moving||state.auto||prevInput>0||changing){
  studio.draw(settings())
  dirty=false
 }
 if(state.moving||state.auto||changing||pointers.size||prevInput>0)raf=requestAnimationFrame(frame)
}
function size(){
 const w=innerWidth,h=innerHeight
 const dpr=Math.min(1.85,Math.max(1.35,devicePixelRatio),Math.sqrt(8294400/(w*h)))
 studio.size(Math.round(w*dpr),Math.round(h*dpr))
 wake()
}
function setView(view){
 state.auto=false
 state.view=view
 const wrapped=((now.yaw%360)+540)%360-180
 const side=wrapped<=-1?-1:1
 const [angle,height,tilt]=({
   start:[-19,1680,-1.8],front:[0,1515,0],three:[45*side,1610,-1],side:[90*side,1650,0],eyes:[0,570,.4]
 })[view]
 state.yaw=angle+360*Math.round((now.yaw-angle)/360)
 state.height=height;state.pitch=tilt
 sync()
}
function reset(){
 Object.assign(state,original());currentTime=0;prevInput=0
 now.yaw=((now.yaw%360)+540)%360-180
 sync()
}
function toggle(key){
 state[key]=!state[key]
 if(key==='auto'&&state.auto)state.view='manual'
 sync()
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}
 catch{note('이 창에서는 전체 화면을 사용할 수 없습니다.')}
}
function hide(){
 host.classList.toggle('hidden')
 if(host.classList.contains('hidden')){by('show').focus({preventScroll:true});note('H 키 또는 오른쪽 아래 버튼으로 메뉴 표시')}
}
function snapshot(){
 const out=document.createElement('canvas')
 out.width=canvas.width;out.height=canvas.height
 studio.draw(settings());out.getContext('2d').drawImage(canvas,0,0)
 out.toBlob(blob=>{
  if(!blob)return note('이미지를 저장할 수 없습니다.')
  const tag=document.createElement('a'),src=URL.createObjectURL(blob)
  tag.href=src;tag.download='청명역_인물01_'+state.light+'_'+Date.now()+'.png';tag.click()
  setTimeout(()=>URL.revokeObjectURL(src),2000)
  note('화면을 PNG로 저장했습니다')
 })
}
function setup(){
 for(const b of document.querySelectorAll('button[data-set]'))b.onclick=()=>{
  if(b.dataset.set==='view')setView(b.value)
  else{state[b.dataset.set]=b.value;sync()}
 }
 for(const key of ['moving','auto','solid','eyes'])by(key).onclick=()=>toggle(key)
 by('full').onclick=fullscreen;by('reset').onclick=reset
 by('save').onclick=snapshot;by('hide').onclick=by('show').onclick=hide
 document.addEventListener('fullscreenchange',announce)
 addEventListener('resize',size)
 document.addEventListener('visibilitychange',()=>{old=0;if(!document.hidden)wake()})
 function manual(){
  state.auto=false;state.view='manual'
  announce();wake()
 }
 function zoom(ratio){
  state.height=clamp(452,2060,state.height*ratio);manual()
 }
 let dragStart
 const gap=()=>{const [a,b]=Array.from(pointers.values());return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  if(pointers.size===0){
   state.yaw=now.yaw;state.pitch=now.pitch;state.height=now.height
   dragStart={x:e.clientX,y:e.clientY,time:performance.now()}
   if(state.auto){state.auto=false;state.view='manual';sync()}
  }else dragStart=null
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  wake()
 })
 canvas.addEventListener('pointermove',e=>{
  const a=pointers.get(e.pointerId);if(!a)return
  const span=pointers.size===2?gap():0
  const dx=e.clientX-a.x,dy=e.clientY-a.y
  a.x=e.clientX;a.y=e.clientY
  if(pointers.size===1){
   const gain=clamp(.095,.45,195/innerHeight)*clamp(.57,1,now.height/1440)
   state.yaw-=dx*gain
   state.pitch=clamp(-18,19,state.pitch+dy*gain*.55)
   if(Math.abs(dx)+Math.abs(dy)>.1)manual()
  }else if(span>0)zoom(span/Math.max(gap(),1))
 })
 function end(e){
  if(!pointers.has(e.pointerId))return
  pointers.delete(e.pointerId)
  if(dragStart&&e.type==='pointerup'&&Math.hypot(dragStart.x-e.clientX,dragStart.y-e.clientY)<4&&performance.now()-dragStart.time<380){
   aimX=clamp(-19,19,Math.sin(deg(now.yaw))*43+(e.clientX/innerWidth-.5)*52)
   aimY=clamp(-8,9,(e.clientY/innerHeight-.42)*23)
   prevInput=.0001;state.eyes=false;sync()
  }
  dragStart=null;wake()
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,end)
 canvas.addEventListener('dblclick',()=>setView(state.height<860?'start':'eyes'))
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(-.42,.42,e.deltaY*(e.deltaMode===1?.026:.0012))))},{passive:false})
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const key=e.key.toLowerCase()
  if((key===' '||key==='enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
  const actions={' ':()=>toggle('moving'),b:()=>toggle('eyes'),m:()=>toggle('solid'),a:()=>toggle('auto'),f:fullscreen,h:hide,r:reset,'0':reset,
   '1':()=>setView('front'),'2':()=>setView('three'),'3':()=>setView('side'),'4':()=>setView('eyes'),
   l:()=>{state.light=lights[(lights.indexOf(state.light)+1)%lights.length];sync()},
   arrowleft:()=>{state.yaw-=9;manual()},arrowright:()=>{state.yaw+=9;manual()},
   arrowup:()=>zoom(.91),arrowdown:()=>zoom(1.1),'+':()=>zoom(.91),'-':()=>zoom(1.1),
   escape:()=>{if(host.classList.contains('hidden'))hide()}}
  if(actions[key]){e.preventDefault();actions[key]()}
 })
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();note('그래픽 장치를 다시 연결하고 있습니다')})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
}
async function load(){
 try{
  const [url,...plates]=await Promise.all([binary('model','model/gltf-binary',true),...['station','dusk','tunnel'].map(name=>binary('photo-'+name,'image/jpeg'))])
  studio=await stage(canvas,url,plates)
  for(const src of assetUrls)URL.revokeObjectURL(src)
  setup();size();announce()
  studio.draw(settings())
  if(isTest)window.portrait={studio,state,now,settings,frame,setView,wake,readyMs:performance.now()-start,
    stop(){cancelAnimationFrame(raf);raf=0;state.moving=false;state.auto=false},
    setTime(t){currentTime=t;studio.draw(settings())}}
  host.classList.add('ready');by('controls').inert=false
  loading.hidden=true;window.dispatchEvent(new Event('portraitready'))
 }catch(error){
  console.error(error)
  loading.classList.add('failed');by('progress').textContent='3D 장면을 열 수 없습니다. 하드웨어 가속이 켜진 Chrome 또는 Edge에서 다시 열어 주세요.'
 }
}
load()
