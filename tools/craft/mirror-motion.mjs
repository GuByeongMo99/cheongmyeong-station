// Compare the same moving frame with and without a one-frame reprojection.
// A second draw at fixed game time forces an exact refresh after a reuse.
import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [file='index.html',dir='.work/craft/continuity',wide='1280',N='18']=process.argv.slice(2);
const {browser,page,info,errors}=await open(file,+wide,Math.round(+wide*9/16),'native');
const report={info,file,scenes:{}};
mkdirSync(dir,{recursive:true});
try{
 for(const key of ['platform','stop0','stop4','stop7','litFloor','puddle','whiteout','strip','lowFlood','nearFlood','reflectionTest','train','outpost']){
   const p=poses[key];
   if(!p)continue;
   const result=await page.evaluate(({p,N})=>{
     const {gl,c,pose,draw,w,h,a}=testView,first=new Uint8Array(w*h*4),next=new Uint8Array(w*h*4);
     const info=()=>a.mirror.stats();
     pose(p);draw();draw();
     const forward=c.position.clone().set(0,0,-1).applyQuaternion(c.quaternion);
     forward.y=0;forward.normalize();
     const right=c.position.clone().set(1,0,0).applyQuaternion(c.quaternion);
     const start=info(),rows=[];
     for(let i=0;i<N;i++){
       const d=.029*i,z=.0113*Math.sin(i*.36);
       const at=v=>v.map((k,j)=>k+forward.getComponent(j)*d+right.getComponent(j)*z);
       pose({...p,t:8+i/60,p:at(p.p),look:at(p.look)});
       c.rotation.y+=.026*Math.sin(i*.31);
       c.updateMatrixWorld();
       const n=info().reprojected;
       draw();
       if(n===info().reprojected)continue;
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,first);
       const prev=info();draw();
       if(prev.decks===info().decks)throw Error('Expected fresh projection');
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,next);
       let sum=0,seen=0,strong=0,glare=0,extreme=0;
       for(let j=0;j<w*h*4;j+=4){
         const y=i=>(54*i[j]+183*i[j+1]+19*i[j+2]+128)>>8;
         const a=y(first),b=y(next);
         const t=Math.abs(a-b);
         sum+=t;if(t)seen++;if(t>=20)strong++;
         if(a>235&&b<138)glare++;if(t>90)extreme++;
       }
       rows.push({frame:i,mean:sum/(w*h),seen,strong,glare,extreme});
     }
     const end=info();
     return {rows,err:gl.getError(),reused:end.reprojected-start.reprojected,decks:end.decks-start.decks};
   },{p,N:+N});
   if(result.err||errors.length)throw Error('GPU error '+key+' '+errors.join(' '));
   report.scenes[key]=result;
   console.log(key,result.reused,'frames','max',...['mean','strong','glare','extreme'].map(k=>Math.max(0,...result.rows.map(v=>v[k])).toFixed(4)));
 }
 writeFileSync(join(dir,'delta.json'),JSON.stringify(report,null,2));
}finally{await browser.close()}
