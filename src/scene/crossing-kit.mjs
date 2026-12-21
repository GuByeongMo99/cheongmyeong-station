// Local axes are metres away from the lookout, up and across to its right.
// A 180° rotation maps [d, y, s] to the station's [-d, y, -s]. Geometry is
// static. Adjacent surfaces share one indexed buffer per visible reach.
import * as T from 'three';
export const {sin,cos,hypot,PI,abs,sqrt,min,max,pow}=Math;
export const TAU=2*PI,clamp=(v,a=0,b=1)=>min(b,max(a,v));
export const plus=([x,y,z],[i,j,k])=>[x+i,y+j,z+k];
export const minus=([x,y,z],[i,j,k])=>[x-i,y-j,z-k];
export const mul=([x,y,z],k)=>[x*k,y*k,z*k];
export const dot=([x,y,z],[i,j,k])=>x*i+y*j+z*k;
export const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
export const lerp=([x,y,z],[i,j,k],k0)=>[x+(i-x)*k0,y+(j-y)*k0,z+(k-z)*k0];
export const norm=v=>mul(v,1/(hypot(...v)||1));
export const white=[.82,.799,.723];
export const world=(d,y,s)=>[d,y,s];
export function frame(o,D,Y,S){
  return (d,y,s)=>[o[0]+d*D[0]+y*Y[0]+s*S[0],o[1]+d*D[1]+y*Y[1]+s*S[1],o[2]+d*D[2]+y*Y[2]+s*S[2]];
}
// Right handed axes in the local road frame. Keep the body of a vehicle
// rigid even where the pavement beneath it has failed.
export function body(o,yaw,pitch=0,roll=0){
  const c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch),f=cos(roll),g=sin(roll);
  const d=[c*a,b,s*a],y=[-c*b,a,-s*b],w=[-s,0,c];
  return frame(o,d,plus(mul(y,f),mul(w,g)),minus(mul(w,f),mul(y,g)));
}
export const K={
  CEMENT:0,IRON:1,RUST:2,ASPHALT:3,PAINT:4,RUBBER:5,GLASS:6,LENS:7,
  QUARRY:8,WOOD:9,FOLIAGE:10,MARK:11,SIGN:12,INSTRUMENT:13,CABLE:14,
  TIN:15,PLANT:16,FOAM:17,BODYWORK:60,CLOTH:61,SLATTED:62,COMPOSITE:63,SEAT:64,DECKING:65,BARK:66,
  SCREEN_GLASS:67,SIDE_GLASS:68,OPTIC_GLASS:69,
  BACK_GLASS:70,CARGO_SHEET:71
};
export const color=(kind,rgb,shade=1)=>[kind,rgb[0]*shade,rgb[1]*shade,rgb[2]*shade];
export const tone=([kind,r,g,b],shade)=>[kind,r*shade,g*shade,b*shade];
export const steel=color(K.IRON,[.34,.334,.305]),age=color(K.RUST,[.232,.099,.05]),
  stone=color(K.CEMENT,[.34,.318,.272]),dry=color(K.CEMENT,[.405,.389,.337]),
  tar=color(K.ASPHALT,[.064,.061,.054]),char=color(K.CABLE,[.035,.034,.029]),
  amber=color(K.PAINT,[.739,.337,.042]),ivory=color(K.PAINT,[.72,.682,.589]),
  tire=color(K.RUBBER,[.022,.022,.022]),slate=color(K.TIN,[.139,.221,.208]),
  lamp=color(K.LENS,[.747,.611,.421]),red=color(K.LENS,[.596,.028,.009]),
  glass=color(K.GLASS,[.023,.049,.05]),dark=color(K.RUBBER,[.007,.0085,.009]);
