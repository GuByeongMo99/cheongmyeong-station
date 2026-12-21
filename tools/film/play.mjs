// Offline playback with the native H.264/AAC decoder. The player is muted.
// No microphone or changes to desktop audio are needed.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const trial=process.argv.includes('--trial'),runAll=process.argv.includes('--complete');
const dest='.work/film/player/';
mkdirSync(dest,{recursive:true});
const file=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||
  (trial?'.work/film/trial.mp4':'청명역_프로젝트_소개.mp4');
const url=pathToFileURL(resolve(file)).href;
const duration=trial?425/30:100;
const dataset=[];
for(const channel of ['chrome','msedge']){
  const browser=await chromium.launch({channel,headless:true,args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true});
    const warnings=[];
    page.on('pageerror',e=>warnings.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))warnings.push('Network '+r.url())});
    const viewer=dest+channel+'.html';
    writeFileSync(viewer,'<!doctype html><meta charset="utf-8"><style>html,body,video{background:black;display:block;margin:0;width:100%;height:100%}</style><video muted playsinline preload="auto" src="'+url+'"></video>');
    await page.goto(pathToFileURL(resolve(viewer)).href);
    await page.waitForFunction(()=>{const v=document.querySelector('video');return v.readyState>2||v.error});
    const result=await page.evaluate(()=>{
      const v=document.querySelector('video');
      if(v.error)throw Error(v.error.code+' '+v.error.message);
      return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,muted:v.muted};
    });
    assert.deepEqual([result.width,result.height,result.muted],[1920,1080,true]);
    assert.ok(Math.abs(result.duration-duration)<.002);
    const positions=trial?[1.14,4.18,10.30,13.44]:
      [1.13,10.30,20.36,30.64,33.22,37.47,45.24,48.34,55.49,63.57,67.43,73.5,77.94,78.01,81.13,85.59,91.31,96.83,99.57];
    result.seeks=[];
    for(const [i,position] of positions.entries()){
      const actual=await page.evaluate(async t=>{
        const v=document.querySelector('video');
        v.pause();
        const wait=new Promise((ok,bad)=>{
          v.addEventListener('seeked',ok,{once:true});v.addEventListener('error',()=>bad(Error(v.error.message)),{once:true});
        });
        v.currentTime=t;await wait;
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        return v.currentTime;
      },position);
      result.seeks.push(actual);
      assert.ok(Math.abs(actual-position)<.04);
      if(!trial&&channel==='chrome'||trial&&i===2)await page.screenshot({type:'jpeg',quality:95,path:dest+channel+'-'+i+'.jpg'});
    }
    result.watch=await page.evaluate(async whole=>{
      const v=document.querySelector('video');
      v.currentTime=0;v.muted=true;
      await new Promise(ok=>v.addEventListener('seeked',ok,{once:true}));
      const before=v.getVideoPlaybackQuality();
      const length=whole?v.duration:1.21;
      await v.play();
      await new Promise((ok,bad)=>{
        const test=()=>{
          if(v.ended||v.currentTime>=length)ok();
          else if(v.error)bad(Error(v.error.message));
          else v.requestVideoFrameCallback(test);
        };
        v.addEventListener('ended',ok,{once:true});
        v.requestVideoFrameCallback(test);
      });
      v.pause();
      const after=v.getVideoPlaybackQuality();
      return {ended:v.ended,at:v.currentTime,total:after.totalVideoFrames-before.totalVideoFrames,
        dropped:after.droppedVideoFrames-before.droppedVideoFrames};
    },runAll&&channel==='chrome');
    assert.ok(result.watch.at>=1.15);
    if(runAll&&channel==='chrome')assert.ok(result.watch.ended||Math.abs(result.watch.at-duration)<.04);
    assert.deepEqual(warnings,[]);
    console.log(channel,result.width+'x'+result.height,result.duration,'seconds,',result.seeks.length,'seeks.',result.watch);
    dataset.push({channel,version:browser.version(),file,...result});
  }finally{await browser.close()}
}
writeFileSync(dest+'playback.json',JSON.stringify(dataset,null,2)+'\n');
