import {UP,cos,sin,tau} from './foundry.mjs';
import {finish as M,shade,ironwork,axis} from './ironwork.mjs';
import {imprints} from '../scene/terminal.mjs';

const stock=[.654,.56,.409,32];
export const printNo=key=>201+Object.keys(imprints).indexOf(key);
export function withTickets(g){
  const {uv,stamp}=g.attributes,boxes=Object.values(imprints);
  for(let i=0;i<uv.count;i++){
    const art=stamp.getY(i);
    if(art<201)continue;
    const [x,y,a,b]=boxes[art-201];
    uv.setXY(i,(x+2+uv.getX(i)*(a-x-4))/2048,(y+2+uv.getY(i)*(b-y-4))/1320);
  }
  return g;
}

function callBell(k){
  const {turn,disc,ring,screw}=k;
  // Bakelite foot, stepped retaining band and a free brass dome. The
  // shadow gap just below the striker is visible from the clerk's side.
  turn('bakelite',0,0,0,[[0,91],[2,96,.48],[7,99,.73],[13,99,.38],
    [14.7,96,.86],[17,95],[22,94,.38],[27,88,.91],[29,77],[29.6,62]],48,UP);
  ring('brass',0,16,0,96.67,1.72,UP,52,6);
  ring('rubber',0,25,0,90.11,2.14,UP,52,5);
  disc('night',0,29,0,74,11,UP,40);
  for(let j=0;j<3;j++){
    const a=2.248+j*tau/3;
    screw(83*cos(a),27.2,83*sin(a),3.43,UP,'brass',false);
  }
  turn('brass',0,0,0,[[34,81,.61],[35,84,.95],[39,84,.38],[41,82,.54],
    [48,82,.18],[60,80],[78,75],[92,68],[102,61],[116,45],[123,31],[126,21,.318],[126.86,13]],52,UP);
  ring('copper',0,46,0,82.2,1.29,UP,52);
  disc('brass',0,126,0,21,3.9,UP,30,1.16);
  disc('ebony',0,129,0,16,1.4,UP,30);
  disc('chrome',0,130,0,8,14,UP,22);
  turn('nickel',0,142,0,[[0,11],[1.4,21],[5.1,24,.79],[7.4,23.3,.86],[10,17],[11,9]],36,UP);
}
function pencilPot(k,j){
  const {turn,disc,ring,group}=k;
  turn(j?M.mint:M.chalk,0,0,0,[[0,46],[2,48,.517],[6,48,.74],[10,46],[92,51,.21],[132,53],
    [136,55,.8],[140,54,.593],[142,51],[141,49],[136,48],[16,40.5],[11,37]],32,UP);
  disc(M.black,0,12,0,38,3,UP,28);
  ring(M.navy,0,138,0,52.3,3.31,UP,32);
  ring(M.iron,0,6,0,47,2,UP,28);
  const data=j?
    [[-23,18,210,0],[-17,-34,184,4],[11,-24,203,2],[31,16,174,5],[8,25,232,1]]:
    [[-23,-19,245,3],[16,26,185,0],[31,-7,212,1],[-25,17,196,4]];
  for(const [x,z,h,i]of data){
    const pivot=[x*.29,14,z*.29],q=axis(pivot,[x*1.14,139,z*1.14]);
    group(pivot,q,()=>{
      const c=['yellow','jade','midnight','red','honey','red'][i];
      if(i===3){
        disc('ebony',0,0,0,7,h-57,null,12);
        disc('brass',0,0,h-59,8.4,4,null,12);
        disc('jade',0,0,h-56,8.2,56,null,14);
        k.panel('brass',0,7.96,h-23,4.2,3,44,1,.56);
      }else{
        disc(c,0,0,0,6.4,h-16,null,6,.47);
        if(i%2){
          disc('nickel',0,0,h-17,6.92,13,null,10);
          disc('gum',0,0,h-4,5.89,8,null,12,1.41);
        }else{
          turn('wood',0,0,h-17,[[0,6.42,.63],[16,1.56]],6);
          turn('ebony',0,0,h-1,[[0,1.61],[4,.56]],8);
        }
      }
    });
  }
}
function ticketTray(k){
  const {group,panel,turn,disc,screw}=k;
  panel('rubber',0,2,0,268,185,4,11,.816,UP);
  panel(M.iron,0,11,0,268,188,18,9,2,UP);
  panel('saddle',0,21,0,262,179,7,7,1.7,UP);
  // Thumb notch between the two front lips, taller rear stop.
  panel('brass',0,41,-89,266,61,6,5,1.9);
  for(const d of [-1,1]){
    panel(M.mint,132*d,37,0,7,52,181,3,1.51);
    panel(M.mint,81*d,26,88,99,31,6,8,1.81);
    screw(102*d,28,91,4.3,null,'brass',false);
  }
  for(let j=0;j<5;j++){
    const skew=[.0,.014,-.015,.018,-.038][j];
    group([sin(j*6.8)*3,24+j*8.5,1+2*j],[0,skew,0],()=>{
      panel(shade(stock,j%2?.864:1),0,4.15,0,235,146,8.5,3,1.253,UP);
    });
  }
  group([4,66.6,9],[0,-.116,0],()=>{
    panel(stock,-5,1,0,236,146,1.9,2,.42,UP);
    panel(stock,2,2.86,2,238,144,1.84,1.94,.431,UP,{art:printNo('tickets'),grid:31});
  });
  // Fresh date stamp on the side, handle worn at the palm.
  group([196,0,-51],[0,-.261,0],()=>{
    panel('ebony',0,4,0,77,53,8,6,1.43,UP);
    panel('wood',0,14,0,83,56,15,6,2.9,UP);
    turn('saddle',0,21,0,[[0,26],[5,24,.321],[11,16],[25,11],[39,15],[50,19],[61,18,.66],[66,11],[67,3]],24,UP);
    disc('brass',0,87,0,9.47,1.95,UP,18);
  });
}
function sorter(k){
  const {panel,group,disc,rim,screw,turn}=k;
  panel(M.oak,0,105,-194,499,204,394,9,2.5);
  for(const y of [9,211])panel('wood',0,y,-190,512,397,18,8,3.11,UP);
  for(let i=0;i<3;i++){
    const x=(i-1)*158,offset=[4,42,9][i];
    group([x,112,offset],null,()=>{
      panel('ebony',0,0,-offset-2,157,182,16,5,2.21);
      panel('wood',0,0,-33,148,162,65,4,1.95);
      panel(shade(M.cedar,.92+i*.065),0,0,6,151,176,14,7,2.53,null,{seg:3});
      panel('brass',0,36,14,113,43,3.9,3,.958);
      rim('brass',0,36,15.61,116,46,4,3.3,5,.84);
      panel(stock,0,36,16.25,108,37,1.24,1,.23,null,{art:108+i});
      for(const d of [-1,1])screw(d*61,36,13,3.22,null,'latch',false);
      turn('brass',0,-38,12,[[0,19],[3,18,.4],[5,11],[13,8],[18,17],[22,20,.89],[28,19,.54],[30,12]],22);
      disc('ebony',0,-38,42.1,3,1.4,null,8);
    });
  }
}
export function counter(reduced=false){
  const k=ironwork(reduced),{group,disc,pipe,nut,panel,bar}=k;
  // Finished surface Y=0. Separate hardwood staves share one nose cap.
  for(let i=0;i<5;i++)panel(shade([.241,.119,.052,33],[.86,.95,.87,.936,1][i]),0,-39,-434+216*i,2192,215,78,13,2.68,UP,{grid:52,seg:3});
  panel(M.mint,0,-39,552,2214,87,35,15,6.76,null,{grid:126});
  pipe('brass',[-1094,-9,569],[1094,-9,569],3.4,8);
  for(let i=-4;i<=4;i++)nut(i*252,-45,570,8.5,null,'nickel',false);
  for(const x of [-822,-288,286,822]){
    panel(M.iron,x,-263,204,77,381,28,11,3);
    panel(M.slate,x,-91,374,74,29,352,9,2.61);
    bar(M.iron,[x,-397,220],[x,-89,525],43,39,4,1.48);
    for(const y of [-148,-419])nut(x,y,217,12.3);
  }
  group([-262,0,265],null,()=>callBell(k));
  group([112,0,264],[0,.128,0],()=>ticketTray(k));
  group([-21,0,-148],null,()=>sorter(k));
  for(const [i,x]of [-454,308].entries())group([x,0,-88+i*23],null,()=>pencilPot(k,i));
  // An abandoned pencil lies against the ticket tray.
  group([-94,7,345],[0,.31,0],()=>{
    disc('honey',0,0,0,6.5,164,null,6);
    disc('nickel',0,0,-12,6.8,13,null,8);
    k.turn('wood',0,0,163,[[0,6.51],[19,.65]],6);
    disc('ebony',0,0,180,1.31,4,null,6);
  });
  return withTickets(k.finish('매표 창구 · 탁상종과 승선권'));
}
