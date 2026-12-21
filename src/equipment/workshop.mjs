import {workbench,UP,DOWN,RIGHT,LEFT,BACK,sin,cos,half,tau,PI,min} from './foundry.mjs';
export const mark={
  broadcast:1,carrier:2,tuner:3,band:4,service:5,log:6,selector:7,serial:8,
  receive:9,boat:10,tag:11,hand:12,battery:13,key:14,goods:15,tool:16,inspection:17,volts:18,fuselink:19,
  batteryTag:20,morse:21,call:22,supply:23,stamp:24,flag:25,bag:26,blackout:27,emergency:28,oldAlert:29,oldPlate:30,oldLink:31,car:32,
  ration:33,tools:34,warning:35,parcelCode:36,up:37,receipt:38,writ:39,scrap:40,water:41,thermos:42,
  channel:43,meter:44,shortwave:45,vol:46,checklist:47,bat:48,signal:49,power:50,bandkey:51,bags:52,oldRation:53,oldBag:54,desk:55,keySW:56
};
// Milled dials stand clear of their skirt. The fine fluting ends before
// the chamfer. Portables use a white index dab on the moving part.
function dial(k,x,y,z,r,h,m='bakelite',cap='nickel',angle=-.42,grooves=28,paint=true){
  const {turn,disc,panel,group,reduced}=k;
  group([x,y,z],[0,0,angle],()=>{
    disc('night',0,0,-.65,r*1.163,2.37,null,32);
    turn('nickel',0,0,0,[[.4,1.121*r],[2.2,r*1.12,.63],[3.1,r*1.01,.68],[3.26,.944*r]],36);
    disc('gun',0,0,2.98,.87*r,3.37,null,24);
    turn(m,0,0,0,[[4,r*.941],[5,r,.2],[h*.37,r,.48],[h-2,r*.941,.47],[h-.46,r*.876,.88],[h,.79*r]],reduced?28:grooves*4,null,true,
      reduced?null:(j,i)=>i===2||i===3?[[.029*r,-.27],[.03*r,.26],[-.011*r,.32],[-.011*r,-.31]][j%4]:[0,0]);
    disc('night',0,0,h-.64,r*.751,1.08,null,36);
    turn(cap,0,0,h,[[.21,.701*r],[1.12,.694*r,.5],[1.66,.628*r,.81],[2,.36*r,.03]],36);
    if(paint)panel('chalk',0,r*.82,h-.06,r*.091,r*.214,1.03,.611,.238);
  });
}
function handle(k,x,y,z,span,h,thickness=18,m='saddle'){
  const {panel,group,turn,disc,cord,screw}=k;
  for(const j of [-1,1]){
    const a=x+j*span*.5;
    group([a,y,z],j>0?RIGHT:LEFT,()=>{
      panel('bakelite',0,0,.7,40,49,5,9,1.7);
      panel('nickel',0,0,4,35,44,4,8,1.7);
      panel('oxidized',0,(h-11)/2,9,27,h+18,8,12,2);
      panel('brass',0,(h-10)/2,12,23,h+15,5,10,1.453);
      disc('gun',0,0,13.46,11,2.7);
      screw(0,0,15.18,7.71,null,'nickel',false);
      screw(0,h-10,14,3.16);
      panel(m,0,h-6,10,33,32,12,6,2.34);
      panel('brass',0,h-9,14,34,15,7,4,.872);
    });
  }
  const a=span*.5+9;
  group([x,y+h,z],UP,()=>{
    loftStrap();
    function loftStrap(){
      const h=thickness*.5;
      k.loft(m,0,0,[[-h,span+23,26,8,.34],[-h*.83,span+30,32,10,.72],
        [-h*.31,span+35,35,12,.22],[h*.36,span+35,35,12,.42],[h*.871,span+29,32,11,.79],[h,span+18,26,9,.37]],{grid:14});
      for(const s of [-1,1]){
        const u=s*(a-17);
        panel('brass',u,0,-h*.02,8,36,thickness+1,2.3,1.76);
        panel('oxidized',u-s*5,0,-h*.02,2.1,35,thickness+.08,1,.454);
        if(!k.reduced)for(let i=-14;i<=14;i++)
          panel('flax',i*(span-58)/29,s*10,h+.092,6.2,.62,.409,.278,0,null,{seg:1});
      }
    }
  });
}
export function harbour(reduced=false){
  const k=workbench(reduced),{group,panel,rim,loft,turn,disc,plane,screw,cord,finish}=k;
  // Cast back, compressed gasket, rolled enamel front and alloy brightwork.
  // The control panel sits below the bright lip, set back from a fall.
  for(const x of [-127,127])for(const z of [-42,42]){
    panel('tyre',x,5,z,49,26,10,8,3,UP);
    panel('gun',x,10,z,44,24,5,6,1,UP);
  }
  loft('midnight',0,121,[[-73,310,196,25,.28],[-71.3,322,203,29,.69],[-64,334,216,31,.52],
    [-53,339,219,31,.122],[-14,346,224,30,.13],[-9,346,224,30,.61],[-8,344,222,29,.31]],{grid:8,seg:8});
  panel('tyre',0,121,-7,344,221,4,29,1.4);
  loft([.515,.235,.027,2],0,121,[[-5.8,343,222,29,.18],[-4.75,347,225,29,.72],[-.8,347,225,29,.19],
    [42,343,222,29,.063],[53,342,220,28,.15],[61,337,216,27,.38],[67,326,207,24,.94],
    [69,317,199,21,.41],[69,308,190,19,.34],[65,303,186,17,.04],[54,303,186,17]],{cap:'back',grid:9,seg:10});
  rim('nickel',0,121,64.23,320,202,23,5.348,3.6,1.3,null,8);
  panel('tyre',0,121,55.7,308,191,19,19,1.24);
  panel([.032,.084,.071,2],0,121,64.78,305,188,3.21,18,.61,null,{grid:5.5,seg:7});
  // Felt suspension and paper cone seen through the domed grille. The
  // perforations reveal the space behind the metal under raking light.
  group([-66,121,66.39],null,()=>{
    turn('night',0,0,-.31,[[0,82],[.68,83,.21],[3,82,.371],[4,78],[2,75],[.43,71]],72,null,false);
    turn('nickel',0,0,.23,[[0,81],[2.74,81,.46],[4.1,80,.76],[4.9,78,.88],[4.9,76,.12],[4.4,75.1,.5],[2,74]],80,null,false);
    turn('ebony',0,0,.12,[[.16,75],[2.13,74],[2.93,71],[2.78,68],[3.1,62],[1.87,59],[.99,55],[.46,36],[1.35,25],[2.96,21],[3.641,8]],60);
    turn('mesh',0,0,2.66,[[0,75],[1.3,74],[2.17,70],[3.11,62],[3.79,48],[4.16,31],[4.39,15],[4.49,.1]],reduced?40:72,null,false);
    panel('gun',0,-36,7.81,71,17,3.9,3.5,.91);
    panel('nickel',0,-36,9.61,68,15,1.93,2.8,.76);
    plane('nickel',0,-36,10.824,64,12.61,mark.carrier);
  });
  // Silkscreen under an old acrylic window. A needle is spaced above the
  // dial, so its alignment changes as the operator moves past the set.
  group([80,164,66.39],null,()=>{
    panel('night',0,0,1.5,128,71,3.34,8,1);
    rim('brass',0,0,1.87,126,69,7,6,3.27,1.02);
    rim('bakelite',0,0,2.81,120,63,5,4.28,3,1.2);
    panel('glass',0,0,3.65,116,60,2.97,4,1,null,{grid:5});
    plane('glass',0,0,5.282,114.5,57.92,mark.broadcast,null,8);
    panel('red',20.418,0,6.387,1.44,57,1.18,.592,.254);
    panel('cream',20.418,24.21,6.895,3.19,5,1,.62,.214);
    panel('aluminium',0,-37,1.39,122,1.57,2.88,.63,.319);
  });
  // Tuning with a vernier skirt, volume, and a notched band lever.
  plane('ivory',80,107,66.603,129,26.3,mark.tuner);
  dial(k,114,84,66.5,22,21,'bakelite','aluminium',.73,34);
  dial(k,44,84,66.5,16.12,18,'bakelite','nickel',-.45,26);
  panel('tyre',80,46,67.43,125,22,3.04,5,1.26);
  for(let i=0;i<5;i++){
    const x=33+i*23.61,y=i===2?45.21:47;
    panel(i===0?'ferric':'flax',x,y,71.76,21.61,15.09,i===2?6.554:10.11,2.73,1.987,[.081,0,0]);
  }
  plane('ivory',80,46,77.51,118,11.7,mark.band,[.081,0,0]);
  plane('ivory',80,45,75.238,19.27,9.68,56,[.081,0,.029]);
  for(const i of [-1,1])for(const j of [-1,1])screw(i*142,121+j*82,66.32,3.32);
  handle(k,0,186,-27,345,88,18);
  for(const i of [-1,1]){
    group([171*i,107,14],i>0?RIGHT:LEFT,()=>{
      if(i>0){
        panel('rubber',0,1,1.5,35,79,4,9,1.49);
        for(const j of [-1,1]){
          disc('brass',0,1+j*18,3,9,3.8);
          disc('night',0,1+j*18,6.66,5.69,1);
        }
        screw(0,-31,3.5,2.74);
      }else{
        for(let j=-3;j<=3;j++)panel('honey',0,j*11,.714,43,5,3.2,2,1.21);
      }
    });
  }
  // Battery cover, release tab, service screws and handwritten repair slip.
  group([0,121,-72.943],BACK,()=>{
    panel('tyre',-11,-45,.938,240,78,3.1,9,1.24);
    panel('midnight',-11,-45,2.037,236,75,3.77,7,1.546,null,{grid:9});
    panel('gun',-11,-14,4.218,43,13,3,3,1);
    for(let j=0;j<4;j++)panel('rubber',-11,-18+j*2.44,6.1,35,1,1,.42,.25);
    plane('chalk',-11,-49,4.411,132,41,mark.serial);
    for(let j=0;j<10;j++)panel('night',-54,12+j*6.61,.081,133-4.12*Math.abs(j-5),3.12,2.896,1.46,.863);
    for(const i of [-1,1])for(const j of [-1,1])screw(i*141,j*78,.12,4.324);
    plane('chalk',74,44,.613,92,51,mark.log,[0,0,.056],7,(u,v)=>[0,0,.661*sin(7*u+2*v)*u*u+.244]);
  });
  // Telescopic aerial with socket, pivot and several overlapping sleeves.
  k.markSection('socket');
  disc('gun',124,230,17,14,5.46,UP);
  disc('chrome',124,234,17,11,11,UP);
  disc('steel',124,245,10,9.4,14.63);
  screw(124,245,24,5.37,null,'nickel',false);
  group([124,245,17],[-half-.061,-.009,-.166,'ZXY'],()=>{
    for(const [i,d] of [6,115,215,310].entries()){
      const r=5.228-i*.965;
      k.markSection('pole'+i);
      turn('chrome',0,0,d,[[0,r],[107,r*.96],[108,r*.89,.87]],16);
      k.markSection('end'+i);
      disc('gun',0,0,d+103,r+.266,3.03);
    }
    disc('rubber',0,0,417,4.19,10.6,null,18,2);
    disc('nickel',0,0,426,3.63,2.31);
  });
  k.markSection('tip');
  group([-97,231,18],UP,()=>{
    panel('bakelite',0,0,1,88,33,5,11,2);
    for(let j=0;j<3;j++){
      const x=-26+j*26;
      panel(j===2?'ferric':'bakelite',x,0,7.5,22,25,11,4.78,2,[j===2?-.149:.177,0,0]);
      panel('nickel',x,4,13.69,13,1,.8,.4,.1);
    }
  });
  disc('gun',41,231,24,11,4.3,UP);
  turn('pilot',41,232,24,[[2.3,8.4],[6.7,8.1],[9,7.4],[10.4,5],[11.3,2]],22,UP);
  // A loose end of waxed paper tape stuck at an angle over the front lip.
  plane('chalk',-46,0,0,105,22,mark.service,null,1.64,(u,v)=>{
    const f=22*v-4.56*u,ty=f<0?218.7+f:f<6?218.7+f:f<13?224.7+(f-6)*.71:229.67+(f-13)*.211;
    const tz=f<4?70.14:f<6?70.14-(f-4)*.67:f<13?68.8-(f-6)*.953:62.13-(f-13)*1.156;
    return [.925*v,ty-(v-.5)*22,tz+.31*pow2(u)*sin(7*v)+.095*sin(53*u)];
  });
  return finish('나루 단파 라디오');
}
function pow2(x){return x*x}
import {chest} from './chest.mjs';
export {dial,handle};
import {receiver} from './handset.mjs';
import {locker,link} from './spare.mjs';
import {reliefParcel} from './freight.mjs';
import {set as thermos} from './enamel.mjs';
import {baggage} from './baggage.mjs';
import {station} from './transceiver.mjs';
export const models={harbour,station,case:baggage,thermos,chest,receiver,locker,link,ration:reliefParcel,parcel:reduced=>reliefParcel(reduced,false)};
