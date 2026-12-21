// 4107. Drawing origin is the forward bulkhead, rail contact at Y=0.
// All the parts in this module move with the existing canted car frame.
import * as T from 'three';
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {half,sin,cos,tau,RIGHT,UP,DOWN,BACK} from './foundry.mjs';
const forged=shade(M.iron,.59),grey=shade(M.zinc,.65);
const blood=[.413,.025,.011,46],flint=[.326,.297,.247,45];

// Broken pieces retain their thickness and the polished line at the edge.
// A vertex on the cut edge belongs to two facets with different normals.
export function cutSheet(k,m,outline,z,d,edgeMat=m){
  const pts=outline.map(p=>new T.Vector2(...p));
  if(T.ShapeUtils.isClockWise(pts))pts.reverse();
  const faces=T.ShapeUtils.triangulateShape(pts,[]);
  for(const s of [-1,1]){
    const p=pts.map(({x,y})=>k.vertex(m,x,y,z+s*d*.5,0,0,s,.167));
    for(const [a,b,c]of faces)k.ids.push(p[a],p[s<0?c:b],p[s<0?b:c]);
  }
  for(const [i,a]of pts.entries()){
    const b=pts[(i+1)%pts.length];
    const n=b.clone().sub(a).normalize();
    const v=(p,s)=>k.vertex(edgeMat,p.x,p.y,z+s*d*.5,n.y,-n.x,0,.923);
    k.quad(v(a,-1),v(b,-1),v(b,1),v(a,1));
  }
}
function lamps(k,side){
  const {turn,panel,screw,disc,nut,group,rim,cord,ring}=k;
  const x=974*side,y=1423,m=765*side;
  const plate=893*side;
  // Real stepped hole in the sheet. The pressed plate is behind both
  // lenses, with the socket passing through it on the failed side.
  rim('rubber',plate,y,-19,548,320,119,32,40,2.7,null,6);
  rim(forged,plate,y,2,538,311,116,16,28,3,null,6);
  rim(grey,plate,y,12,507,278,103,7,6,1.68,null,6);
  panel(M.black,plate,y,-76,502,275,23,103,3.5,null,{seg:6,grid:33});
  for(const sign of [-1,1]){
    turn(M.scale,m,y+sign*97,-66,[[0,17],[39,13,.87],[43,11,.71]],14);
    screw(m,y+sign*97,-24,9,null,grey,false);
  }
  // Marker glass. The reflector sits in a rubber cup below the metal ring.
  turn(M.iron,m,y,0,[[-73,63],[-54,71,.62],[13,71],[23,68,.77],[26,61,.82],[26,56],[16,54]],32,null,false);
  turn('rubber',m,y,0,[[11,55],[26,57,.39],[29,55,.61],[28,52],[16,51]],32,null,false);
  turn(blood,m,y,0,[[13,52],[28,53,.62],[35,48],[39,37],[42,24],[43.3,10],[43.5,4]],40);
  for(const t of [0,2.094,4.188])nut(m+cos(t)*63,y+sin(t)*63,25,4.57,null,grey,false);
  // Trim ring, four adjusters and a separate annular dust seal.
  turn(M.scale,x,y,0,[[-87,114],[-53,128],[-21,128,.72],[-12,123],[21,123],[24,115],[14,108],[-73,99]],36,null,false);
  turn(grey,x,y,0,[[-19,117],[-5,122,.62],[23,122,.27],[34,118,.89],[36,107,.63],[34,101],[26,100],[9,104]],40,null,false);
  turn('rubber',x,y,0,[[2,102],[31,103,.31],[38,100,.28],[38,96,.64],[31,94],[4,94]],40,null,false);
  for(const t of [.261,1.831,3.403,4.973]){
    screw(x+cos(t)*111,y+sin(t)*111,35,6.2,null,M.iron,false);
  }
  if(side<0){
    turn(flint,x,y,0,[[13,95],[36,96,.49],[43,92],[50,77],[54,57],[57,34],[58.4,12],[58.5,4]],48);
    ring('nickel',x,y,42.5,91,1.45,null,40,5);
  }else{
    // Tarnished, concave reflector and crushed bayonet lamp socket.
    turn(shade(M.zinc,.61),x,y,0,[[12,98,.81],[-4,94],[-23,85],[-44,63],[-54,42],[-58,26]],40,null,false);
    group([x,y,-58],[.061,-.284,.136],()=>{
      turn(M.scale,0,0,0,[[-14,39],[4,38,.44],[9,27],[43,26],[47,23,.94],[47,18],[0,18]],22,null,false);
      turn('nickel',0,0,0,[[6,26],[34,26,.24],[37,28,.76],[40,25,.61],[41,19],[22,19]],24,null,false);
      disc('night',0,0,4,19,14);
      for(const sign of [-1,1])disc('brass',sign*9,0,17,4,16,null,10);
    });
    const shard=[[[-91,40],[-69,65],[-38,88],[-12,96],[29,94],[33,89],[8,72],[0,75],[-9,39],[-27,63],[-42,54],[-53,48],[-72,49]],
      [[-85,-46],[-54,-51],[-56,-35],[-43,-73],[-21,-65],[-14,-97],[-44,-89],[-71,-66]],
      [[76,57],[95,18],[94,-17],[82,-48],[79,-25],[55,-18],[75,-6],[73,14],[64,31],[77,26]]];
    for(const p of shard)cutSheet(k,[.144,.182,.154,28],p.map(([u,v])=>[x+u,y+v]),33,5.8,'ivory');
    const harness=[[x+17,y-12,-42],[x+58,y-29,43],[x+64,y-98,82],[x+29,y-223,61],[x-45,y-291,69]];
    cord('rubber',harness,7,9,6);
    cord(shade(M.yellow,.59),[[x+23,y-17,-44],[x+67,y-31,44],[x+73,y-104,78],[x+52,y-191,67],[x+11,y-243,79]],3.91,7,5);
    for(let i=0;i<3;i++)cord('copper',[[x-43,y-288+i*2,69],[x-54-i*2,y-295-i,70],[x-63,y-291-i*7,71+i*3]],1.3,5,2);
    k.pipe('rubbed',[x+34,y-214,61],[x+22,y-233,61],8.3,10,{lip:1.2});
  }
  for(const h of [1291,1426,1562])nut(541*side,h,0,11,null,grey);
  // Folded steel deflector, individual plug welds, corrosion below the rim.
  group([860*side,1125,49],[.25,0,0],()=>{
    panel(forged,0,0,0,666,64,155,9,3,null,{grid:92,seg:2});
    rim(M.iron,0,0,76,664,63,9,7.3,6,2.1,null,2);
    for(let i=-2;i<=2;i++){
      panel(M.black,i*133,0,80,19,52,7,3,1.67,null,{seg:1});
      nut(i*133,0,84,6,null,M.scale,false);
    }
  });
}
export function headlights(reduced=false){
  const k=ironwork(reduced);
  for(const s of [-1,1])lamps(k,s);
  return k.finish('4107호 · 프리즘 전조등과 파손된 소켓');
}

