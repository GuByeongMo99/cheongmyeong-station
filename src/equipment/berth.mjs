import {UP,LEFT,RIGHT,half,PI,cos,sin,tau} from './foundry.mjs';
import {finish as M,shade,ironwork} from './ironwork.mjs';

export function timberPile(reduced=false){
  const k=ironwork(reduced),{group,turn,disc,ring,nut,pipe,panel,sweep}=k;
  turn(M.scale,0,0,0,[[0,206],[793,208],[2254,202,.56],[2467,204],[2642,204],[3589,195],[3818,192]],28,UP);
  turn(M.mint,0,3641,0,[[0,196],[38,204,.81],[55,209],[82,203],[95,202],[281,202,.26],[304,211,.54]],32,UP);
  disc(M.chalk,0,3916,0,209,125,UP,30,6);
  turn(M.iron,0,4037,0,[[0,214],[21,222,.77],[39,219,.58],[62,190],[68,127],[74,93]],32,UP);
  disc(M.yellow,0,3870,0,205,34,UP,30,1.6);
  for(const y of [2554,3341]){
    disc(M.slate,0,y,0,218,113,UP,26,4.24);
    for(let j=0;j<6;j++)group([0,y+56,0],[0,j*tau/6,0],()=>nut(0,0,215,25,null,M.zinc));
  }
  for(const x of [-121,121]){
    panel(M.iron,x,2654,-242,79,328,201,19,5);
    nut(x,2763,-146,22);
  }
  // A worn hawser remains on the outboard tube, plus one loose bight.
  const cable=[];
  for(let i=0;i<=82;i++){
    const a=i*tau/24-.347;
    cable.push([224*sin(a),3181+1.95*i+6*sin(.914*a),224*cos(a)]);
  }
  cable.push([-49,3301,-244],[-244,3120,-97],[-321,2998,52],[-320,2891,89],[-282,2843,115],
    [-197,2933,184],[-104,3185,221],[12,3244,219]);
  sweep(M.strand,cable,21.88,11);
  ring(M.scale,0,3481,0,201,5.5,UP,28);
  return k.finish('강나루 · 계류 말뚝과 감긴 밧줄');
}
export function bumper(reduced=false){
  const k=ironwork(reduced),{panel,disc,bar,nut,pipe}=k;
  // Extruded, resilient D-section. Ribs step back at the bevelled cap.
  panel(M.iron,0,91,-109,289,712,119,21,6);
  for(const x of [-129,129])for(const y of [228,-119])nut(x,y,-49,13);
  k.fixture(()=>panel('rubber',0,0,0,221,2638,243,49,17,null,{grid:126,seg:3}));
  for(const d of [-1,1]){
    const x=d*89;
    k.fixture(()=>bar('tyre',[x,-1286,109],[x,1281,109],68,82,28,7));
  }
  for(const y of [-526,214,824]){
    panel(M.iron,0,y,128,126,172,31,19,4.4);
    nut(0,y,142,29,null,M.scale);
    for(const d of [-1,1])pipe('rubbed',[d*107,y-113,136],[d*107,y+116,136],13.3,9);
  }
  panel(M.yellow,0,1154,123,125,89,9,8,1.74);
  for(const d of [-1,1])nut(d*43,1152,127,6.91);
  return k.finish('접안용 고무 완충대');
}
export function tyre(reduced=false){
  const k=ironwork(reduced),{group,turn,ring,sweep,nut,disc,panel}=k;
  const profile=[[-149,313],[-168,328],[-176,368,.24],[-191,404],[-197,494,.411],[-180,558],[ -151,611,.81],
    [-124,627],[-94,631],[-89,611],[-78,611],[-75,633],[-9,635],[-6,615],[5,615],[8,635],[75,633],
    [78,611],[89,611],[94,631],[124,627],[151,611,.81],[180,558],[197,494,.411],[191,404],
    [176,368,.24],[168,328],[149,313],[119,318],[81,333],[-81,333],[-119,318],[-149,313]];
  turn('tyre',0,0,0,profile,42,null,false);
  ring('rubbed',0,0,190,421,7,null,42);
  ring('rubber',0,0,197,491,6,null,42);
  if(!reduced)for(let j=0;j<38;j++){
    const a=j*tau/38;
    group([0,0,0],[0,0,a],()=>{
      for(const s of [-1,1]){
        k.pipe('rubber',[633,-14,s*16],[630,11,s*69],6.7,5);
      }
    });
  }
  for(const d of [-1,1]){
    const x=d*442;
    panel(M.iron,x,1036,-272,176,188,108,26,6);
    for(const s of [-1,1])nut(x+s*57,1077,-217,13.7);
    ring(M.scale,x,991,-162,62,19,RIGHT);
    const path=[[x,1019,-174],[d*382,846,6],[d*254,596,179],[d*174,378,215],
      [d*118,261,178],[d*124,212,97],[d*126,217,-88],[d*163,266,-189],[d*264,472,-214],
      [d*326,763,-179],[x,951,-161],[x,975,-98],[x,1028,-72],[d*392,1057,-132],[d*362,928,-47]];
    sweep(M.strand,path,31,10);
    k.pipe(M.tow,path[0],path[1],35,10,{lip:4.7});
  }
  return k.finish('해솔호 접안용 타이어와 결속구');
}
