// Maintenance side and passenger doorway equipment on the derailed car.
// The door jamb and passenger window openings remain in the body mesh.
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {half,UP,DOWN,RIGHT,LEFT,cos,sin,tau} from './foundry.mjs';
const dull=shade(M.zinc,.672),oiled=shade(M.iron,.47),clean=[.322,.308,.26,40];
function pintle(k,x,y,dir){
  const {nut,group,panel,turn,pipe}=k;
  for(const s of [-1,1]){
    panel(M.iron,x+dir*25*s,y,11,48,145,19,7,3,null,{seg:2});
    for(const h of [-43,43])nut(x+dir*31*s,y+h,20,6,null,dull);
  }
  turn(oiled,x,y-82,27,[[0,11],[5,14,.87],[163,13],[167,11,.67]],12,UP);
  for(const h of [-49,0,49]){
    turn(h?dull:M.scale,x,y+h,27,[[-23,15],[-20,19,.64],[18,19],[23,15,.66]],14,UP);
    panel(h?dull:M.scale,x+(h?1:-1)*dir*13,y+h,23,27,42,18,5,2,null,{seg:1});
  }
  nut(x,y+83,27,9,UP);
}
function latch(k,x,dir){
  const {nut,turn,panel,disc,rim,group,screw}=k;
  panel('tyre',x,1659,3,134,224,14,19,3);
  panel(M.iron,x,1659,13,128,215,14,17,4,null,{grid:32});
  rim(dull,x,1659,18,124,212,17,5.9,5,1.8,null,3);
  for(const side of [-1,1])for(const h of [-83,83])screw(x+side*43,1659+h,20,6,null,dull,false);
  turn(M.scale,x,1619,19,[[0,30],[7,29,.67],[11,26,.88],[11,22],[6,20]],16,null,false);
  disc('brass',x,1619,19,21,9,null,16,2);
  panel('night',x,1618,29,5,28,3,2,1);
  disc('night',x,1626,29,4,3,null,10);
  // Handle neck and bearing. The standoff leaves room for a gloved grip.
  turn(oiled,x,1703,17,[[0,39],[8,39,.78],[11,34],[17,32],[19,25]],18);
  turn(clean,x,1703,34,[[0,26],[6,25,.79],[11,19],[33,17],[46,21,.73]],16);
  group([x,1703,80],[0,.126,dir>0?.076:Math.PI-.076],()=>{
    panel(dull,-60,0,1,161,39,36,17,5,null,{seg:3,grid:39});
    turn(clean,-24,0,0,[[6,15],[29,17],[103,18,.37],[121,22,.56],[127,20,.85],[130,11]],14,LEFT);
    disc(M.iron,0,0,15,14,5,null,12);
    screw(0,0,20,7,null,dull,false);
    panel(dull,-147,3,-10,34,42,39,12,6,[0,-.35,.017]);
  });
}
function pulls(k,s,broken){
  const {panel,nut,turn,sweep,pipe,ring,disc}=k;
  for(const y of [1159,1700]){
    panel(oiled,s,y,7,53,104,18,13,2);
    panel(M.iron,s,y,17,46,99,9,11,3);
    turn(M.scale,s,y,20,[[0,21],[7,20,.62],[13,17,.67],[13,13],[0,12]],14,null,false);
    disc('tyre',s,y,21,13,2);
    for(const d of [-1,1])nut(s,y+34*d,21,6,null,dull,false);
  }
  const path=[[s,1700,18],[s,1700,54],[s,1698,67],[s,1691,79],[s,1681,85],
    [s,1669,88],[s+1,1588,87],[s+3,1310,87],[s+7,1205,89]];
  if(broken)path.push([s+10,1182,91],[s+15,1167,98],[s+24,1153,111],[s+29,1142,132]);
  else path.push([s+5,1180,85],[s+3,1167,76],[s+2,1161,68],[s,1159,56],[s,1159,20]);
  sweep(M.iron,path,14,14);
  if(broken){
    // The tube is sheared off at the bottom boss. Show steel wall and bore.
    pipe(M.scale,path.at(-1),[s+31,1137,141],14,14,{cap:false});
    k.group([s+31,1137,141],[.507,.218,0],()=>{
      turn('nickel',0,0,0,[[-1,14],[1,14,.96],[1,10],[-8,10]],14,null,false);
      disc('night',0,0,-9,10,2,null,12);
    });
  }
}
export function cabDoor(reduced=false){
  const k=ironwork(reduced);
  const {panel,group,nut,pipe,rim,turn}=k;
  for(const dir of [-1,1])group([dir*1425,0,0],dir===1?RIGHT:LEFT,()=>{
    for(const h of [1276,2055,2809])pintle(k,dir*1104,h,dir);
    group([dir*1891,0,0],null,()=>latch(k,0,dir));
    // Separate folded lip, rubber seam, kick rail. Corrosion collects
    // under the hinges, but does not fill the hole in the side window.
    k.fixture(()=>rim(oiled,dir*1542,2026,4,871,1965,42,11,16,3.4,null,3));
    k.fixture(()=>rim(dull,dir*1542,2026,4,844,1938,33,13,6,2.6,null,3));
    panel(dull,dir*1542,1193,17,752,190,8,17,2.7,null,{seg:3,grid:57});
    for(const h of [1127,1259])for(const x of [-348,0,348])nut(dir*1542+x,h,21,8,null,M.iron,false);
    for(const [s,height,width] of [[1542,1837,644],[671,1792,686]]){
      group([s*dir,height,5],[-.195,0,0],()=>{
        panel(M.iron,0,0,11,width,29,37,8,2.6,null,{seg:2});
        panel(dull,0,-9,27,width+1,14,7,5,2.5,null,{seg:2});
        for(const side of [-1,1])nut(side*(width/2-23),1,29,5,null,M.scale,false);
      });
    }
    if(dir===1){
      pulls(k,311,true);pulls(k,1028,false);
      for(const x of [504,841]){
        panel(M.scale,x,1476,11,42,383,19,7,3,null,{seg:2});
        for(const h of [1307,1645])nut(x,h,20,8,null,M.iron);
      }
      // Cable gland on the roof of the fuse box.
      panel(M.black,672,1720,5,176,56,12,14,2);
      for(const x of [599,745])nut(x,1720,12,6);
    }else{
      for(const s of [311,1028])pulls(k,-s,false);
    }
    panel(M.mint,dir*1542,1586,6,298,95,10,7,2,null,{seg:2,grid:59,art:104});
    for(const x of [-135,135])nut(dir*1542+x,1586,11,5,null,M.iron,false);
    panel(dull,dir*1459,971,1,927,81,28,12,2);
    for(let i=-2;i<=2;i++)nut(dir*1459+206*i,972,15,12,null,M.scale);
  });
  return k.finish('4107호 · 운전실 경첩과 손잡이');
}

