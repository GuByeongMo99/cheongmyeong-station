// Derive the report from the real, full player and the unpacked EXE.
// No per-frame process ids, paths to browser profiles or monitor names.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {framesForWindows,checkSheets,checkMarkers} from './window-walk.mjs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {passes,tests,record,label,releaseTag} from './bench-exe.mjs';
import {home,work,read,json,playerStamp,describe,baseHashes} from './io.mjs';
import {labels,metrics,compareWater,compareFrames,validate,models,inventory,installed,repetitions,routes,rechecks,renderCost} from './quality.mjs';
const destination=join(home,'evidence');
const source=playerStamp(),release=read('.work/win/build.json');
const text=path=>readFileSync(path,'utf8').replace(/^\uFEFF/,'').replaceAll('\r','');
assert.equal(release.html,source.after);
const exe=describe('Cheongmyeong.exe');
assert.equal(exe.sha256,release.sha256);
assert.equal(exe.bytes,release.size);
const files={game:describe('index.html'),exe,zip:describe(join(home,'Cheongmyeong-Windows-x64.zip'))};
const grab=(dir,name)=>read(join(work,dir,name+'.json'));
const waterData=['water07r','water8c'].map(d=>grab(d,'water'));
const water=compareWater(...waterData,source);
const still=Object.fromEntries(Object.entries(metrics).map(([name,[a,b]])=>[
  name,{before:grab(a,'stability'),after:grab(b,'stability')}
]));
const stability=compareFrames(still,source);
const windows=framesForWindows(still.walk);
const browser=labels.map(id=>grab('regression',id+'-result'));
const log=text(join(work,'regression/walk.log'));
const lighting=JSON.parse(log.match(/Lighting checks (\{[^\n]+\})/)[1]);
const packed={};
function selection(id,fields){
  const {records,issues,config}=record(id);
  return {config,issues,records:records.filter(r=>fields.includes(r.type)).map(item=>{
    const {userAgent,screen,...rest}=item;
    return rest;
  })};
}
for(const key of ['smoke','story','resume']){
  packed[key]=selection(releaseTag+'-'+key,['runtime','smoke','checkpoint','end']);
}
const qa={browser,lighting,packed,optics:read('.work/opt/craft08-tuning.json'),
  tracking:grab('tracks8c','tracking'),dark:grab('dark8c','results'),motion:grab('motion8c','delta')};
delete qa.motion.file;
const tap=text(join(work,'tests.tap'));
const checks=validate(qa,source,exe.sha256,tap);
const groupRows=text(join(work,'regions.log')).trim().split('\n').slice(-8);
const geometry=grab('mesh8c','equipment');
const regions=groupRows.map(line=>{
  const [kind,tier,count,triangles,maxVertex,kib,unit,bad,normals,minArea]=line.trim().split(/\s+/);
  assert.ok(['fittings','bridge','banks','town'].includes(kind)&&unit==='KiB');
  return {kind,eco:tier==='true',count:+count,triangles:+triangles,maxVertex:+maxVertex,kib:+kib,bad:+bad,normals:+normals,minArea:+minArea};
});
const model=models(geometry,regions);
const scene=read(join(work,'installed.json'));
const placed=installed(scene,geometry,source);
const replay=read(join(work,'repeat.json'));
const repeat=repetitions(replay,source);
const proof={qa,waterData,still,geometry,regions,scene,replay};
const machine='Windows 11 · Ryzen 7 7800X3D · 32GB';
const summary={source,files,machine,water,stability,windows,model,placed,repeat,checks};
if(process.argv.includes('--check-captures')){
  console.log(JSON.stringify(summary,null,2));
}else{
  const series=(ids,again=false)=>Object.fromEntries(ids.map(id=>[
    id,passes.map((_,i)=>selection(label(id,i,again),['runtime','boot','memory','run','end']))
  ]));
  const samples=series(Object.keys(tests));
  const executables=[baseHashes['Cheongmyeong.exe'],exe.sha256];
  const game=routes(samples,executables);
  const extra=series((process.env.CM_RECHECK||'').split(',').filter(Boolean),true);
  const followup=rechecks(samples,extra,executables);
  const costs=['native','eco'].map(key=>grab('performance/'+key,'batches'));
  const batches=renderCost(costs,source);
  const inspection=grab('inventory','audit');
  const parts=inventory(inspection,geometry,source,describe(join(home,'parts.html')).sha256);
  const report={...summary,parts,version:read('package.json').version,game,followup,batches,note:observation(game,followup)};
  const movie=['before','after'].map(side=>grab('film',side));
  for(const capture of movie)assert.deepEqual(capture.source,source);
  assert.deepEqual(read(join(home,'film.json')).source,source);
  assert.deepEqual(read(join(home,'plates.json')).source,source);
  report.markers=checkSheets(windows,true,metrics.walk);
  checkMarkers(windows,report.markers);
  mkdirSync(destination,{recursive:true});
  for(const [name,data]of Object.entries({...proof,samples,extra,costs,movie,inspection})){
    const s=JSON.stringify(data);
    assert.ok(!/Users[\\\/]|file:\/\/|\\AppData|"(pid|processes|computerName)":/i.test(s),'local identifier in '+name);
    writeFileSync(join(destination,name+'.json.gz'),gzipSync(s,{level:9}));
  }
  writeFileSync(join(home,'tests.tap'),tap);
  json(join(home,'results.json'),report);
  console.log(report.note,game.map(g=>[g.id,g.after.all.fps,g.after.all.low]));
}

