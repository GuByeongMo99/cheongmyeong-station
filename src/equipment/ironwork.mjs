// Stock sizes are in mm. Reusable workshop pieces facing their local +Z.
// Cast radii, reduced shanks and hollow pipe ends survive a side view.
import * as T from 'three';
import {workbench,UP,RIGHT,half,cos,sin,tau} from './foundry.mjs';
export const finish={
  signal:[.598,.118,.024,20],vermilion:[.651,.176,.036,20],mint:[.069,.174,.148,20],
  chalk:[.632,.58,.427,20],ash:[.428,.416,.357,20],navy:[.035,.078,.083,20],
  yellow:[.816,.411,.038,20],plum:[.241,.045,.022,20],slate:[.114,.146,.142,20],
  zinc:[.391,.398,.355,21],iron:[.159,.171,.163,21],black:[.056,.062,.057,21],
  strand:[.301,.209,.132,22],tow:[.123,.129,.091,22],
  oak:[.232,.119,.053,23],cedar:[.24,.126,.064,23],
  tread:[.191,.211,.197,24],grate:[.147,.152,.138,24],
  scale:[.189,.074,.041,25],rust:[.261,.094,.044,25],
  diffuse:[.741,.568,.284,26],marker:[.66,.164,.051,27],
  glazed:[.038,.062,.053,28],crete:[.314,.276,.218,29]
};
export const shade=([r,g,b,id],v)=>[v*r,v*g,v*b,id];
export const axis=(a,b)=>{
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  if(d.length()<.01)throw Error('Coincident ends');
  return new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
};
export function ironwork(reduced=false){
  const k=workbench(reduced),{turn,disc,group,panel,cord}=k,M=finish;
  // Short hardware is turned as one solid, including the worn rim and the
  // tapered tip. A broad washer/rust mark under each loaded fixing.
  function nut(x,y,z,r=12,rot=null,m=M.iron,washer=true){
    group([x,y,z],rot,()=>{
      if(washer)turn(M.scale,0,0,0,[[-.9,r*1.46,.07],[r*.196,r*1.411,.62],[r*.25,r*1.334,.84]],10);
      turn(m,0,0,0,[[washer?r*.218:-.15,r,.21],[r*.821,r,.547],[r*.934,.872*r,.87]],6);
      if(r>=11&&!reduced)turn(M.zinc,0,0,0,[[r*.902,.554*r,.16],[r*1.091,.54*r,.81]],8);
    });
  }
  function pipe(m,a,b,r,count=12,{r2=r,cap=true,lip=0}={}){
    const h=Math.hypot(...b.map((x,i)=>x-a[i]));
    const o=axis(a,b);
    const rows=lip?[[0,r-lip,.63],[lip,r,.771],[h-lip,r2,.43],[h,r2-lip,.68]]:
       [[0,r,.142],[h,r2,.17]];
    turn(m,...a,rows,count,o,cap);
  }
  function ring(m,x,y,z,r,wire,rot=null,n=20,sides=6){
    const rows=Array.from({length:sides+1},(_,i)=>{
      const a=tau*(i/sides-.25);
      return [wire*sin(a),r+wire*cos(a),.328+.334*Math.max(0,cos(a))];
    });
    turn(m,x,y,z,rows,n,rot,false);
  }
  // Slotted and bent members lie between their two true pivot points.
  function bar(m,a,b,w,h,r=3,bevel=.86,spin=0,seg=2){
    const l=Math.hypot(...b.map((x,i)=>x-a[i]));
    group(a,axis(a,b),()=>panel(m,0,0,l*.5,w,h,l,r,bevel,spin?[0,0,spin]:null,{seg}));
  }
  function shoe(x,y,z,w,h,d,radius=19,m=M.iron,n=4){
    group([x,y,z],UP,()=>{
      panel('rubber',0,0,2.4,w+3,h+3,5,radius,.82,null,{seg:3});
      panel(m,0,0,4+d*.5,w,h,d,radius,2.84,null,{grid:74,seg:3});
      if(n)for(const side of [-1,1])for(const dir of n===2?[0]:[-1,1]){
        const r=Math.min(15,w*.059);
        nut(side*(w*.5-r*1.926),dir*(h*.5-r*1.918),d+4,r,null,M.zinc);
      }
    });
  }
  // A closed stadium chain link. Parallel transport avoids a seam or a
  // twist. Alternate links really pass through one another's openings.
  function link(m,x,y,z,len,r,wire,slope,roll=0){
    const path=[];
    const straight=(len-2*r)*.5;
    for(const sign of [1,-1])for(let i=0;i<=6;i++){
      const a=half*(i/3-1);
      path.push([sign*(straight+r*cos(a)),sign*r*sin(a),0]);
    }
    path.push(path[0]);
    group([x,y,z],[roll,0,slope,'ZXY'],()=>cord(m,path,wire,6,1,'link'));
  }
  function chain(m,x,y,z,span,sag,n,rad=5){
    const pitch=span/n;
    const height=t=>-4*sag*t*(1-t);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,dy=4*sag*(2*t-1)/n;
      const angle=Math.atan2(dy,pitch);
      link(j%6===1?M.scale:m,x+span*t,y+height(t),z,
        Math.hypot(dy,pitch)+rad*2.06,rad*2.639,rad,angle,j%2?half-.21:.17);
    }
  }
  function gusset(m,x,y,z,w,h,t,rot){
    group([x,y,z],rot,()=>{
      const q=[[0,0],[w,0],[w,h*.16],[w*.22,h],[0,h]];
      for(let i=0;i<q.length;i++){
        const [a,b]=q[i],[c,d]=q[(i+1)%q.length],L=Math.hypot(c-a,d-b);
        const v=(u,y,f)=>k.vertex(m,u,y,f,(d-b)/L,(a-c)/L,0,.84);
        k.quad(v(a,b,-t*.5),v(c,d,-t*.5),v(c,d,t*.5),v(a,b,t*.5));
      }
      for(const j of [-1,1]){
        const p=(j>0?q:[...q].reverse()).map(([a,b])=>k.vertex(m,a,b,j*t*.5,0,0,j,.21));
        for(let i=2;i<p.length;i++)k.ids.push(p[0],p[i-1],p[i]);
      }
    });
  }
  // A swept bend with explicit sections at tangencies. Uniformly spaced
  // Catmull samples lose both short elbows on a several-metre ladder.
  function sweep(m,path,radius,n=12){
    const N=reduced?Math.max(6,n>>1):n;
    let previous,axisU,axisV,length=0;
    for(let i=0;i<path.length;i++){
      const here=new T.Vector3(...path[i]);
      const a=i?here.clone().sub(new T.Vector3(...path[i-1])):null;
      const b=i+1<path.length?new T.Vector3(...path[i+1]).sub(here):null;
      if(i)length+=a.length();
      const t=a&&b?a.normalize().add(b.normalize()).normalize():(a||b).normalize();
      if(!axisU)axisU=new T.Vector3(...(Math.abs(t.x)<.96?[1,0,0]:[0,1,0]));
      axisV=new T.Vector3().crossVectors(t,axisU).normalize();
      axisU.crossVectors(axisV,t).normalize();
      const r=typeof radius==='function'?radius(i):radius;
      const ring=[];
      for(let j=0;j<N;j++){
        const v=axisU.clone().multiplyScalar(cos(j*tau/N)).addScaledVector(axisV,sin(j*tau/N));
        const p=here.clone().addScaledVector(v,r);
        ring.push(k.vertex(m,p.x,p.y,p.z,v.x,v.y,v.z,.179,j/N,length*.001));
      }
      if(i)for(let j=0;j<N;j++){
        const b=(j+1)%N;
        k.quad(previous[j],previous[b],ring[b],ring[j]);
      }
      previous=ring;
    }
    k.profileRun('sweep',path.length,N);
  }
  const complete=k.finish;
  k.finish=name=>{
    const geometry=complete(name);
    geometry.userData.structural=true;
    return geometry;
  };
  return Object.assign(k,{pipe,nut,shoe,ring,bar,chain,link,gusset,sweep});
}