// The drawbar pivots below a pair of rubber draft pads. The two halves of
// the mating face are deliberately different: tapered horn and deep throat.
function drawbar(k){
  const {turn,panel,loft,rim,disc,group,nut,pipe,ring}=k;
  panel(forged,0,711,19,943,279,211,36,11,null,{seg:3,grid:97});
  for(const sign of [-1,1]){
    for(const y of [619,801])nut(409*sign,y,123,24,null,M.scale);
    panel(grey,357*sign,709,126,26,263,27,8,6);
    panel(M.black,226*sign,676,163,49,232,147,16,4);
  }
  panel('rubber',0,868,113,299,115,107,24,9);
  for(const h of [839,889])panel('tyre',0,h,174,294,17,66,7,4);
  panel(M.iron,0,506,144,559,49,336,24,7,[.081,0,0]);
  for(const sign of [-1,1]){
    panel(M.scale,sign*231,545,166,46,37,241,14,7);
    nut(sign*243,508,312,16);
  }
  turn(M.iron,0,546,185,[[0,131],[17,139,.72],[54,134],[58,120],[191,112],[244,117],[274,107,.91]],18,UP);
  disc('steel',0,817,185,72,16,UP,18,3);
  nut(0,830,185,34,UP,M.scale);
  group([0,689,183],[.021,-.048,0],()=>{
    loft(forged,0,0,[[46,279,166,31,.25],[124,238,152,26,.64],[156,245,157,28,.43],
      [216,413,236,46,.26],[235,438,256,46,.79],[254,437,257,46,.38]],{seg:4,grid:63});
    rim(M.scale,0,0,216,472,296,59,47,22,3.5,null,4);
    rim(grey,0,0,259,462,289,55,11,9,2.25,null,4);
    // Step back into the casting behind the nose. The ledge receives
    // the opposite coupler and is scuffed on the upper lip only.
    loft(M.iron,0,0,[[248,413,243,39,.19],[284,409,242,38,.33],
      [303,398,235,36,.75],[306,393,231,34,.67],[307,202,208,32,.46,81],
      [301,194,201,28,.83,81],[265,163,137,21,.22,73],[256,147,130,21,0,71]],{cap:false,seg:4});
    panel('night',75,0,256,154,138,6,22,2,null,{seg:3});
    for(const sign of [-1,1]){
      panel(M.black,85,sign*49,265,159,8,23,3,1);
      disc('ebony',-27,sign*76,306,12,2,null,12);
      nut(-27,sign*76,308,8,null,M.zinc,false);
      // Two compressed air seats on the underside.
      turn(M.iron,sign*70,-156,156,[[14,69],[65,65],[111,58,.62],[146,56],[154,47,.82],[155,39],[129,37]],22,null,false);
      disc('night',sign*70,-156,262,45,22,null,20);
      ring('rubber',sign*70,-156,308,39,6,null,20);
      panel(forged,sign*70,-121,208,86,107,97,13,4);
    }
    loft(shade(M.iron,.89),-114,0,[[294,146,194,27,.34],[333,139,177,29,.21],[371,119,147,23,.55,8],
      [423,65,93,14,.83,25],[430,56,81,14,.91,26]],{seg:4});
    rim(M.scale,-88,0,428,57,82,14,6,10,2.8,null,3);
    disc(M.black,-88,0,430,15,4,null,16);
    for(const side of [-1,1])for(const y of [-117,117])nut(side*194,y,269,12,null,M.iron,false);
    // Uncoupling latch, cross pin and wire keeper.
    turn(M.scale,24,20,228,[[22,28],[59,37],[76,29,.67],[113,24.7],[128,20,.78]],14,UP);
    panel(M.iron,101,163,228,217,21,56,11,3);
    nut(23,174,228,16,UP);
    pipe(M.iron,[206,168,227],[301,134,213],9,10);
    ring(grey,317,128,210,18,5,null,15);
  });
}
function hoses(k,dir){
  const {disc,turn,nut,pipe,group,panel,cord}=k;
  const g=dir*285;
  group([g,787,116],[.052,0,.13*dir],()=>{
    turn(M.scale,0,0,0,[[1,63],[44,65],[49,57,.65],[54,49],[85,49],[89,45,.63],[89,34]],16);
    turn(forged,0,0,88,[[0,33],[19,32,.71],[28,19],[37,18]],10);
    panel(dir>0?M.plum:shade(M.yellow,.43),dir*31,0,126,127,26,23,12,4,[0,0,.48*dir]);
    nut(0,0,135,12,null,M.iron);
    turn(M.iron,0,-20,59,[[0,38],[31,34],[48,33],[54,43,.83],[81,43],[88,37,.81],[106,37],[111,29,.44]],12,[2.228,0,0]);
  });
  const start=[dir*291,713,246],end=[dir*802,553,-33];
  cord('tyre',[start,[dir*317,565,301],[dir*420,dir>0?274:359,319],
    [dir*578,dir>0?207:282,264],[dir*704,dir>0?322:417,131],end],28,12,6);
  pipe(grey,[dir*287,716,244],[dir*300,650,278],38,12,{lip:3});
  for(const s of [0,1])pipe(M.black,[dir*(296+3*s),676-14*s,265+6*s],[dir*(297+3*s),670-14*s,268+6*s],40,12);
  pipe(M.scale,[dir*752,447,55],[dir*831,634,-95],39,12,{lip:6});
  pipe(M.iron,[dir*768,476,32],[dir*750,437,62],48,8,{lip:5});
  disc(M.iron,dir*832,632,-97,52,21,UP,12);
}
function valance(k,dir){
  const {turn,panel,nut,pipe,group,bar,loft}=k;
  const tilt=dir<0?.131:-.028;
  group([861*dir,875,16],[.085,0,tilt,'ZXY'],()=>{
    panel(forged,0,0,0,1042,151,279,25,9,null,{seg:3,grid:115});
    panel(M.black,0,-13,139,1003,114,23,19,6,null,{seg:3});
    loft(M.iron,0,-12,[[149,985,105,14],[162,974,91,10,.86],[166,967,84,9,.62]],{grid:133,seg:2});
    for(let j=-1;j<=1;j++)nut(j*372,-11,166,17,null,M.scale);
    panel(M.zinc,0,69,39,991,14,211,6,4,null,{seg:1});
  });
  const outline=dir>0?[[467,826],[1330,821],[1290,578],[1120,352],[803,368],[498,639]]:
    [[-1281,768],[-548,901],[-630,658],[-792,467],[-1036,396],[-1174,279]];
  cutSheet(k,forged,outline,-82,97,M.iron);
  for(let j=0;j<4;j++){
    const x=dir*(808+j*115);
    const h=480+(dir<0?-4:22)+(j===0?32:0);
    bar(grey,[x,h,-31],[x-dir*61,780,-31],29,44,9,4);
    nut(x, h+47,-8,10,null,M.scale);
  }
  const low=dir<0?367:422;
  for(const a of [1097,1287]){
    const x=a*dir;
    pipe(M.scale,[x,750,-101],[x+9*dir,low,161],24,11,{lip:3});
    turn(forged,x,low+11,148,[[-16,45],[0,45],[14,37,.65],[19,33]],14);
    nut(x,low+11,167,17);
  }
  // Open serrated foothold, bent out of square with the end beam.
  group([1194*dir,low-23,165],[.212,0,tilt*1.3],()=>{
    k.rim(M.iron,0,-18,0,269,181,23,35,16,3.4,UP,3);
    for(let i=-4;i<=4;i++)panel(i===-3?M.scale:grey,i*25,6,0,11,22,159,4,3,[0,0,.22],{seg:1});
    panel(M.scale,0,0,0,243,11,11,4,2,null,{seg:2});
  });
}
export function coupler(reduced=false){
  const k=ironwork(reduced);
  drawbar(k);
  for(const d of [-1,1]){
    hoses(k,d);
    valance(k,d);
  }
  return k.finish('4107호 · 밀착 연결기와 공기 호스');
}
