import * as T from 'three';

// In a waterfront survey x runs along the embankment, y is the existing
// station datum, z points back to the lookout. Rotate once on upload. No
// camera-relative buildings or angular impostors, including the far ridges.
export const SURF={
  CAST:0, FLATS:1, GLASS:2, FACTORY:3, METAL:4, THICKET:5, RIDGE:6,
  ENAMEL:7, FORT:8, BOXCAR:9, SIGNAL:10, MALL:11, DECK:12, BROKEN:13, BLADE:14, LOADING:15, BARK:16, MARKING:17
};
// Conservative back-face rejection over the full navigable channel plus
// reflection and scope origins. Only applied to solid terrain and crowns.
// Procedural seeds and the positions of all visible vertices stay intact.
function reachesWater(a,b,c){
  const n=cross(sub(b,a),sub(c,a));
  const x=n[0]<0?-185:215,y=n[1]<0?-38:64,z=n[2]<0?-314:10;
  return (x-a[0])*n[0]+(y-a[1])*n[1]+(z-a[2])*n[2]>=-1e-5;
}
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]));
export const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
export const dark=(hex,k)=>Math.min(255,Math.round((hex>>16)*k))*65536+
  Math.min(255,Math.round(((hex>>8)&255)*k))*256+Math.min(255,Math.round((hex&255)*k));
const up=[0,1,0];
// Keep every face that could be seen from the terrace, navigable channel,
// or either water mirror, including a low view across the boarding ramp.
function accessible(p,n){
  // Include the broadside faces of the two freight yards even in an
  // oblique inspection along the waterline. The clipped region is wider
  // than the playable route and both virtual mirror frusta.
  return (7-p[0])*n[0]+(4-p[1])*n[1]+(-149-p[2])*n[2]+
    Math.abs(n[0])*218+Math.abs(n[1])*20+Math.abs(n[2])*159>=0;
}
export function frame(s,depth,angle=0,floor=0,tilt=0){
  const c=Math.cos(angle),v=Math.sin(angle),w=Math.cos(tilt),t=Math.sin(tilt);
  return (x,y,z)=>{
    const r=w*x-t*y;
    return [s+c*r+v*z,floor+w*y+t*x,-depth-v*r+c*z];
  };
}
const sizeX=1536,sizeY=1024;
// One static map for the dense foreground blocks. Project the same major
// roofs and walls both down the sun vector (R) and vertically (G). A low
// building can be in the shadow of another even across a broad avenue.
function shadowField(){
  const data=new Uint8Array(sizeX*sizeY*2);
  function triangle(a,b,c,slot=0){
    if(Math.max(a[1],b[1],c[1])<2)return;
    const sx=slot?0:.25,sz=slot?0:.63;
    const ax=a[0]-sx*a[1]+767.5,ay=-a[2]-sz*a[1]-128.5;
    const bx=b[0]-sx*b[1]+767.5,by=-b[2]-sz*b[1]-128.5;
    const cx=c[0]-sx*c[1]+767.5,cy=-c[2]-sz*c[1]-128.5;
    const divisor=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(divisor)<.01)return;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(sizeX-1,Math.max(ax,bx,cx));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(sizeY-1,Math.max(ay,by,cy));
    const ux=(cy-ay)/divisor,uy=(ax-cx)/divisor,vx=(ay-by)/divisor,vy=(bx-ax)/divisor;
    for(let y=y0;y<=y1;y++){
      let u=(x0-ax)*ux+(y-ay)*uy,v=(x0-ax)*vx+(y-ay)*vy,j=2*(y*sizeX+x0)+slot;
      for(let x=x0;x<=x1;x++,u+=ux,v+=vx,j+=2)if(u>=-.0001&&v>=-.0001&&u+v<=1.0001){
        const h=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
        if(h>data[j])data[j]=Math.min(255,h+.5);
      }
    }
  }
  function face(a,b,c,d,top){
    triangle(a,b,c);triangle(c,d,a);
    if(top){triangle(a,b,c,1);triangle(c,d,a,1)}
  }
  return {data,width:sizeX,height:sizeY,face};
}

