import * as T from 'three';
import {P,UP as U,DOWN as D,PIERS,COLUMN as C} from './plan.mjs';
import {vents} from './daylight.mjs';
import {brokenSide,rear} from './breach.mjs';
import {luminaires} from './fixtures.mjs';
import {grille} from './grille.mjs';
import {reinforcement} from './reinforcement.mjs';
import {slabWithOpening} from './roof.mjs';

function rectangle({x,s,w,d}){
  return [[x-w/2,s-d/2],[x+w/2,s-d/2],[x+w/2,s+d/2],[x-w/2,s+d/2]];
}
function ventsAbove({box,tag}){
  tag('duct');
  for(const {x,s,w,d,top,base} of vents){
    const bottom=base+(base>7?.44:.54),y=(bottom+top)/2;
    for(const side of [-1,1]){
      box(x+side*(w/2+.08),y,s,.16,top-bottom,d+.32);
      box(x,y,s+side*(d/2+.08),w,top-bottom,.16);
      box(x+side*(w/2+.021),base-.021,s,.078,.048,d+.116,.67);
      box(x,base-.021,s+side*(d/2+.021),w-.036,.048,.074,.67);
    }
    const cells=Math.ceil(d/.32);
    for(let j=1;j<cells;j++)box(x,base+.073,s-d/2+d*j/cells,w+.013,.112,.033,.66,[.13,0,0]);
    box(x,base+.014,s,.035,.033,d,.62);
  }
}

function ceiling(k){
  const {box,tag}=k;
  tag("ceiling");
  // Broken perimeter, cut through the entire thickness of the roof slab.
  const rim=[[-6.23,5.97],[-5.48,6.16],[-5.32,5.72],[-4.61,6.07],[-4.08,5.85],[-3.26,6.14],
    [-2.78,6.4],[-2.39,6.37],[-2.53,7.14],[-2.956,7.257],[-2.864,7.571],[-3.333,7.917],
    [-3.722,8.151],[-3.576,8.486],[-3.879,8.976],[-3.756,9.298],[-4.016,9.679],[-3.924,9.824],
    [-3.605,9.914],[-3.464,10.26],[-2.996,10.597],[-2.939,10.823],[-3.09,11.41],[-3.2,11.84],
    [-3.94,11.65],[-4.38,12.06],[-5.05,11.76],[-5.7,12.22],[-6.17,11.64],[-6.11,10.77],
    [-6.666,10.633],[-7.263,10.392],[-7.543,10.571],[-8.102,10.382],[-8.003,10.19],
    [-8.179,9.83],[-8.116,9.618],[-7.893,9.397],[-8.068,9.06],[-7.981,8.88],[-7.676,8.74],
    [-7.528,8.33],[-7.69,8.16],[-7.277,7.911],[-7.291,7.43],[-6.973,7.13],[-6.731,6.48]];
  // One uninterrupted underside reaches the start of the slope. There is
  // no second sheet at the landing end of the platform.
  slabWithOpening(k,[[P.left-.32,P.back],[P.right+.26,P.back],[P.right+.26,P.end],
    [P.left-.32,P.end],[P.left-.32,U.far],[rear,U.far],[rear,4.19],[P.left-.32,4.19]],
    rim,vents.filter(v=>v.base<7).map(rectangle));
  reinforcement(k);
  grille(k);
  tag("beam");
  const centre=(P.left+P.right)/2;
  for(const s of PIERS)box(centre,5.04,s,P.right-P.left,.46,.72,.94);
  // Split the stringers where they meet the transverse beams.
  for(const x of [-1.63,3.45]){
    let start=P.back;
    for(const s of [...PIERS,P.end+.36]){
      const end=s-.36;
      box(x,5.04,(start+end)/2,.42,.46,end-start,.93);
      start=s+.36;
    }
  }
  for(let i=-1;i<9;i++){
    const s=1.1+i*5.58;
    tag("beam");
    if(s>9.){
      const spans=[[-1.42,3.24],[3.66,P.right]];
      if(i!==2)spans.push([P.left,-1.84]);
      for(const [a,b] of spans)box((a+b)/2,5.1575,s,b-a,.225,.32,.93);
    }
  }
  luminaires(k);
}

