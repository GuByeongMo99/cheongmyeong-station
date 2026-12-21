// Same metre positions can be passed to the previous, straight-tunnel build too.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {xyz,BORE_STOPS} from '../src/scene/bore-plan.mjs';
const [file='index.html',dest='review/tunnel',sel='all',width='1600']=process.argv.slice(2);
const views={
  ...Object.fromEntries(BORE_STOPS.map(({p,look},i)=>[['mouth','panel','water','wreck'][i],[p,look]])),
  cabinet:[BORE_STOPS[1].p,BORE_STOPS[1].look,1],
  high:[xyz(59.07,.3,.41),xyz(62.82,-.24,3.52),1],
  low:[BORE_STOPS[2].p,BORE_STOPS[2].look,1],
  along:[[2.55,.41,-47.45],[2.14,.3,-55]],
  straight:[[2.46,.41,-53.65],[2.22,.39,-61]],
  curve:[xyz(54.51,.06,.41),xyz(63.65,.19,.38)],
  torch:[xyz(54.51,.06,.41),xyz(63.65,.19,.38),1],
  conduit:[xyz(57.24,.115,.41),xyz(58.17,1.916,.452)],
  tracks:[xyz(55.61,-.68,.41),xyz(57.7,.37,-1.02),1],
  arch:[xyz(59.07,.3,.41),xyz(62.82,-.24,3.52)],
  nose:[xyz(62.5,-.33,.41),xyz(65.32,-.53,.7)],
  door:[xyz(64.27,1.82,.41),xyz(67.65,1.25,.48),1],
  end:[xyz(67.46,1.72,.41),xyz(69.3,1.4,.1),1],
  back:[xyz(63.71,.45,.41),xyz(56.2,.2,.36)],
  station:[[2.49,.41,-54],[.53,1.37,-42]],
  first:[[0,1.63,0],[-3.89,1.52,-10]],
  overview:[xyz(58.32,-1.38,.41),xyz(64.95,-.33,.57)],
  ripples:[xyz(57.75,.46,-.21),xyz(58.72,1.65,-1.2)],
  gravel:[xyz(53.54,.13,-.21),xyz(54.96,-.59,-1.205),1],
  chain:[xyz(56.5,-1.55,.41),xyz(57.79,1.72,.51),1],
  crown:[xyz(52.3,.6,.41),xyz(54.38,-.9,3.48)],
  side:[xyz(61.37,1.53,.41),xyz(62.48,-1.68,.11)],
  egress:[xyz(57.16,-.586,.41),xyz(57.683,-2.294,.604),1],
  entrance:[xyz(49.87,-1.39,.41),xyz(55.31,.19,.71)]
};
mkdirSync(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:+width,height:Math.round(+width*9/16)}});
  page.on('pageerror',e=>{console.error(String(e));errors.push(String(e))});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(file).href+'#review');
  await page.waitForFunction(()=>window.review||document.querySelector('#loading')?.textContent.includes('열 수 없습니다'),null,{timeout:60000});
  const shots={},camera={};
  for(const name of sel==='all'?Object.keys(views):sel.split(',')){
    const params=views[name];
    if(!params)throw Error(name);
    camera[name]=await page.evaluate(([p,look,lamp])=>{
      const r=window.review;
      r.walker.place({p,look});r.light(!!lamp);
      r.draw(3.307);
      const {camera:c,uniforms:u}=r.view;
      return {world:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),
        lamp:u.intensity.value,exposure:u.exposure.value,seconds:u.seconds.value};

    },params);
    if(errors.length)throw Error(errors[0]);
    await page.screenshot({path:dest+'/'+name+'.jpg',quality:96,timeout:30000});
    shots[name]=params;
    console.log(name);
  }
  writeFileSync(dest+'/views.json',JSON.stringify({width:+width,height:Math.round(+width*9/16),time:3.307,shots,camera,errors},null,2));
}finally{await browser.close()}
if(errors.length)throw Error(errors.join('\n'));
