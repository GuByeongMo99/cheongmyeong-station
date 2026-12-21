import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {brief,recordLog} from './stats.mjs';
const [label='chrome',w='1920',quality='auto',runs='1',src='index.html',task='walk',adapter='default']=process.argv.slice(2);
const config={quality,runs:+runs,task,html:createHash('sha256').update(readFileSync(src)).digest('hex')};
const root='.work/win/data';
mkdirSync(root,{recursive:true});
const code=(await build({entryPoints:['tools/windows/measure.mjs'],format:'iife',globalName:'perf',bundle:true,minify:true,write:false})).outputFiles[0].text;
const start=performance.now(),records=[],issues=[];
const args=['--enable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required'];
if(adapter==='low')args.push('--force_low_power_gpu');
const b=await chromium.launch({channel:'chrome',headless:true,args});
try{
  const p=await b.newPage({viewport:{width:+w,height:Math.round(+w*9/16)}});
  p.on('pageerror',e=>issues.push(String(e)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  let finish,fail;const done=new Promise((a,c)=>{finish=a;fail=c});
  const timer=setTimeout(()=>fail(Error('timeout')),120000+120000*config.runs);
  try {
    await p.exposeFunction('report',o=>{
      o.wallFromLaunch=Math.round(performance.now()-start);
      console.log(o.type,recordLog(o));records.push(o);
      writeFileSync(root+'/'+label+'.json',JSON.stringify({label,config,src,records,issues}));
      if(o.type==='failure')fail(Error(o.error));
      if(o.type==='end')finish();
    });
    await p.addInitScript({content:code+'\nif(location.protocol==="file:")perf.measure('+JSON.stringify(config)+',report);'});
    await p.goto(pathToFileURL(src).href+(task==='live'||task==='smoke'?'':'#review'),{timeout:90000});
    await done;
    if(issues.length)throw Error(issues.join(' '));
    console.log(brief(records).all);
  } finally {clearTimeout(timer)}
}finally{await b.close()}
