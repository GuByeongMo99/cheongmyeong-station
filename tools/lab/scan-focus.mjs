import {launch,save,file} from './driver.mjs';
import {installFocus} from './focus.mjs';
const [adapter='fast',display='eco',scene='camp']=process.argv.slice(2);
const {browser,page,check,info}=await launch(adapter==='low',file,undefined,installFocus);
try{
 const out=await page.evaluate(({display,scene})=>{
   const b=cmBench,id='lod/'+scene,focus=cmFocus;
   b.resize(display);b.prime(id,12);
   focus.log={};focus.plan={pass:-1};b.block(id,'B',12);
   const entries=Object.values(focus.log);focus.log=null;
   const assess=(name,plan)=>{
     focus.plan=plan;
     const quality=b.compare(id,[0,1,6,11]);
     const x=b.block(id,'B',12);
     const {calls,tris}=x.counts;
     return {name,plan,mae:Math.max(...quality.map(m=>m.mae)),over20:Math.max(...quality.map(m=>m.over20)),cost:x.ms,calls:calls/12,tris:tris/12};
   };
   const tests=[assess('normal',{pass:-1}),assess('eye',{pass:0,all:true}),assess('shadow',{pass:2,all:true})];
   for(const limit of [1.5,2,2.5,3,3.5,4,5])for(const pass of [0,2,'both'])tests.push(assess(limit+'m / '+pass,{pass,limit}));
   const keys=new Set(entries.filter(e=>e.near<5.5).map(e=>e.id));
   for(const key of keys)tests.push(assess(key,{pass:'both',ids:[key]}));
   return {entries,tests};
 },{display,scene});
 check();
 save('.work/lab/focus-'+adapter+'-'+display+'-'+scene+'.json',{info,display,scene,...out});
 console.log('Rows '+out.entries.length+', variants '+out.tests.length);
 for(const r of [...out.tests.slice(0,3),...out.tests.slice(24).sort((a,b)=>a.over20-b.over20).slice(0,8)]){
   console.log(r.name,r.over20.toFixed(3)+'%',r.mae.toFixed(3),Math.round(r.tris/1000)+'k');
 }
}finally{await browser.close()}
