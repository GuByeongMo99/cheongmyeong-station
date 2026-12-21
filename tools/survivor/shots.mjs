import {mkdirSync,writeFileSync} from 'node:fs';
import {session,fileLink} from '../face/node.mjs';
import {resolve} from 'node:path';

const [input='.work/finish.html',folder='.work/survivor/panels',width='1280',filter='.',seq='']=process.argv.slice(2);
const w=+width,h=Math.round(w*9/16);
mkdirSync(folder,{recursive:true});
const head=[-5.338,1.262,-6.39],seat=[-5.37,.846,-6.29];
const poses={
  opening:[[0,1.63,0],[-3.89,1.52,-10]],
  approach:[[-2.27,1.63,-3.47],[-5.12,1.13,-6.08]],
  whole:[[-3.34,1.63,-5.41],[-5.39,.825,-6.35]],
  seated:[[-3.52,1.01,-6.17],[-5.27,.778,-6.39]],
  three:[[-4.17,1.63,-5.34],[-5.39,1.047,-6.34]],
  first:[[-4.225,1.63,-5.96],[-5.344,1.054,-6.39]],
  body:[[-4.255,1.01,-6.507],seat],
  boots:[[-4.143,1.01,-5.94],[-5.088,.242,-6.415],1.5],
  profile:[[-4.866,1.01,-4.422],seat],
  right:[[-4.498,1.63,-7.329],[-5.367,.949,-6.356]],
  zoom:[[-3.714,1.63,-5.909],head,4],
  face:[[-4.132,1.01,-6.48],head,4],
  near:[[-4.558,1.63,-6.426],head,1.5],
  neutral:[[-4.196,1.308,-6.39],head,3.42],
  angle:[[-4.475,1.319,-6.03],head,2.5],
  sun:[[-4.255,1.257,-6.617],head,3.36],
  flash:[[-4.225,1.63,-5.96],[-5.344,1.054,-6.39],1,true],
  lamp:[[-3.714,1.63,-5.909],head,4,true],
  wall:[[-2.44,1.63,-8.52],[-5.26,.93,-6.28]],
  ripple:[[-2.153,1.01,-5.82],[-4.02,.233,-6.37]],
  far:[[-1.88,1.63,-14.48],seat,4],
  end:[[-1.3,1.63,-26.64],seat,4],
};
await session(async (page,errors)=>{
  await page.goto(fileLink(input)+'#review',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.review||document.querySelector('#loading.error'),null,{timeout:90000});
  console.log(await page.evaluate(()=>{
    const r=window.review;if(!r)throw Error(document.getElementById('loading').textContent);
    r.manualFrames();r.setQuality('native');
    return [performance.now().toFixed(),r.view.meta.blocks.filter(b=>Math.abs(b.x+5)<1.2&&Math.abs(b.z+6)<2.2)];
  }));
  for(const [key,[p,look,zoom=1,torch=false]] of Object.entries(poses)){
    if(!new RegExp(filter).test(key))continue;
    const {image,state}=await page.evaluate(({p,look,zoom,torch,seq})=>{
      const {view:v,draw,walker:w,light}=review;
      if(torch!==v.uniforms.lampOn.value)light(torch);
      w.place({p,look});v.camera.zoom=zoom;v.camera.updateProjectionMatrix();
      if(v.survivor){
        v.survivor.reset();
        if(seq==='clay')v.uniforms.clayView.value=true;
        if(seq==='eco')review.setQuality('eco');
        if(seq.startsWith('tier'))v.survivor.force(+seq.slice(4));
        if(seq==='talk')v.survivor.speak('어디로 가는지 물어봤어요.',0);
        if(seq==='power')v.uniforms.gridPower.value=1;
      }
      draw(0,false);draw(1.015,false);
      const gl=v.renderer.getContext();
      if(gl.getError()!==0)throw Error('WebGL error');
      return {image:gl.canvas.toDataURL('image/jpeg',.98).split(',')[1],state:v.survivor?.stats()};
    },{p,look,zoom,torch,seq});
    writeFileSync(resolve(folder,key+'.jpg'),Buffer.from(image,'base64'));
    console.log(key,JSON.stringify(state||{}));
    if(errors.length)throw Error(errors[0].slice(0,1000));
  }
},{width:w,height:h});