export function carDoors(reduced=false,slipped=false){
  // Origin on the door centreline, normal facing out of the car. One
  // bottom shoe is still in the groove, the top hanger has come off.
  const k=ironwork(reduced);
  const {panel,group,nut,screw,rim,sweep,turn,pipe,disc,cord}=k;
  for(const sign of [-1,1]){
    const free=slipped&&sign>0;
    const x=sign*(slipped?(free?607:623):356),z=free?1237:slipped?1284:1371;
    const pivot=free?255:0;
    // In this basis +X runs towards the rear. +.053 rad about vehicle
    // X maps to local Z, including the release pocket and weather strip.
    group([pivot,1079,z],[0,0,free?.053:0],()=>{
      const u=x-pivot;
      k.fixture(()=>rim(M.iron,u,1340,40,496,955,87,6,8,2,null,3));
      k.fixture(()=>rim('rubber',u,1340,41,429,882,58,7,9,1.7,null,3));
      k.fixture(()=>panel(M.black,u-sign*339,970,42,26,1934,9,7,1.8,null,{seg:2}));
      panel(dull,u,42,42,647,97,8,11,2.2,null,{seg:2,grid:127});
      for(const side of [-1,1])nut(u+side*291,41,46,8,null,M.scale,false);
      panel(M.ash,u,668,36,405,83,7,9,2,null,{seg:2,art:103,grid:96});
      // Inside the train this is a stamped kick panel above the rubber,
      // and the same warning is readable through the opposite opening.
      panel(M.ash,u,703,-34,405,85,5,8,1.7,[0,Math.PI,0],{seg:2,art:103});
      panel(dull,u,58,-34,652,116,6,9,2,null,{seg:2});
      for(const inside of [-1,1]){
        group([u-sign*244,459,inside*32],inside>0?null:[0,Math.PI,0],()=>{
          panel(M.iron,0,0,4,91,232,12,21,4,null,{grid:46,seg:3});
          rim(dull,0,0,8,84,224,17,7,6,2,null,3);
          panel('tyre',0,0,11,65,174,5,17,2,null,{seg:3});
          for(const y of [-99,99])screw(0,y,10,7,null,M.iron,false);
          for(const y of [-74,74])turn(M.scale,0,y,11,[[0,19],[9,19],[17,12]],10);
          sweep(clean,[[0,-74,24],[0,-73,39],[0,-69,48],[0,-62,53],[0,-52,55],
            [0,54,55],[0,65,52],[0,72,44],[0,74,38],[0,74,24]],10,9);
        });
      }
      if(free||!slipped){
        for(const side of [-1,1]){
          panel(M.scale,u+side*241,1940,0,84,57,40,8,2,null,{seg:1});
          turn(M.iron,u+side*241,1959,21,[[0,23],[14,23,.74],[18,20]],12);
          nut(u+side*241,1959,39,8,null,dull);
        }
      }
    });
  }
  // Stainless threshold. Parallel grooves between the rails are sunk in
  // the solid profile so that they hold a shadow in a near-tangent view.
  panel(M.black,0,1068,1320,1512,12,265,4,2,null,{seg:1});
  for(let j=0;j<6;j++)panel(dull,0,1075,1203+j*45,1478,9,33,4,1.5,null,{seg:1});
  panel(M.iron,0,970,1414,1466,97,32,14,3.6,null,{seg:2,grid:136});
  for(let j=-3;j<=3;j++)nut(j*224,971,1431,11,null,M.scale);
  panel(dull,0,3095,1467,1533,63,26,13,3,null,{seg:2});
  panel(oiled,0,3064,1473,1538,16,36,7,2.2,null,{seg:2});
  for(const s of [-1,1]){
    for(const h of [1240,1689,2716,2978])nut(s*739,h,1437,7,null,dull);
    k.fixture(()=>panel(M.iron,s*739,2073,1439,35,1928,12,7,2,null,{seg:2}));
    nut(s*716,3094,1480,9,null,M.iron);
    panel(M.scale,s*704,1061,1438,71,33,26,7,3,null,{seg:2});
  }
  if(slipped){
    // The escutcheon is missing, exposing the spring-loaded red lever.
    group([-783,2221,1425],null,()=>{
      panel(M.scale,0,0,18,84,218,36,11,3,null,{grid:48,seg:2});
      panel('tyre',0,0,36,63,175,8,14,2);
      rim(dull,0,0,32,77,206,11,17,8,2.4,null,3);
      disc(M.iron,0,21,39,23,14,null,14);
      pipe(M.signal,[0,21,49],[3,17,75],11,12);
      panel(M.plum,4,-13,77,25,79,24,11,6,[.067,0,.126]);
      nut(0,21,90,7,null,dull,false);
      for(const h of [-93,94])screw(0,h,49,5.6,null,dull,false);
    });
    group([0,1083,1411],[.074,-.069,.049,'ZYX'],()=>{
      panel(dull,0,0,0,1154,44,138,13,3.5,null,{seg:3,grid:127});
      panel(M.yellow,0,23,0,1051,9,109,4,2,null,{seg:1});
      for(const x of [-541,541])nut(x,23,0,13,UP);
      for(let i=-1;i<=1;i++)panel(oiled,0,27,i*31,1044,3,9,1,.65,null,{seg:1});
      for(const x of [-494,-71,427])nut(x,0,69,8,null,M.scale);
    });
    // Single tight span of seal by the failed hanger, clear of the door.
    cord('rubber',[[266,2984,1227],[238,2903,1294],[204,2764,1376],
      [173,2564,1412],[112,2376,1357],[-9,2297,1267]],14,9,5);
    turn(M.scale,-9,2297,1267,[[0,16],[22,16],[28,11]],9,[-.43,.964,0]);
  }
  return k.finish(slipped?'4107호 · 이탈한 출입문':'4107호 · 출입문');
}
