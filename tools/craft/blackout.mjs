// Audit the electrical lighting controls at every underground bookmark,
// then isolate any surviving emission by omitting one draw class at a time.
import {open} from './probe.mjs';
import {STOPS} from '../../src/scene/plan.mjs';
import {poses} from './views.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const [file='index.html',dir='.work/craft/blackout',width='1328']=process.argv.slice(2);
const {page,browser,info,errors}=await open(file,+width,Math.round(+width*9/16));
mkdirSync(dir,{recursive:true});
try{
 const result={};
 const points=Object.fromEntries(STOPS.map((v,j)=>['stop'+j,{...v,story:-1}]));
 for(const k of ['whiteout','strip','nearFlood','train','outpost','firstTube','panel','railJoint','camp','intercom','lampCab','binnacle','secondDesk','seatPeek','cabinWindow'])
   if(poses[k])points[k]={...poses[k],story:-1,beam:0};
 for(const [key,p]of Object.entries(points)){
  const data=await page.evaluate(p=>{
    const {gl,r,c,u,draw,pose,w,h,canvas,ctx}=testView;
    pose(p);u.layers.value.set(0,0,0);draw();
    const buf=new Uint8Array(w*h*4);
    const render=r.renderBufferDirect;
    let omit=null;
    const names=new Set();
    r.renderBufferDirect=function(camera,scene,g,m,o){
      const tag=o.name||m.name||'-';
      if(camera===c){
        names.add(tag);
        if(omit===tag)return;
      }
      return render.apply(r,arguments);
    };
    function capture(name){
      omit=name;draw();
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      let x0=w,y0=h,x1=0,y1=0,n=0,peak=0;
      for(let i=0;i<w*h;i++){
        const off=4*i,v=Math.max(buf[off],buf[off+1],buf[off+2]);
        if(!v)continue;
        const x=i%w,y=h-1-((i/w)|0);
        peak=Math.max(v,peak);n++;
        x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);
      }
      return {peak,n,bounds:n?[x0,y0,x1,y1]:null};
    }
    const summary=capture(null),suspects=[];
    let jpg;
    if(summary.n){
      ctx.drawImage(r.domElement,0,0);
      jpg=canvas.toDataURL('image/jpeg',.981).split(',')[1];
      for(const name of names){
        const next=capture(name);
        if(next.n<summary.n||next.peak<summary.peak)suspects.push([name,next.n,next.peak]);
      }
    }
    r.renderBufferDirect=render;
    return {summary,suspects,jpg,error:gl.getError()};
  },p);
  if(data.error||errors.length)throw Error(errors.join(' ')+' GL '+data.error);
  if(data.jpg){writeFileSync(dir+'/'+key+'.jpg',Buffer.from(data.jpg,'base64'));delete data.jpg}
  result[key]=data;
  console.log(key,data.summary.n,data.summary.peak,data.summary.bounds,JSON.stringify(data.suspects));
 }
 writeFileSync(dir+'/results.json',JSON.stringify({info,result}));
 if(Object.values(result).some(t=>t.summary.peak))process.exitCode=1;
}finally{await browser.close()}
