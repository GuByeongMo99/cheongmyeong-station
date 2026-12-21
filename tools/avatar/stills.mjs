import {session,fileLink} from '../face/node.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [path='index.html',out='review/doyun',width='1920',list='']=process.argv.slice(2);
const select=new Set(list.split(',').filter(Boolean));
mkdirSync(out,{recursive:true});
await session(async(page,errors)=>{
  await page.goto(fileLink(path)+'#review');
  await page.waitForSelector('body[data-ready="yes"],#loading.error',{timeout:90000});
  if(errors.length)throw Error('startup');
  await page.evaluate(()=>{
    const r=window.review;
    r.manualFrames();r.setQuality('native');
    const {relay:d,walker:w,view:s}=r;
    const lens=d.lens;
    window.shoot=name=>{
      const walk=(frames,run=false,low=false,fwd=1,side=0)=>{
        for(let i=0;i<frames;i++){
          w.update(1/60,fwd,side,run,low,1);
          r.draw(3+(i+1)/60,false);
        }
      };
      lens.set(true);d.travel(false);r.jump(0);
      r.light(false);r.draw(1.711,false);
      document.body.classList.add('clear');
      switch(name){
        case 'title':d.title();break;
        case 'fit':case 'full':case 'portrait':case 'back':case 'profile':
          d.title();document.getElementById('find-survivor').click();
          if(name==='full'||name==='profile'||name==='back')lens.frame(true);
          if(name==='back')lens.orbit(360,0);
          if(name==='profile')lens.orbit(182,0);
          if(name==='portrait')lens.frame(false);
          if(name!=='fit')document.getElementById('portrait').hidden=true;
          break;
        case 'story':lens.set(false);d.travel(true);break;
        case 'first':lens.set(false);break;
        case 'play':break;
        case 'front':w.yaw+=Math.PI-.37;break;
        case 'walk':walk(27);break;
        case 'run':walk(31,true);break;
        case 'low':walk(31,false,true,0);break;
        case 'crouch':walk(31,false,true,0);w.yaw+=1.56;break;
        case 'loweyes':lens.set(false);walk(31,false,true,0);w.pitch=-1.423;break;
        case 'lowhand':lens.set(false);walk(31,false,true,0);r.light(true);break;
        case 'sun':w.place({p:[-1.671,1.63,-6.916],look:[-1.81,1.08,-13.101]});break;
        case 'sunback':w.place({p:[-1.671,1.63,-6.916],look:[-1.81,1.08,-13.101]});r.draw(3.2,false);w.yaw-=2.65;break;
        case 'look':lens.set(false);w.pitch=-.95;break;
        case 'tracklamp':lens.set(false);r.jump(11);r.light(true);break;
        case 'bench':w.place({p:[-3.85,1.63,-5.756],look:[-5.4,1.05,-5.66]});break;
        case 'near':case 'picked':case 'carry':case 'carry-fps':
          d.travel(true);
          lens.set(name!=='carry-fps');
          w.place({p:[-4.057,1.63,-5.609],look:[-5.4,1.53,-5.746]});
          r.draw(name==='picked'?1.1:3.536,false);
          if(name!=='near')d.interact();
          break;
        case 'packet':d.travel(true);r.view.uniforms.storyStep.value=1;break;
        case 'tight':case 'tighter':case 'edge':case 'wall':case 'narrow':{
          const x=({tight:-1.85,tighter:-1.85,edge:-1.85,wall:-1.86,narrow:4.47})[name];
          const z=({tight:8.38,tighter:8.81,edge:9.05,wall:9.43,narrow:-23.5})[name];
          const h=x>0?.41:1.63;w.place({p:[x,h,z],look:[x,h,z-5.3]});break;
        }
        case 'cabinet':d.travel(true);r.view.uniforms.storyStep.value=3;r.jump(12);r.light(true);break;
        case 'litfront':r.light(true);w.pitch=.62;break;
        case 'light':r.light(true);break;
        case 'eyes':lens.set(false);w.pitch=-1.421;break;
        case 'boots':lens.set(false);w.pitch=-1.361;r.light(true);break;
        case 'hand':lens.set(false);r.light(true);break;
        case 'wet':r.jump(13);break;
        case 'river':r.jump(16);break;
        case 'tunnel':r.jump(11);break;
        case 'beam':r.jump(11);r.light(true);break;
        case 'stairs':w.place({p:[-8.45,3.596,-13.01],look:[-12.7,4.8,-13.1]});break;
        case 'down':w.place({p:[-8.45,3.596,-13.01],look:[-2.7,.6,-13.1]});break;
        case 'pier':case 'boat':case 'pilot':case 'steer':case 'pilotside':
          d.travel(true);
          d.river.board(5,true,name==='pier');
          if((name==='boat'||name==='pilotside')!==d.river.chase)d.river.key('KeyC',false);
          if(name==='steer')d.river.drag(0,241);
          if(name==='pilotside')d.river.drag(462,-40);
          d.advanceFrame(1.54);break;
      }
      if(!['story','title'].includes(name))document.body.classList.add('clear');
      if(['boat','pier','pilot','steer','pilotside'].includes(name))document.getElementById('afloat').hidden=true;
      r.draw(4.14,false);
      return {view:lens.actual,boom:lens.boom,camera:s.camera.position.toArray(),at:w.x,stats:s.survivor.stats(),yaw:w.yaw};
    };
  });
  const data={};
  for(const name of 'title fit portrait full profile back story first play front walk run low bench light eyes hand boots wet river tunnel beam stairs down pier boat pilot steer pilotside sun sunback crouch look loweyes lowhand tracklamp near picked carry carry-fps packet cabinet litfront tight tighter edge wall narrow'.split(' ')){
    if(select.size&&!select.has(name))continue;
    const info=data[name]=await page.evaluate(n=>shoot(n),name);
    if(name==='title'){
      if(info.stats.enabled||info.stats.visible||info.stats.shown||info.stats.receiver||info.view!=='title')throw Error('avatar on title');
      // The diagnostic profile disables persistent saves. Photograph the
      // title in an ordinary, isolated profile with its real save notice.
      continue;
    }
    await page.screenshot({path:resolve(out,name+'.jpg'),quality:96});
    console.log(name,info.view,info.stats.shown,info.boom.toFixed(2));
    if(errors.length)throw Error('rendering '+name);
  }
  if(data.title){
    await page.goto('about:blank');
    await page.goto(fileLink(path));await page.waitForSelector('body[data-ready="yes"][data-camera="title"]',{timeout:90000});
    await page.waitForTimeout(1300);
    if(!await page.locator('#cover').isVisible()||await page.locator('#portrait').isVisible())throw Error('unexpected portrait');
    await page.screenshot({path:resolve(out,'title.jpg'),quality:96});
  }
  writeFileSync(resolve(out,'views.json'),JSON.stringify(data,null,2));
},{width:+width,height:Math.round(+width*9/16)});
