// The photographic review is always a separate pass, never sampled from a timer.
import {profiles,summarizeProfile} from './analysis.mjs';
import {encode,cityStats,citySheet} from './frames.mjs';
import {difference} from './protocol.mjs';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tag='field',selection='all']=process.argv.slice(2);
const dir='.work/lab/'+tag;
process.env.CM_LAB_FILE??=dir+'/snapshot.html';
const {launch,read,save,digest,file}=await import('./driver.mjs');
const keys=selection==='all'?Object.keys(profiles):selection.split(',');
const records=dir+'/pictures.json',prior=existsSync(records)?read(records):null;
const snapshots=prior??{html:digest(file),game:digest('index.html'),assets:{},tabs:{}};
assert.equal(snapshots.html,digest(file));
async function skyline(page,w,h,low){
  const scale=w/1280;
  const [left,top,x,y]=[38,165,826,229].map(n=>Math.round(n*scale));
  const crop={w:x,h:y,left,top,cols:4,rows:11,count:41,stepMM:22,threshold:12};
  const pair={};
  for(const letter of ['A','B']){
    const frames=await page.evaluate(({crop,h,letter})=>{
      const cuts=[];
      cmBench.shots('history/skyline',letter,Array.from({length:crop.count},(_,i)=>i),(u8,i,width,height)=>{
        const {w,h:rows,left,top}=crop;
        const out=new Uint8Array(w*rows*4);
        for(let j=0;j<rows;j++){
          const base=((height-top-rows+j)*width+left)*4;
          out.set(u8.subarray(base,base+4*w),4*j*w);
        }
        cuts.push(out.toBase64());
      });
      return cuts;
    },{crop,h,letter});
    const pixels=citySheet(frames.map(x=>Buffer.from(x,'base64')),crop);
    const shot=encode(pixels,x*crop.cols,y*crop.rows,snapshots.assets);
    pair[letter]={shot,...cityStats(pixels,crop)};
  }
  return {crop,pair};
}
for(const k of keys){
  const p=profiles[k];
  const runs=Array.from({length:p.launches},(_,i)=>read(dir+'/'+p.adapter+'-'+p.display+'-'+i+'.json'));
  const stats=summarizeProfile(k,runs);
  const low=p.adapter==='low';
  const {page,browser,info,check}=await launch(low);
  try{
    assert.equal(info.core,stats.info.core);assert.equal(info.gpu,stats.info.gpu);assert.equal(info.protocol,stats.info.protocol);
    assert.equal(snapshots.html,runs[0].html);
    await page.evaluate(d=>cmBench.resize(d),p.display);
    const tab=snapshots.tabs[k]??={shots:{},gpu:info.gpu};
    const {w,h}=stats.layout;
    if(k!=='high'&&!tab.city){
      tab.city=await skyline(page,w,h,low);save(records,snapshots);
      console.log(k,'city',tab.city.pair.A.blink,tab.city.pair.B.blink);
    }
    for(const row of stats.rows){
      const {id,quality}=row,frame=quality.frame;
      if(tab.shots[id])continue;
      const shot=await page.evaluate(({id,frame})=>{
        const out={};
        cmBench.prime(id,12);
        const [d]=cmBench.compare(id,[frame],(a,b)=>{out.a=a.toBase64();out.b=b.toBase64()});
        return {...out,d};
      },{id,frame});
      const a=Buffer.from(shot.a,'base64'),b=Buffer.from(shot.b,'base64');
      const d=difference(a,b);
      assert.deepEqual(shot.d,{i:frame,...d});
      const A=encode(a,w,h,snapshots.assets),B=encode(b,w,h,snapshots.assets);
      tab.shots[id]={A,B,d,frame};
      check();save(records,snapshots);
      console.log(k,id,'frame '+frame,'over20 '+d.over20.toFixed(5)+'%','files '+Object.keys(snapshots.assets).length);
    }
    check();
  }finally{await browser.close()}
}
const assets=Object.values(snapshots.assets);
console.log('Images',assets.length,(assets.reduce((n,a)=>n+a.bytes,0)/1048576).toFixed(1)+' MiB');
