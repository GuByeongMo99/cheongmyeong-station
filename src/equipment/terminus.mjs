import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {ink,mountPrint} from './signage.mjs';

const rail=[.15,.095,.055,25],oxide=[.331,.044,.012,37];
const cheek=[.23,.233,.211,21],tin=[.63,.592,.478,37];

// The centre planes of the two rail heads are 1,435 mm apart. The
// diagonal stays load their own rail, behind the face of the headstock.
export function buffers(reduced=false){
  const k=ironwork(reduced),{panel,group,turn,nut,pipe,sweep,bar,ring,gusset,disc}=k;
  panel(M.iron,0,21,-136,2586,248,122,12,3.9,null,{grid:82});
  for(const j of [-1,1]){
    panel(cheek,0,21+j*122,-128,2615,229,26,18,3.9,UP,{grid:91});
    panel(oxide,0,21+j*108,-12,2542,38,24,4,2.91,null,{grid:78});
  }
  // Striker strip, bolt dimples and a riveted serial tag.
  panel(oxide,0,21,-52,2515,178,56,8,3.58,null,{grid:46});
  panel(M.yellow,0,24,-17,1022,128,18,6,1.62,null,{art:101,grid:36});
  for(const x of [-1222,-491,491,1222])for(const j of [-1,1])
    nut(x,23+41*j,x*x>250000?-24:-8,11);
  for(const side of [-1,1]){
    group([side*717.5,0,0],null,()=>{
      for(const z of [-137,-947]){
        panel(rail,0,-755,z,225,447,79,13,3.92,UP,{grid:69});
        for(const x of [-1,1]){
          panel(M.scale,83*x,-798,z,51,118,418,6,1.88);
          for(const i of [-1,1]){
            nut(105*x,-811,z+i*149,24,x===1?RIGHT:LEFT,cheek);
            nut(85*x,-717,z+i*124,16,UP,cheek);
          }
        }
      }
      // Rolled web and two flanges. Corner gussets meet the beam's back.
      panel(M.iron,0,-407,-138,39,625,181,4,1.69);
      for(const z of [-219,-56])panel(rail,0,-407,z,171,625,24,6,2.96,null,{grid:69});
      bar(rail,[0,-715,-966],[0,-9,-206],121,138,16,4.17);
      bar(cheek,[0,-715,-886],[0,-124,-237],144,31,6,2.48);
      for(const i of [-1,1])group([i*96,-105,-61],i>0?RIGHT:LEFT,()=>{
        panel(cheek,0,-142,1,156,289,22,18,3);
        for(const j of [-1,1])for(const y of [-70,-228])nut(42*j,y,11,17);
      });
      panel(M.iron,0,-2,4,293,279,62,24,4.01,null,{grid:52});
      for(const x of [-1,1])for(const y of [-1,1])nut(114*x,106*y,35,17,null,M.zinc);
      turn(M.scale,0,0,31,[[0,118],[16,118],[22,111],[35,101],[51,97],[113,96],[116,102],[137,103],[143,95]],28);
      // Telescoping sleeve with a concertina dust boot.
      turn('nickel',0,0,148,[[0,71],[214,71],[236,88]],24);
      const boot=[[0,78],[3,91]];
      for(let i=0;i<5;i++)boot.push([7+26*i,92],[11+26*i,90],[18+26*i,77],[23+26*i,75],[28+26*i,87]);
      boot.push([143,85],[148,78]);
      turn('rubber',0,0,171,boot,22);
      ring(M.zinc,0,0,311,85,6,null,24);
      turn(oxide,0,0,354,[[0,82],[8,93],[14,95],[34,98],[48,107],[62,135],[76,187],
        [81,204],[87,212,.62],[149,212],[155,208,.702],[158,196],[157,172]],40);
      for(let j=0;j<8;j++){
        const a=j*tau/8;
        nut(189*cos(a),189*sin(a),511,11,null,rail,false);
      }
      turn('rubber',0,0,502,[[0,174],[24,175],[32,173,.53],[39,167],[42,155],[43,146],[39,141],[43,136],[47,120],[51,94],[53,56]],40);
      // Bleed valve and its small armoured line.
      turn(M.iron,0,87,111,[[0,21],[22,21],[29,15],[42,15]],6,UP);
      sweep('rubber',[[0,129,111],[0,163,111],[-side*21,192,89],[-side*81,201,31],
        [-side*136,191,-39],[-side*186,166,-118],[-side*221,159,-221],[-side*266,121,-287],[-side*283,19,-283]],9,9);
    });
  }
  return k.finish('차막이  /  고무 완충판과 이중 피스톤');
}

