import {session,tmp,dest,fileLink,saveData} from './node.mjs'
import {natural,composition,clamp,mix,smooth,blinkCurve,keyed} from './acting.mjs'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv.includes('--final')?dest:tmp
const FPS=30, duration=18
const shot=(angle,pitch,height,light,t,other={})=>({
 ...composition(angle,height,pitch,1),...natural(t,angle),light,...other
})
function direction(t){
 // First contact in the station, a long profile turn, a close look under the tracks, and late light.
 if(t<5.0){
  const u=smooth(-.43,4.83,t)
  const a=mix(-27,1.6,u)
  const h=mix(1765,1408,u)
  return shot(a,mix(-3.1,0,u),h,'station',t,{dx:keyed(t,[[0,-6.3],[.80,-6.3],[1.02,-15],[2.27,-15],[2.42,-2],[3.09,-2],[3.26,1],[5,1]]),dy:1.65*Math.sin(t*1.68)+.26,offset:mix(-.048,0,u)})
 }
 if(t<10.5){
  const u=smooth(4.63,9.99,t)
  const yaw=mix(8.,90.,u)
  return shot(yaw,mix(.28,2.7,u),mix(1510.,1690.,u),'neutral',t+.6,{
   dx:mix(7.,1.,u),dy:1.35*Math.cos(t*1.72),headY:mix(2.,0.,u),headZ:-.5*Math.sin(t),
   headX:.6*Math.cos(t),blink:Math.max(.026,blinkCurve(t-6.65)),offset:mix(.0,-.058,u)})
 }
 if(t<13.75){
  const u=smooth(9.1,15.1,t)
  const yaw=mix(16.,-12.,u)
  const h=mix(686.,865.,u)
  return shot(yaw,1.6,h,'tunnel',t+.82,{
    dx:keyed(t,[[10,9.6],[11.06,9.6],[11.21,-4.8],[12.2,-4.8],[12.35,-8.9],[13.75,-8.9]]),
    dy:.67+1.4*Math.sin(t*2.),blink:Math.max(.12,blinkCurve(t-11.82)),focus:.86,calm:0.,offset:0.})
 }
 const u=smooth(13.35,18.6,t)
 const yaw=mix(-38.,-12.,u)
 const h=mix(1495.,1810.,u)
 const calm=smooth(15.3,17.5,t)*.71
 return shot(yaw,mix(-3.9,-1.,u),h,'dusk',t-.81,{
    dx:keyed(t,[[13.75,1.2],[14.84,1.2],[14.99,-13],[16.6,-13],[16.8,-10.2],[18,-10.1]]),
    dy:Math.sin(t*1.34)*1.13+.26,blink:Math.max(.045+calm*.066,blinkCurve(t-14.77)),focus:0,calm,offset:.043})
}
const hero=shot(-21,-2.8,1570,'station',.39,{focus:.19,blink:.056,dx:-12.5,dy:.8,headY:.23,headX:-.67,headZ:.25})
const front=shot(0,0,1610,'neutral',0,{headX:0,headY:0,headZ:0,dx:0,dy:1.1,blink:.028})
const side=shot(87,.08,1700,'neutral',1.14,{headX:0,headY:0,headZ:0,dx:1.1,dy:.08,blink:.026})
const triptych=[{...hero,...composition(-25,1690,-2.1,1.0)},front,{...side,at:[0,718,515]}]
const selected=process.argv.includes('--film')
await session(async(page,errors)=>{
 await page.goto(fileLink(resolve(out,'index.html'))+'?test')
 await page.waitForFunction(()=>window.portrait||document.querySelector('#loading.failed'),null,{timeout:25000})
 assert.deepEqual(errors,[])
 await page.evaluate(()=>{
  portrait.stop()
  const stage=portrait.studio
  const cut=document.createElement('canvas'),ctx=cut.getContext('2d',{alpha:false})
  const e=stage.renderer.domElement
  window.still=(shots,w,h,factor,quality)=>{
    const W=Math.round(w*factor),H=Math.round(h*factor)
    if(e.width!==W||e.height!==H)stage.size(W,H)
    if(cut.width!==w*shots.length||cut.height!==h){
      cut.width=w*shots.length;cut.height=h
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
    }
    for(let i=0;i<shots.length;i++){
     stage.draw(shots[i])
     ctx.drawImage(e,w*i,0,w,h)
    }
    if(stage.renderer.getContext().getError())throw Error('webgl capture')
    return cut.toDataURL('image/jpeg',quality)
  }
 })
 if(!selected){
  for(const [name,poses,w,h,factor] of [
   ['portrait',[hero],1600,1850,2.0],
   ['angles',triptych,926,1260,2.0],
   ['expressions',[shot(-5,0,1490,'neutral',1.4,{focus:1.,blink:.19}),shot(-5,0,1490,'neutral',1.4,{calm:.93,blink:.103}),shot(-5,0,1490,'neutral',1.4,{blink:1.})],780,910,2.0],
   ['contact',[0,2.81,4.98,5.11,7.18,10.19,10.56,11.93,13.14,13.84,15.44,17.96].map(direction),480,270,2.],
  ]){
    const data=await page.evaluate(args=>still(...args),[poses,w,h,factor,.972])
    saveData(resolve(name==='contact'||name==='expressions'?tmp:out,name+'.jpg'),data)
  }
  return
 }
 const file=resolve(out,'portrait.mp4')
 const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(FPS),'-i','pipe:0','-an','-c:v','libx264','-preset','medium','-threads','8','-crf','15','-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-metadata','title=청명역 · 인물 시안 01',file]
 const pipe=spawn('ffmpeg',args,{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(pipe,'close')
 try{
  for(let i=0;i<duration*FPS;i++){
    const jpg=await page.evaluate(p=>still([p],1920,1080,1.6,.965),direction(i/FPS))
    const bytes=Buffer.from(jpg.slice(jpg.indexOf(',')+1),'base64')
    if(!pipe.stdin.write(bytes))await once(pipe.stdin,'drain')
    if(i%90===0)console.log('rendered',i,'/',duration*FPS)
  }
 }finally{pipe.stdin.end()}
 const [code]=await done;assert.equal(code,0)
 console.log(duration*FPS,'frames')
})
