import {readFileSync,writeFileSync,readdirSync,statSync,copyFileSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {analyze,profiles} from './analysis.mjs';
import {unpack} from './design.mjs';
import {focusStats} from './focus-analysis.mjs';
import {refinedResult,cycleStats} from './refine-analysis.mjs';
import {refinedPlan} from './refine-spec.mjs';
import {quick,tactics} from './selections.mjs';
import {inspectReceipt} from './receipt.mjs';
import {harness} from './harness.mjs';
import {home,media,sha} from './frames.mjs';

export const read=f=>JSON.parse(readFileSync(f,'utf8'));
export const digest=f=>sha(readFileSync(f));
export const text=f=>readFileSync(f,'utf8').replace(/\r\n?/g,'\n');
const save=(f,obj)=>writeFileSync(f,JSON.stringify(obj)+'\n');
const keyFile=(tag,k)=>'.work/lab/'+tag+'/'+k;
export function gather(tag,comparison='fitted-low'){
  const runs={};
  for(const [name,config] of Object.entries(profiles)){
    const {launches,adapter,display}=config;
    runs[name]=Array.from({length:launches},(_,i)=>read(keyFile(tag,adapter+'-'+display+'-'+i+'.json')));
  }
  const pictures=read(keyFile(tag,'pictures.json'));
  const parity={high:read('.work/lab/parity-fast-high.json'),eco:read('.work/lab/parity-low-eco.json')};
  const recheck=read('.work/lab/recheck-low-eco.json');
  const source=read('.work/lab/engine.json');
  const focus=read('.work/lab/selected-low-eco.json');
  const sensitivity=read('.work/lab/focus-fast-eco-camp.json');
  const visible=existsSync('.work/lab/visible.json')?read('.work/lab/visible.json'):null;
  const single=existsSync('.work/lab/visible-methods.json')?read('.work/lab/visible-methods.json'):null;
  const scrutiny=read('.work/lab/'+comparison+'/records.json');
  const scans=Object.fromEntries(['trim','lock','ao','enhanced'].map(k=>[k,read('.work/lab/'+k+'-scan.json')]));
  const demo=existsSync('.work/lab/visible-refined.json')?read('.work/lab/visible-refined.json'):null;
  const cycles=read('.work/lab/cycles.json');
  return {version:1,visible,single,scrutiny,scans,demo,cycles,gameVersion:read('package.json').version,source,runs,pictures,parity,recheck,focus,sensitivity};
}
export function projection(raw){
  const data=analyze(raw.runs),{source,pictures,parity,recheck}=raw;
  assert.equal(raw.version,1);assert.equal(data.core,source.core);assert.equal(data.game,source.sha);
  assert.equal(data.game,digest('index.html'));
  const h=harness(home+'/bench.html');
  assert.equal(h.snapshot,data.snapshot);assert.equal(h.protocol,data.protocol);assert.equal(h.core,data.core);
  assert.equal(data.snapshot,pictures.html);assert.equal(pictures.game,data.game);
  for(const [key,profile] of Object.entries(data.profiles)){
    const tab=pictures.tabs[key];
    assert.equal(tab.gpu,profile.info.gpu);
    assert.equal(Object.keys(tab.shots).length,profile.rows.length);
    for(const row of profile.rows){
      const shot=tab.shots[row.id];
      assert.equal(shot.frame,row.quality.frame);
      for(const asset of [shot.A,shot.B]){
        const item=pictures.assets[asset];assert.equal(item.width,profile.layout.w);assert.equal(item.height,profile.layout.h);
      }
    }
  }
  for(const [key,p] of Object.entries(parity)){
    assert.equal(p.game,data.game);assert.equal(p.html,data.snapshot);assert.equal(p.core,data.core);assert.equal(p.protocol,data.protocol);
    assert.equal(p.gpu,data.profiles[key].info.gpu);assert.equal(Object.keys(p.rows).length,14);
    assert.deepEqual(p.indices,[0,1,6,11]);
    for(const e of Object.values(p.rows)){
      assert.equal(e.errors.length,p.indices.length);
      assert.equal(e.same,e.expected.filter((value,i)=>value===e.actual[i]).length);
      e.errors.forEach((s,i)=>{
        assert.equal(s.pixels,data.profiles[key].layout.w*data.profiles[key].layout.h);
        if(e.expected[i]===e.actual[i])assert.equal(s.peak,0);
      });
    }
  }
  assert.equal(recheck.game,data.game);assert.equal(recheck.core,data.core);assert.equal(recheck.gpu,parity.eco.gpu);
  assert.ok(recheck.rounds>=2);assert.equal(recheck.launches.length,2*recheck.rounds);
  assert.ok(Object.keys(recheck.results).some(f=>f.startsWith('stair/')));
  const study=raw.focus;
  assert.equal(study.script,digest('tools/lab/focus.mjs'));
  assert.equal(study.adapter,'low');assert.equal(study.display,'eco');
  for(const r of study.runs){
    assert.equal(r.info.gpu,data.profiles.eco.info.gpu);assert.equal(r.info.core,data.core);assert.equal(r.info.protocol,data.protocol);
  }
  assert.equal(raw.sensitivity.info.core,data.core);
  const focus={rows:focusStats(study),plan:study.options.plan,description:study.options.description};
  assert.ok(pictures.focus.indices.every(i=>i>11));
  const visible=raw.visible?inspectReceipt(raw.visible):null;
  const single=raw.single?inspectReceipt(raw.single):null;
  for(const [receipt,ids] of [[raw.visible,quick],[raw.single,tactics]])if(receipt){
    assert.equal(receipt.sha,data.game);assert.equal(receipt.core,data.core);assert.equal(receipt.protocol,data.protocol);
    assert.deepEqual(receipt.ids,ids);assert.ok(!receipt.proximity&&!receipt.refinement);
    assert.equal(receipt.rows[0].pace?.length,4);
  }
  if(single){
    assert.ok(visible);
    assert.equal(single.gpu,visible.gpu);assert.deepEqual(single.layout,visible.layout);
    assert.ok(Date.parse(single.start)>=Date.parse(visible.end)||Date.parse(single.end)<=Date.parse(visible.start));
  }
  const refined=refinedResult(raw.scrutiny,raw.scans,pictures.refined);
  assert.deepEqual(refined.plan,refinedPlan);
  for(const trial of raw.scrutiny.runs){
    assert.equal(trial.info.core,data.core);assert.equal(trial.info.protocol,data.protocol);
    assert.equal(trial.info.gpu,data.profiles.eco.info.gpu);
  }
  for(const pilot of Object.values(raw.scans)){
    assert.equal(pilot.info.core,data.core);assert.equal(pilot.info.protocol,data.protocol);
    assert.equal(pilot.info.gpu,data.profiles.high.info.gpu);
  }
  const demo=raw.demo?inspectReceipt(raw.demo):null;
  if(demo){
    assert.equal(raw.demo.core,data.core);assert.equal(raw.demo.protocol,data.protocol);assert.equal(raw.demo.sha,data.game);
    assert.deepEqual(demo.refinement,refinedPlan);assert.equal(demo.display,'eco');
    assert.equal(demo.rows[0].A.tris,refined.BD.A.tris);assert.equal(demo.rows[0].B.tris,refined.BD.B.tris);
  }
  const cycles=cycleStats(raw.cycles);assert.deepEqual(raw.cycles.plan,refinedPlan);
  for(const run of raw.cycles.runs){
    assert.equal(run.info.core,data.core);assert.equal(run.info.protocol,data.protocol);
    assert.equal(run.info.gpu,data.profiles.high.info.gpu);
  }
  return {...data,pictures,parity,recheck,focus,visible,single,refined,demo,cycles};
}
export async function render(data){
  const src='tools/lab/';
  const app=await build({entryPoints:[src+'journal.mjs'],bundle:true,minify:true,write:false,format:'iife',legalComments:'none',charset:'utf8',target:'es2022'});
  return text(src+'report.html').replace('/*CSS*/',()=>text(src+'theme.css')+'\n'+text(src+'report.css'))
    .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
    .replace('/*APP*/',()=>app.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script'));
}
export function csv(data){
  const rows=[['기기와 해상도','실험 키','장면','기법','쌍','A 시간(ms)','B 시간(ms)','쌍별 절약(ms)','쌍별 절감률(%)','반복 MAD(%p)','경계(%)','A 우선(%)','B 우선(%)','B 승수','판정','호출 A','호출 B','삼각형 A','삼각형 B','큰 차이 최대(%)','채널 평균 차이 중앙값','최대 채널 차이']];
  for(const p of Object.values(data.profiles))for(const item of p.rows){
    const {scene,s,m}=unpack(item.id);
    rows.push([p.title,item.id,scene==='camp'?'야영지 배급대 · 이동':s[0],m.name,item.samples,item.a,item.b,item.delta,item.pct,item.mad,p.floor,item.ab,item.ba,item.wins,
      {win:'시간 절감',mixed:'판단 보류',cost:'시간 증가',control:'대조군'}[item.verdict],
      item.A.calls,item.B.calls,item.A.tris,item.B.tris,item.quality.over20,item.quality.mae,item.quality.peak]);
  }
  return '\ufeff'+rows.map(row=>row.map(x=>typeof x==='number'?String(+x.toFixed(7)):'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
export function exportedNotes(){
  return text('tools/OPTIMIZATION.md').replaceAll('](../review/lab/','](')
    .replaceAll('](../review/craft/','](../craft/').replaceAll('](lab/experiment.md','](experiment.md')
    .replaceAll('](CRAFT.md','](../../tools/CRAFT.md').replaceAll('](lab/README.md','](../../tools/lab/README.md');
}
export function listing(raw){
  const files=['bench.html','index.html','evidence.json','measurements.csv','optimization.md','experiment.md',
    ...(raw.visible?['visible-tab.json']:[]),...(raw.single?['visible-methods.json']:[]),...(raw.demo?['visible-refined.json']:[]),...Object.values(raw.pictures.assets).map(x=>'frames/'+x.file)].sort();
  assert.deepEqual(readdirSync(media).sort(),files.filter(x=>x.startsWith('frames/')).map(x=>x.slice(7)));
  const entries=files.map(name=>{
    const path=join(home,name);
    return {name,sha256:digest(path),bytes:statSync(path).size};
  });
  const ref=harness(home+'/bench.html');
  return {game:digest('index.html'),exe:digest('Cheongmyeong.exe'),...ref,files:entries};
}
export async function publish(raw){
  const data=projection(raw),page=await render(data);
  save(home+'/evidence.json',raw);
  if(raw.visible)save(home+'/visible-tab.json',raw.visible);
  if(raw.single)save(home+'/visible-methods.json',raw.single);
  if(raw.demo)save(home+'/visible-refined.json',raw.demo);
  writeFileSync(home+'/index.html',page);
  writeFileSync(home+'/measurements.csv',csv(data));
  writeFileSync(home+'/optimization.md',exportedNotes());
  copyFileSync('tools/lab/experiment.md',home+'/experiment.md');
  const manifest=listing(raw);save(home+'/manifest.json',manifest);
  return {stats:data.totals,files:manifest.files.length,MiB:(manifest.files.reduce((n,x)=>n+x.bytes,0)/1048576).toFixed(1)};
}