class Lot {
  constructor(key){
    this.key=key;this.count=0;this.end=0;this.shared=new Map();
    this.resize(2048);
    this.tri=new Uint32Array(4096);
  }
  resize(size){
    this.capacity=size;
    function allocate(type,old,n){
      const a=new type(size*n);
      if(old)a.set(old);
      return a;
    }
    this.coords=allocate(Float32Array,this.coords,3);
    this.axes=allocate(Int8Array,this.axes,3);
    this.paint=allocate(Uint8Array,this.paint,4);
    this.pane=allocate(Uint8Array,this.pane,4);
  }
  vertex(p,n,c,k,corner,w,h,seed){
    const i=this.count++,j=4*i,t=3*i;
    const f=this.coords,l=this.axes,b=this.paint,a=this.pane;
    f[t]=p[2];f[t+1]=p[1];f[t+2]=-p[0];
    l[t]=Math.round(127*n[2]);l[t+1]=Math.round(127*n[1]);
    l[t+2]=Math.round(-127*n[0]);
    b[j]=c>>16;b[j+1]=c>>8;b[j+2]=c;b[j+3]=k;
    // Every facade UV is a corner of [0,columns] × [0,floors]. Encode
    // both endpoint bits in the unused byte instead of a float2 buffer.
    a[j]=w;a[j+1]=h;a[j+2]=seed;a[j+3]=corner;
  }
  polygon(a,b,c,d,color,kind,w,h,seed,na,nb,nc,nd,join=false){
    const i=this.count;
    if(i+4>this.capacity)this.resize(2*this.capacity);
    if(this.end+6>this.tri.length){
      const doubled=new Uint32Array(this.tri.length*2);
      doubled.set(this.tri);this.tri=doubled;
    }
    if(join||kind===SURF.RIDGE||kind===SURF.THICKET){
      // Adjacent triangles of a continuous crown/ridge meet with the same
      // colour and smoothed normal. Reuse the actual vertex, no UV seams.
      const index=(p,n)=>{
        let ref=this.shared.get(p);
        if(ref===undefined){
          ref=this.count;this.shared.set(p,ref);this.vertex(p,n,color,kind,0,1,1,0);
        }
        return ref;
      };
      if(join||reachesWater(a,b,c)){
        this.tri[this.end++]=index(a,na);this.tri[this.end++]=index(b,nb);this.tri[this.end++]=index(c,nc);
      }
      if(d&&(join||reachesWater(c,d,a))){
        this.tri[this.end++]=index(c,nc);this.tri[this.end++]=index(d,nd);this.tri[this.end++]=index(a,na);
      }
      return;
    }
    const normal=na||unit(cross(sub(b,a),sub(c,a)));
    this.vertex(a,normal,color,kind,0,w,h,seed);
    this.vertex(b,nb||normal,color,kind,1,w,h,seed);
    this.vertex(c,nc||normal,color,kind,3,w,h,seed);
    this.tri[this.end++]=i;this.tri[this.end++]=i+1;this.tri[this.end++]=i+2;
    if(d){
      this.vertex(d,nd||normal,color,kind,2,w,h,seed);
      this.tri[this.end++]=i+2;this.tri[this.end++]=i+3;this.tri[this.end++]=i;
    }
  }
  geometry(){
    const n=this.count,g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(this.coords.slice(0,n*3),3));
    g.setAttribute('orientation',new T.BufferAttribute(this.axes.slice(0,n*3),3,true));
    g.setAttribute('finishID',new T.BufferAttribute(this.paint.slice(0,n*4),4));
    g.setAttribute('cells',new T.BufferAttribute(this.pane.slice(0,n*4),4));
    const array=n<=65535?Uint16Array.from(this.tri.subarray(0,this.end)):this.tri.slice(0,this.end);
    g.setIndex(new T.BufferAttribute(array,1));
    g.computeBoundingSphere();g.computeBoundingBox();
    g.name=this.key;
    return g;
  }
}

