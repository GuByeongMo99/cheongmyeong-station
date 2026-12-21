import {seeded} from './kit.mjs';
import {add,dark,lerp,SURF} from './skyline-mesh.mjs';
const tar=0x413d32,pipe=0x8c8375;
const {METAL,CAST,ENAMEL}=SURF;

// Aged tanks have two external hoops and an overflow returning along the
// outer wall. The top rim is above the slightly collapsed lid.
function cistern(g,f,x,y,z,r,h,shade){
  const rail=(a,b,s,c=pipe)=>g.tube(f(...a),f(...b),s,c,METAL,5);
  const layer=(b,t,rad,color)=>g.tube(f(x,y+b,z),f(x,y+t,z),rad,color,METAL,12,rad,true);
  layer(.0,h,r,shade);
  layer(.24,.44,r+.082,tar);
  layer(h-.641,h-.52,r+.097,tar);
  layer(h,h+.196,r+.127,0x463932);
  layer(h+.188,h+.45,.598*r,shade);
  const a=[x,y+h*.783,z+r],b=[x,y+h*.783,z+r+.973];
  rail(a,b,.171);rail(b,[x,y-.15,b[2]],.176);
  const col=dark(shade,.67);
  for(const dx of [-.39,.39])rail([x+dx,y,z+r+.168],[x+dx,y+h+.52,z+r+.168],.073,col);
  for(let j=.26;j<h+.36;j+=.42)
    rail([x-.43,y+j,z+r+.168],[x+.43,y+j,z+r+.168],.063,col);
}

function condenser(g,f,x,y,z,n,seed){
  const box=(...a)=>g.box(f,...a);
  for(let j=0;j<n;j++){
    const a=x+2.184*j;
    box(a,y+.882,z,2.04,1.78,2.37,0x766f61,METAL);
    box(a,y+.88,z+1.204,1.68,1.26,.137,0x434541,SURF.MALL,7,1,seed,CAST);
    g.tube(f(a,y+1.68,z),f(a,y+2.11,z),.802,0x4b4c41,METAL,8,.79,true);
  }
  g.tube(f(x-.86,y+.27,z+1.66),f(x+2.184*n-.2,y+.27,z+1.66),.16,pipe,METAL,5);
}

function television(g,f,x,y,z,r){
  const h=4.42+6*r(),a=f(x,y,z),end=f(x+r()*.73,y+h,z+.59*r());
  const metal=0x62584b;
  g.tube(a,end,.097,metal,METAL,5,.068);
  for(const side of [-1,1])g.tube(lerp(a,end,.7),f(x+side*h*.37,y,z+.28),.039,tar,METAL,3);
  const tilt=(r()-.5)*.89;
  const k=r();
  if(k>.28)for(let j=0;j<(k>.71?2:1);j++){
    const p=lerp(a,end,.794+.17*j);
    const u=add(p,[-.95,tilt,0]),v=add(p,[1.26,-tilt,0]);
    g.tube(u,v,.084,metal,METAL,4);
    for(let i=0;i<=6;i++){
      const point=lerp(u,v,i/6);
      const w=.94-.059*i;
      g.tube(add(point,[-.32,-.11,w]),add(point,[.32,.11,-w]),.037,metal,METAL,3);
    }
  }
}

function rooftopSign(g,f,x,y,z,width,height,seed,row){
  const box=(...a)=>g.box(f,...a),frame=0x544234;
  const upland=width/5;
  for(let i=0;i<=5;i++){
    const s=x+(i-2.5)*upland;
    box(s,y+.5*height,z,.14,height,.17,frame,METAL);
    g.tube(f(s,y,z-3.042),f(s,y+height*.74,z),.117,frame,METAL,4);
    if(i<5)g.tube(f(s,y+.476,z),f(s+upland,y+height-.11,z),.071,frame,METAL,4);
  }
  for(const t of [.63,height*.58,height-.11])box(x,y+t,z,width+.29,.215,.157,frame,METAL);
  if(row>0)box(x,y+height*.618,z+.16,width-.184,.69*height,.153,
    [0x5c5542,0x435150,0x67544a,0x4f4d57][seed%4],ENAMEL,1,1,row,CAST);
  else{
    for(let i=0;i<5;i++)if((seed+i)%3===0){
      const shift=(seed%11)*.032;
      const hinge=(u,v,w)=>f(u+x+(i-2)*upland,y+height*.91+v,z+.164+w-shift*v);
      g.box(hinge,0,-height*.313,0,upland-.27,height*.632,.18,0x938561,METAL);
    }
  }
}

