import {statSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const places=[
  ['torch','터널 안쪽','곧게 뻗었던 선로가 왼쪽으로 휘고, 무너진 천장 아래로 4107호가 보입니다.','터널 안쪽에서 선로를 따라 본 모습'],
  ['gravel','선로','침목 사이에 자갈이 깔리고, 레일을 잡아 주는 철판과 볼트에 녹이 슬었습니다.','몸을 낮춰 본 레일과 침목'],
  ['cabinet','배전함','열린 철문 안에 퓨즈와 단자가 보이고, 아래로 늘어진 전선은 자갈 속으로 들어갑니다.','터널 왼쪽 벽의 배전함 자리'],
  ['high','천장','깨진 콘크리트 사이로 철근과 뿌리가 드러나고, 틈을 지난 햇빛이 오른쪽 벽에 닿습니다.','위로 올려다본 터널 천장'],
  ['low','침수 구간','물에 비친 열차를 따라가면 왼쪽은 잔해로 막혀 있고, 오른쪽에는 사람이 지날 틈이 남아 있습니다.','침목 높이에서 바라본 열차 앞쪽'],
  ['station','승강장 쪽','뒤를 돌아보면 터널 벽과 선로가 승강장 끝의 짧은 계단으로 이어집니다.','터널에서 승강장을 돌아본 모습']
];
const modes=[['new','수정 후'],['old','수정 전'],['pair','나란히']];
const extras=[
  ['mouth','N','터널 안쪽','왼쪽 배전함과 오른쪽 배관 사이로 걸어 들어갑니다.'],
  ['panel','U','열린 배전함','배전함에는 퓨즈 하나가 빠져 있습니다. 돌아서면 오른쪽 벽의 끊어진 배관에서 물이 떨어집니다.'],
  ['water','K','침수 선로','몸을 낮추면 물에 비친 차창과 물속의 자갈이 함께 보입니다.'],
  ['wreck','Y','탈선 열차','깨진 앞유리 너머로 운전실이 보입니다. 오른쪽으로 돌아가면 옆문 앞까지 갈 수 있습니다.']
];

export function album(folder,inline=false){
  const read=file=>JSON.parse(readFileSync(join(folder,file),'utf8'));
  const now=read('views.json'),previous=read('before/views.json');
  const requirePhoto=file=>assert.ok(statSync(join(folder,file)).size>1024,'Empty photo '+file);
  assert.equal(now.width,previous.width);assert.equal(now.height,previous.height);
  assert.deepEqual(now.errors,[]);assert.deepEqual(previous.errors,[]);
  for(const [id] of places){
    const old=previous.camera[id],next=now.camera[id];
    assert.ok(old&&next);
    assert.deepEqual(now.shots[id],previous.shots[id]);
    assert.deepEqual(next,old,'Unmatched camera, lens, time or light at '+id);
    assert.equal(next.exposure,48);assert.equal(next.lamp,id==='station'?0:48);
    requirePhoto('before/'+id+'.jpg');requirePhoto(id+'.jpg');
  }
  for(const [id] of extras)requirePhoto(id+'.jpg');
  const frames=inline?places.slice(0,5):places;
  const select=(name,group,selected)=>group.map(([id])=>`<input type="radio" name="${name}" id="${id}"${id===selected?' checked':''}>`).join('');
  const labels=(name,group,title)=>`<div class="${name}" role="group" aria-label="${title}">${group.map(([id,label])=>`<label for="${id}">${label}</label>`).join('')}</div>`;
  const photo=(src,alt)=>{
    const img=`<img src="${src}.jpg" width="${now.width}" height="${now.height}" alt="${alt}">`;
    return inline?img:`<a href="${src}.jpg" title="큰 사진으로 보기">${img}</a>`;
  };
  const shots=frames.map(([id,label,description,alt])=>`
  <section class="shot ${id}" aria-label="${label}">
    <div class="photos">
      <figure class="old">${photo('before/'+id,'수정 전 · '+alt)}<figcaption>수정 전</figcaption></figure>
      <figure class="new">${photo(id,'수정 후 · '+alt)}<figcaption>수정 후</figcaption></figure>
    </div>
    <div class="notes"><b>${id==='station'?'자연광':'손전등 켬'}</b><p>${description}</p></div>
  </section>`).join('');
  const detail=extras.map(([id,key,label,desc])=>`<article>${photo(id,label)}<h3><kbd>${key}</kbd>${label}</h3><p>${desc}</p></article>`).join('');
  const choice=[...frames,...modes];
  const active=choice.map(([id])=>`#${id}:checked~div label[for="${id}"]`).join(',\n');
  const focus=choice.map(([id])=>`#${id}:focus-visible~div label[for="${id}"]`).join(',\n');
  const show=frames.map(([id])=>`#${id}:checked~.${id}`).join(',');
  const head=inline?'':`<header><div><span>청명역　/　선로 기록</span><h1>터널 안쪽에서</h1></div><nav>
    <a href="../../index.html#tunnel">직접 걷기 ↗</a><a href="tunnel.mp4">29초 영상 ▷</a>
  </nav></header>
  <p class="lead">같은 자리에서 시선과 밝기, 손전등 설정을 맞춰 찍었습니다. 사진을 누르면 원본 크기로 열립니다.</p>`;
  const foot=inline?'':`<footer><h2>손전등을 끄고 걸어 보기</h2><div class="details">${detail}</div>
    <p class="end">왼쪽 아래 위치 메뉴를 써도 됩니다. <kbd>F</kbd>로 손전등을 켜고 <kbd>1</kbd>로 승강장에 돌아갑니다.</p></footer>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>청명역 터널 전후 비교</title><style>
  *{box-sizing:border-box}
  body{margin:0;background:var(--background,#101513);color:var(--foreground,#f4f5ee);font:14px/1.55 var(--font-sans,"Malgun Gothic",sans-serif);word-break:keep-all;letter-spacing:-.015em}
  input{position:absolute;clip-path:inset(50%);width:1px;height:1px;pointer-events:none;margin:0}
  img,figure,a{display:block;margin:0}img{width:100%;height:auto;border-radius:var(--radius,9px)}
  .tools,.mode,.place{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
  .tools{justify-content:space-between;gap:10px;margin-bottom:12px}
  label{display:block;padding:6px 12px;cursor:pointer;color:var(--muted-foreground,#b3bfb7);font-size:13px;font-weight:600;user-select:none;border-radius:var(--radius,7px)}
  label:hover{background:var(--accent,#2a3e34);color:var(--accent-foreground,#fcfff9)}
  .mode{border:1px solid var(--border,#37443e);border-radius:var(--radius,9px);padding:3px;gap:1px}
  .mode label{padding:4px 12px}
  ${active}{background:var(--secondary,#263a31);color:var(--secondary-foreground,#ccf2da)}
  #new:checked~div label[for="new"],#old:checked~div label[for="old"],#pair:checked~div label[for="pair"]{background:var(--primary,#d1edd9);color:var(--primary-foreground,#16251a)}
  ${focus}{outline:2px solid var(--ring,#9cd3cb);outline-offset:1px}
  .shot{display:none}${show}{display:block}
  .photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  #new:checked~section .photos,#old:checked~section .photos{grid-template-columns:1fr}
  #old:checked~section .new,#new:checked~section .old,#old:checked~section figcaption,#new:checked~section figcaption{display:none}
  figure{position:relative}
  figcaption{position:absolute;left:10px;top:10px;border-radius:6px;padding:4px 10px;background:#09110ed6;color:#fff;font-size:12px;font-weight:600;pointer-events:none}
  p{margin:0}.notes{display:flex;align-items:baseline;gap:10px;margin-top:10px;color:var(--muted-foreground,#bdcbc3);font-size:13px}
  .notes b{flex-shrink:0;color:var(--foreground,#ebeee7);font-weight:600}
  @media(max-width:790px){.tools{gap:7px}.place{gap:2px}.place label{font-size:12px;padding:5px 8px}.mode label{font-size:12px}}
  @media(max-width:545px){.photos{grid-template-columns:1fr;gap:7px}.notes{display:block}.notes b{display:inline;margin-right:9px}.notes p{display:inline}.place{justify-content:space-between;width:100%}.place label{padding:5px 6px}.tools{margin-bottom:8px}figcaption{top:7px;left:7px;font-size:11px}}
  ${inline?'':`
  main{max-width:1590px;margin:0 auto;padding:clamp(14px,3.45vw,57px)}
  header,h3,nav{display:flex;flex-wrap:wrap;align-items:center;gap:12px}header{justify-content:space-between;align-items:end}
  header span{font-size:13px;color:#acd8be;letter-spacing:.08em}
  h1,h2,h3{margin:0}h1{font-size:clamp(30px,4vw,52px);font-weight:650;line-height:1.32;letter-spacing:-.056em;margin-top:5px}
  h2{font-size:clamp(23px,2.25vw,30px);letter-spacing:-.04em;margin-bottom:18px}h3{font-size:17px;margin:15px 0 4px}
  nav a{font-size:14px;font-weight:600;text-decoration:none;border:1px solid #4a5c51;border-radius:9px;padding:10px 17px;color:#e8f1e9}
  nav a:first-child{color:#132e20;background:#ceefdb;border-color:#ceefdb}nav a:hover{filter:brightness(1.15);text-decoration:underline}
  .lead{color:#a9b9b0;margin:13px 0 24px}
  #old:checked~section .photos,#new:checked~section .photos{max-width:1180px;margin:0 auto}
  footer{margin-top:42px;padding-top:26px;border-top:1px solid #33433b}
  .details{display:grid;grid-template-columns:1fr 1fr;gap:26px 18px}
  footer p{color:#b9c8bd}.end{margin:32px 0 8px}
  kbd{display:inline-block;min-width:24px;padding:1px 5px;border-radius:5px;border:1px solid #486152;text-align:center;color:#aee1c5;font:14px/1.45 monospace}
  @media(max-width:650px){.details{grid-template-columns:1fr}nav{gap:7px}nav a{padding:8px 13px;font-size:13px}.lead{margin:13px 0;font-size:13px}}
  `}
  </style></head>
  <body><main>${head}
    ${select('place',frames,'torch')}${select('mode',modes,inline?'new':'pair')}
    <div class="tools">${labels('place',frames,'사진 위치')}${labels('mode',modes,'비교 방식')}</div>
    ${shots}${foot}
  </main></body></html>`;
}
if(pathToFileURL(process.argv[1]).href===import.meta.url){
  const dest=process.argv[2]||'review/tunnel';
  writeFileSync(join(dest,'compare.html'),album(dest));
  console.log('Matched '+places.length+' pairs. Saved '+dest+'/compare.html');
}