export function district(){
  const lots=new Map(),cache=new Map(),shadow=shadowField();
  let lot;
  function choose(x,depth,mountains=false){
    const angle=Math.floor(Math.atan2(x-13,depth-31)*10/Math.PI);
    const key=(mountains?'ridge':depth<625&&Math.abs(x)<700?'quay':'city')+'/'+angle;
    if(!lots.has(key))lots.set(key,new Lot(key));
    lot=lots.get(key);
  }
  // Use the row count and corner bits for curved two-sided leaves. Share
  // each bend across its two spans and shade smoothly across the bend.
  function blade(edges,color,reed){
    const last=edges.length-1;
    const normals=edges.map(([a,b],j)=>{
      const p=edges[Math.max(0,j-1)],q=edges[Math.min(last,j+1)];
      return unit(cross(sub(b,a),sub(add(...q),add(...p))));
    });
    if(lot.count+edges.length*4>lot.capacity)lot.resize(lot.capacity*2);
    if(lot.end+last*12>lot.tri.length){
      const more=new Uint32Array(lot.tri.length*2);
      more.set(lot.tri);lot.tri=more;
    }
    for(const back of [0,1])for(let j=0;j<=last;j++){
      const normal=back?mul(normals[j],-1):normals[j];
      const k=lot.count;
      for(let i=0;i<2;i++)lot.vertex(edges[j][back?1-i:i],normal,back?dark(color,.893):color,
        SURF.BLADE,(j?2:0)+i,1,Math.max(j,1),last*2+reed);
      if(j){
        lot.tri[lot.end++]=k-2;lot.tri[lot.end++]=k-1;lot.tri[lot.end++]=k+1;
        lot.tri[lot.end++]=k+1;lot.tri[lot.end++]=k;lot.tri[lot.end++]=k-2;
      }
    }
  }
  function quad(a,b,c,d,color,kind=0,w=1,h=1,seed=0,na,nb,nc,nd){
    lot.polygon(a,b,c,d,color,kind,w,h,seed,na,nb,nc,nd);
  }
  function tri(a,b,c,color,kind=0,na,nb,nc){
    lot.polygon(a,b,c,null,color,kind,1,1,0,na,nb,nc);
  }
  function box(frame,x,y,z,width,height,depth,color,kind=0,cols=1,rows=1,seed=0,sideKind=kind){
    const left=x-width*.5,right=x+width*.5,foot=y-height*.5,head=y+height*.5;
    const back=z-depth*.5,front=z+depth*.5;
    const a=frame(left,foot,front),b=frame(right,foot,front),c=frame(right,head,front),d=frame(left,head,front);
    const e=frame(left,foot,back),f=frame(right,foot,back),g=frame(right,head,back),h=frame(left,head,back);
    const wide=width*depth>18&&height>.48&&-a[2]<1160&&Math.abs(a[0])<790;
    if(wide){
      shadow.face(d,c,g,h,true);shadow.face(f,e,h,g);
      shadow.face(e,a,d,h);shadow.face(b,f,g,c);
    }
    const sideCols=Math.max(1,Math.round(cols*depth/width));
    function visible(p,q,r,s,k,count,id){
      const n=cross(sub(q,p),sub(r,p));
      if(!accessible(p,n))return;
      quad(p,q,r,s,color,k,Math.min(255,count),k?rows:1,id,unit(n));
    }
    const end=kind===SURF.FLATS||kind===SURF.GLASS||kind===SURF.MALL||kind===SURF.FACTORY||
      kind===SURF.ENAMEL||kind===SURF.FORT?SURF.CAST:kind;
    visible(a,b,c,d,kind,cols,seed);
    visible(f,e,h,g,kind,cols,seed+34);
    visible(e,a,d,h,sideKind,sideCols,seed+9);
    visible(b,f,g,c,sideKind,sideCols,seed+13);
    visible(d,c,g,h,end,1,seed);
    // Foundations are already buried in the bank (minimum grade 2.647)
    // or behind the water surface in both camera passes.
    if(Math.max(e[1],f[1],b[1],a[1])>2.63)visible(e,f,b,a,end,1,seed);
  }
  // Truncated hexagonal pipes, oblique stays, tank rings and dishes. No
  // camera-facing strips. The end sections can taper independently.
  function tube(a,b,r,color,kind=SURF.METAL,sides=4,tip=r,closed=false){
    const axis=unit(sub(b,a)),ex=unit(cross(axis,Math.abs(axis[1])<.94?up:[0,0,1]));
    const ey=cross(axis,ex);
    if(!cache.has(sides))cache.set(sides,Array.from({length:sides},(_,i)=>{
      const t=(i+.5)*Math.PI*2/sides;
      return [Math.cos(t),Math.sin(t)];
    }));
    let p,q,n,first,second;
    // One shared ring of smooth normals for pipes. Their visible caps
    // are flat disks with separate vertices. Lettered faces retain UVs.
    const smooth=sides>5||sides===5&&kind===SURF.METAL;
    const circle=cache.get(sides);
    for(let j=0;j<=sides;j++){
      const [u,v]=circle[j%sides];
      const nn=add(mul(ex,u),mul(ey,v));
      const pp=add(a,mul(nn,r)),qq=add(b,mul(nn,tip));
      if(j===0){first=pp;second=qq}
      else{
        const face=cross(sub(pp,p),sub(q,p));
        if(accessible(p,face)){
          if(smooth)lot.polygon(p,j===sides?first:pp,j===sides?second:qq,q,color,kind,1,1,0,n,nn,nn,n,true);
          else quad(p,pp,qq,q,color,kind,1,1,0,unit(face));
        }
        if(closed&&j>1&&j<sides){
          if(accessible(a,mul(axis,-1)))tri(first,pp,p,color,kind);
          if(accessible(b,axis))tri(second,q,qq,color,kind);
        }
      }
      p=pp;q=qq;n=nn;
    }
  }
  function result(){
    const geometry=Array.from(lots.values()).filter(l=>l.count>0).map(l=>l.geometry());
    return {geometry,shadow:{data:shadow.data,width:shadow.width,height:shadow.height}};
  }
  return {choose,quad,tri,box,tube,blade,result};
}
