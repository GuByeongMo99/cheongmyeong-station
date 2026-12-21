import assert from 'node:assert/strict';
import {launch,save,read,digest,file} from './driver.mjs';
import {installFocus} from './focus.mjs';
import {encode} from './frames.mjs';
import {difference} from './protocol.mjs';
const [tag='field',label,adapter='low',display='eco']=process.argv.slice(2);
const dir='.work/lab/'+tag;
const data=read('.work/lab/'+label+'-'+adapter+'-'+display+'.json');
const plan=data.options.plan;
assert.equal(data.script,digest('tools/lab/focus.mjs'));
const gallery=read(dir+'/pictures.json');
const {page,browser,check,info}=await launch(adapter==='low',file,undefined,installFocus);
try{
 assert.equal(info.gpu,data.runs[0].info.gpu);assert.equal(info.core,data.runs[0].info.core);
 const {w,h}=await page.evaluate(d=>{cmBench.resize(d);return cmBench.size()},display);
 const indices=[14,19,26,31,37,42,47,53,59,63];
 const tests=await page.evaluate(({plan,indices})=>{
   const b=cmBench,id='lod/camp',f=cmFocus;
   f.plan=null;b.prime(id,64);
   const AB=b.compare(id,indices);
   f.plan=plan;const AC=b.compare(id,indices);
   const frame=AB.reduce((a,t)=>a.over20>t.over20?a:t).i;
   const pictures={};
   for(const letter of ['A','B','C']){
     f.plan=letter==='C'?plan:null;
     b.shots(id,letter==='A'?'A':'B',[frame],x=>pictures[letter]=x.toBase64());
   }
   return {AB,AC,frame,pictures};
 },{plan,indices});
 check();
 const {AB,AC,frame,pictures}=tests,bytes={},keys={};
 for(const k of ['A','B','C']){
   bytes[k]=Buffer.from(pictures[k],'base64');
   keys[k]=encode(bytes[k],w,h,gallery.assets);
 }
 gallery.focus={frame,indices,keys,AB,AC,pixels:{AB:difference(bytes.A,bytes.B),AC:difference(bytes.A,bytes.C)},adapter,display};
 save(dir+'/pictures.json',gallery);
 console.log('Extra cameras. Peak RGB >20',Math.max(...AB.map(d=>d.over20)),Math.max(...AC.map(d=>d.over20)),keys);
}finally{await browser.close()}
