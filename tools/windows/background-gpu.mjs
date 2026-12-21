// Aggregate utilization only. Do not account for unrelated applications by
// name or modify any system setting. Run between tests with our player closed.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const id=process.argv[2];
assert.match(id,/^[a-z0-9-]+$/);
const dir='.work/win/data/';
mkdirSync(dir,{recursive:true});
const columns=['utilization.gpu','power.draw','clocks.gr','temperature.gpu'];
const proc=spawn('nvidia-smi.exe',['--query-gpu='+columns.join(','),'--format=csv,noheader,nounits','-lms','1000'],{windowsHide:true,timeout:16000});
const rows=[];
createInterface({input:proc.stdout,crlfDelay:Infinity}).on('line',s=>{
 const row=s.trim().split(',').map(Number);
 if(row.length===columns.length&&row.every(Number.isFinite))rows.push(row);
 if(rows.length>=8)proc.kill();
});
await new Promise((ok,bad)=>{proc.on('error',bad);proc.on('close',ok)});
assert.equal(rows.length,8);
writeFileSync(dir+'opt-idle-'+id+'.json',JSON.stringify({columns,rows})+'\n');
console.log('Background sample',id,rows.map(s=>s[0]),'%');
