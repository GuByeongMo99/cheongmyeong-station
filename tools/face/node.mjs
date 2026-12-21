import {chromium} from 'playwright-core'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
export const ROOT=fileURLToPath(new URL('../../',import.meta.url))
export const face=resolve(ROOT,'tools/face'), tmp=resolve(ROOT,'.work/face'), dest=resolve(ROOT,'review/face')
for (const f of [tmp,dest])mkdirSync(f,{recursive:true})
export function bundle(name,minify=false){
 return buildSync({entryPoints:[resolve(face,name+'.mjs')],format:'iife',bundle:true,write:false,target:'es2022',minify,legalComments:'none'}).outputFiles[0].text
}
export function url(data,type='application/octet-stream'){
 return 'data:'+type+';base64,'+data.toString('base64')
}
export function streams(name='sculpt'){
 const dir=resolve(tmp,name)
 return Object.fromEntries(Object.entries(JSON.parse(readFileSync(resolve(dir,'config.json')))).map(([k,[n,c,t]])=>[k,[n,c,t,readFileSync(resolve(dir,k+'.bin')).toString('base64')]]))
}
export async function session(fn,{width=1080,height=1080}={}){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,2300))}else if(m.type()==='log')console.log(m.text().slice(0,450))})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,2200))})
  page.on('request',r=>{if(!/^(file|data|blob|about):/.test(r.url()))errors.push('unexpected request '+r.url().slice(0,100))})
  const start=performance.now()
  await fn(page,errors)
  if(errors.length)throw Error(errors.map(e=>e.slice(0,120)).join('\n'))
  console.log('OK '+((performance.now()-start)/1000).toFixed(2)+'s')
 }finally{await browser.close()}
}
export const read=(p)=>readFileSync(resolve(ROOT,p))
export function saveData(f,s){
 const bytes=Buffer.from(s.slice(s.indexOf(',')+1),'base64')
 writeFileSync(f,bytes)
 console.log(f.split(/[\\/]/).pop(),(bytes.length/(1024*1024)).toFixed(2)+' MiB')
}
export const fileLink=(path)=>pathToFileURL(resolve(path)).href
