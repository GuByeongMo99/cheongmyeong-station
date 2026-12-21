import {methods,scenes,unpack} from './design.mjs';
// The story camera is the ration counter in the encampment.
scenes.camp[0]='야영지 배급대 · 이동';
const $=key=>document.getElementById(key);
const {profiles,totals,pictures,parity,recheck,focus,visible,single,refined,demo,cycles}=JSON.parse($('evidence').textContent);
const text=(key,x)=>$(key).textContent=x;
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const perc=n=>n===0?'0%':n<.0001?'<0.0001%':n.toFixed(n<.1?4:3)+'%';
const sign=n=>(n>=.05?'+':'')+(Math.abs(n)<.05?0:n).toFixed(1)+'%';
const score=n=>n.toFixed(2)+' ms';
const tiny=n=>n===0?'0':n<.00001?'<0.00001':n.toFixed(n<.01?5:3);
const asset=key=>'frames/'+pictures.assets[key].file;
const style=v=>v==='win'?'good':v==='cost'?'bad':'';
const labels={win:'시간 절감',cost:'시간 증가',mixed:'판단 보류',control:'대조군'};
function make(type,content,cls=''){
  const e=document.createElement(type);
  if(content!=null)e.textContent=content;
  if(cls)e.className=cls;
  return e;
}
const get=(profile,id)=>profiles[profile].rows.find(t=>t.id===id);
const url=new URL(location.href);
let machine=Object.hasOwn(profiles,url.searchParams.get('profile'))?url.searchParams.get('profile'):'high';
let selected=get(machine,url.searchParams.get('case'))?.id??'route/platform',diff=false,zoom=false;
const profile=()=>profiles[machine];
const shot=()=>pictures.tabs[machine].shots[selected];

