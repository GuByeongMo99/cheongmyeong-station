// Fixed outboard on its tilt pin. Profile sections are horizontal slices
// through the drive leg and cowl. The case overhangs its lower seal so the
// dark line around the engine is an actual gap under the rain lip.
import {ironwork,finish as M} from './ironwork.mjs';
import {UP,RIGHT,LEFT,half,tau,sin,cos} from './foundry.mjs';
import {withDials,number} from './bridge-panel.mjs';
const composite=[.022,.036,.044,0],cap=[.026,.058,.064,2];
const red=[.443,.053,.019,2],foil=[.018,.034,.039,36];
export function outboard(reduced=false){
  const k=ironwork(reduced),{loft,panel,group,pipe,bar,turn,nut,disc,cord,ring,sweep}=k;
  // The shaft case narrows at the cavitation plate and ends in a skeg.
  group([0,0,0],UP,()=>{
    loft(cap,0,0,[[-467,14,69,6,.63,0,-87],[-311,27,179,12,.24,0,-54],[-204,37,202,16,.3,0,-37]],{seg:3});
    panel(M.iron,0,-19,-113,264,423,17,61,5,null,{seg:5});
    loft(cap,0,0,[[-218,94,188,41,.65,0,27],[-117,112,286,48,.48,0,29],[42,141,347,58,.21,0,26],
      [137,181,381,73,.095,0,14],[291,197,397,77,.117,0,-15],[427,263,428,91,.37,0,-27]],{seg:6,grid:91});
    panel('rubber',0,-24,414,318,479,44,101,8);
    loft(composite,0,0,[[419,296,487,104,.17,0,-29],[453,392,535,119,.29,0,-22],
      [552,471,617,127,.373],[598,471,623,116,.51]],{seg:6,grid:90});
    panel('rubber',0,0,597,466,619,26,114,6.24);
    loft(red,0,0,[[607,474,625,127,.476],[612,477,629,127,.661],[659,483,642,128,.27],[663,482,642,128,.52]],{seg:7});
    loft(composite,0,0,[[662,483,641,126,.61],[677,488,647,124,.21],[814,481,638,136,.19],
      [895,465,594,154,.22,0,-7],[941,429,543,149,.252,0,-17],[976,353,467,132,.114,0,-35],
      [988,248,345,97,.148,0,-47],[991,132,274,61,.031,0,-49]],{seg:7,grid:62});
    panel('rubber',0,-84,988,153,118,9,42,3.);
    disc(M.black,0,-86,992,32,12,null,20,4.6);
  });
  // Lower gearbox and three pitched, swept propeller blades.
  turn('gun',0,-237,0,[[-167,6],[-127,47],[-82,67],[47,72],[133,62],[174,43]],24);
  disc('nickel',0,-237,172,34,112,null,16);
  turn('brass',0,-237,196,[[0,47],[21,56],[61,51],[80,32]],20);
  for(let i=0;i<3;i++)group([0,-237,226],[0,0,i*tau/3],()=>{
    group([0,0,0],[-half,0,.582],()=>loft('brass',0,0,[[13,31,21,9,.22],[63,65,71,29,.17,0,5],[121,56,92,23,.16,0,26],[141,28,57,12,.51,0,32]],{seg:4}));
  });
  // Outward-facing badge and hydrophobic intake fins.
  group([0,741,323],[-.033,0,0],()=>{
    panel('gun',0,-31,-2,238,66,13,21,3.7);
    panel(foil,0,-31,6,224,56,6,17,1.6,null,{art:number('license')});
    panel('night',0,59,-8,262,86,22,31,4.8);
    for(let j=-2;j<=2;j++)panel('rubbed',0,58+j*16,6,236-Math.abs(j)*6,8,24,3,1.36,[-.357,0,0],{seg:2});
  });
  for(const h of [-1,1]){
    const side=h>0?RIGHT:LEFT;
    group([h*242,743,0],side,()=>{
      panel(foil,15,0,3,139,94,9,17,3,null,{art:number('unit')});
      for(let j=0;j<3;j++)panel(M.iron,-138+j*19,31,1,8,83,12,3,1.5,[0,0,-.46],{seg:2});
      panel('rubber',19,-151,-6,62,112,24,19,7.33);
      panel('nickel',19,-171,9,52,56,12,12,3);
      disc('steel',-3,-158,13,9,7,null,12);
      disc('steel',41,-158,13,9,7,null,12);
    });
    // Stainless clamp on each side wraps the gunwale and seats on the
    // inside transom. A clevis and adjusting screw share the pin axis.
    const x=139*h;
    panel(M.iron,x,419,-182,87,376,79,21,11);
    panel(M.iron,x,608,-289,83,313,47,21,8,UP);
    panel(M.zinc,x,509,-431,82,236,39,16,9);
    pipe('steel',[x,487,-412],[x,487,-549],16,16);
    disc('gun',x,487,-559,26,39,null,18,6);
    pipe('nickel',[x-54,487,-544],[x+54,487,-544],7.3,10,{lip:2});
    nut(x,629,-289,16,UP);
    bar('gun',[x,479,-186],[x,249,13],71,84,22,6);
    disc(M.iron,x,408,-151,84,61,side,24,6);
    nut(x+59*h,408,-151,29,side,'steel');
    pipe('rubber',[x,176,-154],[x,372,7],26,14);
    pipe('steel',[x,143,-208],[x,283,-63],18,14);
    disc('rubber',x,176,-154,44,22,side,16);
  }
  turn('nickel',0,406,-159,[[-218,19],[-210,23],[209,23],[218,18]],16,RIGHT);
  // Remote throttle and fuel line draped over the rail to a deck gland.
  for(let j=0;j<2;j++){
    const x=-316+j*44;
    disc(M.iron,x,543,-384,26,42,UP,12,2);
    cord(j?'rubber':'tyre',[[-127,486,-128],[-221,461,-178],[x,457,-217],[x-51,632,-247],
      [x-13,668+21*j,-351],[x,636,-384],[x,577,-384]],j?11:15,10,5);
  }
  return withDials(k.finish('해솔호 · 선외기와 트림축'));
}
