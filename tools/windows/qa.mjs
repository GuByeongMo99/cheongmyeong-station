const wait=ms=>new Promise(r=>setTimeout(r,ms));
const next=()=>new Promise(r=>requestAnimationFrame(r));
const clock=()=>performance.now();
const find=id=>document.getElementById(id);
const key=(code,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code,bubbles:true,cancelable:true}));
const tap=c=>{key(c);key(c,false)};
const check=(condition,text)=>{if(!condition)throw Error(text)};
async function until(fn,text,timeout=7500){
 const t=clock();while(!fn()){if(clock()-t>timeout)throw Error(text);await wait(35)}
}
// This path opens the player with its normal controls and HUD, without #review.
export async function smoke(cfg,send,gl){
 const canvas=find('scene'),snapshots=[],changes=[];
 check(!window.review,'instrumented instead of normal game');
 const before=[innerWidth,innerHeight];
 // A live benchmark remembers its quality in the diagnostic profile. Start
 // from a known mode and verify actual button state, even when auto and
 // native render at the same dimensions. Restore the previous mode on exit.
 const quality=[...find('quality').querySelectorAll('button')];
 const selected=()=>quality.findIndex(b=>b.getAttribute('aria-pressed')==='true');
 const original=selected();
 check(quality.length===3&&original>=0,'missing quality selection');
 const select=mode=>{
   for(let i=0;i<3&&selected()!==mode;i++)tap('F2');
   check(selected()===mode,'quality selection failed');
 };
 select(0);
 const photos=(code,name)=>{
  tap(code);
  const c=document.createElement('canvas');c.width=960;c.height=540;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(canvas,0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  let total=0,lights=0;
  for(let i=1;i<pixels.length;i+=4){total+=pixels[i];lights+=pixels[i]>120}
  let mean=total/(c.width*c.height);
  check(mean>5&&mean<240&&lights>8,'empty or blown frame '+name+' mean '+mean);
  const out={name,mean:Math.round(mean*10)/10,lights,width:canvas.width,height:canvas.height};
  snapshots.push(out);
  send({type:'photo',...out,image:c.toDataURL('image/jpeg',.94).split(',')[1]});
 };
 if(find('find-survivor')&&(!find('cover').hidden||!find('portrait').hidden)){
  const save=localStorage.getItem('cm.two-lights.v1');
  if(find('portrait').hidden)find('find-survivor').click();
  await until(()=>!find('portrait').hidden&&document.body.dataset.camera==='portrait','missing outfit');
  check(find('outfit-title').textContent==='한도윤','wrong player');
  tap('KeyZ');await next();
  check(find('outfit-next').textContent==='얼굴','full body');
  tap('KeyE');tap('KeyZ');await next();
  check(find('outfit-next').textContent==='전신','portrait');
  tap('Escape');await until(()=>!find('cover').hidden,'portrait exit');
  check(save===localStorage.getItem('cm.two-lights.v1'),'portrait overwrote save');
  send({type:'survivor',name:find('outfit-title').textContent,first:'player',saveUnchanged:true});
 }
 if(find('cover')&&!find('cover').hidden){
  check(find('play')&&find('wander'),'missing story title');
  find('wander').click();check(document.body.dataset.mode==='free','free mode failed');
 }
 await until(()=>document.body.dataset.camera==='first','starting camera');
 check(!find('free-view').hidden,'free camera button');
 tap('F4');await until(()=>document.body.dataset.camera==='third','third person');
 photos('Digit1','backpack');
 find('free-view').click();await until(()=>document.body.dataset.camera==='first','first person');
 tap('KeyF');await wait(413);
 photos('Digit1','hand-lamp');tap('KeyF');
 check(!find('dialogue')&&!find('meet'),'duplicate NPC controls');
 const start=find('place').textContent;
 const buttons=[...document.querySelectorAll('#places button')];
 check(buttons.length===18,'bookmarks missing');
 for(const b of buttons){
  b.click();check(b.getAttribute('aria-current')==='true','wrong jump');
 }
 photos('Digit1','platform');
 photos('KeyN','tunnel');
 photos('KeyK','water');
 photos('KeyY','train');
 photos('KeyO','gate');
 photos('KeyI','bank');
 photos('KeyX','relief');
 tap('KeyF');check(find('torch').getAttribute('aria-pressed')==='true','torch');
 photos('KeyU','breaker');tap('KeyF');
 tap('KeyN');
 tap('F3');
 await until(()=>Number(find('rate-number').textContent)>0,'FPS overlay');
 const rate=Number(find('rate-number').textContent);
 check(!find('rate').hidden,'missing FPS meter');
 tap('F3');check(find('rate').hidden,'meter did not turn off');
 photos('Digit1','auto');
 for(const [m,mode] of [['native',1],['eco',2],['restored',0]]){
  tap('F2');check(selected()===mode,'wrong F2 state '+m);
  photos('Digit1',m);photos('KeyK','water-'+m);
 }
 const auto=snapshots.find(p=>p.name==='auto');
 check(snapshots.find(p=>p.name==='restored').width===auto.width,'mode did not restore');
 const small=snapshots.find(p=>p.name==='eco');
 check(small.width*small.height<=960*540+960,'eco did not resize');
 check(auto.width<=960||small.width<auto.width,'eco did not lower resolution');
 tap('KeyH');check(document.body.classList.contains('clear'),'hide HUD');tap('Escape');
 tap('Digit1');key('KeyW');await wait(670);key('KeyW',false);
 check(find('place').textContent==='자유 이동','movement failed');
 await wait(170);
 const audio=find('sound').getAttribute('aria-pressed');
 if(audio==='true')tap('KeyM');
 tap('Slash');check(!find('guide').hidden,'guide did not open');
 const position=find('bearing').textContent;
 tap('Escape');
 const sendHost=s=>window.chrome.webview.postMessage(s);
 if(window.chrome?.webview){
  sendHost('fullscreen');
  await until(()=>innerWidth!==before[0]||innerHeight!==before[1],'fullscreen not entered');
  changes.push([innerWidth,innerHeight]);
  await wait(460);sendHost('fullscreen');
  await until(()=>innerWidth===before[0]&&innerHeight===before[1],'fullscreen not restored');
  changes.push([innerWidth,innerHeight]);
  let states=[];
  document.addEventListener('visibilitychange',()=>states.push(document.hidden));
  sendHost('minimize-test');
  await until(()=>states.includes(true)&&!document.hidden,'suspend-resume failed');
  changes.push(states);
 }
 photos('Digit1','resume');
 select(original);
 check(!gl.getError()&&!gl.isContextLost(),'WebGL error');
 send({type:'smoke',snapshots,changes,start,position,rate,audio,bookmarks:buttons.length,quality:[original,selected()]});
 send({type:'end',errors:[]});
}
// Diagnostic batches, excluded from all playable frame-rate numbers.
export async function switches(cfg,send,app,gl,fence){
 const {draw,jump,view,walker}=app;
 const results=[];
 for(const [index,lit] of [[0,false],[13,false],[14,true]]){
   jump(index);view.torch.intensity=lit?48:0;
   const out={index};
   const u=view.uniforms;
   for(const [name,refl,items,wet] of [['normal',true,true,true],['dry',true,true,false],['matte',false,true,true],['clean',false,false,true]]){
     u.showLitter.value=items;u.reflections.value=refl;u.wet.value=wet;
     draw();fence();
     const n=16,t=clock();
     for(let i=0;i<n;i++){walker.turn(i<8?.001:-.001,0);draw(i*.01)}
     fence();out[name]=Math.round(10000*n/(clock()-t))/10;
     await next();
   }
   u.showLitter.value=u.reflections.value=u.wet.value=true;
   results.push(out);
 }
 send({type:'switch',results,gl:gl.getError()});send({type:'end',errors:[]});
}

// Runs on the real uninstrumented game under the isolated StoryChecks
// profile. Use only player inputs. Read the HUD to steer and inspect the
// saved state without replacing or editing individual checkpoints.
export async function storyCheck(task,send,gl){
  const id='cm.two-lights.v1',read=()=>JSON.parse(localStorage.getItem(id)||'null');
  const visible=node=>!find(node).hidden&&!!find(node).getClientRects().length;
  const show=(node,timeout)=>until(()=>visible(node),'missing '+node,timeout);
  const checkPoint=(event,stage)=>{
    const p=read();
    check(p&&p.stage===stage&&gl.getError()===gl.NO_ERROR&&!gl.isContextLost(),event+' was not saved');
    send({type:'checkpoint',event,stage,leg:p.leg,home:p.home,ticket:p.ticket,ashore:p.ashore});
  };
  const plate=i=>{
    const encoded=localStorage.getItem(id+'.photo'+i);
    return encoded?.startsWith('data:image/jpeg;base64,')&&encoded.length>5000;
  };
  async function walkTo(item){
    const begin=clock(),held=new Set();
    const press=(code,on)=>{
      if(on===held.has(code))return;
      if(on)held.add(code);else held.delete(code);
      key(code,on);
    };
    let near=0;
    try{
      while(clock()-begin<32500){
        await next();
        const d=parseFloat(find('course-range').textContent);
        const radians=parseFloat(find('bearing-arrow').style.transform.slice(7))*Math.PI/180;
        const heading=Math.atan2(Math.sin(radians),Math.cos(radians)),angle=Math.abs(heading);
        const usable=visible('interact')&&find('interact').textContent.includes(item);
        const go=!usable&&angle<.51;
        press('KeyW',go);press('ShiftLeft',go&&d>3.5&&angle<.301);
        press('KeyQ',heading<-.025);press('KeyE',heading>.025);
        if(usable&&angle<.066){
          if(!near)near=clock();
          if(clock()-near>.225e3)return;
        }else near=0;
      }
      throw Error('stuck on '+item+' near '+find('course-name').textContent+' '+find('course-range').textContent+' '+find('bearing-arrow').style.transform);
    }finally{for(const code of held)key(code,false)}
  }
  check(!window.review&&visible('cover'),'expected title');
  if(task==='resume'){
    checkPoint('saved after exit',7);
    check(read().ashore&&read().ticket&&plate(4)&&plate(5),'progress missing after restart');
    tap('Enter');await show('afloat');await wait(1641);
    check(find('which-bank').textContent==='강나루','wrong passenger location');
    tap('Tab');await show('chart');find('shore-leave').click();await show('overlay');
    tap('Tab');await show('journal');await show('book-pass');
    for(const i of [4,5]){
      tap('Digit'+(i+1));await show('album');await wait(212);tap('Escape');await show('journal');
    }
    find('book-pier').click();await show('afloat');await wait(1163);
    checkPoint('returned to gangway with both prints',7);
    check(read().ashore&&read().ticket,'no tickets');
    return;
  }
  if(visible('restart')){find('restart').click();find('again').click()}
  else tap('Enter');
  await show('overlay');await wait(430);
  checkPoint('start',0);
  for(const [item,name,stage] of [['수신기','receiver',1],['기록 읽기','ledger',2],['퓨즈 꺼내기','spare',3],['퓨즈 끼우기','fuse',4]]){
    await walkTo(item);tap('Space');await wait(332);
    checkPoint(name,stage);
    if(stage===2){await show('ledger');tap('Space');await show('overlay');tap('KeyF')}
  }
  tap('Space');await show('switchroom');
  for(let n=0;n<12&&read().stage===4;n++){tap('Slash');await wait(121)}
  checkPoint('powered',5);
  await show('overlay');tap('KeyF');
  await walkTo('출구 열기');tap('Space');await wait(1242);checkPoint('open',6);
  await walkTo('송신하기');tap('Space');await show('scope');await wait(1290);
  find('radio-hint').click();
  const df=1015-read().frequency;
  for(let j=0;j<Math.abs(df);j++)tap(df>0?'KeyD':'KeyA');
  await wait(235);check(find('level').textContent==='100%','tuning failed');
  tap('Space');await wait(392);tap('Space');await show('coda');
  await until(()=>plate(4),'lost reply photo',27500);checkPoint('signal',7);
  await until(()=>find('coda').classList.contains('ending')||visible('overlay'),'radio ending',16000);
  if(visible('coda'))tap('Enter');await show('overlay');
  await walkTo('해솔호');tap('Space');await show('afloat');await wait(1522);
  check(read().aboard,'did not embark');tap('Space');
  await until(()=>read().leg===5,'navigation failed',105000);
  checkPoint('arrived',7);
  tap('KeyE');await wait(644);tap('KeyE');
  await show('roll-call',28000);
  check(plate(5)&&read().home,'missing reply from wharf');
  tap('Enter');await wait(1383);
  check(read().ashore,'did not disembark');
  key('KeyW');try{await show('touch-pair')}finally{key('KeyW',false)}
  tap('Space');await show('keepsake');tap('Enter');await wait(536);
  check(read().ticket&&read().ashore&&plate(4)&&plate(5),'missing tickets');
  checkPoint('both tickets and both ending prints',7);
}
