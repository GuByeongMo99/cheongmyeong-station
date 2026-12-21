// Repeatable non-timing checks. Keep these separate from the two
// sequential timing experiments so video encoding cannot skew the results.
import {join,resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {work,playerStamp,original,digest,json,read} from './io.mjs';
import {metrics} from './quality.mjs';
import {releaseTag,record} from './bench-exe.mjs';

const output='index.html',sources=playerStamp();
const path=name=>join(work,name);
mkdirSync(work,{recursive:true});
const player=digest('Cheongmyeong.exe');
const cases={
  unit(){
    const files=readdirSync('tests').filter(v=>v.endsWith('.test.mjs')).map(v=>join('tests',v));
    const tap=run('--test',['--test-reporter=tap',...files]);
    writeFileSync(path('tests.tap'),tap.replaceAll('\r',''));
  },
  shapes(){
    craft('mesh-check',[path('mesh8c')]);
    writeFileSync(path('regions.log'),craft('regions',['--all']));
  },
  scene(){
    craft('installed',[output,path('installed.json')]);
    craft('repeat',[output]);
  },
  packaged(){
    const exe=readFileSync('.work/win/standalone.txt','utf8').trim();
    assert.equal(digest(exe),player);
    for(const key of ['smoke','story','resume']){
      const id=releaseTag+'-'+key;
      run('tools/windows/run.mjs',[id,'--task='+key,'--width=1920'],{CM_EXE:resolve(exe)});
      const proof=record(id);
      assert.deepEqual(proof.issues,[]);
      assert.equal(proof.config.exe,player);
    }
  },
  browser(){
    craft('regression',[output]);
  },
  tunnel(){
    test('flood',original(),'water07r','water');
    test('flood',output,'water8c','water');
  },
  skyline(){
    for(const [key,[a,b,step]] of Object.entries(metrics)){
      const settings=['1280','native','40',String(step)];
      if(key==='wake')settings.push('--water');
      if(key==='walk')settings.push('--sheet');
      test('stability',original(),a,'stability',settings);
      test('stability',output,b,'stability',settings);
    }
    test('tracking',output,'tracks8c','tracking');
  },
  light(){
    test('blackout',output,'dark8c','results');
    test('mirror-motion',output,'motion8c','delta',['1280','31']);
  }
};
function run(script,args,extra={}){
  const started=performance.now();
  console.log('start',script,args.slice(0,5).join(' '));
  const probe=spawnSync(process.execPath,[script,...args],{
    windowsHide:true,encoding:'utf8',env:{...process.env,...extra},maxBuffer:32*1024*1024
  });
  if(probe.status||probe.error||probe.signal){
    const failure=script==='--test'?probe.stdout?.match(/^not ok .*?(?=^# Subtest:|^1\.\.)/gms):null;
    if(failure)console.error(failure.join('\n').slice(0,7500));
    throw Error([probe.error,probe.stdout,probe.stderr].join('\n').slice(-4800));
  }
  console.log(probe.stdout.trim().split('\n').slice(-3).join('\n'));
  console.log('OK',script,((performance.now()-started)*.001).toFixed(1)+'s');
  return probe.stdout;
}
function craft(tool,args){return run('tools/craft/'+tool+'.mjs',args)}
function test(tool,file,dir,record,extra=[]){
  const html=file===output?sources.after:sources.before;
  assert.equal(digest(file),html);
  craft(tool,[file,path(dir),...extra]);
  const data=join(path(dir),record+'.json');
  assert.equal(digest(file),html);
  json(data,{...read(data),html});
}
const list=process.argv.length>2?process.argv.slice(2):Object.keys(cases);
for(const name of list){
  assert.ok(Object.hasOwn(cases,name),'Unknown stage '+name);
  cases[name]();
}
assert.deepEqual(playerStamp(),sources);
assert.equal(digest('Cheongmyeong.exe'),player);
console.log('checked '+list.join(', ')+' on '+player.slice(0,14));
