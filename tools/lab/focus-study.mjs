// Follow-up: full geometry, current screen-size LOD, and a more selective
// treatment. Every permutation is used once per launch for counterbalance.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {launch,file,save,digest} from './driver.mjs';
import {installFocus} from './focus.mjs';
const [label,adapter='low',display='eco',cases='camp,walk,platform',repeat='2']=process.argv.slice(2);
if(!label||!/^[a-z0-9-]+$/.test(label))throw Error('Choose a fresh experiment label.');
const options=JSON.parse(readFileSync('.work/lab/'+label+'.json','utf8'));
const plan=options.plan;
const schedule=['ABC','BCA','CAB','CBA','BAC','ACB'];
const resultPath='.work/lab/'+label+'-'+adapter+'-'+display+'.json';
if(existsSync(resultPath))throw Error('Already measured '+resultPath);
const study={label,adapter,display,options,html:digest(file),script:digest('tools/lab/focus.mjs'),runs:[]};
const names=cases.split(',');
for(let round=0;round<+repeat;round++){
  const {page,browser,info,check}=await launch(adapter==='low',file,undefined,installFocus);
  const run={round,info,start:new Date().toISOString(),rows:[]};
  try{
    assert.match(info.gpu,adapter==='low'?/Radeon/:/NVIDIA/);
    await page.evaluate(d=>cmBench.resize(d),display);
    for(const scene of round%2?names.toReversed():names){
      const row=await page.evaluate(({scene,plan,round,sequence})=>{
        const id='lod/'+scene,b=cmBench,focus=cmFocus;
        const set=x=>{focus.plan=x==='C'?plan:null};
        const blocks=[],quality={},n=12;
        set('B');b.prime(id,n);set('C');b.prime(id,n);
        for(const order of sequence){
          const item={order};
          for(const k of order){
            set(k);item[k]=b.block(id,k==='A'?'A':'B',n);
          }
          blocks.push(item);
        }
        const indices=[0,1,6,11];
        set('B');quality.AB=b.compare(id,indices);
        set('C');quality.AC=b.compare(id,indices);
        focus.plan={...plan,against:'shipped'};quality.BC=b.compare(id,indices);
        set('B');b.check();
        return {scene,blocks,quality};
      },{scene,plan,round,sequence:round%2?schedule.toReversed():schedule});
      check();run.rows.push(row);
      console.log(round,scene,'times',...['A','B','C'].map(k=>(row.blocks.reduce((v,t)=>v+t[k].ms,0)/6).toFixed(3)),'changed AB AC',...['AB','AC'].map(k=>Math.max(...row.quality[k].map(t=>t.over20)).toFixed(3)+'%'));
    }
    run.end=new Date().toISOString();study.runs.push(run);save(resultPath,study);
  }finally{await browser.close()}
}
console.log('Saved',resultPath);
