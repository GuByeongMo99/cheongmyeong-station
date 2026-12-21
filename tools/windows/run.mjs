import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {brief,recordLog} from './stats.mjs';
const [label='native',...args]=process.argv.slice(2);
if(!/^[\w-]+$/.test(label))throw Error('use a short label');
const target=resolve(process.env.CM_EXE||'Cheongmyeong.exe'),stage='.work/win/data',file=stage+'/'+label;
const flags=args.filter(x=>x!=='--present'&&x!=='--gpu');
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const config={exe:hash(target),flags};
const records=[],issues=[],monitors=[];
const option=(k,d)=>+(flags.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]||d);
const timeout=120000+option('runs',1)*180000;
mkdirSync(stage,{recursive:true});
const pm=process.env.PRESENTMON||'.work/win/PresentMon-2.6.1-x64.exe';
if(args.includes('--present')&&(!existsSync(pm)||hash(pm)!=='809c339627136cb618b1c702a330045614d90bed42a9a4c74f0d817d8142845a'))throw Error('Use signed Intel PresentMon 2.6.1 x64.');
function monitor(pid){
 if(monitors.length||!pid||!args.includes('--present'))return;
 const duration=4+option('runs',1)*(1+(flags.includes('--task=river')?113:option('duration',64)));
 const csv=file+'.csv';
 if(existsSync(csv))throw Error('Choose a new name for this PresentMon record.');
 const p=spawn(pm,['--process_id',String(pid),'--date_time','--v1_metrics','--no_console_stats','--timed',String(duration),'--terminate_on_proc_exit',
   '--terminate_after_timed','--session_name','Cheongmyeong-'+pid+'-'+process.pid,'--output_file',csv],{windowsHide:true});
 let logs='';
 p.stdout.on('data',b=>logs+=b);p.stderr.on('data',b=>logs+=b);
 monitors.push(new Promise((ok,bad)=>{
    p.once('error',bad);
    p.once('close',code=>{
      writeFileSync(file+'-pm.log',logs);
      if(code)issues.push('PresentMon: '+code);
      console.log('PresentMon',code,existsSync(csv)?readFileSync(csv,'utf8').split('\n').length:'no rows');ok();
    });
 }));
}
// Optional aggregate sensor samples. No process lists, global inputs or screenshots.
const sensor=args.includes('--gpu')?spawn('nvidia-smi.exe',
  ['--query-gpu=utilization.gpu,temperature.gpu,power.draw,clocks.gr,memory.used,clocks.mem,pstate','--format=csv,noheader,nounits','-lms','1000'],
  {windowsHide:true}):null;
const sensors=[];
if(sensor){
  sensor.on('error',err=>issues.push(err.message));
  const lines=createInterface({input:sensor.stdout,crlfDelay:Infinity});
  lines.on('line',v=>sensors.push([Date.now(),...v.trim().split(/, */).map(q=>Number.isFinite(+q)?+q:q)]));
}
const start=performance.now();
const p=spawn(target,['--profile',...flags],{windowsHide:true,timeout,cwd:dirname(target)});
const initial=Date.now();
const save=()=>writeFileSync(file+'.json',JSON.stringify({label,config,initial,records,issues}));
const input=createInterface({input:p.stdout,crlfDelay:Infinity});
const complete=new Promise((a,c)=>{p.on('close',(code,s)=>a([code,s]));p.on('error',c)});
let gpu;
input.on('line',line=>{
 try{
   const row=JSON.parse(line);
   row.wallFromLaunch=Math.round(performance.now()-start);
   if(row.type==='photo'){
     if(!/^[a-z-]+$/.test(row.name))throw Error('bad shot name');
     writeFileSync(file+'-'+row.name+'.jpg',Buffer.from(row.image,'base64'));delete row.image;
   }
   if(row.type==='processes')gpu=row.children.find(r=>r.gpu)?.pid;
   if(row.type==='boot')monitor(gpu);
   if(/^(blocked|processFailed|hostError|failure)$/.test(row.type))issues.push(row);
   records.push(row);
   if(!['processes','memory','photo'].includes(row.type))console.log(row.type,recordLog(row));
   save();
 }catch(e){issues.push(String(e));console.log('invalid measurement',String(e).slice(0,160))}
});
p.stderr.on('data',chunk=>console.log('app diagnostic',String(chunk).slice(0,260)));
const [code,signal]=await complete.finally(()=>{if(sensor)sensor.kill()});
if(sensors.length)writeFileSync(file+'-gpu.json',JSON.stringify(sensors));
if(code||signal||!records.some(d=>d.type==='end'))issues.push('incomplete run '+code+'/'+signal);
await Promise.all(monitors);
save();
if(issues.length)throw Error(JSON.stringify(issues).slice(0,500));
console.log('clean exit',brief(records)?.all||'ok');
