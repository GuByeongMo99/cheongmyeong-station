// Paired images use the shipping renderer, in world metres. No masks,
// exposure correction, framing changes or extra lights between takes.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {pierWorld} from '../../src/scene/pier-plan.mjs';
import {trainTransform} from '../../src/game/mission.mjs';
import * as T from 'three';
const [file='index.html',dir='review/workshop/after',selection='all',resolution='1280',spp='4']=process.argv.slice(2);
const width=+resolution,height=Math.round(width*.88),t=8.121;
const train=(x,y,z)=>new T.Vector3(1.442+z,1.469+y,-.673-x).applyMatrix4(trainTransform).toArray();
const poses={
  receiver:[[-4.616,1.047,-5.089],[-5.49,.666,-5.753],3.155,0],
  receiverWide:[[-3.62,1.45,-4.933],[-5.5,.741,-5.843],1.42,0],
  chest:[[-2.795,.844,-21.987],[-4.047,.271,-21.906],1.51,1,21],
  ration:[[-2.886,1.066,-21.963],[-4.057,.618,-21.88],2.006,1,19],
  chestWide:[[-2.021,1.42,-20.593],[-4.518,.621,-21.521],1.23,1,31],
  spare:[train(-.193,.094,1.103),train(0,.002,.096),1.86,2,32],
  spareWide:[train(.352,.191,1.445),train(-.023,.104,.075),1.161,2,48],
  empty:[train(.238,.185,.963),train(0,.012,.098),1.631,3,38],
  station:[[-30.334,10.415,-17.19],[-31.94,9.935,-16.672],1.285,6],
  stationWide:[[-29.674,10.47,-15.73],[-31.901,10.156,-16.801],1.144,6],
  harbour:[pierWorld(.996,5.37,1.731),pierWorld(1.375,4.967,.635),2.93,7],
  harbourWide:[pierWorld(.934,5.697,2.216),pierWorld(1.416,5.04,.64),1.674,7],
  luggage:[pierWorld(-6.596,5.346,1.89),pierWorld(-6.54,4.714,3.046),1.337,7],
  case:[pierWorld(-.529,5.521,2.067),pierWorld(.112,4.989,.561),2.28,7],
  caseWide:[pierWorld(-.609,5.883,2.578),pierWorld(.631,5.041,.586),1.526,7],
  thermos:[pierWorld(2.137,5.543,1.721),pierWorld(1.769,4.989,.596),2.827,7]
};
const keys=selection==='all'?Object.keys(poses):selection.split(',');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
mkdirSync(dir,{recursive:true});
try{
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e);console.log(e)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,2500))}});
  await page.goto(pathToFileURL(resolve(file)).href+'#review');
  await page.waitForFunction(()=>window.review,null,{timeout:75000});
  await page.evaluate(()=>{review.manualFrames();review.setQuality('native')});
  for(const key of keys){
    if(!poses[key])throw Error('Unknown camera '+key);
    const frame=await page.evaluate(({pose:[p,look,z,step,beam=0],t,num})=>{
      const {renderer:r,camera:c,uniforms:u,torch,drops,valley,draw}=review.view;
      const canvas=r.domElement,out=document.createElement('canvas'),ctx=out.getContext('2d',{alpha:false});
      const W=out.width=canvas.width,H=out.height=canvas.height;
      const dock=step===7;
      u.storyStep.value=step;u.gridPower.value=Number(step>=5);u.gateTravel.value=Number(step>=6);
      u.answerAge.value=dock?60:-1;u.dusk.value=+dock;u.homeSignal.value=dock?6:-1;
      torch.intensity=beam;drops.advance(t);c.zoom=z;c.updateProjectionMatrix();
      if(dock)valley.boat.frame({d:279.693,s:83.29,yaw:1.57,speed:0,turn:0,surge:0,helm:0,throttle:0,rpm:0,leg:5},c,{yaw:0,pitch:0,chase:false},t);
      c.position.set(...p);c.rotation.order='YXZ';c.lookAt(...look);
      draw();
      const samples=num===4?[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]]:[[0,0]];
      for(const [i,[x,y]] of samples.entries()){
        c.setViewOffset(W,H,x,y,W,H);draw();
        ctx.globalAlpha=1/(i+1);ctx.drawImage(canvas,0,0);
      }
      c.clearViewOffset();
      const gl=r.getContext();
      return {frame:out.toDataURL('image/jpeg',.968).split(',')[1],error:gl.getError(),lost:gl.isContextLost(),
        width:W,height:H,calls:r.info.render.calls};
    },{pose:poses[key],t,num:+spp});
    if(errors.length||frame.error||frame.lost||frame.width!==width)throw Error('Invalid picture '+key);
    writeFileSync(dir+'/'+key+'.jpg',Buffer.from(frame.frame,'base64'));
    console.log(key,frame.calls);
  }
  writeFileSync(dir+'/lenses.json',JSON.stringify({t,width,height,spp:+spp,cameras:Object.fromEntries(keys.map(k=>[k,poses[k]]))},null,2));
}finally{await browser.close()}
