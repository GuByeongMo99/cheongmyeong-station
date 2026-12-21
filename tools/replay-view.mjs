import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

// Reproduce the reported perspective without reading a clipboard or opening
// a path supplied by someone else. Only numbers in the report are used.
export function parseView(text){
  const report=/^청명역 · [^·\n]+ · 위치 ([-.\d, ]+) m · 시선 ([-.\d, ]+)° · (\d+)×(\d+) · ([0-7][0-2][01]{5})(t?)(?: · (1\.5|4)배)?$/u.exec(text.trim());
  assert.ok(report,'청명역에서 복사한 위치와 시선이 필요합니다.');
  const [,,,w,h,settings,mode,zoom]=report;
  const width=Number(w),height=Number(h);
  const values=s=>s.split(', ').map(x=>Number(x));
  const pos=values(report[1]),angles=values(report[2]);
  assert.ok(pos.length===3&&angles.length===3&&pos.every(v=>Math.abs(v)<125)&&angles.every(v=>Math.abs(v)<=180));
  assert.ok(width>=128&&height>=128&&width<=8192&&height<=8192&&width*height<=33554432);
  return {width,height,zoom:Number(zoom||1),touch:mode==='t',pos,angles,state:[...settings].map(Number)};
}

export async function reproduce(page,shot){
  await page.evaluate(({pos,angles,state,zoom=1})=>{
    const [mask,stage,clay,reflection,water,details,lamp]=state;
    const {view,setLayers,light}=window.review;
    const {camera,uniforms:u}=view;
    setLayers(mask,false);light(!!lamp);
    u.stage.value=stage;u.clayView.value=!!clay;
    u.reflections.value=!!reflection;u.wet.value=!!water;u.showLitter.value=!!details;
    const [yaw,pitch,roll]=angles.map(a=>a*Math.PI/180);
    camera.zoom=zoom;camera.updateProjectionMatrix();
    camera.position.fromArray(pos);
    camera.rotation.set(pitch,yaw,roll,'YXZ');
    view.draw();
  },shot);
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const {width,height,touch,...pose}=parseView(process.argv.slice(2).join(' '));
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,
    args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
  try{
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    const file=process.env.STATION_QUALITY==='test'?'.work/test.html':'index.html';
    await page.goto(pathToFileURL(resolve(file)).href+'#review');
    await page.waitForFunction(()=>!!window.review);
    await reproduce(page,pose);
    mkdirSync('.work',{recursive:true});
    await page.screenshot({path:'.work/viewpoint.png'});
    console.log(resolve('.work/viewpoint.png'));
  }finally{await browser.close()}
}
