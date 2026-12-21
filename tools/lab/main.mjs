import {quick,tactics,judgeLive} from './selections.mjs';
import {installFocus} from './focus.mjs';
import {installRefine} from './refine.mjs';
import {refinedPlan} from './refine-spec.mjs';
import {scenes,methods,displays,suites,unpack} from './design.mjs';
import {summarize,intervalStats,median} from './protocol.mjs';

// The story camera is the ration counter in the encampment.
scenes.camp[0]='야영지 배급대 · 이동';
const $=id=>document.getElementById(id),paint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const wait=async()=>{await paint();await tick()};
const text=(id,s)=>{$(id).textContent=s};
const pct=n=>n===0?'0%':n<.0001?'<0.0001%':n.toFixed(n<.1?4:3)+'%';
const signed=n=>(n>=.05?'+':'')+(Math.abs(n)<.05?0:n).toFixed(1)+'%';
const value=n=>Math.round(n).toLocaleString('ko-KR');
for(const [id,items] of Object.entries({display:displays,method:methods,location:scenes})){
  for(const [key,opt] of Object.entries(items))$(id).add(new Option(opt.label??opt.name??opt[0],key));
}
const params=new URLSearchParams(location.search);
const refined=params.get('refined')==='1',protect=refined||params.get('near')==='1';
function select(id,key){if([...$(id).options].some(o=>o.value===key))$(id).value=key}
select('suite',params.get('suite'));
select('display',params.get('display'));
select('pairs',params.get('pairs'));
select('method',params.get('test'));select('location',params.get('scene')||'platform');
if(params.has('test')||params.has('scene'))$('suite').value='custom';
if(protect){
  select('suite','custom');select('method','lod');select('location','camp');
  if(!params.has('display'))select('display','eco');
  const option=$('suite').selectedOptions[0];option.textContent=refined?'배급대 중간 정밀도':'배급대 근접 보호';
  text('near-note',refined?'A는 출시 설정, B는 13종의 장비에 표면 방향과 음영, 인쇄 위치를 고려한 중간 정밀도를 적용한 실험입니다. 보고서의 B와 D에 해당합니다.':'A는 출시 설정, B는 주 카메라에서 2.5m 이내인 장비만 최고 정밀도로 보호한 설정입니다.');
  $('near-note').hidden=false;
}
$('custom').hidden=protect||$('suite').value!=='custom';
$('cadence').checked=params.get('pace')!=='0';
const single=()=>$('method').value+'/'+$('location').value;
const tests=()=>({
  quick,tactics,
  custom:[single()],cache:suites.cache,geometry:suites.geometry,water:suites.water
}[$('suite').value]);
let bench,busy=true,stop=false,archive,current,zoom=false,showDiff=false,paused=false;
const phase=(msg,step='')=>{text('phase',msg);text('step',step)};
const gpuLabel=s=>s.match(/(?:NVIDIA GeForce|AMD Radeon|Intel\(R\))[^,]*(?= \(0x)/)?.[0]??s.split('Direct3D')[0].slice(0,56);
function lock(value,running=false){
  busy=value;
  for(const el of document.querySelectorAll('.options select,.options input,#run'))el.disabled=value;
  if(protect)$('suite').disabled=true;
  $('export').disabled=value||!archive?.rows.length;
  $('stop').hidden=!running;
  for(const el of document.querySelectorAll('#records button'))el.disabled=value;
  $('diff').disabled=running;$('split').disabled=running;$('zoom').disabled=running;
  if(value){zoom=showDiff=false;mode()}
}
function mode(){
  for(const [k,active] of [['split',!showDiff],['diff',showDiff],['zoom',zoom]])$(k).setAttribute('aria-pressed',String(active));
  for(const k of ['aScreen','bScreen'])$(k).classList.toggle('focus',zoom);
}
function align(e){
  if(!zoom)return;
  const r=e.currentTarget.getBoundingClientRect(),style=$('pair').style;
  style.setProperty('--focus-x',100*(e.clientX-r.x)/r.width+'%');
  style.setProperty('--focus-y',100*(e.clientY-r.y)/r.height+'%');
}
for(const id of ['aScreen','bScreen'])$(id).addEventListener('pointermove',align);
function delta(a,b){
  const d=new Uint8ClampedArray(a.length);
  for(let i=0;i<a.length;i+=4){
    for(let j=0;j<3;j++)d[i+j]=6*Math.abs(a[i+j]-b[i+j]);
    d[i+3]=255;
  }
  return d;
}
function frame(id,source,w,h){
  const canvas=$(id);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const ctx=canvas.getContext('2d',{alpha:false}),im=ctx.createImageData(w,h);
  for(let i=0;i<h;i++)im.data.set(source.subarray(i*w*4,(i+1)*w*4),(h-1-i)*w*4);
  ctx.putImageData(im,0,0);
}
function drawCurrent(){
  if(!current)return;
  const {a,b,id,w,h}=current,{method}=unpack(id);
  const control=method==='control';
  text('aLabel',protect?'출시 설정':control?'동일 설정':method==='isolated'?'최고 정밀도':'기법 끔');
  text('bLabel',showDiff?'색 차이 ×6':protect?(refined?'중간 정밀도':'근접 보호'):control?'동일 설정':method==='isolated'?'화면 기준':'기법 켬');
  frame('aImage',a,w,h);frame('bImage',showDiff?delta(a,b):b,w,h);
}
$('diff').onclick=()=>{showDiff=true;mode();drawCurrent()};
$('split').onclick=()=>{showDiff=false;mode();drawCurrent()};
$('zoom').onclick=()=>{zoom=!zoom;mode()};
const experimentName=m=>refined?'표면 정보를 보존하는 중간 정밀도':protect?'근접 장비 정밀도 보호':m.name;
const experimentNote=m=>protect?'그림자와 반사는 양쪽에서 같은 거리 단계를 유지합니다. 화면에 직접 보이는 물체의 정밀도만 바꿉니다.':m.note;
function title(id){
  const {m,s}=unpack(id);text('scene-title',s[0]);text('test-title',experimentName(m));
  text('why',experimentNote(m));
}
function resetReadout(){
  for(const id of ['aTime','bTime','saving','wins','changes'])text(id,'—');
  for(const id of ['aStats','bStats'])text(id,'측정 대기');
  $('refresh').hidden=true;$('saving').className='';
  text('metric-title','렌더링 시간 절감');
  text('hint','같은 경로에서 한 조건씩 번갈아 그립니다. 측정 중에는 이 탭을 열어 두세요.');
}
function largest(quality){
  return quality.reduce((a,b)=>b.over20>a.over20||b.over20===a.over20&&b.mae>a.mae?b:a);
}
function images(id,indices){
  const found=[];
  const quality=bench.compare(id,indices,(a,b,i,w,h)=>found.push({a,b,i,w,h,id}));
  current=found.find(f=>f.i===largest(quality).i);drawCurrent();
  return quality;
}
function stats(c){
  return '호출 '+value(c.calls)+'회 · 삼각형 '+(c.tris/10000).toFixed(1)+'만';
}
function explainScore(row,s){return judgeLive(row,s,archive?.rows)}
function showRow(row){
  title(row.id);
  const {method,m}=unpack(row.id);
  const s=summarize(row.pairs),d=largest(row.quality),control=method==='control';
  text('aTime',s.a.toFixed(2));text('bTime',s.b.toFixed(2));
  text('aStats',stats(s.A));text('bStats',stats(s.B));
  text('metric-title',control?'같은 설정의 편차':'렌더링 시간 절감');
  text('saving',signed(s.pct));text('wins',s.wins+' / '+s.samples);text('changes',pct(d.over20));
  const {floor,clear,controls}=explainScore(row,s);
  $('saving').className=clear?(s.pct>0?'good':'bad'):'';
  const result=control?'같은 설정을 두 번 그렸을 때의 측정 편차입니다.':
    clear?'B에서 프레임당 시간이 '+Math.abs(s.delta).toFixed(2)+' ms '+(s.pct>0?'줄었습니다.':'늘었습니다.'):
      s.samples<6?'짧은 점검입니다. 기본 또는 정밀 반복으로 확인해 보세요.':'이번 측정만으로 일관된 시간 차이를 확인하기 어렵습니다.';
  const shape=d.peak===0?'비교한 네 프레임의 RGB 값이 모두 같습니다.':'가장 큰 차이를 보인 '+(d.i+1)+'번째 화면입니다. 평균 채널 차이 '+d.mae.toFixed(3)+'/255.';
  text('hint',result+' '+shape);
  text('why',experimentNote(m)+'  ·  중앙절대편차 '+s.mad.toFixed(1)+'%p  ·  이 탭의 판정 경계 ±'+floor.toFixed(1)+'%'+(controls?' (대조군 '+controls+'쌍)':' (대조군 미포함)'));
  $('refresh').hidden=!row.pace?.length;
  if(row.pace?.length){
    const list=letter=>intervalStats(row.pace.filter(x=>x.letter===letter).flatMap(x=>x.dt));
    const a=list('A'),b=list('B');
    const describe=x=>x.fps.toFixed(1)+' FPS · P95 '+x.p95.toFixed(1)+' ms';
    $('refresh').replaceChildren();
    for(const label of ['실제 탭 갱신 간격','A　'+describe(a),'B　'+describe(b),'각 '+a.frames+'구간']){
      const elem=document.createElement('span');elem.textContent=label;$('refresh').append(elem);
    }
  }
}
function records(selected){
  if(!archive?.rows.length)return;
  $('records').replaceChildren();
  for(const [idx,row] of archive.rows.entries()){
    const tr=document.createElement('tr'),{m,s}=unpack(row.id),v=summarize(row.pairs),d=largest(row.quality);
    tr.dataset.row=idx;tr.classList.toggle('selected',idx===selected);
    const add=(v,c='')=>{const td=tr.insertCell();td.textContent=v;td.className=c;return td};
    const pick=document.createElement('button');pick.textContent=s[0];pick.disabled=busy;
    const label=document.createElement('span');label.textContent=experimentName(m);pick.append(label);add('').append(pick);
    const {clear}=explainScore(row,v);
    add(v.a.toFixed(2));add(v.b.toFixed(2));add(signed(v.pct),clear?(v.pct>0?'good':'bad'):'');
    add(pct(d.over20));add(v.wins+' / '+v.samples);
    tr.onclick=()=>{if(!busy)visit(idx)};
    $('records').append(tr);
  }
}
function fail(error){
  if(!stop){$('error').hidden=false;text('error',error.message||String(error))}
  phase(stop?'사용자가 중지했습니다.':'측정을 완료할 수 없습니다.');
  text('online',stop?'대기 중':'확인 필요');
}
async function visit(idx){
  const row=archive.rows[idx];
  lock(true);phase('선택한 화면을 다시 그리는 중');await wait();
  try{
    bench.resize(archive.display);describeGPU();images(row.id,[largest(row.quality).i]);
    showRow(row);records(idx);phase('측정 기록을 보고 있습니다.',archive.layout.w+' × '+archive.layout.h);
    $('compare').scrollIntoView({block:'nearest',behavior:'instant'});
  }catch(e){fail(e)}
  finally{lock(false)}
}
function ready(){
  if(stop)throw Error('측정을 중지했습니다.');

}
async function visible(){
  while(document.hidden){
    paused=true;
    phase('탭이 보일 때까지 대기합니다.');
    await new Promise(resolve=>{
      function change(){if(!document.hidden){document.removeEventListener('visibilitychange',change);resolve()}}
      document.addEventListener('visibilitychange',change);change();
    });
  }
  await wait();ready();if(document.hidden)return visible();
}
function park(){
  $('parking').append($('scene'));
  for(const k of ['aScreen','bScreen'])$(k).style.removeProperty('box-shadow');
}
async function pace(row){
  row.pace=[];
  const sequence='ABBA';
  for(let i=0;i<sequence.length;i++){
    const letter=sequence[i],screen=$(letter==='A'?'aScreen':'bScreen');
    phase('첫 장면의 실제 화면 갱신 측정 · '+letter+' 조건',(i+1)+' / 4');
    screen.insertBefore($('scene'),screen.lastElementChild);
    screen.style.boxShadow='0 0 0 2px var(--on)';
    try{
      await visible();
      const sample=await bench.cadence(row.id,letter,90,()=>stop);
      if(!sample){i--;paused=true;continue}
      row.pace.push({letter,...sample});
    }finally{park()}
  }
}
async function go(){
  if(busy||!bench)return;
  const ids=tests(),display=$('display').value,repeats=Number($('pairs').value),n=12;
  const paceOn=$('cadence').checked;
  stop=paused=false;
  $('error').hidden=true;lock(true,true);resetReadout();
  $('fill').style.width='0%';text('online','측정 중');
  phase('셰이더와 반사 지도 준비 중');await wait();
  try{
    await visible();bench.resize(display);describeGPU();
    archive={...bench.info,refinement:refined?refinedPlan:null,proximity:protect&&!refined?{...globalThis.cmFocus.plan}:null,protocol:globalThis.cmProtocol,start:new Date().toISOString(),display,layout:bench.size(),repeats,n,ids,rows:[],finished:false};
    $('records').replaceChildren();
    for(const [index,id] of ids.entries()){
      const {m,s}=unpack(id);title(id);resetReadout();
      phase(s[0]+' · '+experimentName(m)+' 준비',(index+1)+' / '+ids.length);
      await visible();bench.prime(id,n);
      // Capture for visual inspection outside of every timed section.
      const row={id,pairs:[],quality:images(id,[0,1,6,11])};
      await visible();
      for(let i=0;i<repeats;i++){
        const label=(index+1)+' / '+ids.length+' 장면　·　'+(i+1)+' / '+repeats+' 쌍';
        await visible();phase(s[0]+' · '+(i%2?'B → A':'A → B')+' 순서로 측정 중',label);
        await visible();
        const token=bench.interrupted();
        const p=bench.pair(id,n,i);
        await visible();
        if(token!==bench.interrupted()){i--;paused=true;continue}
        row.pairs.push(p);
        $('fill').style.width=(100*(index+(i+1)/repeats)/ids.length)+'%';
        text('aTime',median(row.pairs.map(t=>t.A.ms)).toFixed(2));text('bTime',median(row.pairs.map(t=>t.B.ms)).toFixed(2));
      }
      showRow(row);
      if(!index&&paceOn){await pace(row);showRow(row)}
      archive.rows.push(row);records(index);
    }
    bench.check();archive.finished=true;archive.end=new Date().toISOString();archive.resumedAfterHidden=paused;
    if(ids.length>1){ // Show the first result again, using the controls collected at the end.
      const first=archive.rows[0];
      images(first.id,[largest(first.quality).i]);showRow(first);records(0);
    }
    phase((ids.length>1?'비교 완료 · 아래 기록에서 다른 장면을 선택할 수 있습니다.':'비교 완료 · 아래에서 원자료를 저장할 수 있습니다.')+(paused?' 탭 전환 중인 측정은 다시 실행했습니다.':''),ids.length+'건  ·  '+(ids.length*repeats)+'쌍');
    text('online','측정 완료');
  }catch(e){fail(e)}
  finally{park();lock(false)}
}
$('stop').onclick=()=>{stop=true;phase('진행 중인 측정을 정리하는 중')};
$('run').onclick=go;
$('export').onclick=async()=>{
  if(!archive)return;
  const data=new Blob([JSON.stringify(archive,null,2)],{type:'application/json'});
  if(params.get('save')==='pick'&&window.showSaveFilePicker){
    try{
      const handle=await window.showSaveFilePicker({suggestedName:'Cheongmyeong-live.json',types:[{description:'측정 원자료',accept:{'application/json':['.json']}}]});
      const out=await handle.createWritable();await out.write(data);await out.close();
      phase('측정 완료 · 원자료를 저장했습니다.',handle.name);return;
    }catch(e){
      if(e.name==='AbortError')return;
      phase('저장 창을 사용할 수 없어 브라우저 다운로드로 저장합니다.');
    }
  }
  const url=URL.createObjectURL(data),link=document.createElement('a');
  link.href=url;link.download='Cheongmyeong-'+archive.display+'-'+archive.start.replace(/[^0-9]/g,'').slice(0,14)+'.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function describeGPU(){
  const {w,h}=bench.size();
  text('chip',gpuLabel(bench.info.gpu));
  text('device',w+' × '+h+' 픽셀 · '+(bench.info.multi?'다중 그리기 지원':'개별 그리기')+' · 동일한 WebGL 2 장치');
}
async function preview(){
  if(!bench)return;
  const id=tests()[0];lock(true);$('error').hidden=true;
  title(id);resetReadout();$('fill').style.width='0%';
  phase('두 조건의 화면을 준비하고 있습니다.');await wait();
  try{
    bench.resize($('display').value);
    describeGPU();images(id,[0]);
    const count=tests().length,k=Number($('pairs').value);
    phase('A와 B를 번갈아 측정합니다. 시작 후 이 탭을 열어 두세요.',count+'건 · '+(count*k)+'쌍');
    text('online','측정 준비 완료');
  }catch(e){fail(e)}
  finally{lock(false)}
}
for(const el of document.querySelectorAll('.options select'))el.onchange=()=>{
  $('custom').hidden=$('suite').value!=='custom';preview();
};
async function start(){
  lock(true);
  try{
    // Discard the old depth sampler before switching the 1024/512 torch map.
    // Otherwise an unlit preview may upload the disposed texture at its old
    // size before the first shadow pass recreates the framebuffer. Runs only
    // in the interactive page on a mode switch, never inside a timed block.
    const source=globalThis.cmSource,create=source.study;
    source.study=async(...args)=>{
      const v=await create(...args),resize=v.resize;
      let previous;
      v.resize=(width,height,mode)=>{
        if(previous!==undefined&&previous!==mode)v.uniforms.shadowTex.value=null;
        previous=mode;return resize(width,height,mode);
      };
      return v;
    };
    if(protect)installFocus();
    if(refined)installRefine();
    const info=await globalThis.cmStart();bench=globalThis.cmBench;
    if(refined){
      const mesh=JSON.parse($('trim-index').textContent);
      await globalThis.cmRefine.load('chosen',mesh,refinedPlan.limit);
      globalThis.cmFocus.plan={against:'shipped',pass:-1};
      globalThis.cmRefine.active='chosen';
    }else if(protect)globalThis.cmFocus.plan={against:'shipped',pass:0,limit:2.5};
    text('fingerprint','게임 '+info.sha.slice(0,10)+' · 측정 '+globalThis.cmProtocol.slice(0,10));
    if(!protect&&!params.has('display')&&(info.touch||/Radeon\(TM\) Graphics|Intel|SwiftShader/.test(info.gpu)))select('display','eco');
    if(!info.multi){
      for(const k of ['batch','isolated'])$('method').querySelector('option[value="'+k+'"]').disabled=true;
      for(const key of ['geometry','tactics'])$('suite').querySelector('option[value="'+key+'"]').disabled=true;
      if(['geometry','tactics'].includes($('suite').value)||['batch','isolated'].includes($('method').value)){
        select('suite','quick');$('custom').hidden=true;
      }
    }
    await preview();
    if(params.get('start')==='1')await go();
  }catch(e){fail(e)}
}
document.addEventListener('visibilitychange',()=>{
  if(busy&&document.hidden){paused=true;text('online','복귀 대기')}
  else if(busy&&bench)text('online','측정 중');
});
if(params.get('cli')!=='1')start();
