// Actual camera pairs from the two standalone builds. CSS radio controls
// work locally with networking and JavaScript disabled, including on touch.
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'review/fixtures');
const poses=s=>JSON.parse(readFileSync(resolve(root,'lamp-poses'+s+'.json')));
const before=poses('-before'),after=poses('');
assert.notEqual(before.hash,after.hash);
assert.deepEqual(before.poses,after.poses,'lens or camera position changed');
const areas=[
  ['옆모습','flank','stack','평소 시야','normal',
    '두꺼운 옆판을 걷어내 둥근 유리관 두 개가 반사판 아래로 드러납니다. 같은 자리에서 평소 시야로도 볼 수 있습니다.'],
  ['바로 아래','below','pair','평소 시야','fixture',
    '두 관 사이로 반사판과 작은 점등 부품이 보입니다. 실행 화면에서 [ 키를 누르면 이 자리에 섭니다.'],
  ['유리관 끝','sockets','pair','인쇄 확대','closeup',
    '둥근 소켓과 금속 고리가 유리관을 잡습니다. 오래 쓴 관은 양쪽 끝이 서로 다르게 검게 변했습니다.'],
  ['계단 앞','damaged','stack','손전등','damaged-torch',
    '한쪽 관이 빠진 자리에 빈 소켓과 처진 전선이 남았습니다. 손전등을 켜면 휘어진 반사판이 더 잘 보입니다.'],
  ['계단 위','profile','stack','입구 천장','stair-ceiling',
    '계단을 조금 올라 돌아보면 반사판과 유리관 사이가 보입니다. 입구 천장은 9 키로 확인할 수 있습니다.'],
  ['승강장','platform','whole','가까이서','approach',
    '첫 화면의 오른쪽 위에서 터널까지 전등이 이어집니다. 역의 형광등은 모두 꺼져 있고, 유리에는 바깥에서 들어온 빛이 비칩니다.']
];
const tabs=[],panes=[],css=[];
let count=0,total=0;
function pick(g,i,label,selected){
  const key=g+i;
  return '<input type="radio" name="'+g+'" id="'+key+'"'+(selected?' checked':'')+'><label for="'+key+'">'+label+'</label>';
}
function image(file,id,alt,caption){
  const bytes=statSync(resolve(root,file+'.jpg')).size;
  assert.ok(bytes<8*1024*1024);
  count++;total+=bytes;
  return '<figure class="'+id+'"><img src="'+file+'.jpg" alt="'+alt+'"><figcaption>'+caption+'</figcaption></figure>';
}
for(const [i,[area,key,layout,extra,file,note]] of areas.entries()){
  const v='v'+i,g='f'+i+'-';
  tabs.push(pick('v',i,area,i===0));
  css.push('#'+v+':checked~.'+v+'{display:grid}');
  const names=['수정 전','수정 후','전후 비교','회색 모형',extra];
  const src=[key+'-before',key,'',key==='platform'?'model':key+'-model',file];
  const options=[],figures=[];
  for(const [j,name] of names.entries()){
    const id=g+j;
    options.push(pick(g,j,name,j===(i===5?1:2)));
    if(j===2){
      const sel='#'+id+':checked~div';
      css.push(sel+' .'+g+'0,'+sel+' .'+g+'1{display:block}',sel+' figcaption{display:block}');
      if(layout==='stack')css.push(sel+' img{aspect-ratio:2.84;object-fit:cover;object-position:50% 52%}');
      if(layout==='pair')css.push(sel+'{grid-template-columns:repeat(2,minmax(0,1fr))}',
        sel+' img{aspect-ratio:.81;object-fit:cover;object-position:50% 50%}');
      if(layout==='whole')css.push(sel+' img{aspect-ratio:2.46;object-fit:cover;object-position:50% 0}');
    }else{
      figures.push(image(src[j],id,'청명역 형광등 '+area+' · '+name,name));
      css.push('#'+id+':checked~div .'+id+'{display:block}');
    }
  }
  panes.push('<section class="'+v+'" aria-label="'+area+'">'+options.join('')+'<div>'+figures.join('')+'</div><p>'+note+'</p></section>');
}
const html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>청명역 · 형광등 수정 전후</title><style>'+String.raw`
*{box-sizing:border-box}
body{margin:0;color:var(--foreground,#1e2221);background:var(--background,#fff);font:14px/1.55 var(--font-sans,system-ui),sans-serif}
main{max-width:1024px;margin-inline:auto}
main,section{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px}
input{position:absolute;clip-path:inset(50%);width:1px;height:1px;opacity:0}
label{font-size:clamp(11px,3.18vw,14px);font-weight:550;white-space:nowrap;cursor:pointer;display:grid;place-items:center;
  padding:8px 0;line-height:1.36;border-radius:var(--radius,10px);border:1px solid var(--border,#d7dbda)}
main>label{color:var(--muted-foreground,#626867);font-weight:650;border:0;border-radius:0;border-bottom:1px solid var(--border,#d7dbda)}
label:hover{background:var(--accent,#f2f3f2);color:var(--accent-foreground,#171918)}
input:focus-visible+label{outline:2px solid var(--ring,#18846a);outline-offset:-2px}
main>input:checked+label{color:var(--foreground,#171918);box-shadow:inset 0 -2px 0 currentColor;border-color:transparent}
section{display:none;padding-top:3px;grid-column:1/-1;grid-template-columns:repeat(5,minmax(0,1fr));row-gap:9px}
section>input:checked+label{color:var(--primary-foreground,#fff);background:var(--primary,#192623);border-color:var(--primary,#192623);font-weight:650}
div{grid-column:1/-1;display:grid;gap:5px}
figure{margin:0;position:relative;min-width:0;display:none}
img{display:block;width:100%;height:auto;border-radius:var(--radius,10px)}
figcaption{display:none;position:absolute;inset:8px auto auto 8px;font-weight:620;font-size:clamp(10px,2.85vw,13px);
 background:rgba(15,21,20,.81);color:#fff;padding:3px 8px;border-radius:6px}
p{margin:0;grid-column:1/-1;word-break:keep-all;color:var(--muted-foreground,#4d5352);font-size:clamp(12px,3.13vw,14px)}
@media(max-width:500px){main,section{column-gap:4px}main{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:2px}
main>label{padding:7px 0}section{padding-top:7px}figcaption{inset:5px auto auto 5px;padding:2px 6px}}
`+css.join('\n')+'</style></head><body><main aria-label="청명역 형광등 전후 비교">'+tabs.join('\n')+panes.join('\n')+'</main></body></html>\n';
assert.ok(Buffer.byteLength(html)<512*1024&&count<=32&&total<16*1024*1024,'comparison too large '+total);
writeFileSync(resolve(root,'compare.html'),html);
console.log({pairs:areas.length,count,total,bytes:Buffer.byteLength(html)});
