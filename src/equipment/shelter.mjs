import {UP,RIGHT,LEFT,DOWN,BACK,half,PI,cos,sin,tau} from './foundry.mjs';
import {ironwork,finish as M,shade} from './ironwork.mjs';

export function extinguisher(k){
  const {group,panel,disc,turn,nut,ring,pipe,sweep,bar}=k;
  const red=[.474,.035,.021,20];
  turn(red,0,0,0,[[0,69],[9,76,.72],[47,79],[298,79],[344,78],[363,72],[374,59],[386,36],[391,26]],30,UP);
  turn('rubber',0,0,0,[[0,82],[6,83],[34,83],[40,76]],28,UP);
  for(const y of [84,295]){
    ring(M.iron,0,y,0,80,5.41,UP,28);
    panel(M.slate,0,y,-78,121,37,41,6,2.38);
    for(const d of [-1,1])nut(51*d,y,-56,6.1);
  }
  const at=(a,y)=>[80*sin(a),y,80*cos(a)];
  for(let i=0;i<12;i++){
    const mark=(u,v)=>{
      const a=(u-.5)*1.796;
      return k.vertex(M.chalk,...at(a,109+159*v),sin(a),0,cos(a),0,u,1-v,115);
    };
    mark(i/12,0);mark((i+1)/12,0);mark((i+1)/12,1);
    const n=mark(i/12,1);k.quad(n-3,n-2,n-1,n);
  }
  disc('brass',0,383,0,31,15,UP,12,3.1);
  disc('brass',0,394,0,22,46,UP,8,1.7);
  pipe('nickel',[-69,424,0],[58,424,0],13);
  disc('brass',0,423,15,19,23,null,20);
  disc('ivory',0,423,37,15,3.1,null,20);
  bar(M.plum,[0,423,41],[7,433,41],2,2,.3,.1);
  bar(M.black,[0,428,0],[153,413,0],31,16,6,3);
  bar(red,[-22,458,0],[147,435,0],33,11,5,2);
  panel(M.plum,-12,444,0,39,33,31,6,2);
  nut(-13,446,15,6.57);
  ring('brass',39,422,42,22,3.21);
  sweep('rubber',[[-56,424,0],[-87,412,0],[-123,381,0],[-132,359,0],[-133,304,0],[-115,192,0],[-109,139,0]],12,12);
  disc(M.iron,-109,117,0,17,46,UP,12,2);
  turn('rubber',-109,129,0,[[0,17],[83,27],[96,31],[97,19],[71,16]],18,DOWN,false);
}
function hinge(k,x,y,z,h=143){
  const {panel,nut,disc}=k;
  panel(M.zinc,x,y,z,98,h,13,7,2.21);
  disc(M.iron,x,y-h*.5,z+11,19,h,UP,16,1.38);
  disc(M.zinc,x,y-h*.21,z+11,21,h*.47,UP,16,1.23);
  for(const d of [-1,1])for(const j of [-1,1])nut(x+d*36,y+j*(h*.341),z+7,6.71);
}
export function serviceDoor(reduced=false){
  const k=ironwork(reduced),{bar,disc,turn,ring,panel,pipe,shoe,sweep,group,nut,rim}=k;
  // Coordinate origin on the ticket office side, looking into the room.
  // The top rail bridges the whole booth. A horizontal conduit drops
  // into the upper threaded cable gland of the service panel.
  for(let i=0;i<16;i++){
    const y=152+i*189;
    panel(shade(M.ash,.746+.046*sin(.82*i)),0,y,7,4422,188,36,8,2.51,null,{seg:1});
  }
  for(const x of [-2176,-1586,-453,779,2171]){
    bar(M.mint,[x,6,31],[x,3372,31],64,61,9,2.6);
    for(const y of [126,411,981,1983,2721,3085])nut(x,y,60,9.5);
  }
  for(const y of [73,3036])panel(M.slate,0,y,56,4429,113,37,9,3.5);
  group([-1019,0,63],null,()=>{
    panel(M.black,0,1118,-15,1113,2242,47,15,3.4);
    panel(M.mint,0,1116,28,1004,2144,51,28,8.1,null,{grid:159,seg:4});
    rim(M.slate,0,1113,2,1104,2217,24,83,41,5.7);
    panel(M.mint,0,2241,49,1162,73,191,14,4.87);
    panel(M.iron,0,63,89,1098,154,22,11,3.76,UP);
    panel(M.iron,0,198,58,949,234,16,24,4);
    for(const d of [-1,1])for(const x of [-428,428])nut(x,201+d*71,66,10);
    for(const y of [381,1109,1912])hinge(k,-505,y,71,164);
    // Ribbed glass sits deep in a rubber channel. A removable wire
    // guard is bolted to two external strips.
    panel(M.glazed,0,1627,58,685,706,17,49,6);
    rim('rubber',0,1627,57,718,738,69,24,28,4.6);
    rim(M.ash,0,1627,62,763,789,86,27,31,4.87);
    for(let i=-5;i<=5;i++)pipe(M.iron,[i*57,1260,102],[i*57,1993,102],7,9);
    for(const y of [1271,1976]){
      panel(M.zinc,0,y,110,672,39,19,11,4.11);
      for(const d of [-1,1])nut(d*302,y,119,8);
    }
    panel(M.chalk,0,1571,121,456,148,14,19,3,null,{art:113,seg:4});
    for(const d of [-1,1])k.screw(d*196,1571,128,8.1);
    panel(M.iron,399,1029,64,92,267,17,26,5);
    for(const y of [974,1091])disc('brass',397,y,72,31,24,null,18,5.21);
    panel('night',397,974,97,6.1,18,3,2,.65);
    sweep('nickel',[[397,1091,85],[397,1091,129],[383,1091,151],[364,1091,157],[235,1091,157],[224,1091,146],[224,1091,113]],15,12);
    panel(M.black,-2,657,58,581,417,11,21,3.2);
    for(let j=0;j<8;j++)panel(M.mint,0,495+j*49,78,552,37,62,11,3.61,[-.451,0,0],{seg:2});
    rim(M.slate,0,657,55,603,433,29,24,22,3.46);
  });
  group([128,0,56],null,()=>{
    panel(M.iron,0,1178,13,497,927,96,32,5.23);
    rim('rubber',0,1178,57,499,933,28,18,19,3.21);
    panel(M.slate,0,1178,87,529,945,49,34,7.83,null,{grid:146});
    for(const y of [903,1446])hinge(k,254,y,108);
    for(let i=0;i<5;i++)panel(M.iron,0,856+i*38,114,353,17,28,6,3.12,[-.22,0,0],{seg:2});
    panel(M.yellow,0,1333,116,319,194,11,17,2.58,null,{art:114});
    disc(M.black,-159,1128,111,35,19);
    bar(M.iron,[-159,1066,151],[-159,1138,134],21,24,6,1.7);
    for(const x of [-138,117]){
      disc(M.zinc,x,1634,18,32,56,UP,12);
      disc(M.iron,x,1673,18,33,13,UP,8);
      sweep(M.slate,[[x,1681,18],[x,2347,18],[x,2462,17],[x+29,2532+x*.44,17],[x+136,2569+x*.44,17],[2060,2569+x*.44,17]],19,12);
      for(const y of [1864,2201])panel(M.zinc,x,y,22,72,41,37,11,4);
    }
  });
  panel(M.chalk,581,1356,34,193,151,16,28,3.3,null,{art:115});
  group([573,652,126],null,()=>extinguisher(k));
  panel(M.plum,575,643,138,351,213,22,13,3.51,UP);
  panel(M.mint,1477,1452,47,1091,1219,54,35,4.95);
  rim(M.zinc,1477,1452,69,1091,1219,33,32,32,4.85);
  panel(M.glazed,1477,1452,79,1034,1163,17,27,4);
  for(const x of [1216,1477,1738])panel(M.mint,x,1452,104,35,1172,41,7,2.1);
  for(let i=-3;i<=3;i++)pipe(M.iron,[956,1451+i*143,132],[2003,1451+i*143,132],9,10);
  return k.finish('매표소 직원 출입구 · 배전함과 소화기');
}
export function rafters(reduced=false){
  const k=ironwork(reduced),{panel,nut,pipe,bar,group,disc,sweep}=k;
  // Three-bolt web plates and pairs of saddles secure the electrical
  // supply, with clearance below the fascia and above the glazed lamps.
  for(const z of [-2311,-426,1193,3117,4381]){
    panel(M.iron,0,40,z,144,111,264,18,4);
    panel(M.iron,0,-19,z,298,268,39,23,4.8,UP);
    for(const x of [-106,106])for(const j of [-1,1])nut(x,-39,z+82*j,15,DOWN,M.zinc);
    for(const d of [-1,1])nut(69*d,51,z,19,d>0?RIGHT:LEFT);
  }
  panel(M.iron,0,-84,1761,364,358,42,19,4,UP);
  for(const d of [-1,1]){
    panel(M.slate,d*131,-31,1761,36,117,347,8,3.14);
    for(const z of [1621,1904])nut(d*131,-103,z,12,DOWN);
  }
  for(let j=0;j<3;j++)disc(M.zinc,-168,-48,1664+j*97,39,336,RIGHT,14,3.83);
  group([0,0,0],RIGHT,()=>{
    k.gusset(M.slate,-5234,0,0,240,354,39,[PI,0,0]);
    for(const x of [-5098,-5181])nut(x,-57,20,15);
  });
  return k.finish('차양 철골 · 전선관 고정대');
}
