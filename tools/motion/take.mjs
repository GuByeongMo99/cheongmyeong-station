import {session,fileLink} from '../face/node.mjs';
import {scenes,controls} from './path.mjs';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const [file='index.html',out='.work/motion/view',mode='proof',pick='']=process.argv.slice(2);
const hd=mode==='movie',height=hd?1080:640,width=hd?960:600;
mkdirSync(out,{recursive:true});
const info={html:createHash('sha256').update(readFileSync(file)).digest('hex'),fps:60,frames:0,scenes:[],width,height};
await session(async(page,errors)=>{
  await page.goto(fileLink(file)+'#review');
  await page.waitForSelector('body[data-ready="yes"]',{timeout:95000});
  await page.evaluate(()=>{
    const r=review,w=r.walker,v=r.view,d=r.relay,a=v.survivor,c=v.camera;
    r.manualFrames();r.setQuality('native');
    // Use the application collision, gait, gesture and mesh code. Only move
    // the test camera after the body has been evaluated, before drawing.
    window.begin=([name,seconds,x,z,yaw])=>{
      r.light(false);d.travel(false);d.lens.set(true);
      w.place({p:[x,1.63,z],look:[x-Math.sin(yaw),1.63,z-Math.cos(yaw)]});
      if(name==='breath'){
        d.title();document.getElementById('find-survivor').click();
        d.lens.frame(false);document.getElementById('portrait').hidden=true;
      }
      document.body.classList.add('clear');
      document.body.classList.remove('story-clear');
      window.lit=false;
    };
    window.capture=(name,i,commands,save)=>{
      const extra=[];
      for(const a0 of commands){
        const {walk,side,low,sprint,lamp,yaw,pitch,t}=a0;
        if(name!=='breath'){
          w.yaw=yaw;w.pitch=pitch;
          if(lamp!==window.lit){r.light(lamp);window.lit=lamp}
          if(t)(w.control||w.update).call(w,1/60,walk,side,sprint,low,1,r.stepsAt(4+t,extra));
        }else if(t)d.lens.orbit(.27*Math.sin(2.21*t),.062*Math.cos(1.59*t));
        v.drops.advance(t+4);
        w.apply(c);d.draw(t+4);
      }
      if(!save)return;
      const t=i/60,base=w.floor;
      const eye=(x,y,z,h=.904)=>{
        c.position.set(w.x+x,y+base,w.z+z);
        c.lookAt(w.x,base+h,w.z);
        c.updateMatrixWorld();
      };
      if(name==='walk')eye(2.58,.914,-.956+.53*t,.888);
      if(name==='brake')eye(2.04,1.343,2.078,.878);
      if(name==='sprint')eye(2.284,.851,1.761,.814);
      if(name==='stairs')eye(2.233,1.081,1.672,.892);
      if(name==='torch')eye(2.089,1.348,-1.732,.858-.25*w.rig.low);
      v.draw();
      if(!a.stats().shown||v.renderer.getContext().getError())throw Error(name+' missing player at '+i);
      const jpeg=v.renderer.domElement.toDataURL('image/jpeg',.979);
      return {jpeg:jpeg.slice(jpeg.indexOf(',')+1),pos:[w.x,base,w.z,w.rig.gait],camera:c.position.toArray()};
    };
  });
  for(const scene of scenes){
    const [name,len]=scene;
    if(pick&&!pick.split(',').includes(name))continue;
    await page.evaluate(s=>window.begin(s),scene);
    const marks=[],frames=Math.round(len*60),state={name,frames,first:info.frames,marks};
    let pending=[];
    for(let i=0;i<frames;i++){
      const t=i/60;
      pending.push({...controls(name,t),t});
      if(!hd&&i%6!==0&&i!==frames-1)continue;
      const result=await page.evaluate(args=>window.capture(...args),[name,i,pending,true]);pending=[];
      const path=hd?String(info.frames).padStart(5,'0'):name+'-'+String(i).padStart(3,'0');
      const b=Buffer.from(result.jpeg,'base64');
      if(b.length<12500)throw Error('Unexpected blank frame');
      writeFileSync(resolve(out,path+'.jpg'),b);
      if(i%6===0||i===frames-1)marks.push({i,pos:result.pos,camera:result.camera});
      info.frames++;
    }
    info.scenes.push(state);
    console.log(name,frames,marks.at(-1).pos.map(v=>v.toFixed(2)).join(' '));
  }
  assert.deepEqual(errors,[]);
},{width,height});
writeFileSync(resolve(out,'frames.json'),JSON.stringify(info,null,2)+'\n');
