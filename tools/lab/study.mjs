// Keep one browser process on the GPU. Reverse the case list and the first
// condition every other launch. Never concatenate different resolutions.
import {spawnSync} from 'node:child_process';
import {mkdirSync,existsSync} from 'node:fs';
import {harness} from './harness.mjs';
import {digest,read,file} from './driver.mjs';
import {suites} from './design.mjs';
import assert from 'node:assert/strict';
const [tag='field',selection='all']=process.argv.slice(2);
if(!/^[\w-]+$/.test(tag))throw Error('Invalid study id');
const dir='.work/lab/'+tag;
mkdirSync(dir,{recursive:true});
const copy=dir+'/snapshot.html';
if(!existsSync(copy))harness(file,copy);
const sha=digest(copy),release=digest('index.html');
const groups={high:['fast','high','full',4,4,24],eco:['low','eco','full',3,4,12],midFast:['fast','mid','common',3,4,12],midLow:['low','mid','common',3,4,12]};
const runs=selection==='all'?Object.keys(groups):selection.split(',');
let protocol;
for(const group of runs){
 const [adapter,display,suite,launches,pairs,n]=groups[group];
 for(let i=0;i<launches;i++){
  const out=dir+'/'+adapter+'-'+display+'-'+i+'.json';
  if(!existsSync(out)){
    console.log('START',group,i,new Date().toISOString());
    const child=spawnSync(process.execPath,['tools/lab/measure.mjs',tag,adapter,display,suite,String(pairs),String(n),String(i)],{windowsHide:true,stdio:'inherit',env:{...process.env,CM_LAB_FILE:copy}});
    if(child.status!==0||child.error)throw child.error||Error('Interrupted study '+group+' '+i);
  }
  const t=read(out);protocol??=t.info.protocol;
  assert.equal(t.info.protocol,protocol);assert.equal(t.finished,true);assert.equal(t.html,sha);assert.equal(t.game,release);
  assert.equal(t.n,n);assert.equal(t.repeats,pairs);
  assert.deepEqual(t.cases,suites[suite]);assert.equal(t.rows.length,t.cases.length);
  assert.match(t.info.gpu,adapter==='low'?/AMD Radeon/:/NVIDIA/);
  console.log('OK',out,new Date().toISOString());
 }
}
