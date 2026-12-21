import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const read=f=>readFileSync(f,'utf8');
const base='review/performance/',preview=process.argv.includes('--preview');
const data=JSON.parse(read(base+'measurements.json'));
if(!preview)assert.ok(data.final);
const T=data.table,vis=['win-fhd','win-fhd-repeat','win-uhd'];
if(T['win-default'])vis.push('win-default');
const stat=(label,s)=>[label,s.fps,s.low,s.over50];
const frames=vis.map(k=>T[k].pm.timing),failed=T['win-fhd-repeat'].pm;
const foot='RTX 5080 · 64초간 윈도우 표시 기록. '+(T['win-default']?'기본 창은 내부 2087 × 1174입니다. ':'')+'하위 1%는 가장 느린 1%의 평균 간격을 FPS로 바꾼 값입니다.';
const ig=T['amd-economy'];
const sets=[
 {cap:150,title:'RTX 5080',rows:[...(frames[3]?[stat('기본 창',frames[3])]:[]),...['FHD 1차','FHD 2차','4K 전체'].map((v,i)=>stat(v,frames[i]))],
  note:'FHD 2차에서 50ms를 넘긴 '+failed.timing.over50+'번 중 '+failed.segments[4].over50+'번은 열차 옆에서 손전등을 켠 8초에 몰렸습니다.',foot},
 {cap:150,title:'FHD 2차',rows:['승강장','계단','선로 진입','침수 터널','열차 앞','복귀'].map((v,i)=>stat(v,failed.segments[i])),
  note:'열차 앞 8초 동안 평균 '+failed.segments[4].fps.toFixed(1)+' FPS, 하위 1%는 '+failed.segments[4].low.toFixed(1)+' FPS였습니다. 장소마다 통과 시간이 다릅니다.',foot},
 {cap:50,title:'내장 GPU',rows:[stat('기본 720p',T['amd-default'].total),stat('성능 540p',ig.total),stat('열차 540p',ig.segments[4])],
  note:'성능 모드에서도 열차 앞은 평균 '+ig.segments[4].fps.toFixed(1)+' FPS였습니다. 세 번째 줄은 두 번째 주행 중 손전등을 켠 구간입니다.',
  foot:'AMD Radeon 내장 그래픽 · 1280 × 720 창 · 게임 내부 F8 기록. 성능 모드는 해상도와 반사, 잔해 표현을 줄입니다.'}
];
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c');
const chat=read('tools/windows/inline.html').replace('/*DATA*/',()=>json(sets));
assert.ok(Buffer.byteLength(chat)<512*1024);
const doc=read('tools/windows/report.html').replace('/*DATA*/',()=>json(data)).replace('/*UI*/',()=>read('tools/windows/report-ui.js'));
if(preview){
 writeFileSync('.work/win/inline.preview.html',chat);
 const thumb=doc.replace('<head>','<head><base href="../../review/performance/">');
 writeFileSync('.work/win/performance.preview.html',thumb);
 console.log('Preview ready');process.exit(0);
}
writeFileSync(base+'index.html',doc);
if(process.argv.includes('--chat')){
 const folder=process.env.ORCA_CHAT_SCRATCH_DIR;
 assert.ok(folder&&statSync(folder).isDirectory());
 const name='cm-fps-'+randomBytes(4).toString('hex')+'.html';
 const path=join(folder,name);
 writeFileSync(path,chat,{flag:'wx'});
 writeFileSync('.work/win/inline.path',path);
 console.log('Saved chat chart',name);
}
console.log('Report',Buffer.byteLength(doc));
