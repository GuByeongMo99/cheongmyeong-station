import {launch,save,file,digest} from './driver.mjs';
import {generate,panels,extras,details} from './refine-mesh.mjs';
import {installRefine} from './refine.mjs';
const [tag='trim',mode='basic']=process.argv.slice(2);
const wt=mode==='ao'||mode==='enhanced';
if(!/^[a-z0-9-]+$/.test(tag))throw Error('invalid tag');
const {page,browser,info,check}=await launch(false,file,undefined,installRefine);
const rows=[];
try{
 await page.evaluate(()=>{const b=cmBench;b.resize('eco');b.prime('lod/camp',12)});
 for(const names of mode==='basic'?[panels.slice(0,3),panels,[...panels,...extras]]:[panels,[...panels,...extras]]){
   for(const lock of mode==='basic'?[null]:mode==='enhanced'?[48,128,384,1024]:mode==='ao'?[1,2,4,8,16]:['ink','front','plane','sheet'])
   for(const mm of mode==='basic'?[1,1.5,2,2.5,3,3.5,4]:mode==='enhanced'?[1.4,2.4,4,6]:mode==='ao'?[.7,1.6,3.2]:[1.5,3.5,5.5]){
     const id='candidate'+rows.length;
     const plan={mm,lock:wt?null:lock,norm:.85,names,limit:4.75};if(wt)plan.shading=lock;
     const mesh=await generate(plan);
     const data=await page.evaluate(async({id,plan,mesh})=>{
       const b=cmBench,k='lod/camp',probe=cmRefine;
       await probe.load(id,mesh,plan.limit);
       probe.active=id;b.prime(k,12);
       const q=b.compare(k,[0,1,6,11]),trial=b.block(k,'B',12);
       return {over20:Math.max(...q.map(r=>r.over20)),mae:Math.max(...q.map(r=>r.mae)),calls:trial.counts.calls/12,tris:trial.counts.tris/12};
     },{id,plan,mesh});
     check();
     rows.push({id,plan,index:details(mesh),...data});
     console.log(id,lock,names.length,'parts',mm+'mm',data.over20.toFixed(4)+'%',data.mae.toFixed(3),'calls',data.calls.toFixed(2),'tri',Math.round(data.tris));
   }
 }
 save('.work/lab/'+tag+'-scan.json',{info,rows,html:digest(file),script:digest('tools/lab/refine.mjs'),baker:digest('tools/lab/refine-mesh.mjs')});
}finally{await browser.close()}
