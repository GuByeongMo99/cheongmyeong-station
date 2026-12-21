import {createHash} from 'node:crypto';
import {openSync,readSync,closeSync,readdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {home} from './io.mjs';

// Hash in blocks so the master video doesn't need to live in a Buffer.
export function checksum(file){
  const f=openSync(file,'r'),hash=createHash('sha256'),buf=Buffer.allocUnsafe(2*1024*1024);
  try{
    for(let n;(n=readSync(f,buf))!==0;)hash.update(buf.subarray(0,n));
  }finally{closeSync(f)}
  return hash.digest('hex');
}
function entries(dir){
  const files=[];
  for(const d of readdirSync(dir,{withFileTypes:true})){
    if(d.name==='desktop.ini'||d.name==='Thumbs.db'||d.name.startsWith('.'))continue;
    if(d.isFile())files.push(d.name);
    else if(d.isDirectory())for(const f of entries(join(dir,d.name)))files.push(d.name+'/'+f);
  }
  return files;
}
export function manifest(write=false){
  const name='SHA256SUMS.txt',file=join(home,name);
  const files=entries(home).filter(v=>v!==name).sort();
  const index=Object.fromEntries(files.map(f=>[f,checksum(join(home,f))]));
  const content=files.map(f=>index[f]+'  '+f).join('\n')+'\n';
  if(write)writeFileSync(file,content);
  else{
    const old=readFileSync(file,'utf8').replaceAll('\r','');
    if(old!==content){
      const seen=new Set(old.split('\n'));
      const mismatch=files.filter(f=>!seen.has(index[f]+'  '+f));
      assert.fail('File mismatch in '+home+' or entry removed: '+mismatch.join(', '));
    }
  }
  return index;
}
