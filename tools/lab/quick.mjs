// One new audit directory per run. Do not overwrite the reference matrix.
import {spawnSync} from 'node:child_process';
import {read} from './driver.mjs';
import {summarize} from './protocol.mjs';
const [adapter='fast',display=adapter==='low'?'eco':'high',suite='quick']=process.argv.slice(2);
const tag='quick-'+Date.now();
const r=spawnSync(process.execPath,['tools/lab/measure.mjs',tag,adapter,display,suite,'6','12','0'],{stdio:'inherit',windowsHide:true});
if(r.status!==0)throw r.error??Error('Quick run failed');
const data=read('.work/lab/'+tag+'/'+adapter+'-'+display+'-0.json');
console.table(data.rows.map(row=>{
 const s=summarize(row.pairs);
 return {case:row.id,'A ms':s.a.toFixed(3),'B ms':s.b.toFixed(3),'saved %':s.pct.toFixed(2),'MAD pp':s.mad.toFixed(2),wins:s.wins+'/'+s.samples,'over 20 %':Math.max(...row.quality.map(x=>x.over20)).toFixed(5)};
}));
