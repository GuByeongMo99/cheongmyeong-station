import {createHash} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

export const home='review/craft',work='.work/craft',archive=join(home,'0.7.0.zip');
export const baseHashes={
 archive:'19fd4bb0e5ecc50d6a60b4fc055f06323b50fb74edc0627de5bb46e056507702',
 'index.html':'432dff5c2d2d02b0d8b1a58e68793fca63f9649412b31f4996327e103b77d050',
 'Cheongmyeong.exe':'28624de8bd5abfc6f95e6b794297c1842debecdf78daf66c794697832faec286'
};
export const sha=data=>createHash('sha256').update(data).digest('hex');
export const digest=file=>sha(readFileSync(file));
export const describe=file=>({sha256:digest(file),bytes:statSync(file).size});
export const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
export const json=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
export const cmd=(bin,args,opt={})=>execFileSync(bin,args,{windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024,...opt});
export function original(name='index.html'){
  assert.ok(['index.html','Cheongmyeong.exe'].includes(name));
  const dir=join(work,'before'),file=join(dir,name);
  if(!existsSync(file)){
    assert.equal(digest(archive),baseHashes.archive);
    const blob=cmd('tar',['-xOf',archive,name],{encoding:null,maxBuffer:256*1024*1024});
    assert.equal(sha(blob),baseHashes[name]);
    mkdirSync(dir,{recursive:true});writeFileSync(file,blob,{flag:'wx'});
  }
  assert.equal(digest(file),baseHashes[name]);
  return file;
}
export function playerStamp(){
  return {before:baseHashes['index.html'],after:digest('index.html')};
}
export const videoName='Cheongmyeong-Before-After.mp4';
