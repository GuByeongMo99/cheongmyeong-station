// Burned-in Korean titles and captions. No external fonts, networks or
// moving-image libraries. Only the captions and transit line use a 2D canvas.
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {shots,total,FPS} from './sequence.mjs';
import assert from 'node:assert/strict';
const base='.work/film/',proof=process.argv.includes('--proof');
const w=1920,h=1080;
const cues=[
  {from:225,to:424,mode:'main'},
  {from:541,to:713,mode:'line',text:'60m 길이의 승강장을 1인칭으로 걷습니다.'},
  {from:850,to:1075,mode:'light'},
  {from:1082,to:1194,mode:'line',text:'물을 밟으면 발소리가 달라지고 잔물결이 번집니다.'},
  {from:1219,to:1376,mode:'line',text:'벽이 무너진 자리에 약 52cm 두께의 단면이 드러납니다.'},
  {from:1610,to:1719,mode:'line',text:'유리관이 빠진 자리에 전선이 늘어져 있습니다.'},
  {from:1929,to:2071,mode:'line',text:'천장의 철제 격자가 승강장에 그림자를 드리웁니다.'},
  {from:2152,to:2313,mode:'line',text:'승강장 끝의 작은 계단은 선로로 이어집니다.'},
  {from:2350,to:2484,mode:'line',text:'고개를 돌리면 손전등 불빛도 따라 움직입니다.'},
  {from:2778,to:3000,mode:'outro'}
];
const photos=[245,278,323,388,561,671,873,920,954,998,1043,1123,1153,1265,1345,1581,1667,1952,2030,2189,2250,2304,2367,2426,2472,2812,2849,2922];
const cacheKey=(cue,f)=>{
  if(!cue)return 'nothing';
  const a=f-cue.from,b=cue.to-f;
  const stable=cue.mode==='line'?a>=24&&b>=14:
    cue.mode==='light'?a>=18&&b>=13&&(a<52||a>86&&a<129||a>=163):
    a>=62&&(cue.mode==='outro'||b>=23);
  return stable?'cue-'+cue.from+(cue.mode==='light'?a<52?'-0':a<129?'-1':'-2':''):'f'+f;
};
const draw=async ({w,h})=>{
  const paper='#faf7eb',mint='#c4e2ca',accent='#f4d486';
  const lettering=async (name,local,weight)=>{
    const face=new FontFace(name,'local("'+local+'")',{weight});
    await face.load(); document.fonts.add(face);
    if(face.status!=='loaded')throw Error('Missing '+local);
  };
  await Promise.all([
    lettering('Book','Noto Serif KR','100 900'),
    lettering('Sub','Pretendard Medium','500'),
    lettering('Sub','Pretendard SemiBold','600'),
    lettering('Sub','Pretendard Bold','700')
  ]);
  await document.fonts.ready;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
  const cl=t=>Math.min(1,Math.max(0,t));
  const s=t=>cl(t)*cl(t)*(3-2*cl(t));
  const pull=t=>1-Math.pow(1-cl(t),3);
  function fade(a,fn){
    if(a<=0)return;
    c.save();c.globalAlpha*=cl(a);fn();c.restore();
  }
  function stroke(x,y,x1,y1,color,weight=2){
    c.strokeStyle=color;c.lineWidth=weight;
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
  }
  function station(x,y,r,color,filled=false){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle=filled?color:'#17251ffc';
    c.fill();
    if(!filled){
      c.lineWidth=3;c.strokeStyle=color;c.stroke();
    }
  }
  function label(text,x,y,scale,opts={}){
    const {font='Sub',weight=600,space=0,color=paper,align='left',shadow=1}=opts;
    c.save();
    c.fillStyle=color;c.font=weight+' '+scale+'px '+font;
    c.textBaseline='alphabetic';c.textAlign=align;
    c.letterSpacing=space+'px';
    c.textRendering='geometricPrecision';
    if(shadow){
      c.shadowColor='rgba(4,9,6,'+(.66*shadow)+')';
      c.shadowOffsetY=3;c.shadowBlur=12;
    }
    const metrics=c.measureText(text);
    const origin=x+(align==='center'?space*.5:0);
    const l=origin-metrics.actualBoundingBoxLeft,r=origin+metrics.actualBoundingBoxRight;
    if(l<68||r>w-68)throw Error('Outside title safety: '+text+' '+l+', '+r);
    c.fillText(text,origin,y);
    c.restore();
    return metrics.width;
  }
  function shade(direction,strength=1){
    const vertical=direction==='bottom';
    const wash=vertical?c.createLinearGradient(0,h,0,h-351):c.createLinearGradient(w,0,735,0);
    const stops=vertical?[[0,.88],[.24,.77],[.5,.55],[.75,.172],[1,0]]:
         [[0,.74],[.15,.72],[.36,.65],[.58,.49],[.78,.19],[1,0]];
    for(const [t,value] of stops)wash.addColorStop(t,'rgba(4,13,12,'+value*strength+')');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
  }
  function main(a,b,outro){
    const last=outro?1:s(b/23);
    const cx=1412,cy=outro?479:514;
    fade(s(a/21)*last,()=>shade('right',outro?1.08:1.0));
    fade(last,()=>{
      const travel=pull((a-2)/32);
      fade(s((a-2)/21),()=>{
        label('CHEONGMYEONG',cx,cy-154+(1-travel)*9,28,
          {weight:600,align:'center',space:10.3,color:mint});
      });
      fade(s((a-6)/25),()=>{
        label('청명역',cx,cy+44+19*(1-pull((a-6)/36)),176,
          {font:'Book',weight:650,align:'center',space:19});
      });
      const rail=pull((a-13)/34);
      const row=cy+109;
      fade(s((a-13)/13),()=>{
        for(const dir of [-1,1])stroke(cx+dir*14,row,cx+dir*(14+254*rail),row,'#bddbc2',2.1);
        station(cx,row,6.7,accent,true);
      });
      fade(s((a-22)/21),()=>{
        label(outro?'브라우저에서 직접 걸어 보세요':'직접 걸어 보는 3D 폐지하철역',
          cx,cy+189+12*(1-pull((a-22)/25)),43,
          {weight:500,space:1.4,align:'center'});
      });
      if(outro){
        fade(s((a-36)/26),()=>{
          const row=cy+269;
          const controls=[['WASD','이동'],['마우스','둘러보기'],['F','손전등']];
          let pos=cx-272;
          for(const [key,action] of controls){
            pos+=label(key,pos,row,31,{weight:700,color:mint,space:.58})+13;
            pos+=label(action,pos,row,31,{weight:500,space:-.41})+40;
          }
        });
      }
    });
  }
  function caption(a,b,text){
    const end=s(b/14);
    fade(s(a/13)*end,()=>shade('bottom',.96));
    fade(end,()=>{
      const row=962,k=pull(a/20);
      fade(s(a/12),()=>{
        stroke(118,944,118+51*k,944,mint,3);
        station(118+51*k,944,7,accent,true);
      });
      fade(s((a-4)/15),()=>label(text,196+12*(1-pull(a/24)),row,49,
        {weight:600,space:-.58,shadow:1.18}));
    });
  }
  function comparison(a,b){
    const s1=s((a-52)/34),s2=s((a-129)/34),end=s(a/18)*s(b/13);
    const markers=[136,468,848],parts=['회색 모형','재질과 햇빛','벽과 바닥에 반사된 빛'];
    const lit=[1-s1,s1-s2,s2],y=884;
    fade(end,()=>{
      shade('bottom',1.09);
      stroke(markers[0],y,1268,y,'#cee5d578',2.2);
      const x=markers[0]+s1*(markers[1]-markers[0])+s2*(markers[2]-markers[1]);
      stroke(markers[0],y,x,y,mint,3.2);
      markers.forEach((m,j)=>{
        station(m,y,6.6,mint);
        fade(.58+.42*lit[j],()=>label(parts[j],m-10,968,45,
          {weight:600,color:paper,space:-.48}));
      });
      station(x,y,10,accent,true);
    });
  }
  window.paint=async({f,cue,picture})=>{
    c.clearRect(0,0,w,h);
    if(picture){
      const im=new Image(); im.src='data:image/jpeg;base64,'+picture;
      await im.decode();c.drawImage(im,0,0,w,h);
    }
    if(cue){
      const a=f-cue.from,b=cue.to-f;
      if(cue.mode==='main'||cue.mode==='outro')main(a,b,cue.mode==='outro');
      if(cue.mode==='line')caption(a,b,cue.text);
      if(cue.mode==='light')comparison(a,b);
    }
    return (picture?canvas.toDataURL('image/jpeg',.965):canvas.toDataURL('image/png')).split(',')[1];
  };
  return [...document.fonts].map(f=>f.family+' '+f.weight+' '+f.status).join(' | ');
};
mkdirSync(base+'story',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
try{
  const page=await browser.newPage({offline:true,viewport:{width:w,height:h}});
  console.log(await page.evaluate(draw,{w,h}));
  const encoder=proof?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','png','-r',String(FPS),'-i','pipe:0',
    '-an','-vf','format=argb','-c:v','qtrle',base+'words-part.mov'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
  const done=encoder?once(encoder,'close'):null;
  const cache=new Map();
  const timeline=proof?photos:Array.from({length:total},(_,f)=>f);
  try{
    for(const f of timeline){
      const cue=cues.find(item=>f>=item.from&&f<item.to);
      const key=cacheKey(cue,f);
      let frame=cache.get(key);
      if(!frame){
        let picture;
        if(proof){
          const shot=shots.find(s=>f>=s.start&&f<s.start+s.frames);
          const i=Math.min(4,Math.round((f-shot.start)/(shot.frames-1)*4));
          picture=readFileSync(base+'proof/'+shot.id+'-'+i+'.jpg','base64');
        }
        const jpg=await page.evaluate(v=>window.paint(v),{f,cue,picture});
        frame=Buffer.from(jpg,'base64');
        if(!proof&&!key.startsWith('f'))cache.set(key,frame);
      }
      if(proof)writeFileSync(base+'story/type-'+f+'.jpg',frame);
      else if(!encoder.stdin.write(frame))await once(encoder.stdin,'drain');
      if(f%300===0)console.log('Type',f,'/',total);
    }
  }finally{encoder?.stdin.end()}
  if(done){
    assert.equal((await done)[0],0);
    const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',base+'words-part.mov'],{windowsHide:true})).streams[0];
    assert.equal(+meta.nb_frames,total);assert.equal(meta.pix_fmt,'argb');assert.equal(meta.width,w);
    renameSync(base+'words-part.mov',base+'words.mov');
    writeFileSync(base+'cues.json',JSON.stringify({w,h,total,FPS,cues},null,2)+'\n');
  }
  console.log(timeline.length,'caption frames');
}finally{await browser.close()}
