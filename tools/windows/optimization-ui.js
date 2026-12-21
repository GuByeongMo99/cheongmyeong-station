'use strict';
const el=id=>document.getElementById(id);
const put=(id,text)=>el(id).textContent=text;
const insert=(id,markup)=>el(id).innerHTML=markup;
const d=JSON.parse(el('data').textContent);
const f=(n,p=1)=>Number(n).toFixed(p),num=x=>nformat.format(x);
const nformat=new Intl.NumberFormat('ko-KR');
const percent=x=>(x>0?'+':x<0?'−':'')+f(Math.abs(x))+'%';
const diff=(a,b)=>percent(100*(b/a-1));
const range=(a,b,p=1)=>f(a,p)+' → '+f(b,p);
const titles={platform:'승강장 전경',wet:'물에 비친 천장',stairs:'계단 위',breach:'무너진 벽',track:'선로 진입',switch:'배전함',flood:'침수 선로','lit-water':'침수 선로',train:'열차 정면',nose:'열차에 접근',door:'열차 옆문',turn:'돌아서는 길','still-water':'물가에 정지','still-platform':'승강장 정지'};
const devices={rtx:'RTX 5080 · FHD','4k':'RTX 5080 · 4K',amd:'내장 Radeon · 성능'};
const pairNames={display:'기본 창 · 실제 표시',uhd:'4K · 게임 내부',eco:'내장 그래픽 · 게임 내부'};
function select(id,items,choose){
 const buttons=Object.entries(items).map(([key,text])=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=text;
  button.addEventListener('click',()=>{
    for(const b of buttons)b.setAttribute('aria-pressed',b===button?'true':'false');
    choose(key);
  });
  return button;
 });
 el(id).replaceChildren(...buttons);buttons[0].click();
}
function table(id,head,body){
 const tag=(t,v)=>'<'+t+'>'+v+'</'+t+'>';
 const row=(r,t='td')=>tag('tr',r.map(v=>tag(t,v)).join(''));
 insert(id,'<div class="scroll"><table><thead>'+row(head,'th')+'</thead><tbody>'+body.map(r=>row(r)).join('')+'</tbody></table></div>');
 el(id).querySelectorAll('tbody tr').forEach(tr=>Array.from(tr.cells).forEach((c,i)=>c.dataset.label=head[i]));
}
function bars(id,rows,cost=false){
 const top=Math.max(...rows.flatMap(r=>[r.a,r.b]))*1.035;
 const bar=n=>'<i style="width:'+f(100*n/top,3)+'%"></i>';
 insert(id,rows.map(r=>{
   const pct=cost?-r.saved:100*(r.b/r.a-1);
   const places=cost?2:1;
   return '<div class="datum"><div class="title">'+r.name+'<small>'+r.sub+'</small></div>'+
    '<div class="graph" aria-hidden="true">'+bar(r.a)+bar(r.b)+'</div>'+
    '<div class="values">'+f(r.a,places)+'<span>→</span><b>'+f(r.b,places)+'</b></div>'+
    '<div class="delta'+((cost?pct>0:pct<0)?' bad':'')+'">'+percent(pct)+'</div></div>';
 }).join(''));
}
const lab=d.lab.rtx.sites;
const gpuAt=name=>lab.find(t=>t.name===name).gpu;
put('intro','FHD에서 손전등을 켜고 둘러볼 때 GPU가 한 장을 그리는 시간이 열차 정면에서 '+f(gpuAt('train').saved)+'%, 옆문에서 '+f(gpuAt('door').saved)+'% 줄었습니다. 기본 화질의 해상도와 그림자 크기를 유지했습니다.');
function course(key){
 const {old:a,new:b}=d.route[key],display=!!a.pm;
 const [p,q]=[a,b].map(t=>display?t.pm.timing:t.total);
 const [x,y]=[a,b].map(t=>display?t.pm.segments:t.segments);
 el('rain').hidden=key!=='uhd';el('trace').hidden=key!=='display';
 const mode={display:'기본 화질 · 2560 × 1440 창',uhd:'고화질',eco:'성능 모드 · 1280 × 720 창'}[key];
 put('env',(key==='eco'?'내장 Radeon':'RTX 5080')+'  ·  '+mode+'  ·  내부 '+a.render.join(' × ')+'  ·  '+(display?'PresentMon으로 기록한 표시 간격':'화면에 띄우지 않고 F8으로 기록한 간격'));
 const metric=(k,title,unit='',inverse=false)=>{
   const better=inverse?q[k]<=p[k]:q[k]>=p[k];
   return '<div><span>'+title+'</span><strong'+(better?'':' class="worse"')+'>'+f(q[k],inverse?0:1)+unit+'</strong><small>이전 '+f(p[k],inverse?0:1)+unit+'</small><sub>'+(inverse?(q[k]===p[k]?'동일':Math.abs(q[k]-p[k])+'회 '+(better?'감소':'증가')):diff(p[k],q[k]))+'</sub></div>';
 };
 insert('indicators',metric('fps','평균 FPS')+metric('low','하위 1% FPS')+metric('over50','50ms 초과','회',true));
 bars('course',d.topics.map((v,i)=>({name:v,sub:d.ranges[i]+'~'+d.ranges[i+1]+'초',a:x[i].fps,b:y[i].fps})));
 let note='손전등을 켠 8초 동안 평균은 '+range(x[4].fps,y[4].fps)+' FPS, 하위 1%는 '+range(x[4].low,y[4].low)+' FPS였습니다. ';
 if(display){
  note+='같은 실행에서 게임이 집계한 코스 전체 평균은 '+range(a.total.fps,b.total.fps)+' FPS였습니다. 위 그래프는 윈도우가 실제로 표시한 화면을 기준으로 합니다.';
 }else if(key==='eco'){
  note+='성능 모드의 내부 해상도는 두 버전 모두 960 × 540입니다. '+(q.fps<30?'이 내장 그래픽에서는 여전히 평균 30 FPS에 못 미칩니다.':q.low<30?'느린 구간에서는 여전히 30 FPS에 못 미칩니다.':'');
  }else note+='각 버전 2회의 프레임 간격을 합산했습니다. 패키징 전 침수 터널 측정에서 편차가 커서 최종판도 순서를 바꿔 다시 달렸습니다. 이 조건에서는 모니터 표시 간격을 별도로 측정하지 않았습니다.';
 const slower=y.map((q,i)=>q.fps<x[i].fps?d.topics[i]+'('+range(x[i].fps,q.fps)+' FPS)':null).filter(Boolean);
 if(slower.length)note+=' '+slower.join(', ')+' 구간에서는 평균이 낮아졌습니다.';
 put('route-note',note);
 const metrics=(label,r)=>[label,f(r.fps),f(r.low),f(r.p99,2),f(r.max,2),num(r.over50)];
 const info=[metrics('이전 · 전체',p),metrics('최적화 · 전체',q),metrics('이전 · 손전등',x[4]),metrics('최적화 · 손전등',y[4])];
 if(display)info.push(metrics('이전 · 게임 내부',a.total),metrics('최적화 · 게임 내부',b.total));
 table('detail',['구간','평균 FPS','하위 1% FPS','99백분위 ms','최대 ms','50ms 초과'],info);
}
select('modes',pairNames,course);

