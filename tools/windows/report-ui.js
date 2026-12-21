const d=measurements,T=d.table,vis=['win-fhd','win-fhd-repeat','win-uhd'];
if(T['win-default'])vis.push('win-default');
const $=id=>document.getElementById(id);
const str=(id,s)=>$(id).textContent=s;
const html=(id,s)=>$(id).innerHTML=s;
const f=v=>v.toFixed(1),cnt=v=>v.toLocaleString('ko-KR');
const n=v=>Math.round(v).toLocaleString('ko-KR');
const duration=seconds=>Math.floor(seconds/60)+'분 '+Math.floor(seconds%60)+'초';
const kpi=(title,num,unit,description,color='')=>'<div><dt>'+title+'</dt><dd class="'+color+'">'+num+' <small>'+unit+'</small></dd><small>'+description+'</small></div>';
const row=(title,labels)=>'<tr><th scope="row">'+title+'</th>'+labels.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
const stats=s=>[s.fps.toFixed(2),s.low.toFixed(2),cnt(s.over50)+'회',f(s.max)+' ms'];
const name=(main,sub)=>main+'<small>'+sub+'</small>';
const [one,two,uhd,regular]=vis.map(k=>T[k].pm);
const stutter=two.segments[4];
if(regular){
 str('regular','이 PC에서 처음 열리는 2560 × 1440 크기의 창을 기본 화질로 시험했습니다. 2087 × 1174로 그려 확대했고 실제 출력 평균은 '+regular.timing.fps.toFixed(2)+' FPS, 하위 1%는 '+regular.timing.low.toFixed(2)+' FPS였습니다. 게임 내부에서는 평균 '+f(T['win-default'].total.fps)+' FPS로 기록됐지만, 제출한 '+cnt(regular.count)+'프레임 중 '+cnt(regular.dropped)+'개가 화면에 나오지 않았습니다.');
}
html('summary',kpi(regular?'기본 창 평균':'FHD 창 평균',regular?regular.timing.fps.toFixed(2):f(two.timing.fps)+'–'+f(one.timing.fps),'FPS',regular?'하위 1% '+regular.timing.low.toFixed(2)+' FPS':'기본 화질 · 같은 경로 2회','green')+
 kpi('FHD 창 평균',f(two.timing.fps)+'–'+f(one.timing.fps),'FPS','2차 하위 1% '+two.timing.low.toFixed(2)+' FPS','alert')+
 kpi('4K 전체 화면 평균',uhd.timing.fps.toFixed(2),'FPS','고화질 · 1회 측정','green'));
