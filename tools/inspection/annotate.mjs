// On a still page Chromium can wait several seconds for idle time while
// encoding a tall phone screenshot. Send a copy to a one-shot worker.
// The preview and both images remain local even on file://.
function pngWorker(){
  self.onmessage=async({data:bitmap})=>{
    try{
      const surface=new OffscreenCanvas(bitmap.width,bitmap.height);
      const target=surface.getContext('2d',{alpha:false,willReadFrequently:true});
      target.drawImage(bitmap,0,0);bitmap.close();
      self.postMessage(await surface.convertToBlob({type:'image/png'}));
    }catch{self.postMessage(null)}
  };
}
async function png(surface){
  if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function'){
    const url=URL.createObjectURL(new Blob(['('+pngWorker.toString()+')()'],{type:'text/javascript'}));
    let worker,timer;
    try{
      worker=new Worker(url);
      const encoded=await new Promise(resolve=>{
        timer=setTimeout(()=>resolve(null),3800);
        worker.onmessage=({data})=>resolve(data);
        worker.onerror=e=>{e.preventDefault();resolve(null)};
        createImageBitmap(surface).then(frame=>worker.postMessage(frame,[frame])).catch(()=>resolve(null));
      });
      if(encoded?.size)return encoded;
    }catch{}finally{clearTimeout(timer);worker?.terminate();URL.revokeObjectURL(url)}
  }
  return new Promise(resolve=>surface.toBlob(resolve,'image/png'));
}