const displayPair=[d.route.display.old.pm,d.route.display.new.pm];
function renderTrace(){
 const [a,b]=displayPair;
 const top=Math.ceil(Math.max(...displayPair.flatMap(s=>s.timeline.map(r=>r.fps)))/30)*30;
 const x=i=>15*i+7.5,y=n=>190-178*n/top;
 const line=(t,color)=>'<polyline stroke="'+color+'" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill="none" points="'+t.timeline.map((r,i)=>x(i)+','+y(r.fps)).join(' ')+'"/>';
 const lines=Array.from({length:1+top/30},(_,i)=>'<path stroke="#304341" d="M0 '+y(i*30)+' H960"/>').join('');
 insert('scales',Array.from({length:1+Math.floor(top/60)},(_,i)=>'<span style="top:'+y(i*60)/2+'%">'+i*60+'</span>').join(''));
 const area='<rect x="540" y="0" width="120" height="200" fill="#f5c37a18"/>';
 const index=+el('at').value;
 const cursor='<path stroke="#f8ca7b" stroke-width="2" d="M'+x(index)+' 0 V200"/>';
 const marks=displayPair.map((t,i)=>'<circle r="5.5" cy="'+y(t.timeline[index].fps)+'" cx="'+x(index)+'" fill="'+(i?'#88e3be':'#a6b7c2')+'" stroke="#071615" stroke-width="2"/>').join('');
 insert('plot',area+lines+line(a,'#788f99')+line(b,'#88e3be')+cursor+marks);
 const [p,q]=displayPair.map(s=>s.timeline[index]);
 const tag=d.topics[d.ranges.findIndex((n,i)=>i>0&&n>index+.5)-1];
 const stamp=index+'~'+(index+1)+'초 · '+tag;
 el('at').setAttribute('aria-valuetext',stamp);
 insert('time-sample','<b>'+stamp+'</b><span>평균 '+range(p.fps,q.fps)+' FPS</span><span>최장 '+range(p.max,q.max)+' ms</span><span>GPU 활성 '+range(p.gpuMs,q.gpuMs,2)+' ms</span>');
 put('trace-note','제출한 프레임당 GPU가 작업한 시간은 평균 '+range(a.gpuMs,b.gpuMs,2)+' ms였습니다. 제출한 화면 중 윈도우가 표시하지 않은 비율은 '+f(100*a.dropped/a.count)+'%에서 '+f(100*b.dropped/b.count)+'%로 늘었습니다. 표시된 화면은 총 '+num(a.displayChanges)+'장에서 '+num(b.displayChanges)+'장으로 늘었습니다.');
}
el('at').addEventListener('input',renderTrace);
renderTrace();