function observation(game,followup){
  const name={walk:'1080p 지하',river:'1080p 지상과 강',eco:'내장 그래픽 지하',ecoRiver:'내장 그래픽 지상과 강',uhd:'4K 지하'};
  const describeChange=(row,prop)=>{
    const past=row.before.all[prop],current=row.after.all[prop];
    return past.toFixed(2)+' → '+current.toFixed(2)+'FPS';
  };
  const [walk,river,eco,ecoRiver]=game;
  const intervals=game.flatMap(q=>q.after.by.map(([tag,p])=>({title:name[q.id],tag,p})));
  const slow=intervals.toSorted((a,b)=>a.p.fps-b.p.fps)[0];
  const aliases={platform:'승강장',stairs:'계단',tracks:'선로',flood:'침수 터널',torch:'손전등',return:'복귀'};
  const low=game.toSorted((a,b)=>a.after.all.low/a.before.all.low-b.after.all.low/b.before.all.low)[0];
  let note='전용 그래픽의 1080p 기본 모드에서 지하는 '+describeChange(walk,'fps')+', 지상과 강은 '+describeChange(river,'fps')+'였습니다. ';
  note+='내장 그래픽에서는 지하 '+describeChange(eco,'fps')+', 지상과 강 '+describeChange(ecoRiver,'fps')+'였습니다. ';
  note+='새 버전에서 평균이 가장 낮았던 곳은 '+slow.title+'의 ‘'+(aliases[slow.tag]||slow.tag)+'’ 구간입니다. 이곳에서 평균 '+slow.p.fps.toFixed(1)+'FPS를 기록했습니다.';
  const spikes=[];
  for(const g of game)for(const key of ['before','after']){
    const longest=Math.max(...g[key].attempts.map(x=>x.max));
    if(longest>500)spikes.push(name[g.id]+' '+(key==='before'?'0.7.0':'0.8.0')+' '+longest.toFixed(1)+'ms');
  }
  if(spikes.length)note+=' 0.5초를 넘긴 지연도 통계에 포함했습니다 ('+spikes.join(', ')+').';
  if(low.after.all.low<low.before.all.low*.97)note+=' '+name[low.id]+'에서 하위 1%는 '+describeChange(low,'low')+'로 떨어졌습니다.';
  if(followup.length){
    const longest=side=>Math.max(...followup.map(g=>g[side].all.max)).toFixed(1);
    note+=' 추가 주행 '+followup.length*4+'회에서 가장 긴 프레임은 0.7.0에서 '+longest('before')+'ms, 0.8.0에서 '+longest('after')+'ms였습니다. 간헐적인 지연의 원인은 확인되지 않았습니다.';
  }
  return note;
}
