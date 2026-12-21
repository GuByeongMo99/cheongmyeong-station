import {SURF,dark,add} from './skyline-mesh.mjs';
const {BOXCAR,METAL,CAST,MARKING}=SURF;
const steel=0x847f71,hinge=0x56483f,iron=0x4e4d49,seal=0x272623,oxide=0x663c29;
const pylon=0x7f7665,porcelain=0xa8a998;
export function container(g,f,s,x,y,z,tint,id,small){
  const box=(a,b,c,...data)=>g.box(f,x+a,y+b,z+c,...data);
  const point=(a,b,c)=>f(x+a,y+b,z+c);
  const deep=z<0,lock=dark(tint,1.126);
  // Four cast corner blocks and two rolled channels stand proud of the
  // corrugated sheet. Stack loads go through the corners, never the roof.
  box(0,0,0,12.023,2.434,2.457,tint,BOXCAR,1,1,id);
  for(const v of [-1,1]){
    box(0,v*1.227,0,12.137,.154,2.533,dark(tint,v>0?1.04:.789),METAL);
    box(6.015*v,0,1.196,.167,2.584,.158,lock,METAL);
    if(!deep){
      if(!small)for(const k of [-1,1])box(v*6.021,k*1.205,1.201,.198,.206,.214,iron,METAL);
      box(v*6.021,0,-1.19,.151,2.577,.141,lock,METAL);
    }
  }
  if(deep&&small)return;
  // On the end facing the mooring, two real doors have a visible gap
  // through to the centre seal. Each hinge and locking bar is offset.
  const n=s>0?-1:1;
  for(const v of [-1,1]){
    box(n*6.032,0,.571*v,.091,2.312,1.082,dark(tint,.856),METAL);
    for(const u of small||deep?[.641]:[.339,.93]){
      box(n*6.12,0,v*u,.077,2.296,.066,steel,METAL);
      if(!deep)for(const h of [-.934,.937])box(n*6.127,h,v*u,.126,.137,.18,iron,METAL);
    }
    if(!deep){
      box(n*6.162,-.583,v*.642,.077,.064,.645,steel,METAL);
      if(!small)for(const h of [-.861,.014,.918])box(n*6.081,h,v*1.056,.143,.118,.316,hinge,METAL);
    }
  }
  if(!deep){
    const i=(id+Number(tint%5))%4,v=(13*id+Math.floor(tint/65536))%7;
    const sign=[-3.486,.027,2.75,-3.882,-.569,2.828,-3.13][v];
    const width=[3.17,4.324,2.837,2.593,3.527,3.027,3.48][v];
    if(v!==2)box(sign,.553-.207*(v%4),1.239,width,width*.245,.075,dark(tint,.712+v*.041),MARKING,1,1,22+i,METAL);
    const side=sign>2?-1:1,label=side*4.856,yLabel=.691-(v%3===1?.987:0);
    box(label,yLabel,1.248,.926,.694,.063,0xa29679,METAL);
    if(!small)for(let j=0;j<3;j++)box(label-.05+j*.041,yLabel+.178-j*.162,1.295,.712-j*.081,.069,.049,0x383537,METAL);
  }
}

export function freightEdge(g,f,j,x,withFender,small){
  const p=(a,b,c)=>f(x+a,b,c);
  const rod=(a,b,d,c,n=5)=>g.tube(p(...a),p(...b),d,c,METAL,n);
  g.box(f,x,2.973,11.171,5.55,.276,.274,0x58514a,METAL);
  g.box(f,x,2.461,11.261,.648,1.338,.431,iron,METAL);
  g.box(f,x,2.438,11.581,.517,1.173,.37,seal,METAL);
  g.tube(p(0,3.891,10.5),p(0,4.181,10.5),.463,hinge,METAL,8,.452,true);
  if(j===10||j===0)return;
  g.tube(p(0,3.121,10.5),p(0,3.312,10.5),.613,iron,METAL,8,.487,true);
  if(withFender&&!small){
    const at=a=>[.573+.542*Math.cos(a),2.627+.542*Math.sin(a),11.68];
    for(let i=0;i<10;i++)rod(at(i*Math.PI/5),at((i+1)*Math.PI/5),.182,seal,5);
    for(const side of [-1,1]){
      const a=at(Math.PI*.5+side*.463);
      rod(a,[side*.318,3.56,10.521],.06,oxide);
    }
  }else if(withFender)rod([.34,3.22,11.432],[.34,2.05,11.493],.423,seal,8);
  if(j===3||j===7){
    const c=j===3?2.341:-2.27;
    for(const v of [-1,1]){
      const x=c+.424*v;
      rod([x,1.724,11.632],[x,3.818,11.632],.063,oxide);
      rod([x,3.818,11.632],[x,3.818,10.871],.063,steel);
      rod([x,3.818,10.871],[x,3.131,10.871],.063,steel);
    }
    for(let i=0;i<5;i++)rod([c-.43,2.151+i*.328,11.632],[c+.43,2.151+i*.328,11.632],.048,steel,4);
  }
}

export function transformer(g,f,j,lean,h,head,small){
  const poleAt=y=>lean*(y-1.44)/(h-1.44);
  const tube=(a,b,r,c=hinge,n=4)=>g.tube(f(...a),f(...b),r,c,METAL,n);
  const box=(...args)=>g.box(f,...args);
  for(const x of [-1,1]){
    tube([lean,h-1.213,0],[lean,h-.36,1.248*x],.062,steel);
    if(!small)for(const t of [-.174,-.041,.087]){
      const p=add(head,[0,t,1.425*x]);
      g.tube(p,add(p,[0,.046,0]),.214,porcelain,METAL,6,.177,true);
    }
  }
  if(j%3!==0)return;
  const X=poleAt(h-2.091);
  const can=y=>f(X,y,.856);
  const housing=0x666d5e;
  g.tube(can(h-2.554),can(h-1.209),.62,housing,METAL,10,.631,true);
  for(const y of [h-1.303,h-2.498]){
    g.tube(can(y),can(y+.088),.713,steel,METAL,10,.707,true);
  }
  box(X,h-2.653,.598,1.638,.231,1.868,iron,METAL);
  for(const q of [-1,1]){
    const a=X+q*.414;
    tube([a,h-1.201,.975],[a,h-.856,.975],.103,porcelain);
    tube([a,h-.856,.975],[lean,h-.14,q*1.427],.031,seal);
    tube([X,h-3.736,0],[a,h-2.571,1.084],.082,steel);
    tube([a,h-2.048,1.146],[a,h-2.018,1.478],.107,iron);
    for(const z of [1.24,.961,.684,.387])box(X+q*.591,h-1.903,z,.237,.947,.109,iron,METAL);
  }
  box(X,h-1.796,1.503,.361,.274,.047,0xbfa362,METAL);
  if(!small){
    for(const y of [h-3.497,h-4.91,h-7.22])box(poleAt(y),y,0,.436,.129,.574,oxide,METAL);
    tube([X,h-2.129,.363],[poleAt(3),2.786,.239],.061,seal);
  }
}
