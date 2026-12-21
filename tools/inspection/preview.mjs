import * as T from 'three';
import {annotation} from './annotate.mjs';
import {splinter} from '../../src/equipment/window.mjs';
import {weather} from '../../src/engine/weather.mjs';
import {coatingMaterial,partGeometry} from '../../src/equipment/parts.mjs';
import {support} from './basis.mjs';
import {frames,details} from './frames.mjs';
import {original} from './original.mjs';
import {models} from '../../src/equipment/workshop.mjs';
const $=s=>document.querySelector(s);
const entries={
  locker:['열차 퓨즈함','4107호  ·  꺼낼 수 있는 도자기 퓨즈와 고정용 집게, 옆으로 열린 덮개를 보세요.',.242,.81,.247,.706,-.26,.192],
  receiver:['여울의 수신기','승강장  ·  안테나의 휘어지는 뿌리와 손가락이 감기는 옆면을 보세요.',.135,.411,.258,.638,-.481,.23],
  thermos:['보온병과 컵','선착장  ·  위에서 내려다보면 말아 접은 컵 가장자리와 남은 차가 보입니다.',.169,.631,.203,.55,.285,.343],
  station:['강변 교신소','비상 교신소 01  ·  아래 눈금을 움직여 오른쪽 기기의 붉은 바늘을 확인하세요.',.554,2.22,.41,1.77,.222,.257],
  case:['여행 가방','개인 휴대품  ·  가방을 가로지르는 띠와 가죽 손잡이, 접어 둔 짐표가 보입니다.',.189,.84,.192,.57,-.406,.308],
  ration:['비상식량','구호소  ·  끈 아래 눌린 골판지와 접은 윗면, 모서리가 들린 송장을 보세요.',.169,.887,.183,.626,.42,.362],
  chest:['공구함','청명 04  ·  접은 철판 끝과 걸쇠 안쪽, 손잡이 아래를 보세요.',.208,1.19,.226,.887,.348,.334],
  harbour:['나루 라디오','스피커 망 안쪽과 손잡이의 경첩을 옆에서 보세요.',.133,.502,.356,.742,.341,.29],
};
const flag=value=>({value}),v=(...p)=>new T.Vector3(...p);
const u={tunedNumber:flag(997),weatherTex:flag(weather()),materialTex:flag(null),seconds:flag(2),
  passID:flag(0),storyStep:flag(6),stage:flag(0),clayView:flag(false),reflections:flag(true),
  layers:flag(v(1,1,1)),warm:flag(0),key:flag(v(-.585,.813,.537)),sun:flag(v(0,1,0))};
const canvas=$('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.013,80);
const s={name:'harbour',yaw:0,pitch:0,scale:1,x:0,y:0,full:false};
let renderer,mat,drawRequest=0,props=[],width=0,height=0;
const photos={on:false,lens:0,x:0,y:0,scale:1};
const originalHint=$('#instructions').textContent;
const cache=new Map(),target=v(),right=v(),pointers=new Map();
const labels=annotation({canvas,photos,draw,picture:()=>entries[s.name][0],
  description:()=>{
    const label=entries[s.name][0];
    if(photos.on)return label+'   ·   게임 화면   /   '+frames[s.name][photos.lens][1];
    const mood=u.warm.value?'저녁빛':'3D 모형';
    return label+'   ·   '+(u.clayView.value?'형태만   /   ':'')+mood+
      (s.name==='station'?'   ·   '+$('#tuning output').innerText:'');
  }});
async function metal(){
  const n=1024,step=n*n*4,px=new Uint8Array(step*8);
  const c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(1,0,0,-1,0,n);
  for(let i=0;i<2;i++){
    const el=$('#t'+i),bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(el.textContent),ch=>ch.charCodeAt(0))],{type:'image/jpeg'}),{colorSpaceConversion:'none'});
    el.remove();ctx.drawImage(bmp,0,0,n,n);bmp.close();
    px.set(ctx.getImageData(0,0,n,n).data,step*(i?7:1));
  }
  const t=new T.DataArrayTexture(px,n,n,8);
  t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