export function endRail(reduced=false){
  const k=ironwork(reduced),{group,panel,disc,nut,pipe,sweep,shoe}=k;
  // Platform-side return at the end of the blind track.
  for(const j of [-1,1]){
    const x=j*1033;
    shoe(x,0,0,135,133,22,12);
    k.turn(cheek,x,24,0,[[0,57],[17,54],[26,47],[51,46],[59,41],[118,41],[124,38],[1261,37],[1281,34]],22,UP);
    for(const y of [460,884]){
      disc(M.iron,x,y-42,0,44,84,UP,18);
      nut(x,y,42,9);
      disc(rail,x-47,y,0,36,94,RIGHT,16);
    }
    disc(M.yellow,x,1114,0,39,114,UP,18);
  }
  sweep(M.iron,[[-1033,1276,0],[-1030,1301,0],[-1017,1324,0],[-995,1341,0],[-959,1348,0],
    [964,1348,0],[999,1341,0],[1022,1324,0],[1031,1300,0],[1033,1271,0]],37,16);
  for(const y of [460,884])pipe(cheek,[-993,y,0],[993,y,0],29,14);
  return k.finish('종단부  /  단부 방호 난간');
}

export function barrier(reduced=false){
  const k=ironwork(reduced),{group,panel,turn,nut,disc,screw,pipe,bar,ring}=k;
  // Each leg pivots on a common axle. The nested legs are set one tube
  // apart across the axle, and the stays fold on a pin midway between.
  for(const j of [-1,1])group([j*570,963,0],null,()=>{
    for(const q of [-1,1]){
      group([q*33,0,0],[-q*.301,0,0],()=>{
        panel(q>0?M.ash:cheek,0,-471,0,58,1007,46,12,4.56,null,{grid:78});
        panel(M.scale,0,-912,0,62,39,49,11,2.9);
        panel('rubber',0,-950,0,72,76,63,16,3.68);
        panel('rubber',0,-981,0,83,80,33,13,3.17,[-half+q*.301,0,0]);
        nut(0,-923,31,8);
        for(const d of [-1,1])panel(M.scale,0,-973,35*d,54,9,11,3,1.1);
      });
      const x=q*33;
      bar(cheek,[x,-692,q*214],[x*.25,-647,0],19,31,5,1.4);
      nut(x+q*33,-692,q*214,13,q>0?RIGHT:LEFT);
    }
    disc(M.iron,-81,0,0,35,162,RIGHT,18);
    disc(rail,-39,-647,0,19,78,RIGHT,12);
    for(const q of [-1,1])nut(81*q,0,0,18,q>0?RIGHT:LEFT);
  });
  for(const q of [-1,1])group([0,0,0],q===1?null:BACK,()=>{
    group([0,963,0],[-.301,0,0],()=>{
      // A folded reflector wraps its real backing. Retain the old wording.
      panel(M.iron,0,-192,28,1468,231,36,11,3.1,null,{grid:52});
      panel(M.yellow,0,-192,49,1459,224,13,7,1.72,null,{art:101,grid:46});
      panel(tin,0,-501,41,1337,208,45,12,3.32,null,{grid:43});
      panel(oxide,0,-501,68,774,193,19,16,2.21,null,{art:ink('danger',true),grid:38});
      for(const j of [-1,1]){
        for(const h of [-583,-419,-275,-107])nut(j*570+33,h,h< -310?63:55,11);
        for(const h of [-575,-427])screw(j*361,h,78,6);
        panel(M.iron,j*713,-192,40,41,219,46,9,3.67);
      }
    });
  });
  return mountPrint(k.finish('접이식 차단대  /  경첩과 반사판'));
}
