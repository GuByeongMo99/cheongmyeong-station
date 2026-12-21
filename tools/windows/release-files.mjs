import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const digest=file=>sha(readFileSync(file));

// package.ps1 writes the executable as the first known-size Deflate entry.
// Check the whole archive first, then the player and its embedded HTML.
export function unpack(zip,hash,build){
  const buf=readFileSync(zip);
  assert.equal(sha(buf),hash);
  assert.equal(buf.readUInt32LE(0),0x04034b50);
  assert.equal(buf.readUInt16LE(6)&9,0);
  assert.equal(buf.readUInt16LE(8),8);
  assert.equal(buf.readUInt32LE(22),build.size);
  const nameEnd=30+buf.readUInt16LE(26);
  assert.equal(buf.toString('utf8',30,nameEnd),'Cheongmyeong.exe');
  const start=nameEnd+buf.readUInt16LE(28);
  const game=inflateRawSync(buf.subarray(start,start+buf.readUInt32LE(18)),{maxOutputLength:build.size});
  assert.equal(game.length,build.size);
  assert.equal(sha(game),build.sha256);
  const first=game.indexOf('<!doctype html>\n<html lang="ko">'),end='THE SOFTWARE.\n\n-->\n';
  const last=game.indexOf(end,first);
  assert.ok(first>0&&last>first);
  const html=game.subarray(first,last+end.length);
  assert.equal(sha(html),build.html);
  return {game,html};
}

export function previous(){
  const dir='review/performance/';
  const {build,zip,zipSha256}=JSON.parse(readFileSync(dir+'measurements.json','utf8'));
  return unpack(dir+zip,zipSha256,build);
}

// Keep the original player reproducible from the archived public package,
// even when the private .work folder has been cleaned.
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const {game,html}=previous();
  mkdirSync('.work/opt/base',{recursive:true});
  for(const [name,bytes] of [['index.html',html],['Cheongmyeong.exe',game]]){
    const filename='.work/opt/base/'+name;
    try{writeFileSync(filename,bytes,{flag:'wx'})}
    catch(error){if(error.code!=='EEXIST')throw error;assert.equal(digest(filename),sha(bytes))}
    console.log(name,sha(bytes));
  }
}