function trail(g,plants,f,x,y,z,h,r){
  const tint=[0x52592c,0x67632d,0x3e4f2b,0x5e6232][Math.floor(r()*4)];
  plants.leaves(f(x,y,z-.55),1.48,.896,1.231,tint);
  let last=f(x,y,z-.25);
  const span=Math.max(4,Math.floor(h/1.23)),phase=r()*3.14;
  for(let i=0;i<span;i++){
    const t=(i+1)/span;
    const p=f(x+.472*Math.sin(phase+t*5),y-h*t,z+.31+.51*r());
    g.tube(last,p,.081-.053*t,0x413f23,METAL,3);
    if(t<.79||r()>.31)plants.leaves(p,(.76+r()*.756)*(1.-.68*t),.92*r()+.811,.573,tint,4);
    last=p;
  }
}

export function rooftop(g,plants,f,{mid,core,H,front,center,capW,capH,seed,style,glass,small,poster}){
  const rng=seeded(3176221+seed*743),y=H+.96;
  if(style!==1||!glass)television(g,f,mid+core*.34,H+.83,-front*.61,rng);
  if(style===0||style===3)cistern(g,f,center-capW*.24,H+capH+1,.26,1.374,2.745,style===0?0x907a61:0x666b64);
  if(style===1||style===2||style===4)
    condenser(g,f,mid-core*.36,y,front*.553,Math.min(5,Math.floor(core*.5/2.21)),seed);
  if(style===3&&seed%3)rooftopSign(g,f,mid-.12*core,y,front*.77,core*.64,4.82,seed,0);
  if(poster)rooftopSign(g,f,mid,y,front*.68,core*.79,4.77+.61*(seed%3),seed,poster);
  const x=mid+core*.391;
  if(rng()<.617){
    for(const trailX of [x,x-.45])g.tube(f(trailX,y+.38,front+.367),f(trailX,.21,front+.42),.137,pipe,METAL,5);
    for(let j=1;j<=H;j+=4.43)g.box(f,x-.22,j,front+.332,.87,.132,.48,tar,METAL);
  }
  const n=small?1:seed%3+1;
  for(let j=0;j<n;j++){
    const sx=mid+core*(rng()-.5)*.978;
    trail(g,plants,f,sx,y-.32,front+.36,Math.min(H*.72,3.32+11.56*rng()),rng);
  }
}

export function signBoard(g,f,{sign,mid,core,H,front}){
  // Letter sizes follow the support span instead of stretching a universal
  // mask over every face. Keep the building numbers on the stair core.
  const digits=sign===2||sign===3;
  const span=Math.min(core*.92,digits?5.74:16.47);
  const width=digits?2.62:3.485;
  const y=Math.max(6,H*.807);
  const col=[0,0x3c514c,0x564437,0x55483b,0x3b4e46,0x5c3928,0,0x42645f][sign];
  g.box(f,mid,y,front+1.21,span,width,.494,col,ENAMEL,1,1,sign,CAST);
  for(const edge of [-1,1])g.box(f,mid,y+edge*width*.5,front+1.157,span+.191,.147,.622,0x453b34,METAL);
  for(let i=0;i<=3;i++){
    const x=mid+(i/3-.5)*(span-.53);
    g.box(f,x,y,front+.525,.166,width+.421,1.19,tar,METAL);
    g.box(f,x,y+width*.5+.278,front+1.356,.13,.18,2.185,pipe,METAL);
    g.box(f,x,y+width*.5+.284,front+2.16,.728,.326,.514,0x49433b,METAL);
  }
}
