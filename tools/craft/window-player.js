// Loaded only on demand, independently of the H.264 movie. Images are
// lossless sheets from the measured post-tonemap frames. Canvas always
// copies whole integer-sized texels and the same crop in both directions.
(()=>{
  const host=$('windows'),area=$('windowPair'),range=$('walkSlider'),play=$('walkPlay');
  const marks=$('walkMarks');
  const prev=$('walkLeft'),next=$('walkRight'),zoom=$('walkZoom'),where=$('walkFrame');
  const {width:w,height:h,count,stepMM,cols,pair}=r.windows;
  const cams=Array.from(area.querySelectorAll('canvas'),canvas=>{
    canvas.width=w;canvas.height=h;
    const box=canvas.parentElement;
    return {canvas,box,ctx:canvas.getContext('2d',{alpha:false}),image:new Image()};
  });
  const text=pair.map(q=>q.ratio.toFixed(3)+'%');
  let first=null,ready=false,scale=1,focus=.5,timer=0,moving=null;
  range.max=count-1;
  let highlight=false;
  function explain(){
    const note=highlight
      ?'수치는 앞뒤 두 장보다 각각 12단계 이상 밝거나 어두운 픽셀 비율입니다. 첫 장과 끝 장은 세 장을 비교할 수 없어 표시가 없습니다.'
      :'사진 위 수치는 바로 앞 프레임과 비교해 밝기가 12단계 이상 바뀐 픽셀 비율입니다.';
    $('walkExplanation').textContent=note+' 수치는 '+w+'×'+h+' 원본 전체를 기준으로 합니다. 좁은 화면과 확대 상태에서는 그중 일부가 보입니다.';
    marks.setAttribute('aria-pressed',String(highlight));
    area.dataset.highlight=String(highlight);
  }
  explain();
  const pulse=$('walkPulse');
  pulse.append('세 장 중 가운데만 앞뒤보다 12단계 이상 밝거나 어두웠던 비율은 ');
  el('strong',pulse,text.join(' → '));
  pulse.append('입니다. 창문을 지나는 가는 물체의 움직임도 이 수치에 들어갑니다.');
  function place(){
    for(const {canvas,box}of cams){
      const extra=Math.max(0,w*scale-box.clientWidth);
      canvas.style.left=Math.round(-extra*focus)+'px';
      canvas.style.top=Math.round(h*(1-scale)*.5)+'px';
      canvas.style.width=w*scale+'px';
      canvas.style.height=h*scale+'px';
    }
  }
  function show(i){
    if(!ready)return;
    i=Math.min(count-1,Math.max(0,i));
    for(const [j,{image,ctx}]of cams.entries()){
      ctx.drawImage(image,(i%cols)*w,Math.floor(i/cols)*h,w,h,0,0,w,h);
      const tag=$(j?'stepNew':'stepOld');
      if(highlight){
        const bytes=r.markers[j][i-1];
        if(bytes===undefined){tag.textContent='—';continue}
        const hits=atob(bytes);
        ctx.fillStyle='rgba(5,15,19,.34)';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#ff9635';
        for(let k=0;k<hits.length;k+=3){
          const id=hits.charCodeAt(k)*65536+hits.charCodeAt(k+1)*256+hits.charCodeAt(k+2);
          ctx.fillRect(id%w,Math.floor(id/w),1,1);
        }
        tag.textContent=(100*hits.length/(3*w*h)).toFixed(3)+'%';
      }else{
        tag.textContent=i?percent(100*pair[j].changed[i-1]/(w*h)):'시작점';
      }
    }
    where.textContent=pad(i+1)+' / '+count+'  ·  '+(i*stepMM/10).toFixed(1)+'㎝';
    range.value=i;range.setAttribute('aria-valuetext',(i+1)+'번째 프레임');
    prev.disabled=i===0;next.disabled=i===count-1;
    if(i===count-1)stop();
  }
  function stop(){
    clearInterval(timer);timer=0;
    play.textContent=+range.value===count-1?'다시 재생':'재생';
  }
  async function load(){
    if(!host.open){stop();return}
    reel.pause();
    if(first){place();return}
    first=Promise.all(cams.map(async({image},j)=>{
      image.src=pair[j].asset;
      await image.decode();
      if(image.naturalWidth!==w*cols||image.naturalHeight!==h*Math.ceil(count/cols))
        throw Error('Wrong image dimensions');
    }));
    try{
      await first;ready=true;
      play.disabled=range.disabled=zoom.disabled=marks.disabled=false;
      place();show(0);
      area.setAttribute('aria-busy','false');
    }catch(e){
      first=null;where.textContent='사진 파일을 확인하세요';
      console.error(e);
    }
  }
  function seek(i){show(i);stop()}
  range.oninput=()=>seek(+range.value);
  prev.onclick=()=>seek(+range.value-1);
  next.onclick=()=>seek(+range.value+1);
  marks.onclick=()=>{
    highlight=!highlight;
    explain();
    const i=+range.value;
    show(highlight&&(i===0||i===count-1)?(i===0?1:count-2):i);
  };
  zoom.onclick=()=>{
    scale=3-scale;
    zoom.setAttribute('aria-pressed',String(scale===2));
    place();
  };
  play.onclick=()=>{
    if(timer){stop();return}
    reel.pause();
    if(+range.value===count-1)show(0);
    play.textContent='일시정지';
    timer=setInterval(()=>show(+range.value+1),50);
  };
  for(const {box}of cams){
    box.onpointerdown=e=>{
      if(!ready||!e.isPrimary||e.button!==0)return;
      const span=w*scale-box.clientWidth;
      if(span<=0)return;
      moving={id:e.pointerId,x:e.clientX,focus,span};
      box.setPointerCapture(e.pointerId);
    };
    box.onpointermove=e=>{
      if(moving?.id!==e.pointerId)return;
      focus=Math.max(0,Math.min(1,moving.focus+(moving.x-e.clientX)/moving.span));
      place();
    };
    box.onlostpointercapture=()=>{moving=null};
  }
  new ResizeObserver(place).observe(area);
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe(host);
  reel.addEventListener('play',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  host.addEventListener('toggle',load);
  host.addEventListener('click',()=>{if(!host.open)stop()});
  if(host.open)load();
})();
