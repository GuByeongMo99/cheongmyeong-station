// Camera-only comparison. Render the viewer itself with its two equal
// scissor rectangles. Both halves have one lens, one light and one clock.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const cuts=[
 ['harbour','나루 라디오','스피커 망과 주파수 눈금',-.585,.732,.142,.297,.981,1.186],
 ['chest','공구함','접어 만든 철판과 봉인된 걸쇠',.873,-.506,.438,.169,.968,1.153],
 ['receiver','여울의 수신기','고무 보호대와 송신 버튼',-.891,.834,.266,.261,.947,1.113],
 ['station','강변 교신소','마이크 선과 선국 바늘',.617,-.054,.373,.107,.928,1.672],
 ['locker','열차 퓨즈함','깨진 보호창과 퓨즈 집게',-.57,.45,.28,.149,.947,1.116],
 ['ration','구호 상자','포장 끈 아래 눌린 골판지',-.784,.569,.628,.284,.972,1.124],
 ['case','여행 가방','손잡이와 접힌 짐표',.687,-.692,.352,.189,.991,1.184],
 ['thermos','보온병과 컵','컵의 안쪽과 남은 차',-.74,.476,.253,1.022,.891,1.066]
];
const dir='review/workshop',file=dir+'/index.html',out=dir+'/Cheongmyeong-Comparison.mp4';
const preview=process.argv.includes('--preview'),w=preview?960:1920,h=w*9/16,fps=30,frames=135;
const path='.work/relay/reel';
mkdirSync(path,{recursive:true});
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const chrome=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const errors=[];
try{
  const page=await chrome.newPage({viewport:{width:w,height:h}});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1000))});
  await page.goto(pathToFileURL(resolve(file)).href+'?inspect');
  await page.waitForFunction(()=>window.testScene,null,{timeout:20000});
  await page.addStyleTag({content:'header,footer{display:none!important}body{display:block!important}main{height:87.037vh!important}'});
  await page.evaluate(async({w,h})=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const {renderer:r,draw,load,state}=testScene,src=r.domElement,gl=r.getContext();
    const layer=document.createElement('canvas'),ctx=layer.getContext('2d',{alpha:false});
    layer.width=w;layer.height=h;
    const f=w/1920;
    if(src.width!==w||Math.abs(src.height-940*f)>1)throw Error('comparison stage size');
    const lerp=(a,b,t)=>a+t*(b-a);
    function word(text,x,y,size,color,align='center',weight=600){
      ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
      ctx.font=weight+' '+size*f+'px "Malgun Gothic", sans-serif';ctx.fillText(text,x*f,y*f);
    }
    window.frame=(cut,n,t,alpha)=>{
      const [id,name,focus,left,right,p,q,from,to]=cut;
      if(state.name!==id)load(id);
      const ease=t*t*(3-2*t),a=.786*ease+.214*t;
      state.yaw=lerp(left,right,a);state.pitch=lerp(p,q,a);
      state.scale=lerp(from,to,ease)+.067*Math.sin(t*Math.PI);
      state.y=0;
      if(id==='harbour'||id==='receiver'){
        const u=Math.min(1,t*1.38),far=1-u*u*(3-2*u);
        state.scale=lerp(state.scale,id==='harbour'?.644:.671,far);
        state.y=far*(id==='harbour'?.188:.117);
      }
      if(id==='station'){
        const d=document.querySelector('#tuning input'),u=Math.min(1,Math.max(0,(t-.056)*1.43));
        d.value=String(Math.round(987+28*u+7*Math.sin(u*Math.PI)));
        d.dispatchEvent(new Event('input'));
      }
      draw();
      if(gl.getError()||gl.isContextLost())throw Error('comparison WebGL error');
      ctx.fillStyle='#10181a';ctx.fillRect(0,0,w,h);
      ctx.drawImage(src,0,70*f,w,940*f);
      ctx.fillStyle='#171f21';ctx.fillRect(w*.5-f,0,2*f,1010*f);
      word('수정 전',480,35,27,'#e8ebea');word('수정 후',1440,35,27,'#f6d296');
      word('청명역   /   '+name,43,1045,25,'#f6d296','left');
      word(focus+(id==='station'?'    ·    '+document.querySelector('#tuning output').textContent:''),960,1045,24,'#fcfbf8','center',500);
      word('0'+(n+1)+'   /   08',1877,1045,22,'#d3d8d7','right',500);
      if(alpha<1){ctx.globalAlpha=1-alpha;ctx.fillStyle='#10181a';ctx.fillRect(0,0,w,h);ctx.globalAlpha=1}
      return layer.toDataURL('image/jpeg',.975).split(',')[1];
    };
  },{w,h});
  const ff=preview?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),'-i','pipe:0','-an',
    '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-c:v','libx264','-threads','7','-crf','15','-preset','medium','-movflags','+faststart','-metadata','title=청명역 · 소품 비교',out],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const ended=ff&&once(ff,'close');
  try{
    for(const [i,item] of cuts.entries()){
      for(let k=0;k<frames;k++){
        const pick=[0,67,134].indexOf(k);
        if(preview&&pick<0)continue;
        const alpha=preview?1:Math.min(1,(k+1)/(i===0?13:5),(frames-k)/(i===7?14:5));
        const bytes=Buffer.from(await page.evaluate(input=>window.frame(...input),[item,i,k/(frames-1),alpha]),'base64');
        if(preview)writeFileSync(path+'/'+item[0]+'-'+pick+'.jpg',bytes);
        if(ff&&!ff.stdin.write(bytes))await once(ff.stdin,'drain');
      }
      console.log(item[0],(i+1)*frames/fps);
    }
  }finally{if(ff)ff.stdin.end()}
  assert.deepEqual(errors,[]);
  if(ended){
    assert.equal((await ended)[0],0);
    const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames,width,height,duration,codec_name','-of','json',out],{windowsHide:true})).streams[0];
    assert.equal(+meta.nb_frames,cuts.length*frames);assert.equal(+meta.width,w);assert.equal(+meta.height,h);
    writeFileSync(dir+'/turns.json',JSON.stringify({source:digest(file),video:digest(out),cuts,framesPerPair:frames,fps,meta},null,2)+'\n');
  }
}finally{await chrome.close()}