// Project each object's actual footprint and the skew from the key light.
// Several penumbras share a single floor sampler per model.
function shadow(g,span){
  const c=document.createElement('canvas'),out=document.createElement('canvas'),n=512;
  c.width=c.height=out.width=out.height=n;
  const a=c.getContext('2d'),b=out.getContext('2d'),p=g.attributes.position.array,idx=g.index.array;
  b.fillStyle='white';b.fillRect(0,0,n,n);
  for(const [r,weight,l,cut] of [[19,.29,.47,1],[8,.34,.24,.115],[3.5,.42,.087,.023],[1.72,.68,.0,.009]]){
    a.clearRect(0,0,n,n);
    a.fillStyle='black';
    for(let i=0;i<idx.length;i+=3){
      const x=3*idx[i],y=3*idx[i+1],z=3*idx[i+2];
      const f=span*.5;
      if(Math.min(p[x+1],p[y+1],p[z+1])>cut*span)continue;
      a.beginPath();
      for(const t of [x,y,z])a.lineTo((p[t]+p[t+1]*l+f)*n/span,(p[t+2]-p[t+1]*l*.644+f)*n/span);
      a.closePath();a.fill();
    }
    b.globalAlpha=weight;b.filter='blur('+r+'px)';b.drawImage(c,0,0);
  }
  const tex=new T.CanvasTexture(out);tex.flipY=false;return tex;
}
const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShaderMaterial({
  uniforms:{...u,shadow:{value:null},span:{value:1}},glslVersion:T.GLSL3,
  vertexShader:`out vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:`in vec3 P;uniform float span,warm;uniform sampler2D shadow,weatherTex;out vec4 frag;
  void main(){
    vec2 p=P.xz/span;
    vec4 n=texture(weatherTex,p*.415);
    vec4 fine=texture(weatherTex,p*2.05);
    float t=clamp(.311*length(p)+.229*p.y,.0,1.);
    float occlusion=texture(shadow,p+.5).r;
    float base=(.797+.23*n.g+.14*n.b+.091*fine.a);
    vec3 glow=mix(vec3(.136,.135,.124),vec3(.04667,.0578,.05952),smoothstep(.043,.938,t));
    glow*=mix(vec3(1.),vec3(1.,.614,.322),warm);
    frag=vec4(glow*mix(base,1.,smoothstep(.5,1.,t))*pow(occlusion,1.58),1.);
    frag=linearToOutputTexel(frag);
  }`
}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.00028;
scene.add(floor);
function draw(){
  drawRequest=0;
  if(photos.on){
    const pic=$('#field img');
    const rx=pic.clientWidth,ry=pic.clientHeight;
    const ratio=pic.naturalWidth/(pic.naturalHeight||1)||1/.88;
    const maxX=Math.max(0,(Math.min(rx,ry*ratio)*photos.scale-rx)*.5),maxY=Math.max(0,(Math.min(ry,rx/ratio)*photos.scale-ry)*.5);
    photos.x=Math.min(maxX,Math.max(-maxX,photos.x));
    photos.y=Math.min(maxY,Math.max(-maxY,photos.y));
    for(const a of document.querySelectorAll('.rowPhotos img'))a.style.transform='translate('+photos.x+'px,'+photos.y+'px) scale('+photos.scale+')';
    return;
  }
  const a=entries[s.name],w=Math.floor(width/2),ratio=w/height;
  const base=s.full?a[5]:a[3],h=s.full?a[4]:a[2];
  const gap=(s.full?Math.max(a[3]/ratio,base):Math.max(base/ratio,base*.81))/s.scale;
  const d=gap*.5/Math.tan(camera.fov*Math.PI/360),y=Math.sin(s.pitch)*d,t=Math.cos(s.pitch)*d;
  right.set(Math.cos(s.yaw),0,-Math.sin(s.yaw));
  target.set(0,h+s.y,0).addScaledVector(right,s.x);
  camera.aspect=ratio;camera.updateProjectionMatrix();
  camera.position.set(Math.sin(s.yaw)*t,y,Math.cos(s.yaw)*t).add(target);
  camera.lookAt(target);camera.updateMatrixWorld();
  const f=floor.material.uniforms;
  f.span.value=a[3]*2.842;
  renderer.setScissorTest(true);
  for(const [i,{mesh,texture}] of props.entries()){
    f.shadow.value=texture;scene.add(mesh);
    renderer.setViewport(i*w,0,w,height);renderer.setScissor(i*w,0,w,height);
    renderer.render(scene,camera);scene.remove(mesh);
  }
  renderer.setScissorTest(false);
}
function request(){if(!drawRequest&&renderer)drawRequest=requestAnimationFrame(draw)}
function resize(){
  labels.clearAll();
  const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(7600000/(canvas.clientWidth*canvas.clientHeight)));
  width=Math.max(2,2*Math.round(canvas.clientWidth*scale/2));height=Math.max(1,Math.round(canvas.clientHeight*scale));
  renderer.setSize(width,height,false);tallLayout();request();
}
function setPose(mode){
  labels.clearAll();
  const a=entries[s.name];
  s.yaw=mode==='front'?0:mode==='back'?Math.PI+.26:a[6];
  s.pitch=mode==='front'?.054:mode==='back'?.147:a[7];
  s.x=s.y=0;s.scale=1;s.full=mode==='all';
  if(mode==='detail')[s.yaw,s.pitch,s.scale,s.x,s.y]=details[s.name];
  if(mode==='reset'){
    photos.scale=1;photos.x=photos.y=0;
    if(u.clayView.value)toggle('clay');
    if(u.warm.value)toggle('light');
    u.tunedNumber.value=997;$('#tuning input').value='997';$('#tuning output').textContent='99.7 MHz';
  }
  request();
}
function load(name){
  if(!entries[name])return;
  s.name=name;$('#tuning').hidden=name!=='station';u.storyStep.value=name==='station'?6:2;
  const [caption,note]=entries[name];
  $('#note').textContent=note;
  for(const btn of document.querySelectorAll('nav button'))btn.setAttribute('aria-pressed',String(btn.textContent===caption));
  if(!cache.has(name)){
    const a=[name+'0',name].map(id=>{
      const g=partGeometry(id,original[id]||models[id]);
      const mesh=new T.Mesh(g,mat);
      if(name==='station'){
        mesh.position.set(-.154,.467,-.028);
        const base=new T.Mesh(partGeometry('support',support),mat);
        base.name='받침대';mesh.add(base);
      }
      if(id==='ration')mesh.scale.set(.563/.66,.345/.379,.348/.4);
      if(name==='locker'){
        if(id==='locker')splinter(mesh,u,true);
        const link=id==='locker'?'link':'link0';
        const spare=new T.Mesh(partGeometry(link,original[link]||models.link),mat);
        spare.position.set(.086,-.014,.123);mesh.add(spare);
        mesh.position.set(0,.247,-.076);
      }
      const guide=name==='locker'||id==='ration'||name==='station'?g.clone().scale(...mesh.scale).translate(...mesh.position):g;
      return {mesh,texture:shadow(guide,entries[name][3]*2.842)};
    });
    cache.set(name,a);
  }
  props=cache.get(name);setPose('start');showMode(photos.on);
}
function tallLayout(){
  $('main').classList.toggle('tall',photos.on&&height>width*1.094);
}
function take(index){
  labels.clearAll();
  photos.x=photos.y=0;photos.scale=1;photos.lens=index;
  const [key,caption,note]=frames[s.name][index];
  $('#field strong').textContent=caption;
  const other=frames[s.name][index===frames[s.name].length-1?0:frames[s.name].length-1];
  for(const [j,side] of ['before','after'].entries()){
    const img=document.querySelectorAll('#otherPhotos img')[j];
    img.src='data:image/jpeg;base64,'+$('#'+side+'-'+other[0]).textContent;
    img.alt=other[1]+(j?' 수정 후':' 수정 전');
  }
  $('#otherPhotos strong').textContent=other[1];
  for(const [j,side] of ['before','after'].entries()){
    const el=document.querySelectorAll('#field img')[j];
    el.src='data:image/jpeg;base64,'+$('#'+side+'-'+key).textContent;
    el.alt=entries[s.name][0]+' '+caption+(j?' 수정 후':' 수정 전');
  }
  $('#note').textContent=note;
  for(const [j,b] of Array.from($('#lensButtons').children).entries())b.setAttribute('aria-pressed',String(j===index));
  request();
}
function showMode(active){
  labels.clearAll();
  photos.on=active;
  $('#studio').setAttribute('aria-pressed',String(!active));
  $('#onsite').setAttribute('aria-pressed',String(active));
  $('#tuning').hidden=active||s.name!=='station';
  $('#models').hidden=active;$('#field').hidden=!active;$('#otherPhotos').hidden=!active;tallLayout();
  $('#lensButtons').hidden=!active;
  $('#instructions').textContent=active?'같은 위치와 시각에서 촬영 · 휠이나 두 손가락으로 확대 · 드래그로 이동':originalHint;
  if(active){
    $('#lensButtons').replaceChildren();
    frames[s.name].forEach((row,i)=>{
      const b=document.createElement('button');b.textContent=row[1];b.onclick=()=>take(i);$('#lensButtons').append(b);
    });
    take(0);
  }else $('#note').textContent=entries[s.name][1];
  request();
}
function toggle(id){
  const b=$('#'+id),on=b.getAttribute('aria-pressed')!=='true';
  b.setAttribute('aria-pressed',String(on));
  if(id==='clay')u.clayView.value=on;
  else{u.warm.value=on?1:0;u.key.value.set(...(on?[.881,.432,.219]:[-.585,.813,.537]))}
  request();
}
$('#tuning input').oninput=e=>{
  const value=Number(e.target.value);u.tunedNumber.value=value;
  $('#tuning output').textContent=(value/10).toFixed(1)+' MHz';request();
};
if(!$('#before-harbour'))$('.view').hidden=true;
$('#studio').onclick=()=>showMode(false);$('#onsite').onclick=()=>showMode(true);
$('#plus').onclick=()=>zoom(1.27);$('#minus').onclick=()=>zoom(.786);
for(const key in frames){
  const b=document.createElement('button');b.textContent=entries[key][0];b.dataset.name=key;
  b.onclick=()=>{load(key);location.hash=key};$('nav').append(b);
}
for(const id of ['detail','front','back','all','reset'])$('#'+id).onclick=()=>setPose(id);
for(const id of ['clay','light'])$('#'+id).onclick=()=>toggle(id);
function zoom(f){labels.clearAll();if(photos.on){photos.scale=Math.max(1,Math.min(5,photos.scale*f));request();return}s.scale=Math.min(4.9,Math.max(.48,s.scale*f));request()}
function turn(x,y){labels.clearAll();if(photos.on){photos.x+=x*172;photos.y+=y*172;request();return}s.yaw+=x;s.pitch=Math.max(.009,Math.min(1.448,s.pitch+y));request()}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.00129))};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.ondblclick=()=>setPose('reset');
canvas.onpointerdown=e=>{if(labels.put(e))return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p)return;
  const dx=e.clientX-p[0],dy=e.clientY-p[1];
  labels.clearAll();
  if(pointers.size===2){
    const q=[...pointers.values()].find(x=>x!==p);
    zoom(Math.hypot(e.clientX-q[0],e.clientY-q[1])/Math.max(3,Math.hypot(p[0]-q[0],p[1]-q[1])));
  }
  if(photos.on){
    const w=pointers.size===2?.5:1;photos.x+=dx*w;photos.y+=dy*w;request();
  }else if(e.buttons===2||e.shiftKey||pointers.size>1){
    const r=entries[s.name][3]/(s.scale*Math.min(canvas.clientWidth/2,canvas.clientHeight))* (pointers.size===2?.5:1);
    s.x-=dx*r;s.y+=dy*r;request();
  }else turn(-dx*.008,dy*.008);
  p[0]=e.clientX;p[1]=e.clientY;
};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='INPUT')return;
  labels.key(e);
  if(e.key.startsWith('Arrow')){turn(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowUp'?.086:e.key==='ArrowDown'?-.086:0);e.preventDefault()}
  if('=+-'.includes(e.key))zoom(e.key==='-'?.87:1.15);
  if(e.key==='0')setPose('reset');
  if(/^[1-8]$/.test(e.key))document.querySelectorAll('nav button')[+e.key-1]?.click();
  if(e.key===' '&&e.target===canvas&&!$('.view').hidden){e.preventDefault();showMode(!photos.on)}
});
async function main(){
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0x3d4445,1);
  u.materialTex.value=await metal();
  mat=coatingMaterial(u,true);
  load(entries[location.hash.slice(1)]?location.hash.slice(1):'harbour');
  if(location.search.includes('field')&&!$('.view').hidden)showMode(true);
  resize();new ResizeObserver(resize).observe(canvas);
  addEventListener('hashchange',()=>{if(s.name!==location.hash.slice(1))load(location.hash.slice(1))});
  $('#status').textContent='';
  if(location.search.includes('inspect'))window.testScene={state:s,draw,load,renderer};
}
main().catch(e=>{$('#status').textContent='3D 화면을 열 수 없습니다. WebGL 2를 지원하는 브라우저에서 열어 주세요.';console.error(e)});