html('display',vis.map((k,i)=>{
 const mode=T[k],p=mode.pm;
 return row(name(mode.name,mode.size+(i===2?' · 고화질':i===3?' · 1440p 창':' · 기본')),stats(p.timing).concat(cnt(p.dropped)+' / '+cnt(p.count)));
}).join(''));
str('verdict','FHD 2차에서 50ms를 넘긴 '+two.timing.over50+'번 가운데 '+stutter.over50+'번이 열차 옆에서 손전등을 켠 8초에 몰렸습니다.');
function choices(id,names,start,fn){
 const host=$(id);
 const update=i=>{
   Array.from(host.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   fn(i);
 };
 names.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.type='button';b.onclick=()=>update(i);host.append(b)});
 update(start);
}
function displayTrace(i){
 const target=T[vis[i]],p=target.pm,chart=$('chart');
 chart.replaceChildren();
 function select(k){
   const [fps,slow,ms,hits]=p.timeline[k];
   Array.from(chart.children).forEach((b,j)=>{b.setAttribute('aria-current',j===k);b.tabIndex=j===k?0:-1});
   const section=d.topics[d.ranges.findIndex(t=>t>k+.5)-1]||'복귀';
   str('readout',k+'–'+(k+1)+'초 · '+section+'　평균 '+f(fps)+' FPS　최장 '+f(ms)+'\u00a0ms　50ms 초과 '+hits+'회');
 }
 p.timeline.forEach((r,j)=>{
   const b=document.createElement('button');b.type='button';
   b.setAttribute('aria-label',j+'초부터 1초간 최대 간격 '+f(r[2])+'밀리초');
   b.style.setProperty('--h',Math.min(100,r[2]/125*100)+'%');
   b.style.setProperty('--hue',r[2]>50?'var(--warn)':'var(--mint)');
   b.onmouseenter=()=>select(j);b.onfocus=()=>select(j);b.onclick=()=>select(j);
   b.onkeydown=e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();chart.children[(j+(e.key==='ArrowLeft'?63:1))%64].focus()}
   };
   chart.append(b);
 });
 const sig=p.timeline.map(t=>t[3]*200+t[2]);
 select(sig.indexOf(Math.max(...sig)));
 html('sections',p.segments.map((s,j)=>row(name(d.topics[j],d.ranges[j]+'–'+d.ranges[j+1]+'초'),stats(s))).join(''));
 const flip=p.presentMode.join(' · ');
 str('pm-info',target.name+' · '+flip+' · 표시 '+cnt(p.displayChanges)+'프레임 · GPU 작업 평균 '+p.gpuMs.toFixed(2)+' ms · 표시 요청 처리 최장 '+f(p.maxApi)+' ms. 그래프의 구간 경계는 근삿값입니다.');
}
choices('views',vis.map(k=>T[k].name),1,displayTrace);
const innerNames=['EXE · FHD 1차','EXE · FHD 2차','EXE · 4K',...(regular?['EXE · 기본 창']:[]),'EXE · FHD 재검사','EXE · QHD','Chrome · FHD','EXE · 내장 기본','EXE · 내장 성능'];
html('inside',vis.concat(['win-fhd-quiet','win-qhd','chrome-fhd','amd-default','amd-economy']).map((k,i)=>{
 const t=T[k],s=t.total;
 return row(name(innerNames[i],t.size+' · '+(t.adapter==='AMD'?'Radeon':'RTX 5080')),[f(s.fps),f(s.low),cnt(s.over50)+'회',f(t.segments[4].fps)+' FPS',f(s.seconds)+'초']);
}).join(''));
const base=T['amd-default'].total,eco=T['amd-economy'];
str('integrated','기본 화질에서 평균 '+f(base.fps)+' FPS였고, 성능 모드에서는 평균 '+f(eco.total.fps)+' FPS였습니다. 열차 앞은 성능 모드에서도 평균 '+f(eco.segments[4].fps)+' FPS여서 30 FPS를 유지하지 못했습니다.');
const views=[
 ['침수 선로','water','기본 화질 · 레일과 천장의 반사가 수면 위로 이어집니다.'],
 ['침수 선로 · 성능','water-eco','성능 모드 · 같은 위치에서 반사와 작은 자갈 표현을 줄였습니다.'],
 ['승강장','platform','기본 화질 · 승강장에서 본 계단과 침수 선로 방향입니다.'],
 ['승강장 · 성능','eco','성능 모드 · 같은 위치에서 내부 해상도와 잔해 표현을 줄였습니다.'],
 ['4107호','train','터널 끝의 탈선 열차입니다. 손전등을 켜기 직전 화면입니다.']
];
choices('spots',views.map(a=>a[0]),0,i=>{
 const [name,file,cap]=views[i];const url=file+'.jpg';
 $('photograph').src=url;$('photograph').alt=name;$('fullshot').href=url;
 str('photolabel',cap+'　EXE의 3D 화면을 960 × 540으로 저장했습니다.');
});
if(d.lab?.rtx&&d.lab?.amd){
 $('lab').hidden=false;
 choices('cost-views',['RTX 5080','내장 GPU'],0,i=>{
   const card=d.lab[i?'amd':'rtx'];
   const flags=['base','unlit','noReflection','noDebris'];
   const labels=['전체','손전등','반사','잔해와 식물'];
   const cost=entry=>entry.ms.toFixed(2)+' ms';
   str('description',(i?'내장 그래픽 · 성능 모드':'외장 그래픽 · 기본 화질')+' · '+card.render.join(' × ')+' · 한 번에 '+card.samples+'장씩 그려 한 장당 시간을 계산했습니다. 시간이 짧을수록 렌더링 부담이 적습니다.');
   html('cost',card.costs.map(({sec,stats},j)=>row(name(j?'열차 옆문':'열차 앞',sec+'초 지점'),flags.map((flag,k)=>{
      const t=stats[flag];
      return k===0?cost(t):cost(t)+'<small>8회 중 '+t.lower+'회 단축</small>';
   }))).join(''));
   const changes=flags.slice(1).map((key,j)=>{
      const points=card.costs.map(p=>p.stats[key]);
      return {key,label:labels[j+1],frequency:points.reduce((sum,t)=>sum+t.lower,0),score:Math.min(...points.map(t=>t.savedPct)),points};
   }).sort((a,b)=>b.score-a.score);
   const lead=changes[0];
   if(lead.score>=4&&lead.points.every(t=>t.lower>=6)){
     str('interpret',lead.label+' 기능을 껐을 때 양쪽 위치에서 반복해서 시간이 줄었습니다. 같은 회차끼리 짝지어 계산한 단축률의 중앙값은 각각 '+lead.points.map(t=>f(t.savedPct)+'%').join(', ')+'였습니다.');
   } else {
     str('interpret','두 위치에서 일관되게 큰 차이를 만든 단일 기능은 확인하지 못했습니다. 그래픽 항목별로 단축된 횟수와 시간을 함께 봐 주세요.');
   }
 });
}
const s=T.durable;
if(s){
 const counts=s.route,seconds=s.total.seconds;
 const privateMiB=s.privateMB;
 const peak=Math.max(...privateMiB),t0=s.memTimes[0],t1=s.memTimes.at(-1);
 const m=privateMiB.map(q=>q/1024);
 const lm=Math.floor(Math.min(...m)*10)/10-.05,hm=Math.ceil(Math.max(...m)*10)/10+.05;
 const memsteady=m.filter((_,i)=>s.memTimes[i]-t0>=64000);
 const first=memsteady[0],last=memsteady.at(-1);
 const change=(last-first)*1024;
 const trend='처음 64초가 지난 시점부터 마지막까지 전용 커밋은 '+first.toFixed(2)+' → '+last.toFixed(2)+' GiB로 바뀌었습니다. 차이는 '+(change>=0?'+':'−')+n(Math.abs(change))+' MiB입니다. ';
 const count=s.cycles.length;
 const sum=k=>counts.reduce((n,x)=>n+x[k],0);
 const shapeOK=s.cycleShapes.every(a=>JSON.stringify(a)===JSON.stringify(s.geometry));
 str('long-title',duration(seconds)+' 동안 '+count+'회 왕복해 모두 출발점으로 돌아왔습니다');
 str('long-note','기본 화질 '+s.size+' · RTX 5080 · 창을 띄우지 않은 EXE 내부 연속 검사입니다. '+cnt(sum('steps'))+'걸음을 처리했고, 물속 발걸음은 '+cnt(sum('wet'))+'걸음이었습니다. 실행 중단이나 WebGL 컨텍스트 손실은 없었습니다.');
 html('long-stats',kpi('연속 평균',f(s.total.fps),'FPS','하위 1% '+f(s.total.low)+' FPS')+
 kpi('50ms 초과',cnt(s.total.over50),'회','최장 프레임 간격 '+f(s.total.max)+' ms')+
 kpi('전용 커밋 최고치',(peak/1024).toFixed(2),'GiB','게임과 WebView2 하위 프로세스 합계'));
 str('span-memory',m.length+'개 표본 · 세로축 '+lm.toFixed(2)+'–'+hm.toFixed(2)+' GiB');
 const points=m.map((q,j)=>[900*(s.memTimes[j]-t0)/(t1-t0),114-110*(q-lm)/(hm-lm)].map(v=>v.toFixed(2)).join(',')).join(' ');
 html('memory','<path d="M0 4H900M0 59H900M0 114H900" stroke="var(--line)" fill="none"/><polygon points="0,118 '+points+' 900,118" fill="var(--mint)" opacity=".09"/><polyline points="'+points+'" fill="none" stroke="var(--mint)" stroke-width="2" vector-effect="non-scaling-stroke"/>');
 html('memtime',['시작',duration((t1-t0)/2000),duration((t1-t0)/1000)].map(x=>'<span>'+x+'</span>').join(''));
 str('memory-note',trend+(shapeOK?'각 왕복을 마쳤을 때 형상, 텍스처, 셰이더 프로그램 수는 동일했습니다.':'회차에 따라 렌더러에 남은 리소스 수가 달랐습니다.')+' 표본 간격은 약 7초입니다. 전용 커밋은 프로세스에 할당된 전용 메모리이며 이 값 전체가 물리 RAM에 상주하는 것은 아닙니다.');
 if(s.maxTemp&&s.maxBusy)str('gpu-note','연속 주행 중 그래픽카드 전체의 최고 사용률은 '+s.maxBusy+'%, 최고 온도는 '+f(s.maxTemp)+' °C였습니다. 다른 프로그램이 사용한 자원도 포함되므로 게임 단독 사용량을 뜻하지 않습니다.');
 html('cycles',s.cycles.map((c,i)=>row((i+1)+'회',[f(c.fps),f(c.low),cnt(c.over50)+'회',cnt(s.cycleShapes[i].geometries),cnt(s.cycleShapes[i].textures),cnt(s.cycleShapes[i].programs)])).join(''));
}
const normal=d.check.normal;
if(normal){
 html('normal','<b>일반 실행</b><span>진단 옵션 없이 시작해 설정 메뉴와 FPS 버튼을 조작했습니다. '+(normal.after?'창 복구 후에도 '+normal.after.mode+'에서 프레임 계측이 다시 작동했습니다. ':normal.checks.includes('minimize/restore')?'창 최소화 후 복구를 확인했습니다. ':'')+'종료 코드는 0이었습니다.</span>');
}else $('normal').hidden=true;
html('regression','<b>자동 검사</b><span>단위 검사 60개를 통과했습니다. '+(d.check.tunnel?'Chrome과 Edge에서 마우스 고정, 터치 모의 입력과 장면 이동을 시험했습니다. 터널 왕복 검사도 통과했습니다.':'')+'</span>');
if(d.check.loss?.recovered&&d.check.unsupported){
 html('recover','<b>오류 대응</b><span>Edge에서 WebGL을 끄면 한국어 안내가 나타났습니다. 게임 탭의 그래픽 연결을 강제로 끊었을 때는 다시 열어 기본 화질로 터널에 진입했습니다.</span>');
}else $('recover').hidden=true;
str('platform','Windows 11 Home x64 26300 · Ryzen 7 7800X3D · 32 GB · RTX 5080 (32.0.16.2101) · 내장 AMD Radeon Graphics (32.0.21045.35002) · ANGLE D3D11. 윈도우에 표시된 출력 구성은 내장 GPU에 4K 주 모니터, 외장 GPU에 FHD 보조 모니터입니다. 게임 렌더링 장치는 실행별로 확인했습니다.');
str('version','Microsoft WebView2 '+d.source.runtime+' · SDK '+d.source.sdk+' · '+
 (d.check.tunnel?'Chrome '+d.check['test-chrome'].version+' · Edge '+d.check['test-msedge'].version+' · ':'')+
 '테스트용 프로필의 EXE '+vis.length+'회에서 첫 장면을 읽을 수 있을 때까지 '+(Math.min(...vis.map(k=>T[k].launchMs))/1000).toFixed(2)+'–'+(Math.max(...vis.map(k=>T[k].launchMs))/1000).toFixed(2)+'초가 걸렸습니다. 캐시가 있는 상태의 결과입니다.');
html('hash','SHA-256<br>EXE &nbsp;<code>'+d.build.sha256+'</code><br>ZIP &nbsp;<code>'+d.zipSha256+'</code>');
