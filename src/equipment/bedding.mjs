// Gathered canvas under webbing tension. The end caps are rolled layers
// around a ragged spiral, with a dark lining that recedes between turns.
import * as T from 'three';
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {PI,cos,sin,tau,RIGHT,LEFT,UP} from './foundry.mjs';
const olive=[.281,.244,.151,12],lake=[.039,.106,.099,12];
const cloth=[.203,.116,.065,12],woven=[.126,.081,.052,12];
const sq=a=>a*a;
const V=p=>new T.Vector3(...p);
const normal=(a,b,c,d)=>V(b).sub(V(a)).cross(V(d).sub(V(c))).normalize();
export function loom(k,m,nu,nv,sample,flip=false){
  let prev;
  for(let i=0;i<=nu;i++){
    const u=i/nu,row=[];
    for(let j=0;j<=nv;j++){
      const v=j/nv,p=sample(u,v);
      const a=sample(u-1e-4,v),b=sample(u+1e-4,v),c=sample(u,v-1e-4),d=sample(u,v+1e-4);
      const n=normal(a,b,c,d);
      if(flip)n.negate();
      row.push(k.vertex(m,...p,n.x,n.y,n.z,.119+.326*(2*u-1)**8,u,v));
      if(i&&j){
        if(flip)k.quad(prev[j-1],prev[j],row[j],row[j-1]);
        else k.quad(prev[j-1],row[j-1],row[j],prev[j]);
      }
    }
    prev=row;
  }
}
export function quilt(reduced=false,cool=false){
  const k=ironwork(reduced),{cord,panel,disc,group,sweep,pipe}=k;
  const textile=cool?lake:olive;
  const phase=cool?4.837:.771;
  function shape(u,v,extra=0){
    const x=(u-.5)*1038;
    const a=tau*v;
    const belt=Math.abs(x+12)-322;
    const pucker=1-.109*Math.exp(-sq(belt/38))+.047*Math.exp(-sq((Math.abs(belt)-63)/38));
    const end=(x/519)**12;
    const wear=.035*sin(7*a+1.4*u+phase)+.047*cos(a*3-2.72*u)+.025*cos(9*a+6*u)+.018*sin(14*a-11*u);
    const shrink=.926+wear+.022*Math.cos(u*23+phase);
    const fold=.017*cos(21*a+u*3)*Math.exp(-sq(belt/89))+.023*cos(u*57+4.8*a)*(Math.abs(belt)<70?.37:1);
    const rad=pucker*shrink+fold;
    const y=145+(151*rad+extra)*cos(a),z=(160*rad+extra)*sin(a);
    const inset=(.067*(x/519)*cos(5*a)+.118*sin(3*a-1.8*u))*end;
    const contact=y<20?1+19*(Math.max(0,y)/20)**1.78:y;
    return [x+131*inset,contact+.0578947*z,z];
  }
  loom(k,textile,reduced?23:48,reduced?20:44,(u,v)=>shape(u,v),true);
  // Long stitched lap and its underside.
  const seam=t=>.163+.013*cos(t*6.39+phase);
  loom(k,shade(textile,.72),36,4,(u,v)=>shape(u,seam(u)+v*.03,3.4),true);
  for(const q of [.001,.025])cord(shade(textile,1.43),
    Array.from({length:31},(_,i)=>shape(i/30,seam(i/30)+q,5)),1.56,5,1);
  for(const sign of [-1,1]){
    const end=sign<0?0:1;
    const edge=v=>shape(end,v);
    const centre=sign*510;
    const map=(v,r,shift=0)=>{
      const [x,y,z]=edge(v);
      return [centre+(x-centre)*r+sign*(shift-10*(1-r)+4*cos(7*v+phase)),145+(y-145)*r,z*r];
    };
    loom(k,shade(textile,.451),6,36,(u,v)=>map(v,1-u*.998,-1.1),sign>0);
    // Each turn follows a spiral and bends over 5 mm at the sewn edge.
    const rolled=(u,v)=>{
      const theta=3.584*u+.271+phase*.137,r=.054+.899*u+.041*v;
      return map(theta,r,8.723+3.6*cos((v-.5)*PI)+4.21*sin(theta*3.57));
    };
    loom(k,shade(textile,.887),reduced?57:142,4,rolled,sign<0);
    cord(shade(textile,1.24),Array.from({length:90},(_,i)=>rolled(i/89,.52)),3.06,6,1);
    const rim=Array.from({length:41},(_,i)=>edge(i/40));
    cord(shade(textile,.64),rim,4.7,8,1);
  }
  for(const side of [-1,1]){
    const centre=-12+322*side;
    const at=(u,v,off=0)=>shape(.5+(centre+44*(u-.5))/1038,v,off);
    loom(k,side<0?cloth:woven,6,32,(u,v)=>at(u,v,4.21),true);
    for(const q of [.025,.962]){
      const hem=Array.from({length:41},(_,i)=>at(q,i/40,6.17));
      cord(shade(cloth,1.362),hem,1.71,5,1);
    }
    const [x,y,z]=at(.5,.197,7.37);
    group([x,y,z],[-.36,side*.045,.013],()=>{
      k.rim('nickel',0,0,0,53,47,8,7,6,1.6,null,3);
      pipe('steel',[-24,0,5],[24,0,5],3.67,10);
      panel(cloth,1,-23,5.7,37,39,4,3,.95);
      panel('latch',0,-9,9,6,28,4,1.73,.876);
      for(const q of [-1,1])disc('brass',13*q,-32,7,3,2,null,8);
    });
  }
  // Rolled carry handle connected to both buckles, slack over the top.
  const arc=[[-335,268,43],[-328,296,45],[-268,322,26],[-62,328,34],
    [112,321,37],[254,324,36],[305,310,35],[310,248,45]];
  const curve=new T.CatmullRomCurve3(arc.map(V));
  const sample=(u,v)=>{const p=curve.getPoint(Math.max(0,Math.min(1,u)));return [p.x,p.y+3*sin(v*PI),p.z+(v-.5)*29]};
  loom(k,woven,22,4,sample,true);
  for(const q of [-14,14])cord(cloth,arc.map(([x,y,z])=>[x,y,z+q]),2.2,6,3);
  return k.finish(cool?'배수실  /  청록색 야전 침구':'대피소  /  접어 묶은 침낭');
}
