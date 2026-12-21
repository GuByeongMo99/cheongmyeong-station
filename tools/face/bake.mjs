import {session,bundle,tmp,streams,read,url,saveData} from './node.mjs'
import {resolve} from 'node:path'
await session(async page=>{
 await page.addScriptTag({content:bundle('atlas')})
 const refs=['front','side','closed'].map(p=>url(read('tools/face/ref/'+p+'.png'),'image/png'))
 const result=await page.evaluate(([a,b,c])=>window.atlas(a,b,c),[streams(),refs,Number(process.argv[2])||3072])
 for(const [file,bytes] of Object.entries(result))saveData(resolve(tmp,file+'.jpg'),bytes)
})
