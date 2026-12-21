import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,half,sin,cos,tau} from './foundry.mjs';
const dirty=shade(M.iron,.534),dull=shade(M.zinc,.53),edge=[.251,.23,.193,40];
export function truck(reduced=false){
  const k=ironwork(reduced);
  const {turn,disc,panel,group,nut,pipe,sweep,cord,rim,ring}=k;
  panel(dirty,0,638,0,1304,246,2214,39,12,null,{seg:2});
  panel(M.black,0,795,0,1718,164,812,58,9,null,{seg:2});
  for(const sign of [-1,1]){
    const z=753*sign;
    turn(dirty,0,336,z,[[-990,69],[-733,92],[-522,92],[-438,79],[431,79],[525,92],[733,92],[990,69]],12,RIGHT);
    for(const side of [-1,1]){
      group([0,336,z],side===1?RIGHT:LEFT,()=>{
        // Contact is on the taper. Only the flange drops below rail level.
        turn(dirty,0,0,0,[[650,303],[663,351,.64],[675,354,.67],[686,352,.85],[693,341],
          [703,337],[743,335],[783,333],[793,327,.36],[796,284,.68],[787,276],
          [756,263],[741,239],[735,197],[748,157],[763,131],[798,119],[831,105]],32);
        turn(edge,0,0,0,[[695,340,.68],[704,338,.19],[779,334.7,.115],[785,333,.82]],32,null,false);
        turn(M.scale,0,0,797,[[0,111],[13,118,.57],[23,116],[26,105,.72],[37,91]],20);
        disc(M.iron,0,0,845,79,116,null,16);
        // Brake disc behind the wheel, split clamp on its exposed quadrant.
        turn(M.iron,0,0,0,[[547,221],[563,222,.43],[568,201],[591,193],[594,222],[618,222,.7],[628,198]],22);
        panel(M.scale,side*sign*203,37,589,105,166,139,25,7,[0,0,-side*sign*.24],{seg:2});
        panel(dirty,0,74,987,276,309,201,44,11,null,{seg:3,grid:127});
        panel(M.black,0,36,1094,263,222,48,63,5,null,{seg:3});
        turn(dull,0,28,1114,[[0,107],[12,111,.57],[29,108],[38,91,.92],[42,73],[48,69],[49,46]],18);
        disc('rubber',0,28,1161,46,4,null,14);
        disc(M.scale,0,28,1164,38,11,null,16,2);
        for(const x of [-98,98])for(const h of [-74,125])nut(x,h,1114,14,null,M.iron);
        for(let j=0;j<5;j++)nut(77*cos(tau*j/5),28+77*sin(tau*j/5),1155,9,null,dull,false);
        // Actuator with the brake shoe on the rear side of each wheel.
        group([side*sign*253,10,974],[0,0,side*sign*.197],()=>{
          panel(dirty,0,0,0,103,240,135,21,5,null,{seg:2});
          turn(M.iron,0,0,62,[[0,61],[37,61,.21],[43,59,.72],[48,34]],12);
          nut(0,0,110,14,null,dull);
          pipe(M.scale,[0,-73,-51],[11,-104,-186],18,9);
        });
        cord('rubber',[[-39,206,1042],[104,191,1101],[156,93,1133],[127,-18,1156],[70,-32,1145]],10,7,4);
      });
    }
  }
  for(const side of [1,-1]){
    const x=side*1003,rot=side===1?RIGHT:LEFT;
    panel(dirty,x-side*45,604,0,2282,146,142,28,8,rot,{seg:2,grid:181});
    for(const h of [526,678])panel(M.iron,x-side*42,h,0,2299,27,149,12,4,rot,{seg:2});
    for(const sign of [-1,1]){
      const z=sign*369;
      panel(dirty,x+side*54,714,z,201,68,93,17,6,rot,{seg:2});
      turn('rubber',x,386,z,[[0,86],[81,86],[154,69]],12,UP);
      panel(dirty,x,482,z,250,62,281,24,10,rot,{seg:3});
      // Helical spring, with the inactive ends tucked into dished seats.
      pipe(M.iron,[x+side*127,407,z],[x+side*127,790,z],43,12);
      for(const h of [429,748])turn(dull,x+side*121,h,z,[[-3,103],[19,111,.88],[29,104],[37,87,.77]],16,UP);
      const helix=[];
      for(let j=0;j<=68;j++){
        const t=j/68,a=tau*4.5*t;
        helix.push([x+side*(121+81*cos(a)),455+t*301,z+81*sin(a)]);
      }
      sweep(dirty,helix,21,7);
      panel(dirty,x+side*112,797,z,241,63,192,23,9,rot,{seg:2});
      // Connecting rods stop at the actual bearing ends.
      for(const h of [0,1]){
        const p=h?[x+side*211,393,sign*743]:[x+side*184,641,sign*907];
        turn(M.scale,...p,[[-119,41],[0,42,.84],[22,36,.59]],12,rot);
        nut(p[0]+side*20,p[1],p[2],17,rot,dull);
      }
      pipe(dirty,[x+side*184,641,sign*907],[x+side*211,393,sign*743],26,9,{lip:3});
      panel(M.iron,x+side*95,605,sign*1021,115,158,36,18,4,rot,{seg:2});
      for(const h of [552,658])nut(x+side*114,h,sign*1021,12,rot,M.scale);
    }
    pipe(M.iron,[x+side*131,374,-613],[x+side*142,494,573],23,10);
    pipe(dirty,[x+side*130,375,-513],[x+side*136,436,6],47,12,{lip:5});
    pipe('steel',[x+side*137,435,1],[x+side*143,491,532],19,12,{lip:3});
    panel(M.black,x+side*68,601,0,259,131,189,29,9,rot,{seg:2});
    rim(M.iron,x+side*161,601,0,243,119,23,14,9,3,rot,2);
    cord('rubber',[[x,776,721],[x+side*130,696,648],[x+side*268,522,514],
      [x+side*272,496,305],[x+side*192,582,187],[x+side*154,603,95]],12,8,5);
    pipe(M.scale,[x+side*164,598,103],[x+side*198,578,188],22,10,{lip:3});
    pipe(M.iron,[x+side*181,587,159],[x+side*194,579,187],25,10,{lip:3});
  }
  return k.finish('4107호 · 차륜 플랜지와 축상 현가장치');
}
export function skirt(reduced=false){
  const k=ironwork(reduced);
  const {panel,nut,rim,pipe}=k;
  // External inspection lids for the contactors under the body. Width is
  // set by the bay. Drainage slots have folded returns, not coplanar lines.
  panel(M.black,0,0,1,1450,401,24,27,5,null,{seg:2});
  panel(M.iron,0,0,15,1428,381,18,22,5,null,{seg:2,grid:166});
  rim(dull,0,0,22,1418,370,21,5,7,1.4,null,2);
  panel('tyre',0,34,24,1131,172,7,14,2,null,{seg:2});
  for(let i=0;i<4;i++)panel(i===0?dirty:dull,0,-25+i*40,42,1144,12,52,5,3,[-.484,0,0],{seg:1});
  for(const x of [-640,640]){
    panel(M.scale,x,13,34,54,306,26,9,4,null,{seg:1});
    pipe(M.iron,[x,-47,52],[x,91,52],18,10);
    for(const y of [-119,149])nut(x,y,47,11);
    panel(dirty,x,13,65,36,117,22,11,3,null,{seg:2});
  }
  return k.finish('4107호 · 하부 기기함');
}