// A shallow cast rib. The contact edge widens into the yellow base
// while the crown has rounded, worn ends. The underside is buried.
function tactileRib(){
  const g=new T.BufferGeometry(),p=[],n=[],ids=[],N=12;
  for(const [r,y,h] of [[.0177,.0163,.38],[.0128,.0269,1.13]]){
    for(const sign of [1,-1])for(let i=0;i<N/2;i++){
      const a=Math.PI*i/(N/2-1),x=sign*Math.cos(a),z=sign*Math.sin(a);
      p.push(x*r,y,sign*.178+z*r);
      n.push(x,h,z);
    }
  }
  for(let i=0;i<N;i++){
    p.push(p[3*(N+i)],p[3*(N+i)+1],p[3*(N+i)+2]);n.push(0,1,0);
    const j=(i+1)%N;
    ids.push(i,i+N,j+N,i,j+N,j);
    if(i>1)ids.push(N*2,N*2+i,N*2+i-1);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setIndex(ids);g.normalizeNormals();return g;
}

function platform(k){
  const {box,solid,tag}=k;
  tag("platform");
  const slab=(a,b,c,d,y=0,k=.97)=>box((a+b)/2,y-.67,(c+d)/2,b-a,1.34,d-c,k);
  slab(P.left,D.left,P.back,P.end);
  slab(D.left,P.edge,P.back,D.start);
  slab(D.left,P.edge,D.end,P.end,P.bed);
  brokenSide(k);
  tag("wall");
  {
    const a=U.far,b=P.end;
    box(P.left-.16,P.roof/2,(a+b)/2,.32,P.roof,b-a);
    // End the two finishes against the wall face, flush at the stair return.
    box(P.left+.0125,1.59,(a+b)/2,.025,.215,b-a,.65);
    box(P.left+.0245,.128,(a+b)/2,.049,.256,b-a,.68);
  }
  box(-.72,1.93,P.back-.18,11.44,6.96,.36);
  tag("joint");
  // Unit grid in the clay paving gives a scale cue while walking.
  for(let s=-9;s<=43;s++)box(-3.29,.00031,s,6.105,.0006,.009,.73);
  for(let x=-6;x<0;x++)box(x,.00051,16.8,.009,.0007,53.6,.73);
  tag("column");
  for(const s of PIERS){
    const x=C.x;
    k.block(x,2.4,s,C.size,4.8,C.size);
    box(x,2.455,s,C.size,4.43,C.size);
    box(x,.12,s,.95,.24,.95,.56);
    box(x,1.59,s,.918,.218,.918,.67);
    box(x,4.74,s,1.065,.14,1.065,.93);
  }
  tag("tactile");
  const length=D.start-P.back,mid=(P.back+D.start)/2;
  box(.43,.002,mid,.49,.014,length,.86);
  box(-.028,.008,mid,.392,.019,length,.68);
  box(P.edge-.023,-.092,mid,.065,.18,length,.73);
  const raised=tactileRib();
  for(let i=0;i<Math.floor(length/.45);i++){
    box(-.028,.019,P.back+.45*i,.38,.005,.012,.34);
    const s=P.back+.45*i+.225;
    // Keep the original damaged section of the warning strip open.
    if(s> -1.68&&s<4.18)continue;
    for(let j=0;j<4;j++)k.put(raised,-.16+.088*j,0,s,1,1,1,.82);
  }
  tag("steps");
  // The narrow maintenance flight is the intentional route down to the rails.
  const n=D.steps,span=(D.end-D.start)/n;
  for(let i=0;i<n;i++)slab(D.left,P.edge,D.start+i*span,D.start+(i+1)*span,(i+.52)*P.bed/n,.91);
  tag("banister");
  k.caster(()=>{
    const end=(D.start+P.end)/2;
    solid(D.left-.05,.51,end,.083,1.02,.08,.63);
    for(const s of [D.start,P.end-.05])solid(D.left-.05,.51,s,.084,1.02,.08,.64);
    solid(D.left-.05,1,end,.073,.07,P.end-D.start,.72);
    for(let i=0;i<=n;i++)solid(.616,.54+i*P.bed/n,D.start+i*span,.047,1.08,.044,.71);
  });
}

function stairs({box,solid,rod,shape,block,tag,caster}){
  const width=U.far-U.near,mid=(U.far+U.near)/2,run=U.foot-U.top;
  const dx=run/U.steps,h=U.rise/U.steps;
  // Side walls close the stairwell where it leaves the platform.
  for(const s of [U.near-.11,U.far+.11]){
    tag("wall");
    const endX=s<U.near?rear:P.left-.32;
    // Neither wall projects through the daylight opening behind the stairs.
    const edge=[[U.landing,0],[endX,0],[endX,P.roof]];
    if(endX!==rear)edge.push([rear,P.roof]);
    edge.push([U.top,8.06],[U.landing,8.06]);
    shape(edge,'s',s+.11,.22);
    tag("banister");
    const e=U.foot-.16;
    block((e+U.top-.64)*.5,2.75,s+(s<mid?.3:-.3),e-U.top+.64,5.6,.07);
    block(U.foot+.108,.56,s+(s<mid?.3:-.3),.56,1.12,.074);
    caster(()=>{
      for(const y of [.18,1.07]){
        rod([e,y,s+(s<mid?.3:-.3)],[U.top,U.rise+y,s+(s<mid?.3:-.3)],.035,.61);
        rod([U.top,U.rise+y,s+(s<mid?.3:-.3)],[U.top-.64,U.rise+y,s+(s<mid?.3:-.3)],.035,.61);
      }
      for(let i=0;i<=U.steps;i+=2){
        const x=e-(e-U.top)*i/U.steps,y=i*h;
        solid(x,y+.51,s+(s<mid?.3:-.3),.04,1.14,.04,.73);
      }
    });
  }
  tag("steps");
  for(let i=0;i<U.steps;i++){
    const x=U.foot-(i+.5)*dx,y=(i+1)*h;
    const a=x-dx/2,b=x+dx/2;
    shape([[a,0],[b,0],[b,y-.024],[b-.056,y-.024],[b-.056,y],[a,y]],'s',U.far,width,.98);
    caster(()=>box(b-.024,y-.0105,mid,.064,.027,width,.71));
  }
  box((U.top+U.landing)/2,U.rise-.2,mid,U.top-U.landing,.4,width);
  // The upper stair continues through a retractable shutter at the landing.
  // Matching end edges on the flat platform, the slope and the top landing.
  tag("ceiling");
  shape([[rear,P.roof],[U.top,8.06],[U.top,8.5],[rear,P.roof+.54]],'s',U.far,width,.96);
  shape([[U.landing,U.near],[U.top,U.near],[U.top,U.far],[U.landing,U.far]],'y',8.06,.44,1,
    vents.filter(v=>v.base>7).map(rectangle));
}
export function structure(k){
  ceiling(k);platform(k);stairs(k);ventsAbove(k);
  k.tag("banister");
  k.caster(()=>k.rod([.616,1.065,D.start],[.616,P.bed+1.065,D.end],.035,.67));
}