const uhd=d.route.uhd;
const water=ver=>uhd[ver].separate.map(a=>a[3].fps);
const oldWater=water('old'),newWater=water('new');
put('rerun','손전등을 켜기 전 침수 터널에서 최종 비교 1차는 '+range(oldWater[0],newWater[0])+' FPS, 2차는 '+range(oldWater[1],newWater[1])+' FPS였습니다. 여섯 위치에서 GPU 시간은 '+d.flood.sites.filter(t=>t.gpu.saved>0).length+'곳에서 줄었습니다. 짧은 구간의 결과는 실행 순서와 부하에 따라 달라집니다.');
table('twice',['주행 순서','전체 FPS','하위 1% FPS','침수 터널 FPS','손전등 FPS'],[['1차 · 이전','old',0],['1차 · 최적화','new',0],['2차 · 최적화','new',1],['2차 · 이전','old',1]].map(([label,v,i])=>{
 const test=uhd[v];return [label,f(test.cycles[i].fps),f(test.cycles[i].low),f(test.separate[i][3].fps),f(test.separate[i][4].fps)];
}));
table('water-gpu',['코스 위치','이전 ms','현재 ms','GPU 시간 변동'],d.flood.sites.map(s=>[-s.index+'초',f(s.gpu.old,2),f(s.gpu.now,2),percent(-s.gpu.saved)]));

