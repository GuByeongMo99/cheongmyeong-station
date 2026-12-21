import {open} from './probe.mjs';
import {tube} from './views.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [file='.work/craft/before/index.html',destination='.work/craft/water0',quality='native',wide='850',lenses='1,1.75,2.6,4']=process.argv.slice(2);
const {page,browser,errors,info}=await open(file,+wide,Math.round(+wide*.56),quality);
mkdirSync(destination,{recursive:true});
const rows=[];
try{
 for(const z of lenses.split(',').map(Number))for(const y of [.409,-.206])for(const u of [-1.747,-.514,.898]){
   const a=[];
   for(let i=0;i<85;i++){
     const d=45.65+.126*i;
     const targetU=.419+.309*Math.max(0,(d-51)/5);
     const pose=tube([d,u,y],[60.3,targetU,Math.min(y-.216,.116)-Math.max(0,d-51)*.079],z,39);
     pose.t=9.85+i*.019;
     a.push({pose,d,u,y,z});
   }
   const state=await page.evaluate(frames=>{
     const {gl,c,pose,draw,canvas,ctx,r,w,h,a}=testView;
     let peak=0,best=null,frame;
     const scores=[];
     // The beam hits the pale cabinet when a test path goes right up
     // to it. Isolate the flood draw on each flagged frame so those
     // legitimate highlights cannot be mistaken for white water.
     const material=r.renderBufferDirect;
     let omit=false,draws=0;
     r.renderBufferDirect=function(camera,scene,g,m,o){
       if(omit&&c===camera&&o.name==='station water'){draws++;return}
       return material.apply(this,arguments);
     };
     for(let i=0;i<frames.length;i++){
       pose(frames[i].pose);draw();
       const x=Math.floor(w*.19),width=Math.floor(w*.62),height=Math.floor(h*.472);
       const buf=new Uint8Array(width*height*4);
       gl.readPixels(x,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
       let n=0,run=0,k=0,m=0;
       for(let j=0;j<buf.length;j+=4){
         if(j%(4*width)===0)k=0;
         if(buf[j]>236&&buf[j+1]>236&&buf[j+2]>232){n++;k++;run=Math.max(run,k)}
         else k=0;
         if(buf[j+1]>195)m++;
       }
       const score=n/width/height;
       let waterOnly=0;
       if(score>.015){
         const dry=new Uint8Array(buf.length);
         omit=true;draws=0;draw();omit=false;
         gl.readPixels(x,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,dry);
         if(!draws)throw Error('flood receiver not rendered');
         for(let j=0;j<buf.length;j+=4){
           if(buf[j]>236&&buf[j+1]>236&&buf[j+2]>232&&
              (dry[j]<=236||dry[j+1]<=236||dry[j+2]<=232))waterOnly++;
         }
         draw();
       }
       scores.push([score,run/width,m/width/height,waterOnly/width/height]);
       if(score>peak||i===0){
          peak=score;best=i;
          ctx.drawImage(r.domElement,0,0);frame=canvas.toDataURL('image/jpeg',.97).split(',')[1];
       }
     }
     r.renderBufferDirect=material;
     return {scores,frame,peak,best,err:gl.getError()};
   },a);
   if(errors.length||state.err)throw Error(errors.join(' ')+' gl '+state.err);
   const id='f'+[z,y,u].join('-');
   writeFileSync(resolve(destination,id+'.jpg'),Buffer.from(state.frame,'base64'));
   rows.push(...a.map(({d,u,y,z},i)=>({d,u,y,z,high:state.scores[i][0],line:state.scores[i][1],bright:state.scores[i][2],receiver:state.scores[i][3]})));
   console.log(id,a[state.best].d,state.peak.toFixed(4));
 }
 writeFileSync(resolve(destination,'water.json'),JSON.stringify({quality,info,rows}));
 const top=rows.toSorted((a,b)=>b.high-a.high);
 console.log(rows.length,'frames,',rows.filter(v=>v.high>.015).length,'above threshold,',rows.filter(v=>v.receiver>.015).length,'water',JSON.stringify(top[0]));
}finally{await browser.close()}
