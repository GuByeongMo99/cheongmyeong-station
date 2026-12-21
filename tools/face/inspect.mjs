import {stage} from './stage.mjs'
window.begin=async ([url,plates])=>{
 document.body.style.cssText='margin:0;background:#404750;overflow:hidden'
 const canvas=document.createElement('canvas');document.body.append(canvas)
 window.demo=await stage(canvas,url,plates)
 demo.draw()
}
