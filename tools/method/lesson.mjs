import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {partGeometry} from '../../src/equipment/parts.mjs';
import {models} from '../../src/equipment/workshop.mjs';
import {original} from '../inspection/original.mjs';
import {useStandardContact} from 'virtual:contact';
import {gauge, gaugeFace} from 'virtual:meter';
import sampleInfo from 'virtual:sample';
import light from 'virtual:workshop';
import {studyMaterial,samples} from './material.mjs';
import {equipment,labels,terms,titles,mobile} from './content.mjs';
const $=q=>document.querySelector(q), each=(q,f)=>document.querySelectorAll(q).forEach(f);
const canvas=$('#stage canvas'),stage=$('#stage');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.006,90);
const v=(...a)=>new T.Vector3(...a);
const cache=new Map(),target=v(),right=v(),up=v();
const fmt=n=>n.toLocaleString('ko-KR');
const keys=[...Object.keys(equipment),'gauge'];
let renderer,metal,u,pressure,lightRig,windowMap,ticket=0;
const meter={title:'압력계',span:.343,center:[0,-.022,-.005],yaw:.379,pitch:.153,wide:.417,assembly:[.357,.37,.167],target:[0,-.022,.009],detail:[0,0,.013,.194,.28,.099]};
const state={id:'harbour',lesson:0,zoom:1,yaw:0,pitch:0,offsetX:0,offsetY:0,span:1,point:[0,0,0]};
const isGauge=()=>state.id==='gauge',data=()=>isGauge()?meter:equipment[state.id];
const split=()=>!isGauge()&&(state.lesson===1||state.antenna);
function bytes(s){return Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function create(id) {
  if(cache.has(id))return cache.get(id);
  const before=id.endsWith('0'),props=equipment[id];
  const g=partGeometry(id,before?original[id]:models[id]);
  const a=g.attributes,n=a.position.count;
  const lift=new Float32Array(n*3);
  if(!before)for(let i=0;i<n;i++){
    const move=props.offsets[a.partNumber.getX(i)];
    for(let j=0;j<3;j++)lift[i*3+j]=move[j]*.001;
  }
  g.setAttribute('lift',new T.BufferAttribute(lift,3));
  if(!a.partNumber)g.setAttribute('partNumber',new T.BufferAttribute(new Float32Array(n),1));
  if(!a.relaxed)g.setAttribute('relaxed',a.position);
  if(!a.restN)g.setAttribute('restN',a.normal);
  const one=light.states[id+'A']?bytes(light.states[id+'A']):a.contact.array;
  const two=light.states[id+'B']?bytes(light.states[id+'B']):one,phases=new Uint8Array(n*2);
  for(let j=0;j<n;j++){phases[j*2]=one[j];phases[j*2+1]=two[j]}
  g.setAttribute('contactPhases',new T.Uint8BufferAttribute(phases,2,true));
  const levels=[g];
  if(!before)for(const {size,bytes:s} of light.distance[id]){
    const raw=bytes(s);
    const q=new T.BufferGeometry();
    q.attributes={...a};
    q.setIndex(new T.BufferAttribute(size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer),1));
    levels.push(q);
  }
  const mesh=new T.Mesh(g,metal);
  mesh.frustumCulled=false;
  // The old parcel's drawing used a smaller nominal stock size.
  if(id==='ration')mesh.scale.set(.563/.66,.345/.379,.348/.4);
  const lines=new T.Mesh(g,new T.MeshBasicMaterial({wireframe:true,color:0xd1f5ef,transparent:true,opacity:.37,depthWrite:false}));
  lines.frustumCulled=false;
  mesh.add(lines);
  const patched=light.fixes[id]?.map((r,i)=>{
    if(!r)return levels[i];
    const raw=bytes(r.bytes),q=new T.BufferGeometry();
    q.attributes={...a};
    const idx=r.size===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
    q.setIndex(new T.BufferAttribute(idx,1));return q;
  });
  const d={mesh,lines,levels,patched};
  cache.set(id,d);return d;
}
const motions={frame:[0,0,-23],bracket:[0,0,-94],dial:[0,0,33],glass:[0,0,117],hand:[0,0,74],inlet:[0,-54,-22],joint:[0,0,71]};
function initMeter(){
  if(pressure)return;
  const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
  windowMap=gen.fromScene(env,.034).texture;env.dispose();gen.dispose();
  pressure=gauge(T,{map:gaugeFace(T,document.createElement('canvas'))});
  lightRig=new T.Group();
  const key=new T.DirectionalLight(0xffefd4,1.75),rim=new T.DirectionalLight(0xcee6fc,1.22);
  key.position.set(-.48,.76,.66);rim.position.set(.613,.96,-.63);
  lightRig.add(key,rim);
  let k=0;
  const fixed=new Map();
  pressure.body.traverse(o=>{
    if(!o.isMesh)return;
    const src=sampleInfo.sample[k++];
    if(src)fixed.set(o,bytes(src));
  });
  if(k!==sampleInfo.sample.length)throw Error('new sample differs from archive');
  pressure.shade=useStandardContact(T,fixed);
}
function placeCamera(w,h){
 const s=state,ratio=w/h;
 camera.aspect=ratio;
 // Frame the body close up while making it possible to include the aerial.
 const width=Math.min(1.9,Math.max(.31,ratio));
 const compact=stage.clientWidth<560&&s.pose==='reset'&&!split()&&!s.actual&&s.lesson!==2&&s.lesson!==3;
 const across=s.span*Math.max(1/width,s.fitY)*(compact?1.16:1);
 const d=.5*across/Math.tan(camera.fov*Math.PI/360)/s.zoom;
 const a=s.yaw,p=s.pitch,t=Math.cos(p);
 right.set(Math.cos(a),0,-Math.sin(a));
 up.set(-Math.sin(a)*Math.sin(p),Math.cos(p),-Math.cos(a)*Math.sin(p));
 target.set(...s.point).addScaledVector(right,s.offsetX).addScaledVector(up,s.offsetY);
 camera.position.set(Math.sin(a)*t*d,Math.sin(p)*d,Math.cos(a)*t*d).add(target);
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function draw(){
 ticket=0;
 const s=state,multiple=split(),n=multiple?2:1;
 const width=canvas.width/n,height=canvas.height;
 if(!width||!height)return;
 placeCamera(width,height);
 renderer.setScissorTest(false);
 renderer.setViewport(0,0,width*n,height);renderer.clear(true,true,true);
 if(isGauge()){
   initMeter();
   for(const [name,xyz] of Object.entries(motions)){
     const o=pressure.parts[name];o.position.set(...xyz).multiplyScalar(.001*s.amount);
   }
   // Assembly visibility must not leave a contact mark in mid-air.
   pressure.shade.setIntensity(s.ambient ? .94*(1-T.MathUtils.smoothstep(s.amount,0,.31)):0);
   pressure.setReading(s.value);pressure.lens.visible=s.glass;
   scene.environment=windowMap;scene.environmentIntensity=.848;
   scene.add(pressure.body,lightRig);
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.render(scene,camera);scene.remove(pressure.body,lightRig);scene.environment=null;
   renderer.toneMapping=T.NoToneMapping;
   return;
 }
 const entry=create(s.id),level=s.lesson===4?s.level:0;
 const study=s.lesson===0;
 entry.mesh.geometry=entry.lines.geometry=entry.levels[level];
 entry.lines.visible=s.lesson===4&&s.wire;
 u.spread.value=study&&s.id!=='ration'?s.amount:0;
 u.press.value=study&&s.id==='ration'?s.amount:1;
 u.clayView.value=(s.lesson===1&&s.grey)||s.lesson===2||(s.lesson===4&&s.wire);
 u.showPrint.value=s.lesson!==3||s.print;
 u.probe.value=s.lesson===2&&s.occlusion===2?2:s.lesson===3?s.surface:0;
 u.contactMix.value=s.lesson===2&&s.occlusion===0?0:1;
 u.reflections.value=s.lesson!==3||s.reflect;
 u.highlightPart.value=study?s.focus:-1;
 u.warm.value=s.warm?1:0;
 u.key.value.set(...(s.warm?[.881,.432,.219]:[-.585,.813,.537]));
 renderer.setScissorTest(true);
 for(let i=0;i<n;i++){
   const obj=(multiple&&i===0&&!s.antenna)?create(s.id+'0'):entry;
   if(s.antenna)obj.mesh.geometry=obj.lines.geometry=i?entry.patched[level]:entry.levels[level];
   if(multiple)obj.lines.visible=false;
   renderer.setViewport(i*width,0,width,height);renderer.setScissor(i*width,0,width,height);
   scene.add(obj.mesh);renderer.render(scene,camera);scene.remove(obj.mesh);
 }
 renderer.setScissorTest(false);
}
function request(){if(renderer&&!ticket)ticket=requestAnimationFrame(draw)}
function resize(){
 const {clientWidth:w,clientHeight:h}=stage;
 const k=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3700000/(w*h)));
 const nx=2*Math.max(1,Math.round(w*k*.5)),ny=Math.max(1,Math.round(h*k));
 if(canvas.width!==nx||canvas.height!==ny)renderer.setSize(nx,ny,false);
 request();
}
function pose(mode='reset'){
 const s=state,a=data(),assembly=s.lesson===0||isGauge(),pressureBox=s.id==='ration';
 s.pose=mode;
 s.offsetX=s.offsetY=0;s.zoom=1;s.point=assembly?a.target:a.center;
 if(s.lesson===4&&s.id==='harbour')s.point=[0,.151,0];
 s.yaw=a.yaw;s.pitch=a.pitch;s.span=a.span;s.fitY=.878;
 if(assembly){
   [s.span,s.yaw,s.pitch]=a.assembly;
   s.fitY=isGauge()?.95:pressureBox?.83:s.id==='harbour'?.862:.754;
 }else if(split()){
   s.span=a.split[0];s.fitY=.79;
   if(s.antenna){s.span=.456;s.fitY=2.19;s.pitch=.105;s.point=[.013,.329,0];s.yaw=.32}
 }else if(s.lesson===2||s.lesson===3)mode=mode==='reset'?'detail':mode;
 if(mode==='rear'){s.yaw=Math.PI+.44;s.pitch=.2}
 if(mode==='all'){
    s.span=a.wide;s.fitY=1.12;
    if(s.id==='harbour'){s.point=[.015,.322,.01];s.fitY=1.203;s.span=.82}
    if(s.id==='chest'&&assembly)s.span=1.73;
    if(isGauge()){s.span=.446;s.fitY=1.055}
 }else if(mode==='detail'){
    if(assembly&&s.amount>0&&!pressureBox){
      setAmount(0);
    }
    s.point=a.detail.slice(0,3);[s.span,s.yaw,s.pitch]=a.detail.slice(3);s.fitY=.86;
    if(s.antenna){s.span=.195;s.fitY=3.04;s.point=[.146,.443,0];s.yaw=.27;s.pitch=.02}
 }else if(mode==='reset'&&s.lesson===4&&s.actual){
    const sphere=create(s.id).mesh.geometry.boundingSphere||create(s.id).levels[0].boundingSphere;
    const unit=s.id==='ration'?.92:1;
    const p=[Math.min(.85*Math.min(canvas.height,canvas.width),394),180,54,21][s.level],ratio=canvas.width/canvas.height;
    s.point=sphere.center.toArray().map((x,i)=>x*create(s.id).mesh.scale.getComponent(i));
    s.fitY=Math.max(1/Math.min(1.9,ratio),1);
    s.span=2*sphere.radius*unit*canvas.height/(s.fitY*p);
 }
 request();
}
const text=(sel,t)=>{$(sel).textContent=t};
const add=(parent,tagName,className,caption)=>{
 const el=document.createElement(tagName);
 if(className)el.className=className;
 if(caption!=null)el.textContent=caption;
 parent.append(el);return el;
};
function buttons(parent,arr,selected,choose,info={},classes='row'){
 const group=add(parent,'div',classes);
 for(const [value,label,sub] of arr){
   const b=add(group,'button','',label);
   b.type='button';b.dataset.key=value;
   if(sub)add(b,'small','',sub);
   if(info[label])b.title=info[label];
   b.setAttribute('aria-pressed',String(value===selected));
   b.onclick=()=>{
     for(const child of group.children)child.setAttribute('aria-pressed',String(child===b));
     choose(value);describe();request();
   };
 }
 return group;
}
function block(heading){
 const group=add($('#controls'),'div','control');
 if(heading)add(group,'b','',heading);
 return group;
}
function range(label,min,max,step,current,update,formatter,from,to,id){
 const group=block(),l=add(group,'label','caption',label);l.htmlFor=id;
 const out=add(l,'output','',formatter(current)),input=add(group,'input');
 input.type='range';input.id=id;input.min=min;input.max=max;input.step=step;input.value=current;
 const ends=add(group,'div','ends');add(ends,'span','',from);add(ends,'span','',to);
 input.oninput=()=>{const v=+input.value;out.textContent=formatter(v);update(v);describe();request()};
 return input;
}
function setAmount(value){
 const el=$('#motion');
 if(el){el.value=String(Math.round(value*100));el.oninput()}
}
function describe(){
 const s=state,a=data(),q=s.lesson,scale=s.id==='ration';
 $('#split').hidden=!split();
 text('#split span:first-child',s.antenna?'게임 원본':'수정 전');
 text('#split span:last-child',s.antenna?'보정 예시':'수정 후');
 $('#stageHead').style.visibility=split()?'hidden':'visible';
 const opening=q===0;
 const tag=(isGauge()?'응용 예제':labels[q]);
 text('#plate',a.title+'　/　'+tag);
 if(!isGauge()){
    const record=sampleInfo.report.models[s.id];
    const cost=record.triangles[q===4?s.level:0];
    text('#counter',q===4?'LOD '+s.level+' · '+fmt(cost):fmt(cost)+' △');
    text('#term','0'+(q+1)+'　/　'+(opening&&scale?'Vertex displacement':terms[q]));
    text('#heading',opening?a.titleText:titles[q]);
    text('#summary',[a.intro,a.compare,a.shadow,a.material,a.lod][q]);
    text('#forward',q===4?'압력계에 적용 →':'다음 · '+labels[q+1]+' →');
    if(opening){
      const part=a.parts.find(row=>row[0]===s.focus);
      text('#note',part?part[2]:scale?'접힌 종이와 끈을 같은 좌표에서 변형했습니다. 움직임은 하중을 설명하기 위해 만든 보간입니다.':'부품을 고르면 그 묶음만 밝게 보입니다. 다른 부품을 보려면 이름을 바꿔 누르세요.');
      text('#how',scale?'0%는 변형하기 직전, 100%는 게임에 넣은 모양입니다. 두 끝 사이의 형태는 제작 원리를 보여 주기 위한 예시입니다.':'같은 모형의 부품을 설명용으로 벌렸습니다. 게임에는 조립된 겉모습이 들어 있고, 내부 회로와 실제 분해 기능은 없습니다. 부품을 벌리면 각 위치에서 따로 계산한 그늘이 나타납니다.');
    }else if(s.antenna){
      const row=sampleInfo.report.antennas.harbour[s.level];
      text('#heading','끝은 있는데 막대가 없다면');
      text('#summary','화면에서 아주 작게 보일 때 쓰는 모형을 크게 띄웠습니다. 왼쪽은 기존 게임, 오른쪽은 가는 안테나를 몇 개의 단면으로 다시 연결한 예시입니다.');
      text('#note','삼각형 '+fmt(row.count)+'개 → '+fmt(row.newCount)+'개. 검사용 모형에만 '+(row.newCount-row.count)+'개를 더 썼습니다. 두 모형을 함께 돌려 위쪽을 확인하세요.');
      text('#how','검출 사례입니다. 가장 높은 점만 남았는지 확인하면 중간이 끊겨도 통과합니다. 이 예시는 안테나가 차지하는 높이를 따라 비어 있는 구간을 검사합니다.');
    }else if(q===1){
      text('#note','왼쪽은 옛 모델, 오른쪽은 새 모델입니다. 둘을 같은 카메라로 돌리면 튀어나온 부분과 파인 부분의 깊이가 보입니다.');
      text('#how','조명과 재질을 맞춘 3D 비교입니다. 실제 게임에서의 차이는 위쪽 8종 전후 비교에서 게임 화면을 선택해 확인할 수 있습니다.');
    }else if(q===2){
      text('#note',['가림 계수를 1로 고정했습니다. 표면 방향에 따른 밝기와 옆 부품에 실제로 가려진 부분은 남습니다.','84개 방향의 결과를 정점 '+fmt(record.vertices)+'곳에 1바이트씩 저장했습니다. 정점 사이의 값은 화면을 그릴 때 보간합니다.','희면 주변으로 트인 곳, 검으면 부품에 둘러싸인 곳입니다. 실제 재료의 색을 없애고 저장된 가시도만 표시했습니다.'][s.occlusion]);
      text('#how','그늘 켬과 끔을 번갈아 보세요. 정적인 부품끼리 빛을 가리는 정도를 미리 계산했습니다. 손전등과 바닥 그림자는 장면에서 따로 처리합니다.');
    }else if(q===3){
      text('#note',s.surface===3?'노란 부분일수록 설계할 때 마모 가능성을 높게 준 위치입니다. 실제 벗겨진 페인트 무늬는 재료와 얼룩을 조합한 다음 정합니다.':s.surface===1?'오염과 미세 표면 요철의 대부분을 잠시 걷었습니다. 금속·고무의 바탕 특성과 인쇄, 망의 구멍은 남습니다.':'인쇄를 꺼서 숫자와 글자가 있던 면을 확인해 보세요. 인쇄가 없어도 조립 구조가 읽혀야 합니다.');
      text('#how','두 조명은 모형을 살펴보는 작업실 조명입니다. 반사 설정은 주변 환경의 비침을 바꾸며 직접광의 작은 반짝임은 유지합니다.');
    }else{
      const saved=(1-cost/record.triangles[0])*100;
      text('#note','삼각형 '+fmt(cost)+'개 · '+(s.level?'근접 대비 '+saved.toFixed(1)+'% 감소':'가장 촘촘한 원본')+'. '+(s.actual?'화면 크기에 맞춘 예시입니다. 같은 크기로 보기를 누르면 생략된 부분을 확대할 수 있습니다.':'같은 배율에서 차이를 과장해 보여 줍니다. 실제 게임에서는 물건이 작아진 뒤에만 단계를 바꿉니다.'));
      text('#how','렌더링하는 높이와 카메라의 세로 배율, 물건의 반지름과 깊이를 이용합니다. 여기서 바꾸는 것은 그릴 면의 목록이며, 프레임 측정값은 아닙니다.');
    }
 }else{
   text('#counter',s.value.toFixed(1)+' bar');
   text('#term','06　/　Transfer test');
   text('#heading','처음 보는 물건에 적용');
   text('#summary','스킬에 동봉한 배수펌프 압력계입니다. 눈금은 평면에 인쇄하고, 바늘과 유리는 따로 띄웠습니다. 옆으로 돌려 보면 차이가 보입니다.');
   text('#note',s.amount>.3?'조립했을 때의 그늘을 지웠습니다. 간격을 줄이면 부품이 닿는 자리를 다시 볼 수 있습니다.':s.ambient?'눈금판 가장자리와 나사 밑을 보세요. 그늘을 계산할 때 움직이는 바늘과 투명 덮개를 제외했습니다.':'주변 빛이 가려지는 효과를 껐습니다. 눈금의 인쇄, 바탕색과 조명이 직접 닿는 양은 유지됩니다.');
   text('#how','새 스킬을 다른 물건에 적용해 본 독립 예제입니다. 청명역 게임에는 추가하지 않았습니다. 압력값은 조작 원리를 보여 주는 예시입니다.');
   text('#forward','라디오로 돌아가기 →');
 }
}
function makeControls(){
 const s=state,a=data(),q=s.lesson,scale=s.id==='ration';
 $('#controls').replaceChildren();
 $('#steps').hidden=isGauge();
 if(isGauge()){
   range('바늘 위치',0,10,.1,s.value,v=>{s.value=v},n=>n.toFixed(1)+' bar','0','10','reading');
 }
 if(q===0||isGauge()){
   range(scale?'끈의 압력':'부품 간격',0,100,1,Math.round(s.amount*100),x=>{s.amount=x/100;if(!scale&&s.amount>.01&&s.pose==='detail')pose()},x=>x+'%',scale?'누르기 전':'조립',scale?'게임 모형':'분해','motion');
   if(isGauge()){
     buttons(block('앞 유리'),[[true,'보이기'],[false,'숨기기']],s.glass,x=>{s.glass=x});
     buttons(block('조립했을 때의 그늘'),[[true,'그늘 켬'],[false,'그늘 끔']],s.ambient,x=>{s.ambient=x});
   }
   else buttons(block('구조 살펴보기'),[[-1,'모두'],...a.parts.map(([i,label])=>[i,label])],s.focus,v=>{
     s.focus=v;
     const back=s.id==='harbour'&&v===9||s.id==='chest'&&v===6;
     if(back){pose('rear');s.yaw=Math.PI+.69}
     else if(v===-1||s.pose==='rear'||s.pose==='detail')pose();
     if(v!==-1&&!scale&&s.amount<.5)setAmount(.8);
   });
 }else if(q===1){
   buttons(block('색과 인쇄'),[[true,'회색 모형'],[false,'완성 재질']],s.grey,x=>{s.grey=x});
   buttons(block('조명 방향'),[[false,'왼쪽 낮빛'],[true,'오른쪽 저녁빛']],s.warm,x=>{s.warm=x});
 }else if(q===2){
   buttons(block('정점 가시도'),[[0,'그늘 끔'],[1,'그늘 켬'],[2,'값만 보기']],s.occlusion,x=>{s.occlusion=x});
 }else if(q===3){
   buttons(block('표면'),[[1,'바탕'],[3,'마모 위치'],[0,'완성']],s.surface,x=>{s.surface=x});
   buttons(block('인쇄와 라벨'),[[true,'인쇄 켬'],[false,'인쇄 끔']],s.print,x=>{s.print=x});
   buttons(block('반사와 조명'),[[0,'낮빛'],[1,'저녁빛'],[2,'비침 끔']],0,x=>{s.warm=x===1;s.reflect=x!==2});
 }else if(q===4){
   const count=sampleInfo.report.models[s.id].triangles;
   const levels=buttons(block('세부 단계 · 게임의 삼각형 수'),count.map((n,i)=>[i,'LOD '+i,fmt(n)]),s.level,x=>{
     s.level=x;
     if(s.actual)pose();
   }, {}, 'row levels');
   if(s.id==='harbour'){
     if(s.antenna)for(const n of [0,1])levels.children[n].disabled=true;
     buttons(block('얇은 부품 검사'),[[false,'기본 보기'],[true,'안테나 보정 비교']],s.antenna,x=>{
       s.antenna=x;
       if(x&&s.level<2)s.level=3;
       s.actual=false;s.wire=false;
       history.replaceState(null,'','#harbour-4'+(x?'-antenna':''));
       makeControls();pose();
     });
     if(s.antenna)return;
   }
   buttons(block('카메라'),[[false,'같은 크기로 보기'],[true,'거리 적용']],s.actual,x=>{s.actual=x;pose()});
   buttons(block('표현'),[[false,'재질'],[true,'삼각형 선']],s.wire,x=>{s.wire=x});
 }
}
function select(id='harbour',n=0,updateHash=true,antenna=false){
 if(!keys.includes(id))id='harbour';
 const q=n>=0&&n<5&&Number.isInteger(n)&&id!=='gauge'?n:0;
 antenna=id==='harbour'&&q===4&&antenna;
 Object.assign(state,{id,lesson:q,antenna,grey:true,warm:false,level:antenna?3:0,amount:id==='ration'?1:id==='gauge'?0:.8,
   value:3.4,glass:true,ambient:true,focus:-1,surface:0,occlusion:1,reflect:true,print:true,wire:false,actual:false});
 for(const [k,v] of [['items',id],['steps',String(q)]])each('#'+k+' button',b=>b.setAttribute('aria-pressed',String(b.dataset.key===v)));
 if(updateHash)history.replaceState(null,'','#'+id+'-'+q+(antenna?'-antenna':''));
 makeControls();describe();pose();resize();
}
function fromHash(){
 const [id,n,key]=location.hash.slice(1).split('-');
 if(keys.includes(id))select(id,+n,false,key==='antenna');
}
function start(){
 const addNav=(nav,arr,callback,full)=>{
   arr.forEach(([id,caption],i)=>{
     const b=add($(nav),'button','',caption);b.dataset.key=id;b.onclick=()=>callback(id);
     if(full){b.title=full[i];b.setAttribute('aria-label',full[i])}
   });
 };
 addNav('#items',[...keys.map(id=>[id,id==='gauge'?'응용 · 압력계':equipment[id].title])],id=>select(id,isGauge()?0:state.lesson));
 addNav('#steps',mobile.map((v,i)=>[i,v]),n=>select(state.id,n),labels);
 $('#forward').onclick=()=>isGauge()?select():state.lesson===4?select('gauge'):select(state.id,state.lesson+1);
 for(const [id,mode] of [['home','reset'],['whole','all'],['closeup','detail'],['rear','rear']])$('#'+id).onclick=()=>pose(mode);
 each('[data-open]',b=>b.onclick=()=>{
    const [id,n,key]=b.dataset.open.split('-');select(id,+n,true,key==='antenna');
    $('#workbench').scrollIntoView({block:'center'});canvas.focus({preventScroll:true});
 });
 const [id,n,key]=location.hash.slice(1).split('-');
 select(id,+n,false,key==='antenna');
 addEventListener('hashchange',fromHash);
}
function move(x,y){state.yaw+=x;state.pitch=Math.max(-1.48,Math.min(1.48,state.pitch+y));request()}
function zoom(f){state.zoom=Math.min(3.9,Math.max(.45,state.zoom*f));request()}
function pan(dx,dy){const factor=state.span/state.zoom/Math.min(stage.clientWidth/(split()?2:1),stage.clientHeight);state.offsetX-=dx*factor;state.offsetY+=dy*factor;request()}
const active=new Map();
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointermove=e=>{
 const p=active.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p[0],dy=e.clientY-p[1];
 if(active.size===2){
   const q=[...active.values()].find(pt=>pt!==p);
   zoom(Math.max(1,Math.hypot(e.clientX-q[0],e.clientY-q[1]))/Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1])));
   pan(dx*.5,dy*.5);
 }else if(e.buttons===2||e.shiftKey)pan(dx,dy);
 else move(-dx*.0082,dy*.0082);
 p[0]=e.clientX;p[1]=e.clientY;
};
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>active.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.00121))};
canvas.ondblclick=()=>pose();
canvas.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key.startsWith('Arrow')){move(e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0,e.key==='ArrowDown'?-.12:e.key==='ArrowUp'?.12:0);e.preventDefault()}
 if(e.key==='0')pose();if('=+-'.includes(e.key))zoom(e.key==='-'?.821:1.21);
};
async function open(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.autoClear=false;renderer.setClearColor(0,0);
 metal=studyMaterial(await samples());u=metal.uniforms;
 start();draw();$('#loading').hidden=true;
 new ResizeObserver(()=>{resize();if(state.lesson===4&&state.actual)pose()}).observe(stage);
 if(location.search.includes('check'))window.tour={select,state,draw,renderer,pose,create,camera,metal,pressure:()=>pressure,
    // Expose a small test kit only to the offline QA page.
    probe:{attach:map=>useStandardContact(T,map),Scene:T.Scene,Plane:T.PlaneGeometry,Mesh:T.Mesh,
      Standard:T.MeshStandardMaterial,Ambient:T.AmbientLight,Direct:T.DirectionalLight,
      Camera:T.OrthographicCamera,Target:T.WebGLRenderTarget}};
}
open().catch(e=>{console.error(e);text('#loading','이 환경에서는 3D 모형을 열 수 없습니다. 아래 제작 원리와 게임 사진을 확인하세요.')});
