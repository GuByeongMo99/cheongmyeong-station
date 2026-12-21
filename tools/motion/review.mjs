// Generate a local, self-contained player UI. The side-by-side film remains
// a separate file so that it can be streamed, sought and opened directly.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const dir=process.argv[2]||'review/motion',file=name=>join(dir,name);
const json=name=>JSON.parse(readFileSync(file(name),'utf8'));
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const info=json('motion.json');
assert.equal(info.video,hash(file('Doyun-before-after.mp4')));
assert.equal(info.after,hash('index.html'));
assert.equal(info.input,hash('tools/motion/path.mjs'));
assert.equal(info.cuts.reduce((a,c)=>a+c.frames,0),1380);
const {before,after}=info.comparison[120];
const cues=[
  '몸이 앞으로 지나가도 바닥에 디딘 신발은 그 자리에 남는지 보세요. 어깨와 골반은 반대 방향으로 돌아갑니다.',
  '뒷발이 발끝으로 지면을 밀고, 공중에서 접힌 무릎이 앞으로 나옵니다. 배낭은 등보다 조금 늦게 따라옵니다.',
  '멈출 때 체중을 받는 발과 방향을 다시 잡는 발을 구분해 보세요. 몸통이 돌아가는 동안 디딘 발은 남아 있습니다.',
  '양쪽 모두 같은 시간 동안 전진합니다. 오른쪽은 실제 계단 폭에 보폭을 맞춰 천천히 오르고, 들린 발끝이 윗단을 넘습니다.',
  '손전등을 켰다가 몸을 낮추는 구간입니다. 조준하는 손과 몸의 중심이 옆걸음에 어떻게 반응하는지 보세요.',
  '눈이 먼저 움직이고 목과 어깨가 따라옵니다. 눈꺼풀, 턱 아래와 옷깃의 미세한 움직임, 피부의 빛을 비교해 보세요.'
];
const shots=info.cuts.map(({first,frames,title,name},i)=>{
  assert.equal(first,i?info.cuts[i-1].first+info.cuts[i-1].frames:0);
  if(i<5){assert.equal(name,before[i].name);assert.equal(name,after[i].name)}
  const metric=i===3?'buriedFrames':'meanSlipCmPerSec';
  return {first,frames,title,cue:cues[i],metric:i===5?'':i===3?'발이 2cm 넘게 묻힌 프레임':'접지 중 뒤꿈치 평균 이동 속도',
    values:i===5?[]:[before[i][metric],after[i][metric]],unit:i===3?'프레임':'cm/s'};
});
const src=readFileSync(new URL('./review.html',import.meta.url),'utf8');
const player=src.replace('/*CUES*/[]',JSON.stringify(shots).replaceAll('<','\\u003c'));
assert.ok(player!==src);
for(const name of ['walk.jpg','portrait.jpg','run.jpg','stairs.jpg'])assert.ok(existsSync(file(name)));
writeFileSync(file('index.html'),player);
console.log(file('index.html'),shots.length,'shots');
