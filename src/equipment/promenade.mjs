import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,BACK,PI,half} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {gold,white} from './wayfinding.mjs';

const silver=[.317,.324,.296,21],post=[.234,.26,.229,37],oxide=[.219,.117,.068,37];
const material=[silver,oxide,shade(oxide,.739)],heights=[1106,640,394],sizes=[34,18.5,16.5];
function support(k,x,corner=false){
  const {shoe,turn,nut,panel,disc,gusset}=k;
  shoe(x,166,0,163,163,23,18,M.iron,4);
  turn(M.scale,x,192,0,[[0,61],[18,58],[24,49],[28,39]],14,UP);
  k.fixture(()=>panel(post,x,629,0,66,872,61,11,2.94,null,{seg:3,grid:125}));
  for(const i of [-1,1])gusset(post,x+31*i,192,0,26,76,11,i<0?BACK:null);
  for(const [j,h]of heights.entries()){
    if(!j){
      turn(silver,x,1035,0,[[0,36],[6,39],[24,39],[33,48],[43,49],[46,48]],14,UP);
      if(corner){
        disc(post,x,h,0,44,71,UP,16);
        disc(silver,x,h+35,0,39,6,UP,16);
      }
    }else{
      panel(shade(oxide,.817),x,h,0,82,55,76,10,3.33,null,{seg:2});
      nut(x,h,39,9,null,M.zinc,false);
    }
  }
}

// The four central bays are open below the top rail, as in the existing
// riverside view. The side runs share their first upright with the long run.
export function promenade(reduced=false,side=false,open=false,end=false){
  const k=ironwork(reduced),{pipe,turn,disc}=k;
  const step=side?8470/6:21200/14,count=side?3:open?4:5;
  for(let j=0;j<=count;j++){
    if(!j&&(side||open||end))continue;
    support(k,j*step,!side&&(!j||end&&j===count));
  }
  for(let j=0;j<3;j++){
    const y=heights[j],r=sizes[j];
    k.fixture(()=>pipe(material[j],[-1,y,0],[step*count+1,y,0],r,j?10:18,{cap:false}));
    for(let i=0;i<=count;i++){
      if(!i&&(side||end||open))continue;
      const x=i*step;
      turn(j?M.iron:silver,x,y,0,[[-56,r+.68,.19],[-53,r+3.41,.8],[-47,r+4.7,.25],
        [47,r+4.7,.36],[53,r+3.06,.81],[56,r+.44,.29]],j?9:16,RIGHT,false);
      if(side&&end&&i===count)disc(M.iron,x+56,y,0,r+1,5,RIGHT,j?9:16);
    }
  }
  if(!open)for(let i=0;i<count;i++)for(let j=1;j<=4;j++){
    const x=(i+j*.2)*step;
    k.fixture(()=>pipe(j%2?M.iron:post,[x,188,-6],[x,1091,-6],9.57,8));
    turn(oxide,x,166,-6,[[0,23],[11,23],[14,18],[44,14]],8,UP);
    for(let h of [394,640])disc(M.scale,x,h+15,-6,13,8,UP,8);
  }
  return k.finish('수변 난간  /  스테인리스 소켓과 그라우트 받침');
}

export function guardNotice(reduced=false,yellow=false){
  const k=ironwork(reduced),{group,panel,screw,nut,disc,turn,pipe}=k;
  const w=yellow?1410:907,h=yellow?301:253;
  for(const sign of [-1,1]){
    const x=sign*(w/2-67);
    panel(M.iron,x,-16,32,46,h+34,9,8,2.04);
    for(let y of [-58,49])nut(x,y,25,11,BACK);
    // U clips pick up the mid-height rail. These are visible from the boat.
    const y=yellow?-100:-153;
    panel(M.scale,x,y,27,69,73,16,6,2.3);
    turn(M.iron,x,y,0,[[-23,23],[-19,28],[20,28],[23,23]],12,RIGHT);
    for(let v of [-1,1])nut(x+21*v,y,34,7.5);
  }
  panel(M.scale,0,0,46,w,h,18,18,3.47,null,{grid:77,seg:4});
  panel(yellow?gold:shade(white,.802),0,0,56,w-9,h-9,7,14,2.23,null,
    {art:quayInk(yellow?'rail':'danger'),seg:5,grid:49});
  for(const i of [-1,1])for(const j of [-1,1]){
    disc(M.iron,i*(w/2-25),j*(h/2-25),59,9,2,null,9);
    screw(i*(w/2-25),j*(h/2-25),61,6);
  }
  return mountPrint(k.finish(yellow?'침수 구간  /  강변 경계판':'추락 주의  /  파이프 클립'));
}
