// Foreground verification is a separate experiment from the windowless
// comparison. Require a full trace of this player's own WebView GPU child.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readPresentation} from '../windows/present.mjs';
import {distribution} from '../../src/engine/frame-stats.mjs';

const [label,mode='walk',dest='review/motion']=process.argv.slice(2);
assert.ok(label&&/^[\w-]+$/.test(label),'supply a new run label');
assert.ok(['walk','follow'].includes(mode),'only the walking route can be compared');
const file=join('.work/win/data',label);
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const exe=process.env.CM_EXE?.trim()||'Cheongmyeong.exe';
assert.ok(!existsSync(file+'.csv')&&!existsSync(file+'.json'),'use a new label');
const flags=['--width=1920','--task='+mode,'--duration=64','--runs=1','--quality=native','--show','--present'];
const exeHash=digest(exe);
const p=spawn(process.execPath,['tools/windows/run.mjs',label,...flags],{windowsHide:true,
  env:{...process.env,CM_EXE:exe},stdio:['ignore','inherit','inherit']});
// A lightweight clock outside the WebView helps distinguish two simultaneous
// stalls. It records no process list, keystrokes or other applications.
let last=performance.now();
const pauses=[];
const timer=setInterval(()=>{
  const t=performance.now();
  if(t-last>55)pauses.push([performance.timeOrigin+last,+(t-last).toFixed(2)]);
  last=t;
},16);
const status=await new Promise((ok,bad)=>{p.once('error',bad);p.once('close',ok)}).finally(()=>clearInterval(timer));
assert.equal(status,0,'Windows profile failed');
const meta=JSON.parse(readFileSync(file+'.json','utf8'));
assert.equal(meta.config.exe,exeHash);
assert.deepEqual(meta.issues,[]);
const runs=meta.records.filter(r=>r.type==='run');
assert.equal(runs.length,1);
const r=runs[0],trace={};
assert.deepEqual(r.render,[1920,1080]);assert.equal(r.camera,mode==='walk'?'first':'third');
assert.ok(!r.hiddenCount&&!r.lost&&!r.glError&&!r.errors.length&&r.steps>0&&r.wet&&r.litFrames);
const shown=readPresentation(meta,file+'.csv',trace);
assert.ok(shown.reported&&shown.displayChanges+shown.dropped===shown.count,'incomplete or ambiguous display coverage');
const callback=distribution(r.spans.flatMap(s=>s.raf));
const report={exe:exeHash,mode,flags,player:digest(file+'.json'),present:digest(file+'.csv'),
  gpu:r.gpu,resolution:r.render,camera:r.camera,steps:r.steps,wet:r.wet,torchFrames:r.litFrames,callback,shown,
  longFrames:trace.rows.filter(f=>f[1]>1000/30||f[2]>1000/30).map(row=>Object.fromEntries(trace.columns.map((c,i)=>[c,row[i]]))),
  nodePausesOver55ms:pauses.filter(([t])=>t>=r.startEpoch&&t<r.endEpoch).map(([t,ms])=>({elapsedMs:+(t-r.startEpoch).toFixed(1),ms}))};
mkdirSync(dest,{recursive:true});
writeFileSync(join(dest,label+'.json'),JSON.stringify(report,null,2)+'\n');
console.log(label,shown.displayRate,'display changes/s,',shown.dropped,'dropped,',shown.timing.max,'ms max',report.nodePausesOver55ms);
