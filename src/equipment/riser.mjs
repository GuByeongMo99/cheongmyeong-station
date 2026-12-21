import {ironwork,finish as M,shade} from './ironwork.mjs';
import {PI,half,cos,sin,tau,UP,RIGHT,LEFT,DOWN} from './foundry.mjs';
import {grey,primer,off} from './cubicle.mjs';

const enamel=[.189,.241,.202,37];
export function hydrant(reduced=false){
  const k=ironwork(reduced),{turn,disc,group,cord,ring,nut,pipe,panel}=k;
  // Cast valve body necks down into the original 106 mm supply pipe.
  turn(enamel,0,0,0,[[-130,61],[-85,72],[-66,78],[-38,91],[-6,94],[33,92],[72,77],[91,67],[130,61]],28,RIGHT);
  for(const q of [-1,1])group([0,0,0],q>0?RIGHT:LEFT,()=>{
    turn(enamel,0,0,0,[[101,68],[107,82],[107,103],[111,112,.83],[127,112],[131,108,.83]],28);
    turn(M.iron,0,0,0,[[141,105],[143,112],[165,112],[169,105,.83],[170,72,.34],[179,61],[222,58],[229,52,.71]],28);
    disc('rubber',0,0,130,106,12,null,22);
    for(let i=0;i<6;i++){
      const a=tau*(i+.24)/6,x=q*91*cos(a),y=91*sin(a);
      pipe(M.scale,[x,y,94],[x,y,193],8,7);
      nut(x,y,168,14);
      disc('gun',x,y,96,15,13,null,6);
    }
  });
  turn(enamel,0,0,0,[[44,69],[81,63],[93,64],[101,72],[103,83],[107,86,.56],[122,86],[125,82]],22);
  disc('rubber',0,0,123,81,6,null,24);
  turn(primer,0,0,0,[[128,83],[132,86,.89],[139,85],[144,78],[147,49],[156,43],[161,43],[166,39,.26]],24);
  for(const t of [-1,1]){
    nut(t*64,0,145,10);nut(0,t*64,145,10);
  }
  turn('brass',0,0,0,[[155,41],[166,45,.53],[181,45],[185,40,.72]],6);
  turn('steel',0,0,0,[[181,24],[193,21],[264,20],[275,24]],18);
  // The exposed screw is one continuous helix, including its lead-in.
  const helix=[];
  for(let i=0;i<=72;i++){
    const a=i*tau/12;
    helix.push([cos(a)*21,sin(a)*21,188+.84*i]);
  }
  k.sweep('brass',helix,2.61,5);
  group([0,0,282],[-.048,0,.32],()=>{
    const red=M.vermilion;
    ring(red,0,0,0,132,14.5,null,44,10);
    turn(red,0,0,0,[[-33,26],[-27,35],[-18,37],[8,35],[13,30,.74]],20);
    nut(0,0,12,18,null,'nickel');
    for(let j=0;j<5;j++)group([0,0,0],[0,0,j*tau/5],()=>{
      cord(red,[[0,23,-13],[-12,60,-14],[-15,88,-8],[-8,111,-4],[0,135,0]],t=>9.6+5.1*(2*t-1)**4,11,4);
      disc(red,-2,119,-2,14,11,UP,10);
    });
  });
  // Enamel service tag on a bent link that clears the moving spokes.
  ring(M.zinc,63,-65,128,18,3.3,[0,1.317,.337],18,6);
  cord('copper',[[61,-79,120],[65,-113,122],[99,-131,121],[116,-113,119],[107,-86,132],[83,-79,135],[66,-86,119]],2.49,6,3);
  group([95,-157,126],[.027,.087,.159],()=>{
    panel(M.scale,0,0,0,139,57,6,9,1.5);
    panel(M.plum,0,0,3,128,44,3,4,.77,null,{art:112,grid:14});
    for(const q of [-1,1])disc('brass',q*47,24,3,3.1,3,null,8);
  });
  return k.finish('소화전  /  주물 밸브·나사축·차단표');
}
export function bulkhead(reduced=false){
  const k=ironwork(reduced),{turn,disc,panel,rim,group,pipe,cord,nut,sweep,loft}=k;
  panel(M.iron,0,0,0,154,395,64,12,4,null,{grid:38});
  for(const s of [-1,1])nut(0,173*s,32,15);
  loft(primer,0,0,[[25,162,306,68],[38,197,346,96],[76,197,346,94],[83,209,358,98,.71],
    [98,209,358,98],[105,204,351,98,.7]],{seg:6,grid:31});
  rim(M.iron,0,0,104,204,353,99,26,13,3,null,6);
  rim('rubber',0,0,116,183,326,88,13,9,2.1,null,6);
  const lens=[.394,.397,.315,38];
  loft(lens,0,0,[[109,175,316,81],[128,170,309,83],[149,158,288,76],
    [167,139,267,67],[185,114,244,55],[198,83,214,40],[204,41,163,19],[206,12,125,5]],{seg:7,cap:'front'});
  for(const j of [-1,0,1]){
    const x=55*j,z=226-22*Math.abs(j);
    cord(M.iron,[[x,-147,111],[x,-141,159],[x,-103,z-14],[x,-53,z-4],[x,0,z],
      [x,j<0?45:68,z-(j<0?24:6)],[x,105,z-17],[x,138,161],[x,144,110]],5,8,3);
  }
  for(const y of [-69,61])cord(M.iron,[[-94,y,125],[-91,y,166],[-78,y,190],[-55,y,206],
    [0,y,229],[54,y,206],[83,y,182],[94,y,135],[94,y,120]],4.34,8,3);
  for(const q of [-1,1])for(const n of [-1,1])nut(94*q,89*n,127,7,null,M.zinc,false);
  group([0,193,105],[.092,0,0],()=>{
    panel(grey,0,0,0,283,269,14,25,2.37,UP,{grid:29});
    panel(off,0,-13,130,271,32,8,6,1.78);
    for(const q of [-1,1]){
      panel(primer,133*q,-17,0,196,49,9,12,2.16,RIGHT);
      k.gusset(M.iron,110*q,-48,-88,41,81,6,[0,half,half]);
    }
  });
  disc('rubber',0,-163,8,31,54,DOWN,14);
  disc(M.zinc,0,-201,8,35,23,DOWN,6);
  turn('rubber',0,-216,8,[[0,27],[8,26],[26,24],[36,18]],14,DOWN);
  cord('rubber',[[0,-222,8],[0,-322,16],[15,-457,18],[103,-533,-28],[206,-546,-116]],12,10,4);
  return k.finish('터널 방습등  /  파손된 철망·골유리');
}
