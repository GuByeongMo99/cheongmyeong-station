// Validate the actual offline release through each entrance, including
// the two control schemes. Store diagnostics under .work only.
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [target='index.html',dir='.work/craft/regression',selection='all']=process.argv.slice(2);
const game=resolve(target);
const label='craft08';
const cases=[
 ['walk','check.mjs',[]],
 ['tunnel','check-tunnel.mjs',[game,join(dir,'tunnel')]],
 ['optics','windows/check-tuning.mjs',[game,label]],
 ['player','windows/check-player.mjs',[]],
 ['adventure','check-adventure.mjs',[game,join(dir,'adventure')]],
 ['album','check-album.mjs',[game,join(dir,'album')]],
 ...['voyage','landing','cruise'].flatMap((name,i)=>['','-touch'].map(ext=>{
   const size=ext?(i===0?['420','850','touch']:['410','870','touch']):(i===0?['1440','810']:['1366','768']);
   return [name+ext,'check-'+name+'.mjs',[game,join(dir,name+ext),...size]];
 }))
];
mkdirSync(dir,{recursive:true});
const stamp=createHash('sha256').update(readFileSync(game)).digest('hex');
const keys=selection==='all'?cases.map(q=>q[0]):selection.split(',');
let bad=false;
for(const key of keys){
  const [id,tool,args]=cases.find(v=>v[0]===key);
  const env={...process.env,CM_HTML:game,CM_CHECK_FOLDER:join(dir,id)};
  delete env.BROWSER;
  console.log('checking '+id);
  const start=Date.now();
  const child=spawnSync(process.execPath,['tools/'+tool,...args],{env,windowsHide:true,timeout:530000,encoding:'utf8',maxBuffer:32*1024*1024});
  const output=String(child.stdout||'')+String(child.stderr||'')+(child.error?.message||'');
  writeFileSync(join(dir,id+'.log'),output);
  const ok=child.status===0;
  const record={id,ok,html:stamp,seconds:(Date.now()-start)/1000};
  writeFileSync(join(dir,id+'-result.json'),JSON.stringify(record));
  if(!ok){bad=true;console.warn(output.slice(-620))}
  console.log(id,ok?'OK':'FAILED',record.seconds+'s');
}
if(bad)process.exitCode=1;