function intro(){
  const tracked=get('high','isolated/platform'),batch=get('high','batch/platform');
  $('hero-photo').src=asset(pictures.tabs.high.shots['route/platform'].B);
  $('takehome').innerHTML='승강장에서 사물이 보이는 크기에 맞춰 정밀도를 조절하니 렌더링 시간이 <b>'+tracked.pct.toFixed(1)+'%</b> 줄었습니다. 그리기 명령을 묶어 얻은 '+batch.pct.toFixed(1)+'% 차이는 측정 오차 범위에 들었습니다.';
  for(const [val,label] of [[totals.configurations,'비교 조건'],[totals.pairs,'A/B 쌍'],[totals.frames,'측정 프레임'],[totals.screens,'화질 비교 쌍']]){
    const card=make('div');card.append(make('b',fmt(val)),make('span',label));$('counts').append(card);
  }
  for(const [id,title,note] of [
    ['stable/hold','형상과 재질을 지키는 여섯 기법','고정된 손전등의 그림자와 수면 반사 재사용 등을 함께 켰습니다. 물결은 계속 움직입니다.'],
    ['depth/camp','큰 면의 깊이를 먼저 계산','그리기 요청이 늘어도 뒤에서 가려질 재질 계산을 줄일 수 있습니다.'],
    ['isolated/platform','보이는 크기로 정밀도 선택','양쪽 모두 묶음 그리기를 껐습니다. 근접 물체와 얇은 윤곽을 먼저 살펴보세요.']
  ]){
    const row=get('high',id),button=make('button'),{s}=unpack(id);
    const top=make('span',null,'top');top.append(make('span',s[0]),make('span','↗'));
    button.append(top,make('h3',title),make('strong',row.pct.toFixed(1)+'% 절감'),make('p',note));
    button.onclick=()=>choose('high',id,true);
    $('picks').append(button);
  }
}
function pairsGraph(row){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const total=row.percentages.length,extent=Math.max(6,Math.ceil(Math.max(profile().floor,...row.percentages.map(Math.abs))/5)*5);
  svg.setAttribute('viewBox','0 0 430 112');svg.setAttribute('role','img');
  svg.setAttribute('aria-label','각 쌍의 시간 절감률. A가 먼저인 경우 중앙값 '+sign(row.ab)+', B가 먼저인 경우 '+sign(row.ba)+'.');
  const at=n=>215+192*n/extent;
  function add(tag,fields,txt){
    const o=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,val] of Object.entries(fields))o.setAttribute(key,val);
    if(txt!==undefined)o.textContent=txt;
    svg.append(o);return o;
  }
  const band=profile().floor;
  add('rect',{x:at(-band),y:4,width:at(band)-at(-band),height:80,fill:'#435458',opacity:.45,rx:2});
  for(const x of [-extent,0,extent]){
    add('line',{x1:at(x),x2:at(x),y1:4,y2:85,stroke:'#526264','stroke-width':1});
    add('text',{x:at(x),y:105,fill:'#acbbba','text-anchor':'middle','font-size':13},(x>0?'+':'')+x+'%');
  }
  add('line',{x1:at(row.pct),x2:at(row.pct),y1:4,y2:85,stroke:'#edf5ec','stroke-dasharray':'3 3'});
  for(const [i,n] of row.percentages.entries()){
    const first=(i+Math.floor(i/profile().pairs))%2===0;
    const pt=add('circle',{cx:at(n),cy:9+(i/(total-1))*70,r:3.6,fill:first?'#f9c07e':'#89e2c1',stroke:'#141d1f','stroke-width':.7});
    const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=(i+1)+'쌍 · '+(first?'AB':'BA')+' '+sign(n);pt.append(title);
  }
  $('chart').replaceChildren(svg);
}
function extra(row){
  const {method}=unpack(row.id),p=profile();
  const box=$('details');box.replaceChildren(make('h3','같은 실험을 반복한 결과'));
  const dl=make('dl');
  const add=(k,v)=>dl.append(make('dt',k),make('dd',v));
  add('A 먼저 / B 먼저',sign(row.ab)+' / '+sign(row.ba));
  add('반복 편차 · 중앙절대편차',row.mad.toFixed(2)+'%p');
  add('대조군 경계','±'+p.floor.toFixed(2)+'%');
  add('채널당 평균 차이 · 중앙값',tiny(row.quality.mae)+' / 255');
  const metric=(name,k)=>add(name,row.A[k].toFixed(2)+' → '+row.B[k].toFixed(2));
  if(method==='shadow')metric('프레임당 그림자 생성','shadows');
  else if(method==='reflection'||method==='stable'||method==='route'){
    metric('프레임당 반사 생성',row.A.river?'river':'mirrors');
  }else if(method==='area')add('반사 그리기 면적',row.B.target?'100% → '+(100*row.B.area/row.B.target).toFixed(1)+'%':'대상 없음');
  else add('프레임당 그리기 요청',fmt(row.A.calls)+' → '+fmt(row.B.calls));
  box.append(dl);
}
function markView(){
  for(const [k,state] of [['split',!diff],['diff',diff],['zoom',zoom]])$(k).setAttribute('aria-pressed',String(state));
  $('reference').hidden=!diff;
  document.querySelector('.stack').classList.toggle('changed',diff);
  $('pair').classList.toggle('magnify',zoom);
  const method=unpack(selected).method;
  text('aLabel',method==='control'?'동일 설정':method==='isolated'?'최고 정밀도':'기법 끔');
  text('bLabel',diff?'색 차이 ×6':method==='control'?'동일 설정':method==='isolated'?'화면 기준':'기법 켬');
}
function viewer(){
  const row=get(machine,selected),pic=shot(),{m,s,method,scene}=unpack(selected);
  const stats=c=>'호출 '+fmt(c.calls)+'회 · 삼각형 '+(c.tris/1e4).toFixed(1)+'만';
  $('replay').href='bench.html?test='+method+'&scene='+scene+'&display='+profile().display+'&pairs=6&start=1';
  text('condition',m.note);
  for(const letter of ['A','B']){
    const lower=letter.toLowerCase(),img=asset(pic[letter]);
    $(lower+'Image').src=img;$(lower+'Image').alt=s[0]+' · '+m.name+' '+letter;
    $('full'+letter).href=img;
    text(lower+'Time',row[lower].toFixed(2));text(lower+'Stats',stats(row[letter]));
  }
  $('reference').src=asset(pic.A);markView();
  text('saving',sign(row.pct));$('saving').className=style(row.verdict);
  text('wins',row.wins+' / '+row.samples);text('changes',perc(row.quality.over20));
  const headline=row.verdict==='control'?'동일 설정의 자연 편차입니다.':
    row.verdict==='mixed'?'반복 편차와 순서를 고려하면 일관된 시간 차이를 확정하기 어렵습니다.':
    'B에서 프레임당 '+Math.abs(row.delta).toFixed(3)+' ms '+(row.verdict==='win'?'절약했습니다.':'더 들었습니다.');
  const gl=row.quality.peak===0?'비교한 모든 화면의 RGB가 같습니다.':row.quality.peak<=2?'모든 화면의 채널 차이가 최대 '+row.quality.peak+'단계였습니다.':'최대 채널 차이는 '+row.quality.peak+'/255입니다. 차이 보기를 눌러 달라진 위치를 확인하세요.';
  text('hint',headline+' '+gl);
  text('photo','사진은 '+(pic.frame+1)+'번째 프레임을 다시 그린 결과입니다. 이 화면의 큰 색 차이는 '+perc(pic.d.over20)+'입니다. 위의 최댓값은 '+row.quality.captures+'쌍 기준입니다.');
  pairsGraph(row);extra(row);
}
function choose(device,id,scroll=false){
  machine=device;
  const p=profile();
  selected=get(machine,id)?.id??'route/platform';
  const {scene,method}=unpack(selected);
  $('device').value=machine;
  for(const b of $('devices').children)b.setAttribute('aria-pressed',String(b.dataset.device===machine));
  $('method').replaceChildren();$('location').replaceChildren();
  const nameSet=new Set(p.rows.map(r=>unpack(r.id).method));
  for(const [k,v] of Object.entries(methods))if(nameSet.has(k))$('method').add(new Option(v.name,k));
  for(const row of p.rows){
    const it=unpack(row.id);
    if(it.method===method)$('location').add(new Option(it.s[0],it.scene));
  }
  $('method').value=method;$('location').value=scene;
  viewer();table();
  if(scroll)$('viewer').scrollIntoView({block:'start'});
  const u=new URL(location.href);u.searchParams.set('profile',machine);u.searchParams.set('case',selected);
  u.hash=scroll?'viewer':u.hash;
  try{history.replaceState({},'',u.href)}catch{}
}
function table(){
  const rows=$('measurements');rows.replaceChildren();
  const p=profile(),status=$('verdict').value,sort=$('sort').value,q=$('search').value.trim().toLowerCase();
  const list=p.rows.filter(row=>{
    const {s,m}=unpack(row.id);
    return (status==='all'||status===row.verdict)&&(s[0]+' '+m.name+' '+row.id).toLowerCase().includes(q);
  });
  if(sort==='delta')list.sort((a,b)=>b.delta-a.delta);
  if(sort==='ratio')list.sort((a,b)=>b.pct-a.pct);
  if(sort==='quality')list.sort((a,b)=>b.quality.over20-a.quality.over20);
  for(const row of list){
    const {m,s}=unpack(row.id);
    const tr=make('tr');tr.dataset.row=row.id;tr.classList.toggle('selected',row.id===selected);
    const cell=(x,cls='')=>{const e=make('td',x,cls);tr.append(e);return e};
    const view=make('button',m.name);view.append(make('span',s[0]));
    cell('').append(view);
    cell(row.a.toFixed(2));cell(row.b.toFixed(2));cell(sign(row.pct),style(row.verdict));cell(row.wins+' / '+row.samples);
    cell(perc(row.quality.over20));cell('').append(make('span',labels[row.verdict],'tag '+row.verdict));
    tr.onclick=()=>choose(machine,row.id,true);rows.append(tr);
  }
  if(!list.length){const tr=make('tr'),td=make('td','조건에 맞는 실험이 없습니다. 검색어나 판정을 바꿔 보세요.','empty');td.colSpan=7;tr.append(td);rows.append(tr)}
  text('scope',p.title+'　·　'+list.length+' / '+p.rows.length+'건　·　각 '+(p.pairs*p.launches)+'쌍　·　대조군 '+p.controls+'쌍의 절대 차이 P90은 '+p.noise.toFixed(2)+'%입니다.');
  text('footnote','행을 누르면 해당 장면으로 이동합니다. 시간은 낮을수록 좋습니다. 양수는 절감, 음수는 증가를 뜻합니다. 큰 색 차이는 RGB 중 한 채널이라도 20/255를 초과해 달라진 픽셀의 비율입니다. 한 묶음은 '+p.n+'프레임입니다.');
}
let playing=0;
function stop(){
  clearInterval(playing);playing=0;text('play','재생 ▶');
}
function seek(){
  const k=$('townDevice').value;
  const {crop}=pictures.tabs[k].city,frame=Number($('frame').value);
  for(const letter of ['A','B']){
    const el=$('strip'+letter);
    el.style.transform='translate('+(-100*(frame%crop.cols)/crop.cols)+'%,'+(-100*Math.floor(frame/crop.cols)/crop.rows)+'%)';
  }
  text('frameNumber',(frame+1)+' / '+crop.count);
}
function city(){
  stop();
  const k=$('townDevice').value,{pair,crop}=pictures.tabs[k].city;
  const {A,B}=pair,row=get(k,'history/skyline');
  for(const letter of ['A','B']){
    const el=$('strip'+letter);
    el.parentElement.style.aspectRatio=crop.w+'/'+crop.h;
    el.src=asset(pair[letter].shot);
  }
  text('beforeBlink',perc(A.blink));text('afterBlink',perc(B.blink));
  const measure=row.verdict==='mixed'?'이 장치에서는 처리 시간 차이가 판정 기준을 넘지 못했습니다.':
    '처리 시간은 프레임당 '+Math.abs(row.delta).toFixed(3)+' ms '+(row.verdict==='cost'?'늘었습니다.':'줄었습니다.');
  const change=A.blink?(100*(A.blink-B.blink)/A.blink):0;
  $('cityCost').innerHTML='세 프레임 사이의 급반전 비율은 <b>'+Math.abs(change).toFixed(1)+'% '+(change>=0?'감소':'증가')+'</b>했습니다. '+measure+' 두 프레임 사이의 큰 밝기 변화는 '+perc(A.changed)+' → '+perc(B.changed)+', 이웃 픽셀의 가로 밝기 차이 평균은 '+A.edge.toFixed(2)+' → '+B.edge.toFixed(2)+'입니다.';
  seek();
}
function steps(){
  const entries=[
    ['대표 장면과 실패 기준부터 정합니다.','정지, 이동, 근접, 반사, 원경을 고릅니다. 같은 카메라 경로와 시간을 저장하고, 얇은 손잡이 손실이나 계단의 겹침처럼 절대 허용할 수 없는 결함을 적습니다.'],
    ['반복해도 결과가 같은 작업을 줄입니다.','고정된 손전등의 그림자와 평면 반사를 먼저 재사용합니다. 위치, 회전, 렌즈, 광원, 문 상태에 변화가 생기면 새로 계산합니다. 움직이는 물결은 별도로 유지합니다.'],
    ['가려질 면과 비싼 재질을 확인합니다.','가려진 방을 생략하고 큰 불투명 면을 깊이 버퍼에 먼저 그려 봅니다. 수면 아래의 반사 시점은 따로 검사합니다. 창문, 구멍, 난간은 원래 형태의 깊이를 지켜야 합니다.'],
    ['화면에 보이는 크기로 정밀도를 정합니다.','근접 사물의 손잡이, 작은 글씨와 실루엣을 우선 보호합니다. 거리 단계가 바뀌는 경계는 진입과 이탈 기준을 다르게 두고, 그림자와 반사는 그 대상의 해상도에 맞춥니다.'],
    ['장치별로 비용과 품질을 다시 잽니다.','같은 재질을 묶는 비용을 개별 제출과 비교합니다. 프레임 시간, 순간 지연, 메모리, 초기 로딩, 움직일 때의 흔들림을 따로 기록합니다. 디스플레이 상한에 닿는 경우에는 저사양 기기와 실제 배포본도 확인합니다.']
  ];
  for(const [title,content] of entries){const e=make('article',null,'tip');e.append(make('h3',title),make('p',content));$('steps').append(e)}
}
function proof(){
  const add=(title,msg)=>{
    const e=make('article',null,'panel'),p=make('p');p.innerHTML=msg;e.append(make('h3',title),p);$('checks').append(e);
  };
  for(const [k,data] of Object.entries(parity)){
    const rows=Object.values(data.rows),q=rows.flatMap(r=>r.errors);
    const same=rows.reduce((n,r)=>n+r.same,0),peak=Math.max(...q.map(x=>x.peak)),count=q.reduce((a,d)=>a+Math.round(d.over20*d.pixels/100),0);
    add(profiles[k].title+' · 배포본 대조','원본 인덱스 파일과 B 조건을 각각 새로 실행했습니다. '+q.length+'장 중 <b>'+same+'장이 바이트 단위로 일치</b>합니다. 최대 채널 차이는 '+peak+'/255이고 20단계를 넘은 픽셀은 총 '+fmt(count)+'개입니다. '+(peak>1?'<span class="warn">모든 픽셀의 차이를 1단계 이하로 정한 엄격한 일치 검사는 통과하지 못했습니다.</span>':'모든 픽셀에서 채널별 1단계 이내였습니다.'));
  }
  if(recheck){
    const all=Object.entries(recheck.results).filter(([s])=>s.startsWith('stair/')).map(x=>x[1]);
    const stats=k=>{const r=all.flatMap(x=>x[k]);return '최대 '+Math.max(...r.map(v=>v.peak))+'단계, 20단계 초과 '+r.reduce((n,t)=>n+t.outliers.length,0)+'픽셀 / '+r.length+'쌍'};
    add('계단의 작은 차이 재확인','내장 그래픽으로 원본과 실험판을 각각 '+recheck.rounds+'회 재실행했습니다. 원본끼리는 '+stats('release')+', 실험판끼리는 '+stats('lab')+', 원본과 실험판은 '+stats('cross')+'이었습니다. 처음 측정한 차이도 그대로 남겼습니다.');
  }
  add('측정의 범위','Chrome '+profiles.high.version.split('.')[0]+'에서 장치별로 브라우저를 새로 실행해 총 '+totals.launches+'회 측정했습니다. 이 수치로는 EXE의 평균 FPS나 게임 출시 가능 여부를 판정할 수 없습니다. <a class="inline" href="../craft/index.html#windows">기존 EXE 기록 ↗</a>');
}
for(const [k,p] of Object.entries(profiles)){
  const el=make('button',p.title);
  el.dataset.device=k;el.onclick=()=>choose(k,selected);$('devices').append(el);
  $('device').add(new Option(p.title,k));
}
for(const k of ['midFast','midLow','eco'])$('townDevice').add(new Option(profiles[k].title,k));
$('device').onchange=()=>choose($('device').value,selected);
$('method').onchange=()=>{
  const m=$('method').value,match=profile().rows.find(row=>unpack(row.id).method===m);
  const id=m+'/'+$('location').value;choose(machine,get(machine,id)?id:match.id);
};
$('location').onchange=()=>choose(machine,$('method').value+'/'+$('location').value);
$('sort').onchange=$('verdict').onchange=$('search').oninput=table;
$('diff').onclick=()=>{diff=true;markView()};
$('split').onclick=()=>{diff=false;markView()};
$('zoom').onclick=()=>{zoom=!zoom;markView()};
for(const pane of document.querySelectorAll('#pair .glass')){
  pane.addEventListener('pointermove',e=>{
    if(!zoom)return;
    const r=pane.getBoundingClientRect();
    $('pair').style.setProperty('--focus-x',100*(e.clientX-r.x)/r.width+'%');
    $('pair').style.setProperty('--focus-y',100*(e.clientY-r.y)/r.height+'%');
  });
}
$('frame').oninput=()=>{stop();seek()};
$('play').onclick=()=>{
  if(playing){stop();return}
  if(Number($('frame').value)>=40)$('frame').value=0;
  seek();text('play','정지 Ⅱ');
  playing=setInterval(()=>{
    $('frame').value=Number($('frame').value)+1;seek();
    if(Number($('frame').value)>=40)stop();
  },125);
};
$('townDevice').onchange=city;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function hardware(){
  const parent=$('compareGPU');
  const header=make('div',null,'hardware-row captionrow');
  header.append(make('b','기법과 장면'),make('b','RTX 5080'),make('b','Radeon 내장'));
  parent.append(header);
  for(const id of ['isolated/platform','batch/platform','visibility/platform','depth/camp','shadow/hold','shadow/walk','reflection/platform','history/skyline']){
    const row=make('div',null,'hardware-row'),{s,m}=unpack(id),title=make('div',m.name);
    title.append(make('small',s[0]));row.append(title);
    for(const key of ['midFast','midLow']){
      const v=get(key,id),button=make('button',null,'hardware-value');
      const n=make('strong',sign(v.pct),style(v.verdict)),track=make('div',null,'track');
      const fill=make('i',null,v.verdict);
      fill.style.width=Math.min(100,Math.abs(v.pct))+'%';track.append(fill);
      button.append(n,track,make('small',v.a.toFixed(2)+' → '+v.b.toFixed(2)+' ms'));
      button.setAttribute('aria-label',profiles[key].title+' · '+m.name+' · '+s[0]+' · '+sign(v.pct));
      button.onclick=()=>choose(key,id,true);row.append(button);
    }
    parent.append(row);
  }
  parent.append(make('p','초록색은 절감, 주황색은 증가, 회색은 판단 보류입니다. 두 장치의 대조군 경계는 각각 ±'+profiles.midFast.floor.toFixed(2)+'%, ±'+profiles.midLow.floor.toFixed(2)+'%입니다.','caption'));
}
function nearExperiment(){
  const {views,peak,AB,AC,AD,BD,CD,attempts,plan,materials}=refined;
  const titles=['A · 전체 최고 정밀도','B · 출시 설정','C · 가까운 장비 보호','D · 중간 정밀도 추가'];
  const cost={A:AB.a,B:AB.b,C:AC.b,D:AD.b};
  const labels={camp:'기준 경로',cabin:'반대편 대각선',stair:'낮은 시점',panel:'손전등 끔',track:'책상 가까이'};
  const cards=$('focus-photos'),zones=$('zones'),choice=$('focus-view');
  const presets=[['전체',50,50,1],['안내문',0,34,3.35],['셔터',49,0,2.55],['물통과 컵',37,66,3.15],['선반',14,26,4.3],['포인터 확대',50,50,3.1]];
  let hover=false,active=0;
  function position(i){
    active=i;hover=i===presets.length-1;
    const [,x,y,factor]=presets[i];
    const [u,v]=[x,y];
    [...zones.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    cards.style.setProperty('--fx',u+'%');cards.style.setProperty('--fy',v+'%');cards.style.setProperty('--fz',factor);
  }
  for(const [i,[label]] of presets.entries()){
    const b=make('button',label,'quiet');b.onclick=()=>position(i);zones.append(b);
  }
  for(const [k,label] of Object.entries(labels))choice.add(new Option(label,k));
  function show(){
    const scene=choice.value,group=views[scene],metric=peak[scene],timed=scene==='camp';
    cards.replaceChildren();
    for(const [i,k] of [...'ABCD'].entries()){
      const card=make('article'),link=make('a'),img=make('img');
      link.href=asset(group.keys[k]);link.target='_blank';link.rel='noopener';
      img.alt=titles[i]+' · '+labels[scene];img.src=link.href;link.append(img);
      link.onpointermove=e=>{
        if(!hover)return;
        const b=link.getBoundingClientRect();
        cards.style.setProperty('--fx',100*(e.clientX-b.left)/b.width+'%');
        cards.style.setProperty('--fy',100*(e.clientY-b.top)/b.height+'%');
      };
      const line=make('p'),label=i?'A와 큰 차이 '+perc(group.diff[k].over20):'화질 기준';
      if(timed)line.append(make('strong',score(cost[k])),document.createTextNode(' · '));
      line.append(document.createTextNode(label));
      card.append(link,make('h3',titles[i]),line);cards.append(card);
    }
    const number=timed?14:4;
    const spans=['B','C','D'].map(k=>k+' '+perc(metric[k])).join('　·　');
    $('focus-outcome').innerHTML='이 경로의 '+number+'개 시점에서 A와 크게 달랐던 픽셀 비율의 최댓값은 <b>'+spans+'</b>입니다.';
    text('focus-validation','사진은 '+(group.at+1)+'번째 프레임이며 각 사진의 수치는 그 한 장에서 계산했습니다. '+(timed?'처리 시간은 준비 후 12프레임씩 그린 별도 구간의 중앙값입니다.':'이 각도는 화질 확인에만 사용했습니다.')+' 확대할 부분을 선택하거나 사진을 눌러 원본을 확인하세요.');
    for(const [i,b] of [...zones.children].entries())b.hidden=!timed&&i>0&&i<5;
    position(timed||hover?active:0);
  }
  choice.onchange=show;
  text('focus-plan','출시 설정에서는 안내문과 셔터에 어두운 얼룩이 겹쳐 보였습니다. C에서는 2.5m 이내의 장비를 최고 정밀도로 그렸습니다. D에서는 '+plan.names.length+'종의 장비에 표면 방향과 음영, 인쇄 위치를 보존하는 중간 단계를 넣었습니다. C와 D 모두 주 카메라에만 적용했습니다.');
  const caption=$('focus-method');
  const cycle=cycles.cost;
  if(demo){
    const v=demo.rows[0];$('refined-json').hidden=false;
    text('focus-rtx','Chrome 새 탭에서 RTX 5080의 540p 성능 모드로 출시 설정과 D를 '+v.samples+'쌍 비교했습니다. 처리 시간은 '+v.a.toFixed(3)+' → '+v.b.toFixed(3)+' ms였습니다. 두 조건의 갱신 속도는 '+v.pace.A.fps.toFixed(1)+' → '+v.pace.B.fps.toFixed(1)+' FPS였습니다. '+(v.clear?'':'쌍별 편차가 커서 차이를 확정하기 어렵습니다.'));
  }
  text('focus-extra','별도의 RTX 비교에서 한 번에 64프레임씩 그려 '+cycle.samples+'쌍을 재측정했습니다. 출시 설정 '+cycle.a.toFixed(3)+' ms, D '+cycle.b.toFixed(3)+' ms입니다. 쌍별 차이 '+Math.abs(cycle.pct).toFixed(1)+'%와 같은 설정끼리 측정한 대조군 경계 '+cycles.noise.toFixed(1)+'%를 비교했습니다. '+(cycles.consistent?'시간 측정이 판정 기준을 통과했습니다.':'추가 비용은 이 장치에서 판정 기준을 통과하지 못했습니다.'));
  caption.innerHTML='네 조건을 서로 순서를 바꿔 '+CD.samples+'묶음 비교했습니다. D는 C보다 <b>렌더링 시간이 '+CD.pct.toFixed(1)+'% 짧았고</b> B보다 <b>'+Math.abs(BD.delta).toFixed(2)+' ms</b> 더 들었습니다. 안내문 하단과 물통 라벨에 작은 차이가 남았습니다. D가 추가로 쓰는 인덱스는 '+(materials/1048576).toFixed(2)+' MiB입니다. '+attempts+'가지 후보 중 한 가지를 선택한 후 네 각도에서 따로 확인했습니다. 다른 장소와 장치에서도 같은 비율이 보장되지는 않습니다.';
  const trial=focus.rows.find(t=>t.scene==='camp');
  text('focus-intro','초기 3조건 비교의 처리 시간은 A '+score(trial.AB.a)+', B '+score(trial.AB.b)+', C '+score(trial.AC.b)+'였습니다. D를 추가하면서 A·B·C도 함께 다시 측정했습니다. 위 사진에는 나중에 측정한 네 조건의 결과를 표시했습니다. 정식 게임에는 B가 적용돼 있습니다.');
  show();
}
function fromTab(){
  if(!visible)return;
  $('live-check').hidden=false;$('to-live').hidden=false;
  const chip=visible.gpu.split('Direct3D')[0].replace(/^ANGLE\s*\([^,]*, /,'').replace(/ \(0x[a-fA-F0-9]+\)/,'').trim();
  text('live-caption',chip+' · '+visible.layout.w+' × '+visible.layout.h+' · 조건별 '+visible.repeats+'쌍입니다. 같은 탭에서 한쪽씩 번갈아 실행했으며 위의 독립 측정과 따로 집계했습니다.');
  for(const row of visible.rows){
    const {m,s}=unpack(row.id);
    const tr=make('tr');
    for(const value of [s[0]+' · '+m.name,row.a.toFixed(2),row.b.toFixed(2),sign(row.pct),row.wins+' / '+row.samples,perc(row.over20)])tr.append(make('td',value));
    $('live-data').append(tr);
    if(row.pace){
      const {A,B}=row.pace;
      const desc=t=>t.fps.toFixed(1)+' FPS · P95 '+t.p95.toFixed(1)+' ms';
      const pace=$('live-pace');
      const gain=100*(B.fps-A.fps)/A.fps;
      const comment=Math.abs(gain)<3?'화면 갱신 속도는 양쪽이 비슷했습니다. 한 프레임의 여유 시간을 판단할 때 처리 비용을 따로 확인하세요.':
        '브라우저 갱신 속도는 B에서 '+Math.abs(gain).toFixed(1)+'% '+(gain>0?'높았습니다.':'낮았습니다.');
      const noise=visible.controls?' 같은 설정을 반복한 대조군 '+visible.controls+'쌍의 절감률 절댓값은 90번째 백분위에서 '+visible.noise.toFixed(1)+'%였습니다.':'';
      text('live-observation',s[0]+'의 처리 시간은 쌍별 중앙값 기준으로 '+Math.abs(row.delta).toFixed(2)+' ms '+(row.delta>=0?'줄었습니다. ':'늘었습니다. ')+comment+noise);
      pace.append(make('b','화면 갱신 · 한쪽당 '+A.frames+'구간'),make('span','A　'+desc(A)),make('span','B　'+desc(B)));
    }
  }
  $('fresh').href='bench.html?start=1&pairs='+visible.repeats+'&display='+visible.display;
}
function methodTrials(){
  if(!single)return;
  $('separate').hidden=false;
  const {rows,noise,controls,repeats}=single;
  const select=id=>rows.find(row=>row.id===id);
  const lod=select('isolated/platform'),batch=select('batch/platform'),depth=select('depth/camp');
  const pairs=rows.length*repeats;
  text('single-caption','두 번째 탭에서는 '+rows.length+'건을 '+fmt(pairs)+'쌍으로 나눠 비교했습니다. 같은 설정을 반복한 대조군 '+controls+'쌍의 절감률 절댓값은 90번째 백분위에서 '+noise.toFixed(2)+'%였습니다.');
  const lesson=(row,note)=>{
    const el=make('section');
    el.append(make('b',sign(row.pct)+'　'+(row.clear?(row.pct>0?'시간 절감':'시간 증가'):'판단 보류'),row.clear?(row.pct>0?'good':'bad'):''),make('p',note));
    $('lessons').append(el);
  };
  lesson(lod,'승강장 그리기 요청은 양쪽 모두 약 '+fmt(lod.A.calls)+'회였습니다. 화면 크기에 따라 정밀도를 조절해 삼각형 수를 '+fmt(lod.A.tris/10000)+'만 개에서 '+fmt(lod.B.tris/10000)+'만 개로 줄였습니다.');
  lesson(depth,'배급대에서 깊이를 먼저 그리니 요청은 '+fmt(depth.A.calls)+'회에서 '+fmt(depth.B.calls)+'회로 늘었고 뒤에 가려지는 재질의 계산이 줄었습니다.');
  lesson(batch,'같은 재질을 묶어 승강장 요청을 '+fmt(batch.A.calls)+'회에서 '+fmt(batch.B.calls)+'회로 줄였습니다. 독립 측정과 이 탭에서 시간 변화 방향이 달랐고 두 번 모두 대조군 변동 범위 안이었습니다.');
  for(const r of rows){
    const {m,s,method}=unpack(r.id),tr=make('tr'),control=method==='control';
    const status=control?'control':!r.clear?'mixed':r.pct>0?'win':'cost';
    for(const v of [s[0]+' · '+m.name,r.a.toFixed(3),r.b.toFixed(3),sign(r.pct),r.wins+' / '+r.samples,perc(r.over20),labels[status]]){
      tr.append(make('td',v,control?'control-cell':v===labels[status]?style(status):''));
    }
    $('single-data').append(tr);
  }
  const {A,B}=lod.pace;
  const show=x=>x.fps.toFixed(1)+' FPS · P95 '+x.p95.toFixed(1)+' ms';
  $('single-pace').append(make('b','정밀도 분리 · 한쪽당 '+A.frames+'구간'),make('span','A　'+show(A)),make('span','B　'+show(B)));
  text('single-tip','쌍별 절감률의 중앙값을 사용했습니다. 대조군의 경계와 2%, 중앙절대편차의 두 배를 모두 넘고 75% 이상의 쌍과 두 순서의 중앙값이 같은 방향일 때 시간 차이를 표시합니다. 독립 실행 간 일관성은 위의 전후 비교에서 확인하세요.');
  $('retry-methods').href='bench.html?suite=tactics&start=1&pairs='+repeats+'&display='+single.display;
}
intro();choose(machine,selected);city();steps();proof();hardware();nearExperiment();fromTab();methodTrials();