const movingResults=d.moving.totals;
put('moving-note','두 버전이 같은 위치로 걸어가게 하고 8프레임마다 버전을 바꿔 측정했습니다. 실제 F8 경로를 초당 64단계로 이동하며 발걸음과 물결도 계산했습니다. 아래는 구간 전체 GPU 시간의 평균입니다. 모니터 출력이나 실제 게임 FPS를 뜻하지 않습니다.');
table('moving-data',['구간','이전 ms','현재 ms','변동률','단축된 묶음'],[['침수 터널',movingResults.water],['열차와 손전등',movingResults.lamp]].map(([k,v])=>[k,f(v.before,2),f(v.after,2),percent(-v.saved),v.lower+' / '+v.groups]));
function cost(key){
 const b=d.lab[key];
 const form=s=>s.still?(s.lamp?'정지 · 손전등 켬':'정지 · 손전등 끔'):(s.lamp?'회전 · 손전등 켬':'회전 · 손전등 끔');
 bars('milliseconds',b.sites.map(s=>({name:titles[s.name],sub:form(s),a:s.gpu.old,b:s.gpu.now,saved:s.gpu.saved})),true);
 const get=name=>b.sites.find(t=>t.name===name);
 const edge=get('door'),still=get('still-water'),wet=get('lit-water');
 put('cost-note','옆문에서는 수면이 화면 밖으로 빠져 반사 장면을 그릴 필요가 없습니다. 이곳은 '+f(edge.gpu.saved)+'%, 물에 손전등을 비추며 시선을 돌릴 때는 '+f(wet.gpu.saved)+'% 단축됐습니다. 물가에서 멈춘 경우에는 반사 배경과 손전등 그림자를 재사용해 '+f(still.gpu.saved)+'%를 아꼈습니다.');
 put('procedure','Chrome '+b.browser+'에서 EXE에 내장한 두 HTML을 열고 '+b.devices[0].size.join(' × ')+' 해상도로 비교했습니다. 움직이는 장면은 같은 자리에서 좌우로 시선을 돌리고, 정지 장면은 물결 등 시간만 흐르게 했습니다. 준비 후 각 버전에서 '+b.samples+'장씩 순서를 바꿔 8쌍을 측정했습니다. WebGL GPU 타이머로 그림자, 반사, 후처리를 포함한 한 장당 시간의 중앙값을 구했습니다. 변동률은 각 쌍의 증감률 중앙값이므로 왼쪽 두 수치만으로 계산한 값과 조금 다를 수 있습니다.');
 table('rounds',['위치','조건','이전 ms','현재 ms','변동률','단축된 횟수'],b.sites.map(s=>[titles[s.name],form(s),f(s.gpu.old,3),f(s.gpu.now,3),percent(-s.gpu.saved),s.gpu.faster+' / '+s.valid]));
}
select('devices',devices,cost);
function slide(){
 const value=el('slider').value;
 el('wipe').style.setProperty('--cut',value+'%');
 el('slider').setAttribute('aria-valuetext','이전 '+value+'%, 변경 후 '+(100-value)+'%');
}
el('slider').addEventListener('input',slide);slide();
let photo='rtx',place=d.views[0].id;
function setView(id){
 place=id;
 const shot=d.views.find(s=>s.mode===photo&&s.id===id);
 for(const [image,v] of [['before','old'],['after','new']]){
   const file='views/'+shot.prefix+'-'+v+'.jpg';
   el(image).src=file;el(v+'File').href=file;
   el(image).alt=shot.label+' · '+(v==='old'?'이전':'최적화');
 }
 put('cap',shot.label+' · '+shot.width+' × '+shot.height+' · '+(shot.max===0?'모든 픽셀 일치':'채널별 최대 차이 '+shot.max+'/255'));
}
select('views',Object.fromEntries(d.views.map(t=>[t.id,t.label])),setView);
const imageLabels={rtx:'FHD · 기본','4k':'4K · 고화질',amd:'성능 · 회전 직후',steady:'성능 · 한 프레임 뒤'};
select('photoMode',imageLabels,key=>{photo=key;setView(place)});
table('qa-images',['조건','완전 일치','최대 차이','8단계 초과 픽셀','비교한 픽셀'],Object.entries(imageLabels).map(([key,label])=>{
 const r=d.quality[key].summary;
 return [label,r.identical+' / '+r.pairs+'쌍',r.max+' / 255',num(r.over8),num(r.pixels)];
}));
const stable=d.quality.steady.sites.filter(r=>!r.culled);
const aligned=i=>stable.filter(s=>JSON.stringify(s.mirrors[i].initialMirror)===JSON.stringify(s.mirrors[i].settledMirror)).length;
put('pixel-note','기본과 4K에서 채널별 최대 차이는 1단계입니다. 성능 모드는 움직일 때 반사를 한 프레임까지 재사용합니다. 반사 지도가 필요한 '+stable.length+'곳 중 회전 직후 현재 시점에 맞는 지도는 이전판 '+aligned(0)+'곳, 최적화판 '+aligned(1)+'곳이었습니다. 같은 자세로 한 장 더 그린 뒤 '+stable.length+'곳 모두 시점이 맞았습니다.');
const t=d.tests,z=t.cache.sample,r=d.route.soak.new;
put('repeat','기본 화질에서 코스를 '+r.cycles.length+'번 연속으로 돌았습니다. 총 '+f(r.total.seconds,0)+'초 동안 평균 '+f(r.total.fps)+' FPS, 하위 1% '+f(r.total.low)+' FPS를 기록했습니다. 50ms를 넘긴 프레임은 '+r.total.over50+'개였습니다.');
table('soak',['회차','평균 FPS','하위 1% FPS','50ms 초과','기하 구조','텍스처','셰이더','JS 힙 MiB'],r.cycles.map((q,i)=>{
 const m=r.passes[i].resources;
 return [i+1,f(q.fps),f(q.low),q.over50,m.geometries,m.textures,m.programs,f(r.passes[i].heap)];
}));
const geometry=d.proof;
const mib=n=>f(n/1048576);
const checks=[
 ['실행 중 메모리','시작 직후를 포함해 EXE와 WebView2가 사용한 전용 메모리 표본은 '+num(Math.min(...r.memory))+'~'+num(Math.max(...r.memory))+' MiB였습니다. 이 수치는 그래픽 메모리와 구분합니다. 세 차례의 왕복만으로 장시간 누수 여부를 판정하기는 어렵습니다.'],
 ['모형과 조명 데이터','두 EXE의 내장 자료 '+geometry.blocks+'개가 모두 일치했습니다. 역 모형의 삼각형 '+num(geometry.triangles)+'개를 유지하고, 중복 정점을 공유해 '+num(geometry.vertices)+'개를 '+num(geometry.unique)+'개로 줄였습니다.'],
 ['정점과 인덱스','역 모형의 정점 속성 '+num(geometry.verifiedWords)+'개를 대조해 원본과 같은지 확인했습니다. 가려진 면을 검사하는 데이터를 포함해 해당 버퍼의 크기는 '+mib(geometry.bytesBefore)+' → '+mib(geometry.bytesAfter)+' MiB입니다. 게임 전체의 그래픽 메모리 사용량과는 구분합니다.'],
 ['정지와 이동','물가에 멈춘 44프레임 동안 그림자와 반사 배경을 다시 그리지 않았습니다. 물결은 계속 움직였고, 카메라를 2.5cm 옮기거나 시선을 돌리면 즉시 갱신됐습니다.'],
 ['화질과 조명','화질을 바꿨다가 되돌리고 승강장과 터널을 12회 전환한 후, 같은 시각의 기준 화면과 다시 비교했습니다. 최대 RGB 합계 차이는 '+Math.max(z.cycle.max,z.trip.max,z.restored.max)+'이었습니다.'],
 ['로딩 시간','4K 진단 실행에서 새 버전이 첫 화면을 준비하기까지 처음에는 '+f(uhd.new.launchMs[0]/1000)+'초, 다음에는 '+f(uhd.new.launchMs[1]/1000)+'초가 걸렸습니다. 이전 실행의 캐시 상태에 영향을 받으며, 주행 FPS 집계에서 제외했습니다.'],
 ['압축본 실행','압축을 푼 EXE의 위치 '+t.portable.bookmarks+'곳과 이동, 손전등, 전체 화면 전환을 검사했습니다. 일반 실행에서도 메뉴, FPS 표시, 최소화와 복구, 정상 종료를 확인했습니다.'],
 ['오프라인 검사','Chrome과 Edge에서 각각 15곳을 검증했습니다. 두 브라우저에서 외부 요청과 페이지 오류가 없었습니다. WebGL을 사용할 수 없을 때의 안내와 그래픽 복구도 검사했습니다.'],
 ['자동 검사',t.passed+'개 통과 · 정점 공유, 반사 영역, 그림자 샘플, 물리 충돌, 이동 경로와 기존 조명 자료를 포함합니다.']
];
insert('checks',checks.map(([k,v])=>'<div><b>'+k+'</b><span>'+v+'</span></div>').join(''));
const pc=d.machine,system=d.system;
put('spec',[system.system+' '+system.version,pc.cpu,system.memoryGiB+' GB',...system.displays.map(g=>g.model+' / '+g.driver+' ('+g.width+' × '+g.height+', '+g.hz+' Hz)'),pc.api,'WebView2 '+r.runtime,pc.capture].join('  ·  ')+'. 실제 표시 간격은 기본 창에서 게임 전용 WebView2 그래픽 프로세스 하나를 대상으로 수집했습니다. 기본 창과 내장 그래픽은 버전당 한 번, 4K는 버전당 두 번 주행했습니다.');
const names={precheck:'사전 점검',first:'4K 1차 전',middle:'4K 2차 전',last:'4K 종료 후',screen:'기본 창 전',after:'기본 창 종료 후'};
const batches=Object.entries(d.idle).map(([k,s])=>[names[k],s.rows.map(r=>r[0])]);
const samples=batches.flatMap(r=>r[1]);
if(samples.length){
 put('background','게임을 닫았을 때도 RTX 사용률이 '+Math.min(...samples)+'~'+Math.max(...samples)+'%였습니다. 다른 작업의 부하가 달라질 수 있어 짧은 구간과 1회 주행의 수치는 이 PC의 당시 조건으로 해석해야 합니다.');
 table('idle-table',['게임 미실행 구간','최소','평균','최대'],batches.map(([name,list])=>[name,Math.min(...list)+'%',f(list.reduce((a,n)=>a+n,0)/list.length)+'%',Math.max(...list)+'%']));
}else el('background').hidden=true;
if(d.early){
 const e=d.early.rows;
 insert('early-tests','<h3>검사 도구 수정 전 주행</h3><p>진단 도구가 시작 화질을 잘못 기록하는 문제를 고치기 전의 F8 결과도 남겼습니다. 이 빌드와 최종판의 내장 게임 파일은 동일합니다. 본문의 FPS는 수정한 EXE로 다시 잰 결과입니다.</p><div id="early-table"></div>');
 table('early-table',['게임 내부 FPS','전체','침수 터널','손전등'],[['4K','uhd'],['내장','eco']].map(([name,k])=>[name,...['total','flood','torch'].map(c=>range(e[k+'-old'][c].fps,e[k+'-new'][c].fps))]));
}
insert('hash',[['이전 EXE',d.files.old.sha256],['현재 EXE',d.files.new.sha256],['내장 HTML',d.files.new.html],['배포 ZIP',d.zipSha256]].map(([k,v])=>'<p>'+k+'<br>'+v+'</p>').join(''));
