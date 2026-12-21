// Recompute the comparisons using only published evidence, without .work,
// a browser, a compiler or a graphics adapter. The optional --decode pass
// additionally decodes every frame and both audio tracks using FFmpeg.
import {readFileSync,statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {framesForWindows,checkSheets,checkMarkers} from './window-walk.mjs';
import {manifest} from './manifest.mjs';
import {home,cmd,baseHashes,digest,describe,playerStamp,sha,videoName,read} from './io.mjs';
import {compareWater,compareFrames,validate,models,inventory,installed,repetitions,routes,rechecks,renderCost} from './quality.mjs';
import {checkViews} from './gallery.mjs';
import {featured} from './register.mjs';
import {items,keys} from './catalogue.mjs';
import {chapters,frames,fps,seconds,width,height,move} from './tour.mjs';

const root=name=>join(home,name);
const files=manifest();
const data=name=>read(root(name+'.json'));
function archived(name){
  const file=root('evidence/'+name+'.json.gz');
  return JSON.parse(gunzipSync(readFileSync(file)));
}
const report=data('results'),source=playerStamp();
assert.deepEqual(report.source,source);
assert.equal(report.version,read('package.json').version);
assert.equal(files['0.7.0.zip'],baseHashes.archive);
assert.deepEqual(report.files.game,describe('index.html'));
assert.deepEqual(report.files.exe,describe('Cheongmyeong.exe'));
const pack='Cheongmyeong-Windows-x64.zip';
assert.equal(report.files.zip.sha256,files[pack]);
assert.equal(report.files.zip.bytes,statSync(root(pack)).size);
const member=(archive,file)=>cmd('tar',['-xOf',root(archive),file],{encoding:null,maxBuffer:210*1024*1024});
assert.equal(sha(member('0.7.0.zip','index.html')),source.before);
assert.equal(sha(member('0.7.0.zip','Cheongmyeong.exe')),baseHashes['Cheongmyeong.exe']);
const exe=member(pack,'Cheongmyeong.exe');
const player=report.files.exe.sha256;
assert.equal(sha(exe),player);
assert.ok(exe.indexOf(readFileSync('index.html'))>0,'HTML must match embedded game');
const list=member(pack,'SHA256SUMS.txt').toString('utf8').trim().split(/\r?\n/);
assert.equal(list.length,3);
for(const entry of list){
  const [,hash,file]=entry.match(/^([0-9a-f]{64})  (.+)$/);
  if(file==='Cheongmyeong.exe')assert.equal(player,hash);
  else{
    assert.match(file,/^[^\\\/]+\.txt$/);
    assert.equal(sha(member(pack,file)),hash);
  }
}

const tests=readFileSync(root('tests.tap'),'utf8');
const checks=validate(archived('qa'),source,player,tests);
const geometry=archived('geometry'),regions=archived('regions');
assert.deepEqual(checks,report.checks);
assert.deepEqual(models(geometry,regions),report.model);
assert.deepEqual(installed(archived('scene'),geometry,source),report.placed);
assert.deepEqual(repetitions(archived('replay'),source),report.repeat);
assert.deepEqual(inventory(archived('inspection'),geometry,source,files['parts.html']),report.parts);
assert.deepEqual(compareWater(...archived('waterData'),source),report.water);
const still=archived('still');
assert.deepEqual(compareFrames(still,source),report.stability);
const windows=framesForWindows(still.walk);
assert.deepEqual(windows,report.windows);
const markers=checkSheets(windows,process.argv.includes('--decode'));
checkMarkers(windows,report.markers);
if(process.argv.includes('--decode'))assert.deepEqual(markers,report.markers);
const samples=archived('samples'),executables=[baseHashes['Cheongmyeong.exe'],player];
assert.deepEqual(routes(samples,executables),report.game);
assert.deepEqual(rechecks(samples,archived('extra'),executables),report.followup);
assert.deepEqual(renderCost(archived('costs'),source),report.batches);

const photos=checkViews(),film=data('film');
assert.deepEqual(data('plates'),photos);
assert.equal(Object.keys(photos.views).length,items.length);
for(let i=0;i<keys.length;i++){
  const jpg='thumb/'+String(i).padStart(3,'0')+'.jpg';
  assert.ok(files[jpg]&&statSync(root(jpg)).size>1000);
}
assert.deepEqual(film.source,source);
assert.equal(film.tour,digest('tools/craft/tour.mjs'));
assert.deepEqual(film.chapters,JSON.parse(JSON.stringify(chapters)));
assert.equal(film.frames,frames);assert.equal(film.seconds,seconds);assert.equal(film.fps,fps);
assert.ok(film.audio.peak<1&&film.audio.rms>.0001&&film.audio.stereo>.0001);
const [a,b]=archived('movie');
for(const [i,c]of [a,b].entries()){
  assert.deepEqual(c.source,source);
  assert.equal(c.side,i?'after':'before');
  assert.deepEqual(c.info,film.info);
  assert.equal(c.tour,film.tour);
  assert.equal(c.browser,film.browser);
  assert.equal(c.poses.length,frames);
}
assert.equal(sha(JSON.stringify(b.poses)),film.poses);
assert.deepEqual(b.audio,film.audio);
function close(x,y){assert.ok(Math.abs(x-y)<1e-6,'different camera '+x+' / '+y)}
let count=0;
for(const segment of chapters){
  assert.equal(segment.frame,count);
  for(let j=0;j<segment.count;j++){
    const p=a.poses[count],q=b.poses[count],s=move(segment,j);
    for(const key of ['x','y','z','yaw','zoom','time','story','grid'])close(p[key],q[key]);
    for(let i=0;i<4;i++)close(p.rotation[i],q.rotation[i]);
    close(Math.hypot(...p.rotation),1);close(q.zoom,s.zoom);close(q.time,count/fps);
    if(s.p)for(const [i,k]of ['x','y','z'].entries())close(q[k],s.p[i]);
    count++;
  }
}
assert.equal(count,frames);
for(const [name,info,w,h]of [[videoName,film,width,height],[film.compact.name,film.compact,1920,1080]]){
  assert.equal(files[name],info.sha256);
  const picture=info.streams.find(t=>t.codec_name==='h264'),sound=info.streams.find(t=>t.codec_name==='aac');
  assert.deepEqual([picture.width,picture.height,+picture.nb_frames],[w,h,frames]);
  close(+picture.duration,seconds);assert.ok(sound.channels===2&&Math.abs(+sound.duration-seconds)<.04);
  if(process.argv.includes('--decode'))cmd('ffmpeg',['-nostdin','-xerror','-v','error','-i',root(name),'-map','0:v','-map','0:a','-f','null','-']);
}
const html=readFileSync(root('index.html'),'utf8');
const published=JSON.parse(html.match(/<script id="dataset" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(published,{report,items,film,videoName,featured});
console.log('verified',Object.keys(files).length,'files,',keys.length,'paired views,',count,'paired camera transforms');
console.log(checks,report.game.map(g=>[g.id,g.before.all.fps,g.after.all.fps]));
