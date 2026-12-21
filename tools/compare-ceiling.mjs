// A script-free version of the comparison, usable offline on touch screens.
import {writeFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
const folder=resolve(process.argv[2]||'review/ceiling');
const areas=[
  ['계단 천장','stair-ceiling','9','계단 첫 단에서 올려다보면 천장을 가로지르던 밝은 띠가 사라졌습니다.',
    '계단을 올라 뒤돌아본 천장','계단 중간','stair-return.jpg','38%'],
  ['형광등','fixture','[','유리관 끝의 그을음과 관 뒤쪽 금속판에 드리운 그림자를 보세요.',
    '한쪽 관이 빠져 소켓과 가는 선이 드러난 계단 앞 형광등','옆 전등','bare-tube.jpg','50%'],
  ['철근','steel',']','계단에서 돌아보면 콘크리트 밖으로 휘어진 철근과 풀린 철사가 보입니다.',
    '승강장에서 올려다본 철근과 채광구','승강장 쪽','steel-front.jpg','54%'],
  ['깨진 단면','pocket','','천장 겉이 얕게 깨진 자리에 철근 두 가닥이 드러나 있습니다.',
    null,null,null,'46%'],
  ['첫 화면','platform','1','청명역 표지 위쪽부터 계단, 전등, 바닥에 비친 하늘까지 한눈에 볼 수 있습니다.',
    '청명역의 기준 그림 1번','기준 그림','../../concept/01-cheongmyeong.png','39%']
];
const tabs=[],sections=[],rules=[];
let count=0,total=0;
function choice(g,i,text,checked){
  return '<input id="'+g+i+'" type="radio" name="'+g+'"'+(checked?' checked':'')+'><label for="'+g+i+'">'+text+'</label>';
}
function shot(src,id,title){
  const bytes=statSync(resolve(folder,src)).size;
  if(bytes>8*1024*1024)throw new Error('Image too large '+src);
  count++;total+=bytes;
  return '<figure class="'+id+'"><img src="'+src+'" alt="'+title+'"><figcaption>'+title+'</figcaption></figure>';
}
for(const [i,[name,key,code,note,alt,label,extra,position]] of areas.entries()){
  const view='v'+i,group='f'+i+'-';
  tabs.push(choice('v',i,name,i===0));
  rules.push('#'+view+':checked~.'+view+'{display:grid}');
  const opts=['수정 전','수정 후','나란히','회색 모형'];
  if(extra)opts.push(label);
  const zoom=[null,[1.88,'44% 68%'],[1.66,'59% 49%'],[2.01,'42% 52%'],null][i];
  if(zoom)opts.push('확대');
  const pics=[key+'-before.jpg',key+'.jpg',null,key==='platform'?'model.jpg':key+'-model.jpg',extra];
  const figures=[],radios=[];
  for(const [j,text] of opts.entries()){
    const id=group+j;
    radios.push(choice(group,j,text,j===(i===0?2:1)));
    if(text==='확대'){
      rules.push('#'+id+':checked~div .'+group+'1{display:block;aspect-ratio:1672/941;overflow:hidden;border-radius:var(--radius,10px)}',
        '#'+id+':checked~div img{transform:scale('+zoom[0]+');transform-origin:'+zoom[1]+'}');
      continue;
    }
    if(j===2){
      rules.push('#'+id+':checked~div{grid-template-columns:repeat(2,minmax(0,1fr))}',
        '#'+id+':checked~div .'+group+'0,#'+id+':checked~div .'+group+'1{display:block}',
        '#'+id+':checked~div img{aspect-ratio:.88;object-fit:cover;object-position:'+position+' 50%}',
        '#'+id+':checked~div figcaption{display:block}');
      continue;
    }
    rules.push('#'+id+':checked~div .'+id+'{display:block}');
    figures.push(shot(pics[j],id,j===4?alt:name+' · '+text));
  }
  sections.push('<section class="'+view+'" style="--options:'+opts.length+'" aria-label="'+name+' 사진 비교">'+
    radios.join('')+'<div>'+figures.join('')+'</div><p>'+(code?'<kbd title="실행 화면의 단축키">'+code+'</kbd>':'')+note+'</p></section>');
}
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>청명역 · 계단 천장과 형광등, 철근 수정 전후</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:var(--background,#fff);color:var(--foreground,#171717);font:14px/1.55 var(--font-sans,system-ui),sans-serif}
main,section{display:grid;gap:7px;grid-template-columns:repeat(5,minmax(0,1fr))}
input{position:absolute;width:1px;height:1px;clip-path:inset(50%);opacity:0}
label{display:grid;align-items:center;text-align:center;color:var(--foreground,#171717);background:var(--background,#fff);padding:8px 1px;border:1px solid var(--border,#ddd);border-radius:var(--radius,10px);font-size:clamp(11px,3vw,14px);font-weight:540;line-height:1.35;cursor:pointer;white-space:nowrap}
main>label{padding:6px 0 10px;font-size:clamp(11px,3.3vw,15px);color:var(--muted-foreground,#606060);font-weight:630;border-radius:0;border:0;border-bottom:1px solid var(--border,#ddd)}
label:hover{color:var(--accent-foreground,#171717);background:var(--accent,#eee)}
input:focus-visible+label{outline:2px solid var(--ring,#2376ce);outline-offset:-2px}
main>input:checked+label{color:var(--foreground,#171717);box-shadow:inset 0 -2px 0 currentColor;border-color:transparent}
section{display:none;grid-column:1/-1;grid-template-columns:repeat(var(--options),minmax(0,1fr));padding-top:4px;row-gap:10px}
section>input:checked+label{font-weight:650;background:var(--primary,#1b1b1b);color:var(--primary-foreground,#fff);border-color:var(--primary,#1b1b1b)}
section div{grid-column:1/-1;display:grid;gap:6px}
figure{display:none;margin:0;min-width:0}
img{display:block;width:100%;height:auto;border-radius:var(--radius,10px)}
figcaption,p{font-size:clamp(12px,3.1vw,14px);color:var(--muted-foreground,#515151);word-break:keep-all}
figcaption{display:none;text-align:center;margin-top:4px;font-weight:600}
p{grid-column:1/-1;margin:0}
kbd{color:var(--foreground,#171717);background:var(--secondary,#eee);font:600 12px var(--font-mono,monospace);padding:2px 6px;margin-right:7px;border-radius:4px}
${rules.join('\n')}
@media(max-width:370px){main,section{column-gap:3px}label{padding:9px 0;font-size:10px}}
</style></head><body><main aria-label="청명역 사진 비교">
${tabs.join('\n')}
${sections.join('\n')}
</main></body></html>`;
writeFileSync(resolve(folder,'compare.html'),html+'\n');
console.log('Images',count,'bytes',total,'HTML',Buffer.byteLength(html));
