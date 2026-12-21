import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const base='review/optimization/',load=p=>readFileSync('tools/windows/'+p,'utf8');
const d=JSON.parse(readFileSync(base+'measurements.json','utf8'));
const inline=o=>JSON.stringify(o).replace(/</g,'\\u003c');
const page=load('optimization.html').replace('/*REPORT_CSS*/',()=>load('optimization.css'))
  .replace('/*REPORT_JS*/',()=>load('optimization-ui.js')).replace('/*DATA*/',()=>inline(d));
assert.ok(!page.includes('/*DATA*/'));
writeFileSync(base+'index.html',page);
if(process.argv.includes('--inline')&&process.env.ORCA_CHAT_SCRATCH_DIR){
 const folder=process.env.ORCA_CHAT_SCRATCH_DIR;
 const filename='cheongmyeong-fps-'+randomBytes(5).toString('hex')+'.html';
 const group=(label,id,key,screen=false)=>[label,...['old','new'].map(ver=>{
    const r=d.route[id][ver];
    return key==='torch'?(screen?r.pm:r).segments[4].fps:(screen?r.pm.timing:r.total)[key];
 })];
 const sets=[{label:'EXE',unit:'FPS',rows:[
   group('기본 창 · 전체','display','fps',true),
   group('기본 창 · 손전등','display','torch',true),
   group('4K · 전체','uhd','fps'),
   group('4K · 손전등','uhd','torch'),
   group('내장 · 전체','eco','fps'),
   group('내장 · 손전등','eco','torch')],
   note:'기본 창은 윈도우에 실제 표시된 FPS입니다. 4K와 내장 그래픽은 게임 내부 FPS입니다. 64초 코스 중 손전등을 켠 8초를 따로 비교했습니다. 4K는 두 번의 주행을 합산했습니다.'}];
 const names={'lit-water':'침수 선로',train:'열차 정면',nose:'열차 접근',door:'열차 옆문','still-water':'물가 정지',wet:'승강장 물가'};
 for(const [key,label] of [['rtx','FHD'],['4k','4K'],['amd','내장']]){
  const b=d.lab[key];
  const rows=Object.entries(names).flatMap(([id,title])=>{
   const s=b.sites.find(r=>r.name===id);
   return s?[[title,s.gpu.old,s.gpu.now,-s.gpu.saved]]:[];
  });
  sets.push({label,unit:'ms',rows,note:(key==='amd'?'내장 Radeon':'RTX 5080')+' · '+b.devices[0].size.join(' × ')+' · 손전등을 켜고 측정한 장면별 GPU 시간입니다. 시간과 변동률은 각각 8쌍의 중앙값입니다.'});
 }
 const html=load('optimization-chat.html').replace('/*DATA*/',()=>inline(sets));
 assert.ok(Buffer.byteLength(html)<512*1024);
 writeFileSync(join(folder,filename),html,{flag:'wx'});
 console.log(filename);
}
