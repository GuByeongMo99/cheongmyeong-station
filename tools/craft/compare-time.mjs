// Measure one context per Chrome process. Repeating the same 0.7.0 game
// in two tabs showed a strong order effect on some integrated GPUs. Use
// symmetric ABBA launches and record each independent batch and device.
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {original} from './io.mjs';
const [file='index.html',dir='.work/craft/performance',quality='native',frames='5',old=original()]=process.argv.slice(2);
assert.ok(['eco','native'].includes(quality));
const low=quality==='eco',width=low?1280:1920,rounds=Number(frames);
assert.ok(rounds>=3&&Number.isInteger(rounds));
const path=join(dir,quality);
mkdirSync(path,{recursive:true});
const bundle={quality,rounds,width,samples:[],rows:{}};
const median=a=>{const x=a.toSorted((a,b)=>a-b);return (x[Math.floor(x.length/2)]+x[Math.floor((x.length-1)/2)])*.5};
for(const [i,after]of [false,true,true,false].entries()){
  const out=join(path,'run'+i+'.json');
  console.log(quality,'independent game',i+1,after?'0.8':'0.7');
  const job=spawnSync(process.execPath,['tools/profile-views.mjs',after?file:old,out,String(width),String(rounds),'--craft',...(low?['--integrated']:[])],{windowsHide:true,encoding:'utf8',timeout:780000});
  if(job.status!==0||job.error||/error|incomplete|failed/i.test(job.stderr))throw Error([job.error,job.stderr,job.stdout].join(' '));
  const data=JSON.parse(readFileSync(out));
  assert.ok(Object.keys(data.log).length>=45);
  assert.match(data.gpu,low?/AMD Radeon/i:/NVIDIA/i);
  const first=bundle.samples[0];
  if(first){
    for(const key of ['gpu','width','height','browser','n'])assert.equal(data[key],first[key]);
    assert.deepEqual(Object.keys(data.log),Object.keys(first.log));
  }
  for(const [key,item] of Object.entries(data.log)){
    assert.equal(item.batches.length,rounds+1);
    assert.equal(item.median,median(item.batches.slice(1)));
    if(!bundle.rows[key])bundle.rows[key]={before:[],after:[]};
    const row=bundle.rows[key];
    row[after?'after':'before'].push(...item.batches.slice(1));
  }
  bundle.samples.push({...data,after});
  console.log('sum',Object.values(data.log).reduce((n,r)=>n+r.median,0).toFixed(3),'ms');
}
assert.equal(bundle.samples[0].sha256,bundle.samples[3].sha256);
assert.equal(bundle.samples[1].sha256,bundle.samples[2].sha256);
let before=0,after=0;
for(const [key,pair]of Object.entries(bundle.rows)){
  const x=median(pair.before),y=median(pair.after);
  before+=x;after+=y;
  bundle.rows[key]={before:x,after:y};
}
bundle.total={before,after,percent:100*(after/before-1)};
writeFileSync(join(path,'batches.json'),JSON.stringify(bundle));
console.log(quality,bundle.total);
