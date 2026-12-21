// Device pixels, not the CSS dimensions reported by the window manager.
export const modes=[
 {key:'auto',name:'기본',description:'기존 화질을 유지합니다. 큰 화면에서는 약 245만 화소까지 그립니다.'},
 {key:'native',name:'고화질',description:'창 크기에 맞춰 최대 4K까지 그립니다. 외장 그래픽에 권장합니다.'},
 {key:'eco',name:'성능',description:'최대 960 × 540으로 그립니다. 반사와 잔해 표현을 줄여 속도를 높입니다.'}
];
export function raster(width,height,scale=1,small=false,mode='auto'){
  const w=Math.max(1,width),h=Math.max(1,height);
  const max=mode==='eco'?960*540:small?1024000:mode==='native'?3840*2160:2450000;
  const ratio=Math.min(scale,mode==='native'&&!small?4:1.55,Math.sqrt(max/(w*h)));
  return [Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))];
}
export function makeDisplay(view,reviewMode,wake,draw,notice){
  const find=id=>document.getElementById(id);
  const box=find('rate'),button=find('meter-button'),line=find('raster'),canvas=find('scene');
  const select=[...find('quality').querySelectorAll('button')];
  let index=0,last=0,elapsed=0,count=0;
  function paint(){
    const mode=modes[index];
    for(const [i,b] of select.entries())b.setAttribute('aria-pressed',i===index);
    line.textContent=mode.description;
    find('size').textContent=canvas.width+' × '+canvas.height;
    find('pixels').textContent=modes[index].name+'  ·  '+canvas.width+' × '+canvas.height;
    reset();
  }
  function setQuality(name,announce=false){
    const i=modes.findIndex(m=>m.key===name);
    if(i<0)return;
    index=i;
    view.resize(innerWidth,innerHeight,name);
    paint();draw();
    if(announce){
      if(!reviewMode)try{localStorage.setItem('cm.video',name)}catch{}
      notice(modes[i].name+'  ·  '+canvas.width+' × '+canvas.height);
    }
  }
  function resize(){
    view.resize(innerWidth,innerHeight,modes[index].key);
    paint();
  }
  function reset(){
    last=elapsed=count=0;
    if(!box.hidden){find('rate-number').textContent='…';find('frame-ms').textContent='측정 중'}
  }
  function toggle(){
    box.hidden=!box.hidden;
    button.setAttribute('aria-pressed',!box.hidden);
    reset();wake();
  }
  function frame(now){
    if(box.hidden)return;
    if(last>0&&now>last){elapsed+=now-last;count++}
    last=now;
    if(elapsed<590)return;
    find('rate-number').textContent=String(Math.round(count*1000/elapsed));
    find('frame-ms').textContent=(elapsed/count).toFixed(1)+' ms';
    count=elapsed=0;
  }
  if(!reviewMode&&!matchMedia('(pointer:coarse)').matches)try{
    const id=localStorage.getItem('cm.video');index=Math.max(0,modes.findIndex(m=>m.key===id));
  }catch{}
  button.onclick=toggle;
  for(const [i,b] of select.entries())b.onclick=()=>setQuality(modes[i].key,true);
  document.addEventListener('visibilitychange',reset);
  return {frame,resize,reset,toggle,setQuality,next:()=>setQuality(modes[(index+1)%modes.length].key,true),
    get showing(){return !box.hidden},get mode(){return modes[index].key}};
}
