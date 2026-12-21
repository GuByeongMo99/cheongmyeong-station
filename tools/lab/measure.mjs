import {save,launch,digest,file} from './driver.mjs';
import {suites,displays,unpack} from './design.mjs';
import {summarize} from './protocol.mjs';
import {mkdirSync,existsSync} from 'node:fs';
const [tag='probe',adapter='fast',display='high',suite='quick',pairs='2',frames='12',session='0',media='metrics']=process.argv.slice(2);
if(!/^[\w-]+$/.test(tag)||!['fast','low'].includes(adapter)||!displays[display])throw Error('Invalid profile');
const cases=suites[suite]??suite.split(',');
const n=Number(frames),repeats=Number(pairs),round=Number(session);
if(!Number.isInteger(n)||n<2||!Number.isInteger(repeats)||repeats<1)throw Error('Invalid sample size');
for(const id of cases)unpack(id);
const dir='.work/lab/'+tag;
mkdirSync(dir,{recursive:true});
const out=dir+'/'+adapter+'-'+display+'-'+round+'.json';
if(existsSync(out))throw Error(out+' exists, use a new run id');
const html=digest(file),game=digest('index.html');
const {page,browser,info,version,check}=await launch(adapter==='low');
try{
 if(info.sha!==game)throw Error('Mismatched release');
 const layout=await page.evaluate(d=>cmBench.resize(d),display);
 const start=new Date().toISOString();
 const result={html,game,start,adapter,version,info,layout,display,round,repeats,n,cases,finished:false,rows:[]};
 const sequence=round%2?[...cases].reverse():cases;
 for(const id of sequence){
   const row=await page.evaluate(({id,n,repeats,round,media})=>{
     const b=cmBench;
     b.prime(id,n);
     const pairs=[];
     for(let i=0;i<repeats;i++)pairs.push(b.pair(id,n,i,round));
     const quality=media==='none'?[]:b.compare(id,media==='quick'?[1]:[0,1,6,11]);
     b.check();return {pairs,quality,mem:b.memory(),id};
   },{id,n,repeats,round,media});
   check();
   const s=summarize(row.pairs);
   console.log([id,s.a.toFixed(2)+'>'+s.b.toFixed(2),s.pct.toFixed(1)+'%',s.wins+'/'+s.samples,Math.round(s.A.calls)+'>'+Math.round(s.B.calls),Math.round(s.A.tris/1000)+'>'+Math.round(s.B.tris/1000)+'k',Math.max(0,...row.quality.map(x=>x.over20)).toFixed(4)+'%',s.A.mirrors+'>'+s.B.mirrors].join(' '));
   result.rows.push(row);save(out,result);
 }
 check();result.finished=true;result.end=new Date().toISOString();save(out,result);
 console.log('Stored '+out+' in '+((Date.parse(result.end)-Date.parse(start))/1000).toFixed(1)+' s');
}finally{await browser.close()}