const pack=v=>Math.round(255*sqrt(clamp(v)));
const n8=v=>Math.round(clamp(v,-1,1)*127);
const axisY=[0,1,0],axisD=[1,0,0];
const caches=new Map();
function circle(n){
  if(!caches.has(n))caches.set(n,Array.from({length:n},(_,j)=>[cos(TAU*j/n),sin(TAU*j/n)]));
  return caches.get(n);
}
export function builder(){
  const regions=[];
  let points=[],normal=[],attribute=[],coords=[],indices=[];
  function vertex(p,n,m,u=0,v=0){
    const i=points.length/3;
    points.push(-p[0],p[1],-p[2]);
    normal.push(n8(-n[0]),n8(n[1]),n8(-n[2]));
    attribute.push(pack(m[1]),pack(m[2]),pack(m[3]),m[0]);
    coords.push(Math.round(u*65535),Math.round(v*65535));
    return i;
  }
  function triangle(m,a,b,c){
    const n=norm(cross(minus(b,a),minus(c,a)));
    if(n[0]===0&&n[1]===0&&n[2]===0)return;
    indices.push(vertex(a,n,m),vertex(b,n,m),vertex(c,n,m));
  }
  function quad(m,a,b,c,d,uv=null){
    const n=norm(cross(minus(b,a),minus(d,a)));
    if(n[0]===0&&n[1]===0&&n[2]===0)return;
    const u0=uv?uv[0]:0,v0=uv?uv[1]:0,u1=uv?uv[2]:0,v1=uv?uv[3]:0;
    const ia=vertex(a,n,m,u0,v0),ib=vertex(b,n,m,u1,v0),ic=vertex(c,n,m,u1,v1),id=vertex(d,n,m,u0,v1);
    indices.push(ia,ib,ic,ia,ic,id);
  }
  // A smooth, indexed tube swept along an arc. Consecutive stations
  // share a section, including the seam all the way around each tube.
  function sweep(m,steps,n,section){
    let prev;
    for(let j=0;j<=steps;j++){
      const ring=[];
      for(let i=0;i<n;i++){
        const [p,normal]=section(j/steps,TAU*i/n);
        ring.push(vertex(p,normal,m));
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        indices.push(prev[i],ring[i],ring[k],prev[i],ring[k],prev[k]);
      }
      prev=ring;
    }
  }
  // A wound, convex cap. Project an optional print into the cap itself,
  // so the lettering and the steel never compete for the same depth.
  function face(m,points,N,uv=[]){
    const start=vertex(points[0],N,m,...(uv[0]||[]));
    for(let i=1;i<points.length;i++){
      const k=vertex(points[i],N,m,...(uv[i]||[]));
      if(i>=2)indices.push(start,k-1,k);
    }
  }
  function strip(m,a,b,closed=false){
    const count=a.length;
    for(let i=closed?0:1;i<count;i++){
      const j=(i+count-1)%count;
      quad(m,a[j],a[i],b[i],b[j]);
    }
  }
  function box(m,T,d,y,s,l,h,w){
    const a=d-l*.5,b=d+l*.5,c=y-h*.5,e=y+h*.5,start=s-w*.5,end=s+w*.5;
    const p=T(a,c,start),q=T(a,e,start),r=T(b,e,start),t=T(b,c,start),
      P=T(a,c,end),Q=T(a,e,end),R=T(b,e,end),U=T(b,c,end);
    quad(m,p,q,r,t);quad(m,U,R,Q,P);
    quad(m,p,P,Q,q);quad(m,t,r,R,U);
    quad(m,q,Q,R,r);quad(m,p,t,U,P);
  }
  function beam(m,a,b,w,h=w){
    const dir=minus(b,a),length=hypot(...dir);
    if(length<.0001)return;
    const d=mul(dir,1/length),wAxis=norm(cross(d,abs(d[1])>.9?axisD:axisY));
    box(m,frame(lerp(a,b,.5),d,cross(wAxis,d),wAxis),0,0,0,length,h,w);
  }
  function tube(m,a,b,ra,rb=ra,n=5,cap=false){
    const d=norm(minus(b,a));
    if(!d[0]&&!d[1]&&!d[2])return;
    const u=norm(cross(d,abs(d[1])>.9?axisD:axisY)),v=cross(d,u);
    const start=points.length/3;
    for(const [i,j] of circle(n)){
      const N=[u[0]*i+v[0]*j,u[1]*i+v[1]*j,u[2]*i+v[2]*j];
      vertex(plus(a,mul(N,ra)),N,m);
      vertex(plus(b,mul(N,rb)),N,m);
    }
    for(let k=0;k<n;k++){
      const l=start+k*2,r=start+((k+1)%n)*2;
      indices.push(l,r,l+1,r,r+1,l+1);
    }
    if(cap)for(const [w,r,sign] of [[a,ra,-1],[b,rb,1]]){
      if(cap==='front'&&sign<0||cap==='back'&&sign>0)continue;
      const from=points.length/3,N=mul(d,sign);
      for(const [i,j] of circle(n))vertex(plus(w,plus(mul(u,i*r),mul(v,j*r))),N,m);
      for(let k=2;k<n;k++){
        if(sign<0)indices.push(from,from+k,from+k-1);
        else indices.push(from,from+k-1,from+k);
      }
    }
  }
  function string(m,path,r,sides=4){
    for(let j=1;j<path.length;j++)tube(m,path[j-1],path[j],r,r,sides);
  }
  // One closed, irregular canopy with continuous normals and lighter tips.
  // The lobe remains a volume in the reflection and from either direction.
  function crown(m,center,w,h,d,r){
    const n=6,spin=r()*TAU;
    const bottom=vertex(plus(center,[0,-h,0]),[0,-1,0],tone(m,.38));
    const top=vertex(plus(center,[0,h,0]),[0,1,0],tone(m,1.13));
    const addRing=(layer)=>{
      const start=points.length/3;
      for(let i=0;i<n;i++){
        const t=TAU*i/n+spin+.226*layer;
        const length=.691+.373*r(),x=cos(t)*length,z=sin(t)*length;
        const y=(.192+.427*r())*layer;
        const N=norm([x/w,y/h,z/d]);
        vertex(plus(center,[x*w,y*h,z*d]),N,tone(m,.797+.311*y+.391*(r()-.5)));
      }
      return start;
    };
    const lower=addRing(-1),upper=addRing(1);
    for(let j=0;j<n;j++){
      const i=(j+1)%n;
      indices.push(bottom,lower+j,lower+i,top,upper+i,upper+j,
        lower+j,upper+j,upper+i,lower+j,upper+i,lower+i);
    }
  }
  function chunk(name){
    if(!indices.length)return;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
    geometry.setAttribute('pigment',new T.Uint8BufferAttribute(attribute,4,true));
    geometry.setAttribute('printing',new T.Uint16BufferAttribute(coords,2,true));
    geometry.setIndex(indices);
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    geometry.name=name;regions.push(geometry);
    points=[];normal=[];attribute=[];coords=[];indices=[];
  }
  return {face,triangle,quad,box,beam,tube,string,sweep,strip,crown,chunk,regions,
    get cursor(){return indices.length}};
}
// UV rectangles are in pixels from the upper left. The atlas is authored
// in one mask and reused by each sign, number plate and route display.
export const LETTERING={
  river:[2,2,1280,374],riverBack:[1284,2,2046,374],
  route:[2,378,790,546],side:[2,550,790,706],unit:[794,378,1072,546],
  bus:[794,550,1072,706],ferry:[1076,378,2046,646],bridge:[2,710,1138,894],
  id:[1142,710,1324,894],address:[1328,710,1510,894],warning:[2,898,674,1022],
  freight:[678,898,1258,1022],wheelhouse:[1262,898,1591,1022],locker:[1595,898,2046,1022],
  step:[1912,650,2046,706],
  ...Object.fromEntries(Array.from({length:20},(_,i)=>{
    const x=i<5?1080+i*166:1516+(i-5)%3*177,y=i<5?650:710+Math.floor((i-5)/3)*37;
    return ['reg'+i,[x,y,x+162,y+(i<5?56:33)]];
  }))
};
export function label(k,T,m,face,center,w,h,art){
  const [d,y,s]=center,a=w*.5,b=h*.5;
  // Front is the minus-D face. A viewer on the right side of the road
  // reads a sign facing +S along increasing D.
  const point=(u,v)=>face==='R'?T(d+u,y+v,s):face==='L'?T(d-u,y+v,s):
    face==='F'?T(d,y+v,s+u):T(d,y+v,s-u);
  const [x0,y0,x1,y1]=LETTERING[art];
  k.quad(m,point(-a,b),point(a,b),point(a,-b),point(-a,-b),
    [x0/2048,y0/1024,x1/2048,y1/1024]);
}
