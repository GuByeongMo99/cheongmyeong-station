import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,RIGHT,LEFT,BACK,half,PI,tau,sin,cos} from './foundry.mjs';

const casework=[.091,.113,.102,37],dial=[.737,.681,.587,41];
const chrome=[.433,.405,.342,40];
export function timepiece(reduced=false){
  const k=ironwork(reduced),{panel,turn,disc,group,ring,nut,gusset,screw,loft,bar}=k;
  panel(casework,-533,0,0,262,388,66,29,6,RIGHT,{grid:34,seg:4});
  for(const q of [-1,1])for(const h of [-1,1])nut(-501,q*155,h*93,15,RIGHT);
  for(const h of [-1,1]){
    panel(M.iron,-411,h*94,0,238,47,127,9,2.68);
    for(const q of [-1,1]){
      gusset(M.iron,-508,h*94,q*55,98,66*h,11);
      nut(-454,h*94,q*62,11,q<0?BACK:null);
    }
  }
  // A folded weather strip spans the split between the two cast shells.
  turn(casework,0,0,0,[[-98,374],[-86,385,.54],[-66,392],[-3,394],[73,392],[86,386,.42],[98,374]],68);
  turn(M.iron,0,0,0,[[-16,393],[-11,398,.59],[8,398],[15,393,.63]],64);
  for(const q of [-1,1])group([0,0,0],q<0?BACK:null,()=>{
    disc('rubber',0,0,88,383,14,null,66,2);
    // Rolled retaining ring. The gasket sits inside the shiny metal rim.
    turn(chrome,0,0,0,[[89,373],[97,386],[104,389,.77],[134,389,.38],[147,385,.89],
      [155,373,.49],[156,362],[150,354],[138,351],[98,350]],64,null,false);
    ring('rubber',0,0,144,350,6.8,null,64,6);
    loft(dial,0,0,[[112,712,712,355.92],[119,712,712,355.92]],{art:114,seg:21,cap:'front'});
    for(let i=0;i<12;i++){
      group([0,0,0],[0,0,tau*i/12],()=>{
        panel('ebony',0,301,121,12,37,6,1,.61,null,{seg:1});
        if(i%2===0)screw(0,372,155,6,null,M.iron,false);
      });
    }
    // Hands share one pin. X is right and Y is up on both faces.
    for(const [angle,length,width,base,mat]of [[10.25/12,192,28,128,'graphite'],[.25,272,17,139,'ebony']]){
      group([0,0,0],[0,0,-angle*tau],()=>{
        panel(mat,0,length*.5-18,base,width,length+39,6,width*.41,1.43,null,{grid:24});
        panel(mat,0,length-6,base,width*.62,50,5,4,1.347);
        panel('steel',0,length*.57,base+3.24,2.86,length*.63,.832,1,.196);
      });
    }
    disc('brass',0,0,119,15,32,null,16);
    disc(M.plum,0,0,146,27,14,null,20,2.28);
    disc('brass',0,0,159,9,4,null,12,.62);
    screw(0,0,162,6,null,'oxidized',false);
    for(const v of [-1,1]){
      panel(casework,0,v*392,112,66,29,58,7,1.87,[0,0,v*.094]);
      nut(0,v*406,115,12,v>0?UP:[half,0,0],M.iron);
    }
  });
  return k.finish('양면 시계  /  열 시 십오 분');
}
