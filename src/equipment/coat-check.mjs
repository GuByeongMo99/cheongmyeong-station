import {ironwork,finish as M,shade} from './ironwork.mjs';
import {UP,RIGHT,LEFT,BACK,half,PI} from './foundry.mjs';
import {grey,primer,off} from './cubicle.mjs';

const teal=[.071,.197,.159,37],frame=[.123,.138,.121,37];
function door(k,w,h,m,id){
  const {panel,nut,turn,disc,cord,rim}=k,flat={seg:1};
  const hinge=0,lock=w-66,number=id+401;
  // Open slots between turned-out louvres. The cavity has no cover
  // behind the leaf so light glances off the inside of an open door.
  const top=h*.5,bottom=-top,r=bottom+123,a=w*.5;
  panel(m,a,(top+r)*.5,0,w,top-r,25,6,2.6,null,{seg:2,grid:102});
  panel(m,a,bottom+19,0,w,38.7,25,4,1.3,null,flat);
  panel(m,a,r-2,11,w-3,13,4,3,1,null,flat);
  const width=w*.539;
  for(const q of [-1,1]){
    const span=(w-width)*.5;
    panel(m,a+q*(width+span)*.5,bottom+81,0,span,91,24,4,1.2,null,flat);
    if(!k.reduced)panel(m,a+q*(a-5),0,-15,9,h-9,25,1.7,.65,null,flat);
  }
  for(let i=0;i<3;i++){
    const y=bottom+44+i*27;
    panel(m,a,y,-2,width+6,11,22,3,1.19,null,flat);
    panel(m,a,y+6,13,width+8,8,22,3,1.86,[.47,0,0],flat);
    panel(shade(m,.717),a,y+2,22,width-4,9,4,1.7,0,null,flat);
  }
  const ny=top-63;
  panel(M.iron,82,ny,15,115,65,8,5,1.83,null,flat);
  panel(off,82,ny,20,106,59,5,5,1.18,null,{art:number,seg:2});
  // Two independently knuckled hinges, locking cylinder and folded pull.
  for(const q of [-1,1]){
    const y=q*top*.615;
    panel(frame,10,y,8,37,72,12,5,1.21,null,flat);
    turn(M.iron,hinge,y,17,[[-42,7],[-38,11,.72],[-11,11],[-7,8],[11,10],[39,10],[43,8,.73]],8,UP);
  }
  panel(frame,lock,23,17,74,166,21,14,3.63,null,{seg:2});
  turn('nickel',lock,68,27,[[0,23],[5,24,.6],[12,21,.49],[14,18]],12);
  turn('brass',lock,68,41,[[0,14],[3,13,.71]],10);
  panel('night',lock,67,44,4.4,19,1.5,1.8,.544,[0,0,.173],flat);
  panel('night',lock,-9,27,52,54,5,6,.823,null,flat);
  cord(M.zinc,[[lock-22,-21,27],[lock-23,-18,48],[lock-19,-6,59],
    [lock+19,-6,59],[lock+23,-18,48],[lock+22,-21,27]],6.3,7,2);
  if(!k.reduced)panel('steel',lock,-10,56,41,22,6,6,1.98,[.206,0,0],flat);
}
export function lockers(reduced=false,rear=false){
  const k=ironwork(reduced),{panel,group,disc,pipe,cord,screw,turn,nut}=k;
  const cols=rear?7:4,rows=rear?4:3,step=rear?438:520,rise=rear?530:552;
  const depth=rear?426:616,front=rear?244:307;
  const w=cols*step+42,H=rear?2257:1856,start=rear?371:469;
  const c=rear?-189:-282;
  const mat=rear?primer:teal;
  // An open grid. Only the back sheet spans the bank, including the two
  // genuinely empty bays. The floor turns up on the inside of each sill.
  panel(frame,0,(start-rise*.5)*.5,0,w-28,start-rise*.5,depth-23,11,3.37,null,{grid:143});
  panel(shade(mat,.58),0,H*.5,c,w,H,41,9,1.72,null,{grid:93});
  for(let j=0;j<=rows;j++){
    const y=start+(j-.5)*rise;
    panel(M.iron,0,y,10,w,depth,26,4,1.93,UP,{seg:2,grid:137});
    panel(mat,0,y,front+2,w,24,24,4,1.47,null,{seg:1});
  }
  for(let j=0;j<=cols;j++){
    const x=(j-cols*.5)*step;
    panel(mat,x,.5*H,9,depth,H,23,6,1.62,RIGHT,{seg:2,grid:141});
    panel(off,x,H*.5,front,35,H,32,6,1.98,null,{seg:2,grid:97});
  }
  for(let i=0;i<cols*rows;i++){
    const n=rear?i%7:i%4,j=rear?3-Math.floor(i/7):2-Math.floor(i/4);
    const x=(n-.5*(cols-1))*step,y=start+j*rise;
    const absent=rear?(n===3&&j===1||n===0&&j===3):i===2;
    if(absent){
      for(const u of [-1,1])nut(x+u*(step*.5-39),y+194,c+21,11,null,M.iron);
      panel(frame,x,y-rise*.5+24,front-12,step-23,26,29,4,1.19);
      continue;
    }
    const yaw=rear?(n===1&&j===2?-.99:n===5&&j===1?-.55:0):i===5?-.987:i===10?-.343:i===0?-.108:0;
    const width=step-39;
    const tint=rear?((i*19)%9===1?teal:grey):(i===9?teal:i===6?primer:off);
    const col=shade(tint,.691+.227*Math.sin(i*1.967+2.5));
    group([x-.5*width,y,front+9],[0,yaw,.001*Math.sin(i*4)],()=>door(k,width,rise-34,col,i+(rear?12:0)));
  }
  if(!rear){
    panel(teal,0,1969,0,2120,222,646,13,3.4,null,{grid:104});
    panel(M.iron,0,1974,331,941,231,26,11,2.3);
    panel(teal,0,1974,347,918,207,16,9,2.72,null,{art:118,grid:72});
    for(const q of [-1,1])for(const j of [-1,1])nut(q*437,1974+j*79,354,8);
  }
  const at=rear?2308:2102;
  panel(mat,0,at,20,w+122,depth+112,rear?95:47,17,4.27,UP,{grid:122});
  panel(M.iron,0,at-11,depth*.5+76,w+126,39,14,3,2.2);
  for(const v of [-1,1])for(const z of [-1,1])
    panel(M.black,(w*.5-127)*v,15,z*(depth*.5-89),165,32,123,6,2.34);
  if(rear){
    for(const x of [-912,912])panel(M.iron,x,2473,-129,89,447,72,8,2.79);
    panel(frame,0,2632,-104,1598,457,93,18,3.72);
    panel(teal,0,2632,-52,1556,409,14,12,3.2,null,{art:118,grid:83});
    for(const x of [-748,748])for(const q of [-165,165])nut(x,2632+q,-46,11);
    // A discarded bundle of tied files in the open lower compartment.
    const x=0,y=start+.5*rise+13;
    for(let i=0;i<3;i++){
      const u=-76+i*6;
      group([x+u,y+21+i*43,-14],[0,[-.187,.069,.028][i],0],()=>{
        panel('flax',0,0,0,197,38,265,5,1.7);
        panel(i===2?'jade':'saddle',0,18,1,201,5,269,4,1.8);
        panel('brown',0,-18,1,201,4,269,3,1.87);
        panel('web',0,0,4,11,44,272,2,.53);
      });
    }
  }
  return k.finish(rear?'배수실  /  사물함 13–40':'구호소  /  물품 보관함 01–12');
}
