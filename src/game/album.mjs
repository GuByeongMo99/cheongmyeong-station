import {discoveries,CM_SAVE} from './mission.mjs';
const $=id=>document.getElementById(id);
const entries=[...discoveries,
  {name:'두 번의 불빛',text:'저 많은 창 중에 어느 것이 네 불빛인지, 나는 바로 알았다.'},
  {name:'강나루의 저녁',text:'오늘은 막차를 걱정하지 않아도 된다. 내일 첫 배를 같이 타기로 했다.'}
];
const serial=i=>String(i+1).padStart(2,'0');
const key=i=>CM_SAVE+'.photo'+i;

// Copy only a newly earned frame, after WebGL finishes drawing it and
// before the browser presents it. Neither the HUD nor an external camera
// is ever captured. Compress off the frame loop, separately from saves.
export function album({canvas,state,reviewMode,play,open,close}){
  const plates=new Map(),requested=new Set(),revisions=entries.map(()=>0);
  let current=0,order=[];
  const has=i=>i<4?(state().found&(1<<i))!==0:i===4?state().stage===7:state().home;
  function get(i){
    if(!has(i))return '';
    if(!plates.has(i)&&!reviewMode)try{
      const value=localStorage.getItem(key(i));
      if(value?.startsWith('data:image/jpeg;base64,')&&value.length<1600000)plates.set(i,value);
    }catch{}
    return plates.get(i)||'';
  }
  function reset(){
    requested.clear();plates.clear();
    for(let i=0;i<entries.length;i++){
      revisions[i]++;
      if(!reviewMode)try{localStorage.removeItem(key(i))}catch{}
    }
  }
  function request(i){
    if(!reviewMode)requested.add(i);
  }
  function saveFrame(i){
    const rev=++revisions[i];
    const scale=Math.min(1,1072/Math.max(canvas.width,canvas.height));
    const print=document.createElement('canvas');
    print.width=Math.max(1,Math.round(canvas.width*scale));
    print.height=Math.max(1,Math.round(canvas.height*scale));
    const ctx=print.getContext('2d',{alpha:false});
    ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,print.width,print.height);
    print.toBlob(blob=>{
      if(!blob||revisions[i]!==rev)return;
      const reader=new FileReader();
      reader.onload=()=>{
        if(revisions[i]!==rev)return;
        plates.set(i,reader.result);
        try{localStorage.setItem(key(i),reader.result)}
        catch{$('photo-status').textContent='기기 저장 공간이 부족해 새 사진은 이번 실행 중에만 남습니다.'}
        if(!$('journal').hidden)strip();
      };
      reader.readAsDataURL(blob);
    },'image/jpeg',.915);
  }
  function flush(){
    if(!requested.size)return;
    for(const id of requested)try{saveFrame(id)}catch{
      $('photo-status').textContent='사진을 담지 못했습니다. 관찰한 내용은 수첩에 남습니다.';
    }
    requested.clear();
  }
  const thumbs=entries.map(({name},i)=>{
    const b=document.createElement('button'),id=document.createElement('span'),image=document.createElement('img');
    id.textContent=serial(i);image.alt='';image.hidden=true;
    b.append(image,id);b.onclick=()=>browse(i);
    b.setAttribute('aria-label',name+' 사진 보기');b.disabled=true;
    $('contact-sheet').append(b);return b;
  });
  function strip(){
    order=[];
    for(const [i,b] of thumbs.entries()){
      const src=get(i),img=b.firstChild;
      if(src){
        if(img.getAttribute('src')!==src)img.src=src;
        order.push(i);
      }else img.removeAttribute('src');
      b.setAttribute('aria-label',src?entries[i].name+' 사진 보기':'빈 자리 '+serial(i));
      b.disabled=img.hidden=!src;
    }
    $('contact-sheet').hidden=!order.length;
    $('photo-help').textContent=order.length?(state().found===15?'사진을 눌러 크게 보기':'사진 누르기　·　4배로 새 기록 찾기'):'4배로 확대해 화면 가운데에 담기';
  }
  function page(i){
    current=i;
    $('print-no').textContent='청명역　/　'+serial(i);
    $('print-image').src=get(i);
    $('print-image').alt=$('print-title').textContent=entries[i].name;
    $('print-note').textContent=entries[i].text;
    $('print-prev').disabled=$('print-next').disabled=order.length<2;
    $('album').scrollTop=0;
    play('page');
  }
  function browse(i){
    if(!order.includes(i))return;
    open();page(i);
  }
  function flip(delta){
    if(order.length>1)page(order[(order.indexOf(current)+delta+order.length)%order.length]);
  }
  function keydown(c){
    if(c==='ArrowLeft'||c==='KeyA')flip(-1);
    else if(c==='ArrowRight'||c==='KeyD')flip(1);
    else if(/^Digit[1-6]$/.test(c))browse(Number(c[5])-1);
    else if(['Escape','Tab','Space','Enter','KeyV'].includes(c))close();
  }
  $('print-prev').onclick=()=>flip(-1);
  $('print-next').onclick=()=>flip(1);
  $('album-close').onclick=close;
  return {strip,flush,request,reset,keydown,first:()=>browse(order[0])};
}
