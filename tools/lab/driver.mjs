import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const file=process.env.CM_LAB_FILE||'review/lab/bench.html';
export const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
export const read=f=>JSON.parse(readFileSync(f,'utf8'));
export function save(file,data){
  writeFileSync(file+'.partial',JSON.stringify(data));
  renameSync(file+'.partial',file);
}
export const argsFor=low=>['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling',...(low?['--force_low_power_gpu']:[])];
export async function launch(low=false,other=file,viewport={width:1920,height:1080},setup=null){
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:argsFor(low)});
 try{
  const page=await browser.newPage({viewport,offline:true});
  const errors=[];
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,500));console.error(m.text().slice(0,500))}});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,480))});
  page.on('request',q=>{if(!/^(file|data|blob):/.test(q.url()))errors.push('External request')});
  await page.goto(pathToFileURL(resolve(other)).href+(other===file?'?cli=1':''),{timeout:120000});
  if(setup)for(const hook of [setup].flat())await page.evaluate(hook);
  const info=other===file?await page.evaluate(async()=>({...await window.cmStart(),protocol:window.cmProtocol})):null;
  if(other===file&&(!info?.gpu||/swiftshader|llvmpipe|basic render/i.test(info.gpu)))throw Error('Hardware rendering unavailable '+info?.gpu);
  if(info)console.log('Chrome '+browser.version()+' GPU '+info.gpu+' multi='+info.multi);
  function check(){if(errors.length)throw Error(errors.join(' | ').slice(0,930))}
  check();
  return {browser,page,errors,info,check,version:browser.version()};
 }catch(e){await browser.close();throw e}
}
mkdirSync('.work/lab',{recursive:true});