// A review image is composed locally, at the current framing and display
// aspect ratio. No image, project path or pointer location goes online.
export function annotation({canvas,draw,photos,picture,description}){
  const $=key=>document.getElementById(key);
  const pin=$('pin'),clear=$('clear'),save=$('saveImage'),layer=$('pins'),banner=$('status');
  let active=false,timer=0;
  const marks=[];
  function show(s,hold=false){
    clearTimeout(timer);
    banner.className=s?'hint':'';
    banner.textContent=s;
    if(s&&!hold)timer=setTimeout(()=>show(''),2400);
  }
  function paint(){
    layer.replaceChildren();
    clear.disabled=!marks.length;
    for(const [i,{x,y}] of marks.entries()){
      const node=document.createElement('i'),label=document.createElement('b');
      node.style.left=x*100+'%';node.style.top=y*100+'%';
      label.textContent=i+1;node.append(label);layer.append(node);
    }
  }
  function mode(on){
    active=on;
    pin.setAttribute('aria-pressed',String(on));
    canvas.parentNode.classList.toggle('marking',on);
    show(on?'원하는 곳을 눌러 표시하세요. 사진 저장은 ↓ 버튼입니다.':'');
  }
  function clearAll(){
    if(active)mode(false);
    if(marks.length){marks.length=0;paint()}
  }
  pin.onclick=()=>mode(!active);
  clear.onclick=()=>{marks.pop();paint()};
  function put(e){
    if(!active)return false;
    const box=canvas.getBoundingClientRect();
    const x=e.clientX-box.x,y=e.clientY-box.y;
    const index=marks.findIndex(q=>Math.hypot(q.x*box.width-x,q.y*box.height-y)<21);
    if(index>=0)marks.splice(index,1);
    else if(marks.length<8)marks.push({x:x/box.width,y:y/box.height});
    else {show('한 장에 여덟 곳까지 표시할 수 있습니다.');return true}
    paint();show('');return true;
  }
  function image(ctx,box){
    for(const row of document.querySelectorAll('.rowPhotos')){
      if(!row.clientHeight)continue;
      for(const im of row.querySelectorAll('img')){
        const area=im.parentNode.getBoundingClientRect();
        const x=area.left-box.x,y=area.top-box.y,w=area.width,h=area.height;
        ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
        const f=photos.scale*Math.min(w/im.naturalWidth,h/im.naturalHeight);
        const sw=f*im.naturalWidth,sh=f*im.naturalHeight;
        ctx.drawImage(im,x+.5*(w-sw)+photos.x,y+.5*(h-sh)+photos.y,sw,sh);
        ctx.restore();
      }
      const label=row.querySelector('strong');
      if(label.clientHeight){
        const r=label.getBoundingClientRect();
        ctx.fillStyle='#d5dddb';ctx.font='bold 12px "Malgun Gothic",sans-serif';
        ctx.textAlign='center';ctx.fillText(label.innerText,box.width*.5,r.bottom-box.y-3);
      }
    }
  }
  async function output(){
    if(save.disabled)return;
    save.disabled=true;
    const name='청명역_'+picture()+'_수정전후.png';
    show('비교 사진을 만들고 있습니다.',true);
    try{
      if(photos.on)await Promise.all([...document.querySelectorAll('.rowPhotos img')].map(i=>i.decode()));
      const b=canvas.getBoundingClientRect(),w=b.width,h=b.height;
      const scale=Math.min(4,Math.max(1.25,1856/w),3120/w,3280/h);
      const buffer=document.createElement('canvas');
      const head=Math.max(37,Math.min(53,w*.041)),foot=head*1.029;
      buffer.width=Math.round(w*scale);buffer.height=Math.round((h+head+foot)*scale);
      const ctx=buffer.getContext('2d',{alpha:false,willReadFrequently:true});
      ctx.scale(scale,scale);ctx.fillStyle='#151b1c';ctx.fillRect(0,0,w+2,h+head+foot+2);
      ctx.font='bold '+head*.373+'px "Malgun Gothic",sans-serif';ctx.textAlign='center';
      ctx.fillStyle='#edf0ed';ctx.fillText('수정 전',.25*w,head*.666);
      ctx.fillStyle='#f6d398';ctx.fillText('수정 후',.75*w,head*.666);
      ctx.font='bold '+head*.324+'px "Malgun Gothic",sans-serif';
      ctx.fillText('청명역   ·   '+description(),w*.5,head+h+foot*.649,w*.95);
      ctx.translate(0,head);
      draw();
      if(photos.on)image(ctx,b);
      else ctx.drawImage(canvas,0,0,w,h);
      ctx.fillStyle='#171c1c';ctx.fillRect(.5*w-1,0,2,h);
      const radius=w>800?20.5:16;
      ctx.textBaseline='middle';ctx.font='bold 12px Arial';
      for(const [index,{x,y}] of marks.entries()){
        const a=w*x,d=h*y;
        function circle(cx,cy,r){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2)}
        circle(a,d,radius-1);
        ctx.strokeStyle='#271b18';ctx.lineWidth=4.5;ctx.stroke();
        ctx.strokeStyle='#ffcb64';ctx.lineWidth=2.5;ctx.stroke();
        const l=a+(a<radius+11?1:-1)*(radius-2),t=d+(d<radius+11?1:-1)*(radius-2);
        circle(l,t,9.5);ctx.fillStyle='#ffcb64';ctx.fill();
        ctx.lineWidth=1.25;ctx.strokeStyle='#271b18';ctx.stroke();
        ctx.fillStyle='#271b18';ctx.fillText(index+1,l,t+.5);
      }
      const a=document.createElement('a');
      const blob=await png(buffer);
      if(!blob)throw Error('empty result');
      a.download=name;a.href=URL.createObjectURL(blob);
      a.click();show('사진 저장을 요청했습니다.');setTimeout(()=>URL.revokeObjectURL(a.href),40000);
    }catch(e){console.error(e);show('사진을 저장할 수 없습니다. 다시 시도해 주세요.')}
    finally{save.disabled=false}
  }
  save.onclick=output;
  function key(e){
    if(e.repeat)return;
    if(e.code==='KeyP')pin.click();
    if(e.code==='KeyS')save.click();
    if(e.key==='Escape')mode(false);
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();clear.click()}
  }
  return {put,clearAll,key};
}
