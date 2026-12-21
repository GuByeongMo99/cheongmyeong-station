import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {inspect} from '../../src/equipment/parts.mjs';
import {splinter} from '../../src/equipment/window.mjs';
import {library} from './register.mjs';
import {palette} from './inventory-paint.mjs';

const $=id=>document.getElementById(id);
const buttons=id=>Array.from($(id).children);
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
const create=(tag,parent,title='')=>{
  const el=document.createElement(tag);
  el.textContent=title;parent.append(el);
  return el;
};
const fields=['size','count','ratio','bytes'];
const labels=['근접','중간 거리','원경','최원경'];
const index=new Map(library.map((item,i)=>[item.id,i]));
const groups=[...new Set(library.map(t=>t.area))];
const number=v=>String(v+1).padStart(3,'0');
const idForLocation=()=>index.has(location.hash.slice(1))?location.hash.slice(1):library[0].id;
const vector=(...p)=>new T.Vector3(...p);
function fact(id,num,unit=''){
  $(id).textContent=num;
  if(unit)create('small',$(id),unit);
}
const format=x=>x.toLocaleString('ko-KR');
function sizeLabel(mm){
  return mm>=100?String(Math.round(mm)):mm.toFixed(1).replace(/\.0$/,'');
}
function resetFilter(){
  $('find').value='';$('area').value='';
}
const normal=s=>s.toLowerCase().replaceAll(/\s+/g,'');
const onError=message=>{
  $('status').hidden=false;
  $('status').textContent=message;
};
const S={id:null,side:false,tier:0,surface:0,moving:false,ready:false};
let renderer,paint,eye,orbit,mesh,scene,row,box,wire;
let filtered=[],entries=new Map(),frame=0,when=0;
let w=1,h=1,cut=0;
const host=$('viewer');
const sync=()=>{
  if(!frame)frame=requestAnimationFrame(draw);
};
function draw(ms){
  frame=0;
  const dt=when?Math.max(.001,Math.min(.05,(ms-when)/1000)):.016;
  when=ms;
  if(!mesh||!w||!h||renderer.getContext().isContextLost())return;
  if(S.moving){
    orbit.update(dt);
    sync();
  }
  renderer.setScissorTest(false);
  renderer.clear();
  const show=(x,width,level)=>{
    mesh.geometry=row[level];
    renderer.setViewport(x,0,width,h);
    renderer.setScissor(x,0,width,h);
    renderer.setScissorTest(true);
    renderer.render(scene,eye);
  };
  if(S.side)show(0,cut,0);
  show(cut,w-cut,S.tier);
  renderer.setScissorTest(false);
  host.dataset.active=S.id;
  S.ready=true;
  $('status').hidden=true;
}
const radians=x=>x*Math.PI/180;
function home(view){
  const item=library[index.get(S.id)],a=radians(view?.[0]??item.angle),b=radians(view?.[1]??item.pitch);
  const zoom=eye.aspect;
  const size=box.getSize(vector()),r=size.length()*.5;
  const at=box.getCenter(vector());
  // Fit the rotated bounding corners, leaving space for the floating
  // controls. The same camera and target drive both halves of a split.
  const z=vector(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
  const x=vector(Math.cos(a),0,-Math.sin(a)),y=vector().crossVectors(z,x);
  const v=Math.tan(radians(eye.fov*.5));
  let d=0;
  for(let n=0;n<8;n++){
    const arm=vector(...size.toArray().map((val,k)=>n&(1<<k)?val*.5:-val*.5));
    const fill=Math.max(Math.abs(arm.dot(x))/(zoom*.91),Math.abs(arm.dot(y))/.802);
    d=Math.max(d,Math.max(0,arm.dot(z))+fill/v);
  }
  eye.near=Math.max(r/175,.0002);
  eye.far=d*9+r*4;
  eye.position.copy(at).addScaledVector(z,d);
  eye.updateProjectionMatrix();
  orbit.target.copy(at);orbit.cursor.copy(at);
  orbit.minDistance=Math.max(r*.057,.005);orbit.maxDistance=d*4.5;
  orbit.maxTargetRadius=r*2.45;
  orbit.update();
  sync();
}
function layout(reset=true){
  if(!renderer)return;
  const ratio=Math.min(2.25,Math.max(1.28,window.devicePixelRatio),3000/Math.max(1,host.clientWidth));
  const nw=Math.max(2,Math.round(host.clientWidth*ratio/2)*2),nh=Math.max(1,Math.round(host.clientHeight*ratio));
  const flag=nw!==w||nh!==h||cut!==(S.side?nw/2:0);
  if(!flag&&!reset)return;
  w=nw;h=nh;cut=S.side?w/2:0;
  renderer.setSize(w,h,false);eye.aspect=(w-cut)/h;eye.updateProjectionMatrix();
  orbit.zoomToCursor=!S.side;
  if(mesh)home();
}
function info(){
  const ids=row.map(g=>g.index.count/3),v=ids[S.tier],base=ids[0];
  const attrs=row[0].attributes;
  const bytes=Object.entries(attrs).reduce((sum,[k,t])=>sum+(k==='contact'?0:t.array.byteLength),0);
  fact('size',box.getSize(vector()).toArray().map(x=>sizeLabel(x*1000)).join(' × '),'mm');
  fact('count',format(v),'개');
  fact('ratio',(100*v/base).toFixed(1)+'%');
  fact('bytes',(bytes/1024).toLocaleString('ko-KR',{maximumFractionDigits:1}),'KiB');
  $('ratio').title='근접 모형의 삼각형 '+format(base)+'개 중 남은 비율';
  $('count').title=labels[S.tier]+'용 모형의 삼각형 수';
  $('bytes').title='네 단계가 함께 쓰는 위치·법선·색·무늬 좌표 등의 크기. 인덱스와 접촉 그늘, 표면 이미지는 제외합니다.';
  let desc=(row[0].name||'').trim().replaceAll(/\s+\/\s+/g,' · ');
  if(desc===library[index.get(S.id)].title)desc='';
  const note=S.surface===2?'부품이 서로 빛을 가리는 자리일수록 어둡습니다.':S.surface===3?
    '선 하나가 삼각형의 한 변입니다. 멀리 있는 물건일수록 작은 면을 줄입니다.':S.side?
      '왼쪽은 가까이서 쓰는 모형이고 오른쪽은 선택한 모형입니다.':'';
  $('about').textContent=[desc,note].filter(Boolean).join('　')||'빛과 시점을 바꾸어 조립된 부분을 살펴보세요.';
}
function update(){
  host.classList.toggle('twice',S.side);
  $('chosen').textContent=labels[S.tier];
  pressed($('side'),S.side);pressed($('spin'),S.moving);
  for(const [k,f]of [['surface','surface'],['tiers','tier']])buttons(k).forEach((b,i)=>pressed(b,S[f]===i));
  paint.u.clayView.value=S.surface===1;
  paint.u.inspectAO.value=S.surface===2;
  mesh.material=S.surface===3?wire:paint.material(INVENTORY_VARIANTS[S.id]);
  for(const child of mesh.children)child.visible=S.surface===0;
  info();sync();
}
function move(i){
  if(!filtered.length)return;
  let j=filtered.indexOf(S.id);
  if(j<0)j=i<0?0:-1;
  choose(filtered[(j+i+filtered.length)%filtered.length]);
}
function highlight(){
  for(const [key,b]of entries)b.setAttribute('aria-current',String(key===S.id));
  $('selector').value=S.id;
  const active=entries.get(S.id);
  if(active){
    const a=active.getBoundingClientRect(),b=$('list').getBoundingClientRect();
    if(a.top<b.top||a.bottom>b.bottom)$('list').scrollTop+=a.top-b.top-(b.height-a.height)/2;
  }
}
function listing(go=false){
  const filter=normal($('find').value);
  const area=$('area').value;
  const choices=library.filter(item=>(!area||area===item.area)&&normal(item.title+item.area+item.id).includes(filter));
  filtered=choices.map(d=>d.id);
  $('list').replaceChildren();$('selector').replaceChildren();entries.clear();
  $('matches').textContent=choices.length+' / '+library.length;
  $('prev').disabled=$('next').disabled=choices.length<2;
  if(!choices.length){
    create('p',$('list'),'일치하는 소품이 없습니다. 다른 이름이나 장소로 찾아보세요.');
    return;
  }
  for(const group of groups){
    const rows=choices.filter(d=>d.area===group);
    if(!rows.length)continue;
    const heading=create('h2',$('list'),group);
    create('small',heading,rows.length);
    for(const item of rows){
      const id=item.id,b=create('button',$('list'));
      create('span',b,number(index.get(id)));
      b.append(item.title);
      b.onclick=()=>choose(id);
      entries.set(id,b);
      create('option',$('selector'),number(index.get(id))+'　'+item.title).value=id;
    }
  }
  if(go&&!filtered.includes(S.id))choose(filtered[0]);
  else highlight();
}
function choose(id,save=true){
  if(!index.has(id))return;
  if(save&&location.hash!=='#'+id){
    try{history.replaceState(null,'','#'+id)}catch{location.hash=id}
  }
  if(!filtered.includes(id)){resetFilter();listing()}
  if(mesh&&S.id===id){highlight();return}
  const i=index.get(id),item=library[i];
  S.id=id;S.ready=false;
  if(mesh){
    // The broken window is on a pivot group. Only its descendants own GPU buffers.
    for(const child of mesh.children)child.traverse(node=>{
      node.geometry?.dispose();node.material?.dispose();
    });
    for(const g of row)g.dispose();
    scene.remove(mesh);
    mesh=null;
  }
  row=inspect(id);
  if(row.length!==4)throw Error('invalid detail levels for '+id);
  mesh=new T.Mesh(row[0],paint.material(INVENTORY_VARIANTS[id]));
  if(id==='locker')splinter(mesh,paint.u,true);
  if(!row[0].boundingBox)row[0].computeBoundingBox();
  box=row[0].boundingBox.clone();
  scene.add(mesh);
  $('section').textContent=item.area;
  $('num').textContent=number(i)+' / '+library.length;
  $('title').textContent=item.title;
  $('photo').href='index.html#'+item.photo;
  $('photo').title=item.area+' 현장 비교 사진';
  $('canvas').setAttribute('aria-label',item.title+' 3D 모형. 드래그로 회전, 휠이나 두 손가락으로 확대');
  document.title=item.title+' · 청명역 소품 도감';
  highlight();update();home();
}
function tier(i){
  if(i===0&&S.side){S.side=false;layout()}
  S.tier=i;update();
}
function play(on){
  orbit.autoRotate=S.moving=on;
  pressed($('spin'),on);sync();
}
function scale(mult){
  eye.position.sub(orbit.target).multiplyScalar(mult).add(orbit.target);
  orbit.update();sync();
}
async function init(){
  renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.autoClear=false;
  renderer.setClearColor(0,0);
  scene=new T.Scene();eye=new T.PerspectiveCamera(32,1,.001,100);
  orbit=new OrbitControls(eye,$('canvas'));
  orbit.screenSpacePanning=true;orbit.autoRotateSpeed=1.65;
  orbit.addEventListener('change',sync);orbit.addEventListener('start',()=>play(false));
  wire=new T.MeshBasicMaterial({color:0x9bd1be,wireframe:true,side:T.DoubleSide});
  paint=await palette();
  create('option',$('area'),'장소 전체').value='';
  for(const name of groups)create('option',$('area'),name).value=name;
  $('find').oninput=()=>listing(true);
  $('area').onchange=()=>{$('find').value='';listing(true)};
  $('selector').onchange=()=>choose($('selector').value);
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
  buttons('tiers').forEach((b,i)=>b.onclick=()=>tier(i));
  buttons('surface').forEach((b,i)=>b.onclick=()=>{S.surface=i;update()});
  $('light').onclick=()=>{
    const on=!paint.u.warm.value;
    paint.u.warm.value=+on;paint.u.dusk.value=+on;
    paint.u.key.value.set(...(on?[.91,.36,-.27]:[-.56,.74,.537]));
    pressed($('light'),on);sync();
  };
  $('side').onclick=()=>{
    S.side=!S.side;
    if(S.side&&!S.tier)S.tier=2;
    update();layout();
  };
  $('spin').onclick=()=>play(!S.moving);
  $('reset').onclick=()=>{play(false);home()};
  $('in').onclick=()=>scale(.737);
  $('out').onclick=()=>scale(1/.737);
  if(!document.fullscreenEnabled)$('full').style.display='none';
  $('full').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else host.requestFullscreen();
  };
  document.onfullscreenchange=()=>{
    const name=document.fullscreenElement?'전체 화면 닫기':'전체 화면';
    $('full').title=name;$('full').setAttribute('aria-label',name);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
  $('canvas').addEventListener('webglcontextlost',()=>{play(false);onError('그래픽 연결이 끊어졌습니다. 복구를 기다리는 중입니다.')});
  $('canvas').addEventListener('webglcontextrestored',sync);
  window.onhashchange=()=>choose(idForLocation(),false);
  window.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }else if(/^[1-4]$/.test(e.key))tier(Number(e.key)-1);
    else if(e.key==='0')$('reset').click();
    else if(e.key==='+'||e.key==='=')$('in').click();
    else if(e.key==='-')$('out').click();
    else if(e.key==='Escape')play(false);
  };
  const query=new URLSearchParams(location.search);
  new ResizeObserver(()=>layout(false)).observe(host);
  resetFilter();listing();layout();choose(idForLocation(),false);
  if(query.has('audit'))audit();
}
// No timer runs while idle. The offline test requests readback within the
// drawing callback, before the browser discards the drawing buffer.
function audit(){
  async function digest(data){
    const bytes=await crypto.subtle.digest('SHA-256',data);
    return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  }
  window.inspectPart=async(id,check=true,view=null,picture=0)=>{
    S.side=false;S.tier=0;S.surface=0;choose(id);layout();update();
    if(view)home(view);
    const images=[];
    let photo;
    for(let i=0;i<4;i++){
      tier(i);cancelAnimationFrame(frame);draw(performance.now());
      if(i===picture)photo=$('canvas').toDataURL('image/webp',.83).split(',')[1];
      const gl=renderer.getContext();
      const px=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
      let coverage=0,energy=0,clipped=0;
      for(let j=3;j<px.length;j+=4)if(px[j]>127){
        coverage++;
        energy+=px[j-1]+px[j-2]+px[j-3];
        if((j>>2)%w<1||(j>>2)%w>=w-1||j<w*4||j>=w*(h-1)*4)clipped++;
      }
      images.push({coverage,clipped,brightness:energy/coverage/3,error:gl.getError()});
    }
    const indices=[],buffers={};
    if(check){
      for(const g of row)indices.push(await digest(g.index.array));
      for(const [k,t]of Object.entries(row[0].attributes))buffers[k]=await digest(t.array);
    }
    tier(0);
    return {id:S.id,images,indices,buffers,photo};
  };
}
init().catch(error=>{console.error(error);onError('3D 모형을 열지 못했습니다. WebGL 2 그래픽 가속이 켜진 Chrome이나 Edge에서 다시 열어 주세요.')});
