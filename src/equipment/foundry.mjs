// All working drawings are in millimetres. +Z faces the operator. Metal
// folds, rubber lips and ceramic tapers have independent cross sections.
import * as T from 'three';
export const {sin,cos,PI,sqrt,hypot,min,max,abs,pow}=Math;
export const half=PI/2,tau=2*PI;
export const UP=[-half,0,0],DOWN=[half,0,0],RIGHT=[0,half,0],LEFT=[0,-half,0],BACK=[0,PI,0];
export const coat={
  // Linear reflectance, surface family
  bakelite:[.025,.023,.018,0],tyre:[.014,.016,.016,0],rubber:[.031,.036,.038,0],rubbed:[.069,.073,.071,0],
  night:[.004,.005,.006,0],ebony:[.011,.010,.008,0],coal:[.043,.046,.044,0],canvas:[.071,.073,.055,12],
  slate:[.092,.123,.125,2],graphite:[.044,.061,.062,2],blue:[.025,.079,.099,2],
  aluminium:[.487,.5,.486,1],steel:[.236,.252,.248,1],nickel:[.474,.447,.372,1],gun:[.097,.106,.102,1],
  chrome:[.568,.581,.531,1],brass:[.511,.301,.097,1],copper:[.363,.147,.063,1],
  oxidized:[.167,.101,.063,3],brown:[.142,.063,.023,2],ferric:[.213,.043,.017,2],
  flax:[.609,.515,.34,2],cream:[.761,.679,.504,2],ceramic:[.728,.698,.581,4],chalk:[.63,.592,.489,0],
  white:[.724,.727,.682,0],yellow:[.735,.381,.041,2],honey:[.533,.223,.019,2],orange:[.762,.184,.017,2],
  red:[.47,.033,.014,2],teal:[.041,.179,.143,2],sea:[.081,.241,.187,2],jade:[.049,.13,.112,2],
  mint:[.122,.221,.187,2],olive:[.123,.166,.105,2],latch:[.152,.154,.127,1],midnight:[.021,.043,.043,2],
  glass:[.022,.036,.033,4],pilot:[1,.347,.044,5],alert:[.947,.282,.016,6],ivory:[.614,.579,.467,4],
  mesh:[.126,.134,.124,11],silverMesh:[.382,.38,.336,11],web:[.027,.029,.026,12],web2:[.101,.073,.049,12],
  vinyl:[.031,.068,.063,13],saddle:[.214,.078,.03,13],gum:[.15,.057,.029,13],
  cork:[.197,.093,.039,14],wood:[.259,.117,.041,14],box:[.371,.204,.091,15],blackPaint:[.024,.027,.028,2]
};
export const pigment=m=>typeof m==='string'?coat[m]:m;
const V=(...a)=>new T.Vector3(...a),zero=[0,0,0];
const sections=new Map();
function circle(count){
  if(!sections.has(count))sections.set(count,Array.from({length:count},(_,i)=>[cos(tau*i/count),sin(tau*i/count)]));
  return sections.get(count);
}
// Geometry analysis at build time needs the row boundaries of wires,
// tubes and chain links. No tag attributes or second set of points needs
// to be shipped. A disabled recorder allocates nothing in the player.
let recorder=null;
export function traceProfiles(build){
  const earlier=recorder,runs=[];
  try{recorder=runs;return {g:build(),runs}}
  finally{recorder=earlier}
}
export function workbench(reduced=false){
  // Keep the live representation compact even during assembly. Every
  // finished attribute gets its own right-sized buffer. The temporary
  // arrays belong to one drawing, so separate and nested jobs are safe.
  let capacity=2048,vertices=0,corners=0;
  let p=new Float32Array(capacity*3),n=new Float32Array(capacity*3),
    c=new Float32Array(capacity*4),extras=new Float32Array(capacity*2),uv=new Float32Array(capacity*2);
  let index=new Uint32Array(capacity*5);
  function grow(a){
    const b=new a.constructor(a.length*2);
    b.set(a);return b;
  }
  const ids={push(a,b,d){
    if(corners+3>index.length)index=grow(index);
    index[corners++]=a;index[corners++]=b;index[corners++]=d;
  }};
  const features={};
  let plank;
  function markSection(id){features[id]=vertices}
  function profileRun(kind,rows,sides,stride=sides){
    if(recorder)recorder.push({kind,rows,sides,stride,start:vertices-rows*stride,end:vertices});
  }
  // Lock the outline of a small load-bearing part independently of the
  // entire model. An eye on a two-metre board is only a few cm wide.
  function fixture(draw){
    const start=vertices;
    draw();
    if(recorder)recorder.push({kind:'fixture',start,end:vertices});
  }
  const world=new T.Matrix4(),q=new T.Quaternion(),vp=V(),vn=V();
  const colorId=k=>typeof k==='string'?coat[k]:k;
  function group(o,rot,build){
    const old=world.clone();
    if(rot?.isQuaternion)q.copy(rot);
    else q.setFromEuler(new T.Euler(...(rot||zero)));
    world.multiply(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(...o));
    build();world.copy(old);
  }
  function vertex(m,x,y,z,a,b,d,wear=0,u=0,v=0,art=0){
    const offset=vertices,s=colorId(m);
    if(!s)throw Error('Unknown coating '+m);
    vp.set(x,y,z).applyMatrix4(world);
    vn.set(a,b,d).transformDirection(world);
    if(offset===capacity){
      capacity*=2;p=grow(p);n=grow(n);c=grow(c);extras=grow(extras);uv=grow(uv);
    }
    const i=offset*3,j=offset*4,k=offset*2;
    p[i]=vp.x*.001;p[i+1]=vp.y*.001;p[i+2]=vp.z*.001;
    n[i]=vn.x;n[i+1]=vn.y;n[i+2]=vn.z;
    c[j]=s[0];c[j+1]=s[1];c[j+2]=s[2];c[j+3]=s[3];
    // Record grain in the board before the containing frame turns. One
    // metre in UV stays one metre even on diagonal braces and arm rests.
    if(plank&&!art){
      const {axis,s,t}=plank;
      u=s+.001*(axis===2?z:axis===1?y:x);
      v=t+.001*(axis===2?x+.323*y:axis===1?x+.323*z:y+.323*z);
    }
    extras[k]=wear;extras[k+1]=art;uv[k]=u;uv[k+1]=v;
    vertices++;
    return offset;
  }
  const quad=(a,b,d,e)=>{
    if(corners+6>index.length)index=grow(index);
    index[corners++]=a;index[corners++]=b;index[corners++]=d;
    index[corners++]=a;index[corners++]=d;index[corners++]=e;
  };
  function plane(m,x,y,z,w,h,art=0,rot,step=0,fn){
    group([x,y,z],rot,()=>{
      const a=step&&!reduced?Math.ceil(w/step):1,b=step&&!reduced?Math.ceil(h/step):1;
      for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){
        const u=i/a,v=j/b,delta=fn?fn(u,v):zero;
        const id=vertex(m,(u-.5)*w+delta[0],(v-.5)*h+delta[1],delta[2],0,0,1,0,u,1-v,art);
        if(i*j)quad(id-a-2,id-a-1,id,id-1);
      }
    });
  }
  // A radiused perimeter sampled exactly at its straight/curved tangencies.
  // Rows may travel back in depth to fold a lip or leave an open well.
  function loft(m,x,y,rows,opt={}){
    const {cap=true,art=0}=opt;
    const seg=reduced?min(2,opt.seg||3):opt.seg||4;
    const grid=reduced?0:opt.grid||0;
    const [nx,ny]=[1,2].map(d=>grid?max(1,Math.ceil(max(...rows.map(r=>r[d]-2*r[3]))/grid)):1);
    const at=[];
    for(let i=0;i<4;i++){
      for(let j=0;j<=seg;j++){
        const a=half*(i+j/seg);
        at.push([.5*(i===1||i===2?-1:1),.5*(i>1?-1:1),cos(a),sin(a)]);
      }
      const count=i%2?ny:nx;
      for(let k=1;k<count;k++){
        const f=k/count;
        at.push(i===0?[.5-f,.5,0,1]:i===1?[-.5,.5-f,-1,0]:i===2?[f-.5,-.5,0,-1]:[.5,f-.5,1,0]);
      }
    }
    const length=at.length;
    const xy=([z,w,h,r,wear,dx=0,dy=0],[px,py,a,b])=>[dx+(w-2*r)*px+r*a,dy+(h-2*r)*py+r*b];
    let previous=0;
    for(let j=0;j<rows.length;j++){
      const row=rows[j],start=vertices,prev=rows[j-1],next=rows[j+1];
      for(const pt of at){
        const [,,a,b]=pt,[cx,cy]=xy(row,pt);
        let radial=0,axial=0;
        for(const r of [prev,next])if(r){
          const [rx,ry]=xy(r,pt),dz=r[0]-row[0],dr=(rx-cx)*a+(ry-cy)*b;
          const inv=(r===prev?-1:1)/(hypot(dz,dr)||1);
          radial+=dz*inv;axial-=dr*inv;
        }
        vertex(m,x+cx,y+cy,row[0],a*radial,b*radial,axial,row[4]||0);
      }
      if(j)for(let i=0;i<length;i++){
        const k=(i+1)%length;
        quad(previous+i,previous+k,start+k,start+i);
      }
      previous=start;
    }
    // Flat faces have their own hard normals and an interior grid so a
    // flange, handle or button can cast a very local contact shadow.
    if(cap)for(const front of [-1,1]){
      if(cap==='front'&&front<0||cap==='back'&&front>0)continue;
      const [z,w,h,r,,dx=0,dy=0]=front<0?rows[0]:rows.at(-1);
      const start=vertices;
      const add=(px,py)=>vertex(m,x+dx+px,y+dy+py,z,0,0,front,0,px/w+.5,.5-py/h,front>0?art:0);
      if(grid){
        const a=w/2-r,b=h/2-r;
        for(let j=0;j<=ny+2;j++)for(let i=0;i<=nx+2;i++){
          const innerX=i>0&&i<=nx+1,innerY=j>0&&j<=ny+1;
          const px=innerX?a*((i-1)*2/nx-1):i===0?-w/2:w/2;
          const py=innerY?b*((j-1)*2/ny-1):j===0?-h/2:h/2;
          const k=add(px,py);
          if(i*j&&((j>1&&j<=ny+1)||(i>1&&i<=nx+1))){
            if(front>0)quad(k-nx-4,k-nx-3,k,k-1);
            else quad(k-1,k,k-nx-3,k-nx-4);
          }
        }
        for(let side=0;side<4;side++){
          const ox=side===1||side===2?-a:a,oy=side>1?-b:b;
          const i=add(ox,oy);
          for(let j=0;j<=seg;j++){
            const t=half*(side+j/seg),k=add(ox+cos(t)*r,oy+sin(t)*r);
            if(j)front>0?ids.push(i,k-1,k):ids.push(i,k,k-1);
          }
        }
      }else{
        add(0,0);
        for(const pt of at)add(...xy([0,w,h,r],pt));
        for(let i=0;i<length;i++){
          const a=start+1+i,b=start+1+(i+1)%length;
          if(front>0)ids.push(start,a,b);else ids.push(start,b,a);
        }
      }
    }
  }
  function panel(m,x,y,z,w,h,t,r=1,b=0,rot,opt={}){
    const draw=()=>{
      const bevel=min(.493*t,.984*r,b),a=-t*.5,e=t*.5;
      const rows=bevel>.01?[
        [a,w-2*bevel,h-2*bevel,r-bevel,.37],
        [a+.296*bevel,w-.564*bevel,h-.564*bevel,r-.282*bevel,.94],
        [a+bevel,w,h,r,.32],[e-bevel,w,h,r,.32],
        [e-.296*bevel,w-.564*bevel,h-.564*bevel,r-.282*bevel,1],
        [e,w-2*bevel,h-2*bevel,r-bevel,.42]
      ]:[[a,w,h,r,.44],[e,w,h,r,.57]];
      if(colorId(m)[3]===23){
        const frame=world.elements;
        const key=.0234*frame[12]+.02963*frame[13]+.014274*frame[14];
        const [s,cross]=opt.plank||[.388*sin(key*1.39),.459*cos(key*.761)];
        plank={axis:t>max(w,h)?2:h>w?1:0,s,t:cross};
      }
      loft(m,0,0,rows,opt);
      plank=null;
    };
    group([x,y,z],rot,draw);
  }
  function rim(m,x,y,z,w,h,r,depth,wall,bevel=1,rot,seg=5){
    const b=min(bevel,.47*wall,.94*depth);
    const row=(s,i,wear)=>[s,w-2*i,h-2*i,max(.17,r-i),wear];
    group([x,y,z],rot,()=>loft(m,0,0,[row(0,0,.13),row(depth-b,0,.38),row(depth-.18*b,.29*b,.96),
      row(depth,b,.37),row(depth,wall-b,.19),row(depth-.276*b,wall-.18*b,.47),
      row(depth-b,wall,.15),row(0,wall,0)],{cap:false,seg}));
  }
  function turn(m,x,y,z,rows,count=24,rot,cap=true,profile){
    group([x,y,z],rot,()=>{
      const seq=circle(reduced&&!profile?max(6,Math.floor(count*.6)):count);
      const len=seq.length;
      let last;
      for(let i=0;i<rows.length;i++){
        const [h,r,wear=0]=rows[i],start=vertices;
        let R=0,Z=0;
        for(const j of [i-1,i+1])if(rows[j]){
          const dz=rows[j][0]-h,dr=rows[j][1]-r;
          const sign=(j<i?-1:1)/(hypot(dz,dr)||1);
          R+=dz*sign;Z-=dr*sign;
        }
        for(let j=0;j<len;j++){
          const [a,b]=seq[j],k=profile?profile(j,i):[0,0],s=r+k[0];
          vertex(m,a*s,b*s,h,(a-b*k[1])*R,(b+a*k[1])*R,Z,wear,j/len,h*.025);
        }
        if(i)for(let j=0;j<len;j++){
          const k=(j+1)%len;quad(last+j,last+k,start+k,start+j);
        }
        last=start;
      }
      profileRun('turn',rows.length,len);
      if(cap)for(const d of [-1,1]){
        const [h,r]=d===1?rows.at(-1):rows[0],start=vertices;
        for(const [a,b] of seq)vertex(m,a*r,b*r,h,0,0,d,0,.5+.5*a,.5-.5*b);
        for(let j=2;j<len;j++)if(d===1)ids.push(start,start+j-1,start+j);else ids.push(start,start+j,start+j-1);
      }
    });
  }
  function disc(m,x,y,z,r,h,rot,count=24,b=.47){
    b=min(b,.44*h,.42*r);
    turn(m,x,y,z,[[0,r,.11],[h-b,r,.31],[h-b*.2,r-.36*b,.86],[h,r-b,.18]],count,rot);
  }
  function cord(m,list,radius,n=8,steps=3,kind='cord'){
    const curve=new T.CatmullRomCurve3(list.map(pt=>V(...pt)));
    const along=max(3,Math.ceil((list.length-1)*steps*(reduced?.56:1)));
    const across=reduced?max(4,Math.floor(n*.6)):n;
    const frames=curve.computeFrenetFrames(along,false);
    const a=V();
    for(let i=0;i<=along;i++){
      const t=i/along,center=curve.getPointAt(t),r=typeof radius==='function'?radius(t):radius;
      for(let k=0;k<=across;k++){
        const f=k/across;
        a.copy(frames.normals[i]).multiplyScalar(cos(tau*f)).addScaledVector(frames.binormals[i],sin(tau*f));
        const id=vertex(m,center.x+r*a.x,center.y+r*a.y,center.z+r*a.z,a.x,a.y,a.z,.17,f,t);
        if(i*k)quad(id-across-2,id-across-1,id,id-1);
      }
    }
    profileRun(kind,along+1,across,across+1);
  }
  function screw(x,y,z,r=3,rot,m='nickel',cross=true){
    group([x,y,z],rot,()=>{
      const h=.52*r;
      disc('ebony',0,0,0,1.193*r,.135*r,null,14,.19);
      turn(m,0,0,0,[[.084*r,.999*r],[.61*h,r,.62],[.925*h,.782*r,.94],[h,.636*r]],14);
      if(!reduced){
        const angle=sin(x*.167+y*.71+z*.31)*1.664;
        for(let j=0;j<=(cross?1:0);j++)
          panel('night',0,0,h+j*.018,r*(cross?1.196:1.644),.235*r,.101*r,.099*r,.019,[0,0,angle+j*half],{seg:1});
      }
    });
  }
  function finish(name){
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',p,3],['normal',n,3],['alloy',c,4],['stamp',extras,2],['uv',uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(data.subarray(0,vertices*size),size));
    g.userData.features=features;
    const elements=index.subarray(0,corners);
    const array=vertices<=65535?new Uint16Array(elements):new Uint32Array(elements);
    g.setIndex(new T.BufferAttribute(array,1));g.name=name;g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  return {reduced,group,plane,loft,panel,rim,turn,disc,cord,screw,finish,vertex,quad,ids,markSection,profileRun,fixture};
}
