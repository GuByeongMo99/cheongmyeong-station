import {session,tmp,fileLink} from './node.mjs'
import {resolve} from 'node:path'
await session(async(page,errors)=>{
 await page.goto(fileLink(resolve(tmp,'index.html'))+'?test')
 await page.waitForFunction(()=>window.portrait||document.querySelector('#loading.failed'),null,{timeout:18000})
 if(errors.length)return
 await page.evaluate(()=>{portrait.stop();portrait.setTime(.48)})
 for(const dim of process.argv.slice(2)){
  const [width,height]=dim.split('x').map(Number)
  await page.setViewportSize({width,height})
  await page.waitForTimeout(250)
  console.log(dim,await page.evaluate(()=>[view.width,view.height,portrait.readyMs]))
  await page.screenshot({path:resolve(tmp,'view-'+dim+'.jpg'),quality:96})
 }
})
