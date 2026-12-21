// Keep a single running game. Use a fresh process each time, in ABBA
// order to balance shader warmup, clock changes and temperature trends.
// Work is intentionally sequential. Do not record video while timing.
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {brief} from '../windows/stats.mjs';
import {read,digest,original} from './io.mjs';

export const tests={
  walk:{title:'승강장과 침수 터널',task:'live',width:1920,quality:'auto'},
  river:{title:'지상 출구에서 강나루까지',task:'river',width:1920,quality:'auto'},
  eco:{title:'내장 그래픽 · 승강장과 침수 터널',task:'live',width:1280,quality:'eco'},
  ecoRiver:{title:'내장 그래픽 · 강나루 항해',task:'river',width:1280,quality:'eco'},
  uhd:{title:'고해상도 · 승강장과 침수 터널',task:'live',width:3840,quality:'native'}
};
export const passes=[0,1,1,0];
export const releaseTag=process.env.CM_SERIES||'craft08g';
assert.match(releaseTag,/^[a-z0-9-]+$/);
export const label=(id,i,again=false)=>releaseTag+(again?'-recheck-':'-run-')+id+'-'+i;
export const record=id=>read('.work/win/data/'+id+'.json');
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const old=resolve(original('Cheongmyeong.exe'));
 const player=readFileSync('.work/win/standalone.txt','utf8').trim();
 assert.equal(digest(player),digest('Cheongmyeong.exe'));
 const paths=[old,player],hashes=paths.map(digest);
 const list=process.argv[2]?process.argv[2].split(','):Object.keys(tests);
 const again=process.argv[3]==='--again';
 const indices=process.argv[3]&&!again?process.argv[3].split(',').map(Number):passes.map((_,i)=>i);
 for(const id of list){
  const {task,width,quality}=tests[id];
  for(const j of indices){
   const side=passes[j],trial=label(id,j,again);
   console.log('measure',trial,side?'0.8.0':'0.7.0',new Date().toISOString());
   const args=['tools/windows/run.mjs',trial,'--task='+task,'--width='+width,
    '--quality='+quality,quality==='eco'?'--integrated':'--gpu'];
   const r=spawnSync(process.execPath,args,{windowsHide:true,timeout:340000,
     env:{...process.env,CM_EXE:paths[side]},encoding:'utf8'});
   if(r.status!==0)throw Error([r.stdout,r.stderr,r.error].join(' ').slice(-1500));
   const {records,issues,config}=record(trial),run=records.find(n=>n.type==='run');
   assert.equal(config.exe,hashes[side]);assert.deepEqual(issues,[]);
   assert.ok(run&&!run.glError&&!run.lost&&run.errors.length===0);
   assert.match(run.gpu,quality==='eco'?/AMD Radeon/i:/NVIDIA/i);
   if(task==='river')assert.ok(run.home&&run.leg===5);
   const {all}=brief(records);
   console.log(id,j,run.render.join('x'),all.fps,all.low,all.p99,all.frames,run.hiddenCount);
  }
 }
}
