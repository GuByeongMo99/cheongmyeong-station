import {ironwork,finish as M} from './ironwork.mjs';
import {UP,DOWN,RIGHT,LEFT,half,PI} from './foundry.mjs';
import {grey,off,primer} from './cubicle.mjs';

function sockets(k){
  const {panel,pipe,turn,nut,cord,screw,disc,group,rim}=k;
  for(const [i,x]of [14,178,342].entries()){
    // Ceramic saddles and paired folded brass leaf springs. 47.8 mm is
    // the measured outside diameter of both ends of the 30 A cartridge.
    group([x,285,86],null,()=>{
      panel('bakelite',0,0,21,117,358,45,14,5.9,null,{grid:24});
      rim('rubbed',0,0,43,107,343,15,7,6,1.19,null,3);
      for(const s of [-1,1]){
        const y=s*108;
        screw(0,s*153,43,10,null,'latch');
        turn(i===1?'ceramic':'ivory',0,y,39,[[0,31],[6,37],[14,38],[18,34],[25,31],[32,32],[34,44],[38,44],[42,32],[54,31],
          [56,42],[61,43],[65,29],[83,29],[87,26]],18);
        panel('oxidized',0,y,132,72,54,13,6,1);
        for(const n of [-1,1]){
          // The lips go around the ferrule, then flare out at the entry.
          const section=[[n*11,137],[n*26,142],[n*28,154],[n*26,169],[n*24,180],[n*28,192],[n*34,195]];
          for(let j=1;j<section.length;j++){
            const [a,b]=section[j-1],[d,e]=section[j];
            const len=Math.hypot(d-a,e-b);
            panel('brass',(a+d)*.5,y,(b+e)*.5,len+.97,40,3.77,1.21,.721,[0,-Math.atan2(e-b,d-a),0],{seg:1});
          }
        }
        disc('copper',0,y,138,10,5,null,8);
        const col=i===0?'rubber':i===1?'rubbed':'gum';
        const up=s>0,h=up?533:30,end=x+(up?21:-21);
        cord(col,[[0,s*162,58],[15,s*195,75],[s*27,s*223,66],[end-x,h-285,10]],9,8,4);
        panel('rubber',end-x,h-285,-5,67,38,53,7,1.81);
        nut(end-x,h-285,21,10,null,'brass');
      }
      panel(off,0,-198,108,106,26,6,3,.82,null,{art:108+i,grid:11,seg:2});
      for(const v of [-1,1])panel(M.iron,v*43,-196,54,7.5,19,106,3,.81);
    });
  }
}
function breaker(k,i){
  const {panel,rim,disc,turn,nut,cord,group}=k;
  const x=25+64*i,t=[-7,142,170,313][i],c=i===1?'honey':'rubber';
  cord('rubber',[[x,-91,156],[x+7,-41,177],[t,-12,151],[t,22,105]],6.6,8,4);
  cord(c,[[x,-241,149],[x+12,-309,183],[x-10,-357,124],[x-25,-381,129]],6,8);
  group([x,-160,0],null,()=>{
    // Porcelain breaker housing, recessed key and two separate jaws.
    panel(i===0?'ivory':'ceramic',0,0,127,61,199,97,6,4,null,{grid:19});
    panel('ivory',0,-1,174,59,171,21,4,2.82);
    for(const y of [-73,73]){
      panel('bakelite',0,y,185,29,17,4,6,.99);
      if(y<0)nut(0,y,185,7,null,'nickel',false);
    }
    rim('rubbed',0,2,181,46,114,7,14,5,1.27);
    panel('night',0,1,186,40,111,6,4,1.2);
    panel(off,0,61,189,49,13,3,2,.616,null,{art:111});
    // Four independent amber lenses on the recessed upper edge.
    panel('bakelite',0,86,182,42,19,21,5,2.31);
    rim('steel',0,86,192,34,15,5,6,2.2,.71);
    panel([.917,.541,.072,49],0,86,195,28,11,9,3.7,1.87);
    group([0,i===3?-4:-29,207],[i===3?.401:-.426,0,0],()=>{
      panel('bakelite',0,0,-9,29,36,36,6,3.43);
      const key=i===3?'honey':'rubbed';
      panel(key,0,0,16,47,32,21,7,3.79);
      for(const v of [-7,0,7])panel(i===3?'yellow':'gun',0,v,26,36,2.3,2.34,.814,.5,null,{seg:1});
      disc('chalk',0,7,27,2,1,null,8);
    });
  });
}
export function switchboard(reduced=false){
  const k=ironwork(reduced),{panel,rim,cord,pipe,nut,screw,turn,disc,group}=k;
  panel(M.iron,184,24,42,533,1068,29,13,3.74,null,{grid:37});
  for(const x of [-63,431])for(const y of [-484,534])nut(x,y,56,12);
  for(const y of [412,158,-165,-390]){
    panel(M.zinc,180,y,63,508,42,13,3,1.65);
    for(const n of [-1,1]){
      panel(M.iron,180,y+n*18,75,512,5.2,21,1.2,.85,null,{seg:1});
      panel(M.zinc,180,y+n*22,84,512,11,5.8,2,.88,null,{seg:1});
    }
  }
  sockets(k);
  for(let i=0;i<4;i++)breaker(k,i);
  panel('bakelite',345,-171,133,128,239,95,11,4.42,null,{grid:20});
  rim('steel',345,-164,177,116,103,11,26,7,1.94,null,3);
  panel(M.iron,345,-165,187,111,96,18,6,1.84);
  for(const x of [310,381])panel('brass',x,-165,206,14,36,42,5,2.81);
  turn('honey',345,-165,223,[[-47,13],[-44,18,.72],[-37,18],[-27,14],[27,14],[37,18],[44,18],[47,13,.73]],14,RIGHT);
  disc(M.zinc,342,-249,179,23,14,null,16);
  disc('bakelite',342,-249,192,18,33,null,16);
  disc(M.iron,342,-249,222,15,7,null,16);
  turn('nickel',342,-249,224,[[1,14],[5,15],[8,14,.83],[9,10.1]],20,null,false);
  turn([.756,.056,.027,50],342,-249,226,[[0,11],[6,11.6],[11,10.3],[14,8.2],[15.4,4],[15.6,.4]],19);
  cord('rubber',[[370,-93,151],[402,-29,194],[389,21,172],[337,34,98]],8,8);
  cord('rubber',[[369,-278,150],[351,-316,211],[291,-337,176],[332,-388,131]],8,8);
  for(const q of [-1,1])screw(345+q*44,-75,180,8,null,'nickel',false);
  panel('rubber',177,-390,107,474,78,52,7,2.92,null,{grid:33});
  for(let i=0;i<9;i++){
    const x=-21+50*i;
    panel(i===4?'brass':'steel',x,-390,138,34,52,17,4,1.39);
    panel('bakelite',x-21,-390,147,5,69,35,1,1.47,null,{seg:1});
    screw(x,-390,146,11,null,'nickel',false);
    if(i%2===0){
      const t=i>5?383:227;
      cord(i===6?'rubbed':'rubber',[[x,-402,131],[x+12,-458,156],[t*.71+x*.29,-512,181],[t+(i%6-2)*5,-578,175]],5.5,7,4);
      disc(i===6?'honey':'ivory',x,-418,136,7,13,[1.16,.12,-.227],8);
    }
  }
  return k.finish('B-17  /  스프링 접점·도자기 절연대와 분기 차단기');
}
