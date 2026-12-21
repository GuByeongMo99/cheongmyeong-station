import {session,tmp,read,url,bundle} from './node.mjs'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const look={yaw:17,pitch:-3,height:1640,at:[0,721,402],dy:-2,dx:8,blink:.049,focus:.21,headZ:-1.1}
const views={
 compare:{yaw:-19,height:1440,pitch:0,dx:-12,dy:1,blink:.04,light:'station',at:[-10,682,400]},check:{yaw:-48,height:908,pitch:-5,dx:-12,dy:1,blink:.05,light:'station',at:[-160,765,318]},blink:{yaw:-27,height:662,pitch:-1,dx:-13,dy:1,blink:.58,focus:1,light:'neutral',at:[-92,587,182]},relief:{yaw:-19,height:1440,pitch:0,dx:-12,dy:1,blink:.10,calm:1,light:'station',at:[-10,682,400]},tense:{yaw:-19,height:1440,pitch:0,dx:-12,dy:1,blink:.18,focus:1,light:'station',at:[-10,682,400]},
 station:{...look,light:'station'},sun:{...look,yaw:-26,dx:-9,dy:-1,light:'dusk'},neutral:{...look},flood:{...look,light:'tunnel'},walk:{...look,yaw:-22,pitch:-6,dx:-3,dy:-4,light:'station'},dark:{...look,yaw:35,focus:.7,blink:.11,light:'tunnel'},

 chest:{yaw:16,height:1540,at:[0,1380,485]},shoulder:{yaw:78,height:1720,at:[300,1310,585]},nape:{yaw:180,height:1670,at:[0,1350,520]},far:{yaw:0,height:2200,at:[0,940,380]},cloth:{yaw:32,height:1840,at:[95,1010,410]},reverse:{yaw:157,height:1890,at:[0,909,600]},front:{},quarter:{yaw:44},profile:{yaw:89,at:[0,615,540]},
 left:{yaw:-48},clay:{yaw:28,solid:true},closed:{blink:1},back:{yaw:147,at:[0,614,602]},
 eyes:{height:535,at:[0,561,167]},shut:{height:535,at:[0,561,167],blink:1},
 detail:{height:590,at:[0,819,119]},test:{yaw:-17,height:1060,at:[-20,644,248]},
 glance:{yaw:28,dx:13,dy:2,focus:.7,blink:.13,height:640,at:[80,571,161]},
 up:{yaw:-26,pitch:-22},high:{yaw:36,pitch:20},wide:{yaw:14,height:1815,at:[0,771,405]}
}
const w=Number(process.env.TESTW)||816,h=Number(process.env.TESTH)||w
const args=process.argv.slice(2)
await session(async(page,errors)=>{
 await page.addScriptTag({content:bundle('inspect')})
 const plates=['review/finish/platform.jpg','review/craft/after/pierSun.jpg','review/relay/shots/tunnel.jpg'].map(f=>url(read(f),'image/jpeg'))
 await page.evaluate(src=>window.begin(src),[url(readFileSync(resolve(tmp,'Cheongmyeong.glb')),'model/gltf-binary'),plates])
 for(const name of args.length?args:['front','quarter','profile']){
  if(!views[name])throw Error(name)
  const stat=await page.evaluate(item=>{
   demo.draw(item);const gl=demo.renderer.getContext()
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return [demo.renderer.info.render.triangles,demo.renderer.info.render.calls,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),gl.getError()]
  },views[name])
  if(name===args[0])console.log(stat)
  if(errors.length)return
  await page.screenshot({path:resolve(tmp,name+'.png')})
 }
},{width:w,height:h})
