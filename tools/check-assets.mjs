// Inventory and integrity, not an automated legal opinion. All inputs are
// local. Validate the exact bytes the game ships instead of filenames alone.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {join,dirname} from 'node:path';

const win=process.argv.includes('--windows');
const output=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
const text=f=>readFileSync(f,'utf8').replace(/\r\n?/g,'\n');
const json=f=>JSON.parse(text(f));
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const hash=f=>sha(readFileSync(f));
const pkg=json('package.json'),lock=json('package-lock.json');
assert.equal(pkg.version,lock.version);
assert.deepEqual(pkg.dependencies,{three:'0.187.0'});
assert.equal(json('node_modules/three/package.json').version,pkg.dependencies.three);
const html=readFileSync('index.html');
const source=html.toString('utf8');
const report={version:pkg.version,html:sha(html),assets:{},notices:{},model:{},surfaces:{}};
const expected=new Map();
for(const line of text('assets/surfaces.sha256').trim().split('\n')){
  const [digest,file]=line.split(/\s+/);
  assert.match(file,/^\w+\.(webp|jpg)$/);
  assert.match(digest,/^[0-9a-f]{64}$/);
  assert.equal(hash('assets/surfaces/'+file),digest);
  report.surfaces[file]=digest;expected.set(file,digest);
}
assert.equal(expected.size,24);
assert.deepEqual(readdirSync('assets/surfaces').sort(),[...expected.keys()].sort());
const character=json('assets/doyun.source.json');
const unpack=gunzipSync(readFileSync('assets/doyun.bin'));
const meta=JSON.parse(unpack.subarray(4,4+unpack.readUInt32LE(0)));
assert.equal(meta.source,character.sculpt);
assert.equal(hash('assets/doyun.bin'),character.runtime);
assert.equal(meta.tex.length,5);
assert.equal(meta.version,2);
const refs='tools/face/ref/';
for(const [f,digest] of Object.entries(character.makehuman)){
  assert.equal(hash(refs+f),digest);
  assert.match(text(refs+f).slice(0,500),/explicitly released as CC0/);
}
assert.equal(Object.keys(character.makehuman).length,3);
assert.match(text(refs+'LICENSE.ASSETS.md'),/CC0 1.0 Universal/);
const archive=['review/face/Cheongmyeong.glb',...Object.keys(character.references).map(k=>refs+k)];
const artHashes=[character.sculpt,...Object.values(character.references)];
report.model={runtime:character.runtime,sculpt:meta.source,channels:meta.tex.length,cc0:character.makehuman,localOriginalsChecked:[]};
for(const [i,f] of archive.entries())if(existsSync(f)){
  assert.equal(hash(f),artHashes[i],f);
  report.model.localOriginalsChecked.push(f);
}
for(const [tag,file] of Object.entries({survivor:'doyun',clouds:'sky',volume:'volume',light:'light'}))
  expected.set(tag,hash('assets/'+file+'.bin'));
assert.equal(expected.get('clouds'),json('assets/sky.json').sha256);
for(const tag of ['plazaLight','wharfLight','walkLight','landing','hull','mesh','elements'])expected.set(tag,null);
const rx=/<script type="application\/octet-stream" id="asset-([^"]+)">/g;
for(const m of source.matchAll(rx)){
  const name=m[1],start=m.index+m[0].length,end=source.indexOf('</script>',start);
  assert.ok(end>start&&expected.has(name),'unexpected payload '+name);
  const bytes=Buffer.from(source.slice(start,end),'base64'),digest=sha(bytes);
  if(expected.get(name))assert.equal(digest,expected.get(name),name);
  report.assets[name]={bytes:bytes.length,hash:digest};expected.delete(name);
}
assert.equal(expected.size,0,'missing game assets '+[...expected.keys()].join(', '));
assert.doesNotMatch(source,/<(?:script|audio|video|iframe|link)\b[^>]*(?:src|href)=["']https?:|@font-face|data:(?:font|audio|video)\//i);
for(const f of ['node_modules/three/LICENSE','licenses/earcut.txt']){
  const copy=text(f).trim();
  assert.ok(copy.length>600&&source.endsWith('-->\n')&&source.slice(-5000).includes(copy),'HTML notice '+f);
  report.notices[f]=sha(copy);
}
if(win){
  assert.equal(process.platform,'win32');
  const root='.work/win',build=json(root+'/build.json'),exe=readFileSync('Cheongmyeong.exe');
  assert.equal(build.html,report.html);assert.equal(build.sha256,sha(exe));
  assert.ok(exe.includes(html),'HTML in executable');
  assert.ok(exe.includes(readFileSync(root+'/notices.txt')),'resource 103');
  const notices=text(root+'/notices.txt');
  for(const file of ['THIRD_PARTY.md',...Object.keys(report.notices),root+'/sdk/LICENSE.txt',root+'/sdk/NOTICE.txt']){
    const copy=text(file).trim();
    assert.ok(notices.includes(copy),file);
    report.notices[file]=sha(copy);
  }
  assert.equal(build.sdk,'1.0.4402.50');
  assert.equal(hash(root+'/microsoft.web.webview2.'+build.sdk+'.nupkg'),'ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b');
  const zip='review/doyun/Cheongmyeong-Windows-x64.zip';
  const zipped=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','tools/windows/check-zip.ps1',zip],
    {windowsHide:true,encoding:'utf8'}).trim().replace(/^\uFEFF/,''));
  const guide='게임 안내.txt';
  assert.deepEqual(Object.keys(zipped).sort(),['Cheongmyeong.exe','NOTICES.txt','SHA256SUMS.txt',guide].sort());
  assert.equal(zipped['Cheongmyeong.exe'],build.sha256);
  assert.equal(zipped['NOTICES.txt'],hash(root+'/notices.txt'));
  assert.equal(zipped[guide],sha('\uFEFF'+text('windows/'+guide).replace(/\n/g,'\r\n')));
  assert.equal(zipped['SHA256SUMS.txt'],hash(join(root,'package','SHA256SUMS.txt')));
  for(const row of text(root+'/package/SHA256SUMS.txt').trim().split('\n')){
    const [digest,file]=row.split('  ');assert.equal(zipped[file],digest);
  }
  assert.ok(text('windows/'+guide).includes(pkg.version));
  report.windows={...build,zip:hash(zip),files:zipped};
}
if(output){mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n')}
console.log('Verified',Object.keys(report.assets).length,'payloads, 24 matching surfaces, 3 CC0 source files and bundled notices.');
console.log('Local art originals checked',report.model.localOriginalsChecked.length,'of',archive.length);
if(win)console.log('Verified HTML in EXE, SDK, notices and 4 files in ZIP',report.windows.zip);
