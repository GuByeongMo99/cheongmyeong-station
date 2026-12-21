// Connect screenshots, movie, offline HTML and native test runs to one build.
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {distribution} from '../../src/engine/frame-stats.mjs';
const dir='review/survivor/';
const get=f=>JSON.parse(readFileSync(f));
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const name='Cheongmyeong.exe',build=get('.work/win/build.json');
const files=['index.html',name,'assets/survivor.bin','review/face/Cheongmyeong.glb',...['meeting.jpg','meeting-4k.jpg','seat.jpg','encounter.mp4','Cheongmyeong-Windows-x64.zip'].map(n=>dir+n)];
const releases=Object.fromEntries(files.map(f=>[f,{bytes:statSync(f).size,sha256:hash(f)}]));
assert.equal(build.sha256,releases[name].sha256);
assert.equal(build.html,releases['index.html'].sha256);
assert.ok(readFileSync(name).includes(readFileSync('index.html')));
assert.equal(hash(readFileSync('.work/win/standalone.txt','utf8').trim()),build.sha256);
const qa=get(dir+'verification.json'),shot=get(dir+'encounter.json'),perf=get(dir+'performance.json');
assert.ok([qa.html,perf.html,shot.source].every(h=>h===build.html));
assert.equal(shot.video,releases[dir+'encounter.mp4'].sha256);
assert.equal(shot.gl,0);assert.equal(shot.marks.at(-1).stage,1);
assert.equal(+shot.streams[0].nb_frames,600);
assert.equal(perf.exe,build.sha256);
const uhd=get(dir+'uhd.json');
assert.equal(uhd.html,build.html);
assert.deepEqual(uhd.buffer,[3840,2160]);
for(const lamp of [false,true]){
  assert.deepEqual(distribution(uhd.runs.filter(v=>v.lamp===lamp).flatMap(r=>r.deltas)),lamp?uhd.on:uhd.off);
}
assert.deepEqual(perf.platform.map(r=>r.key),['old','new','new','old']);
for(const key of ['old','new']){
  const logs=perf.platform.filter(r=>r.key===key);
  assert.deepEqual(distribution(logs.flatMap(r=>r.frames)),perf.summary[key]);
  assert.ok(logs.every(r=>key==='new'?r.exe===build.sha256:r.exe!==build.sha256));
}
assert.ok(qa.states.length===9&&qa.states.every(s=>s.held&&s.restored));
assert.ok(qa.geometry.every((s,i)=>s.tier===i&&s.visible)&&qa.outOfView===0);
const checks={};
for(const [label,task] of [['smoke','smoke'],['standalone','smoke'],['story','story'],['resume','resume']]){
  const {config,records,issues}=get('.work/win/data/npc-'+label+'.json');
  const by=key=>records.find(r=>r.type===key);
  assert.deepEqual(issues,[]);
  assert.equal(config.exe,build.sha256);
  assert.ok(config.flags.includes('--task='+task));
  assert.deepEqual(by('end').errors,[]);
  if(task==='smoke'){
    assert.ok(by('survivor').saveUnchanged&&by('survivor').name==='한도윤');
    assert.equal(by('smoke').bookmarks,18);
    for(const p of ['survivor','survivor-lamp'])assert.ok(records.some(r=>r.type==='photo'&&r.name===p&&r.mean>5&&r.mean<240));
  }else{
    const last=records.filter(r=>r.type==='checkpoint').at(-1);
    assert.ok(last.home&&last.ashore&&last.ticket&&last.leg===5);
  }
  checks[label]={flags:config.flags,completed:by('end').wallFromLaunch,player:by('runtime').version,
    events:records.filter(r=>['checkpoint','survivor','smoke','end'].includes(r.type))};
}
assert.ok(checks.standalone.flags.includes('--survivor'));
const result={version:get('package.json').version,releases,checks};
writeFileSync(dir+'windows.json',JSON.stringify(result,null,2)+'\n');
console.log('Verified',result.version,'on WebView2',checks.smoke.player,'including offline payload, standalone, story, resume and 600 video frames');
