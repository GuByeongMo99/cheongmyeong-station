import {Vector3,BufferAttribute} from 'three';
import {helmEye} from '../../src/scene/launch-plan.mjs';
import {continuousPaint} from '../../src/equipment/opaque.mjs';
import {shipParts} from '../../src/equipment/launch-gear.mjs';
import {eliminateFlat} from '../../src/equipment/packing.mjs';
// Offline visibility for the seated helmsman. The eye is a point in the
// hull frame, independent of yaw, roll, pitch, zoom and look direction.
// Bound each candidate by its complete projected rectangle + a margin.
// Only remove a face when opaque triangles cover that entire rectangle,
// and only if all of them are strictly closer. The grid accelerates
// queries. It does not sample the image.
export function coveredFaces(g,point,N=84){
  const p=g.attributes.position,dir=new Vector3(),u=dir.clone(),v=dir.clone(),w=dir.clone();
  g.boundingBox.getCenter(w).sub(point).normalize();
  u.set(0,1,0);if(Math.abs(w.y)>.94)u.set(1,0,0);
  u.cross(w).normalize();v.crossVectors(w,u);
  const proj=new Float64Array(p.count*3);
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<p.count;i++){
    dir.fromBufferAttribute(p,i).sub(point);
    const z=1/dir.dot(w);
    if(z<=0)return;
    const x=dir.dot(u)*z,y=dir.dot(v)*z;
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    proj[i*3]=x;proj[i*3+1]=y;proj[i*3+2]=z;
  }
  const low=new Float64Array([x0,y0]),scale=N/Math.max(x1-x0,y1-y0);
  const cell=(x,i=0)=>Math.min(N-1,Math.max(0,Math.floor((x-low[i])*scale)));
  const index=g.index.array,items=[],grid=Array.from({length:N*N},()=>[]);
  const keep=new Uint8Array(index.length/3);
  for(let j=0;j<index.length;j+=3){
    const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3;
    const x=proj[a],y=proj[a+1],X=proj[b],Y=proj[b+1],Q=proj[c],V=proj[c+1];
    const l=Math.min(x,X,Q),r=Math.max(x,X,Q);
    const t=Math.min(y,Y,V),h=Math.max(y,Y,V);
    const z=proj[a+2],s=proj[b+2],U=proj[c+2];
    const dx=X-x,dy=Y-y,ex=Q-x,ey=V-y,det=dx*ey-dy*ex;
    const sign=Math.sign(det);
    const inside=(x,y,X,Y)=>[sign*(y-Y),sign*(X-x),sign*(x*Y-X*y)];
    const lines=[inside(x,y,X,Y),inside(X,Y,Q,V),inside(Q,V,x,y)];
    const gx=((s-z)*ey-(U-z)*dy)/det,gy=((U-z)*dx-(s-z)*ex)/det;
    const entry={l,t,r,h,gx,gy,gz:z-x*gx-y*gy,min:Math.min(z,s,U),max:Math.max(z,s,U),lines,area:Math.abs(det),j:j/3};
    items.push(entry);
  }
  // Normalised tangent space. Allow room for large world coordinates
  // being converted back to floats by the driver. Inverse depth varies
  // linearly on an image plane, so a corner bounds the closest approach.
  const pad=.00031;
  for(const f of items.toSorted((a,b)=>b.area-a.area)){
    if(f.area<1e-9)continue;
    for(let i=cell(f.l);i<=cell(f.r);i++)for(let m=cell(f.t,1);m<=cell(f.h,1);m++)grid[m*N+i].push(f);
  }
  // Subtract a convex triangle from each remaining piece of the
  // projected region. Keep a little extra region around every candidate.
  function reduce(input,F,out){
    let a=input;
    for(const [x,y,k]of F){
      let inner=[],outer=[],i=a.at(-1);
      let g=i[0]*x+i[1]*y+k;
      for(const b of a){
        const f=b[0]*x+b[1]*y+k;
        if(g*f<0){
          const q=g/(g-f),inter=[i[0]+q*(b[0]-i[0]),i[1]+q*(b[1]-i[1])];
          inner.push(inter);outer.push(inter);
        }
        if(f>=0)inner.push(b);
        if(f<=0)outer.push(b);
        g=f;i=b;
      }
      if(outer.length>2&&area(outer)>1e-17)out.push(outer);
      if(inner.length<3)return;
      a=inner;
    }
  }
  function area(s){
    const [x,y]=s[0];let n=0;
    for(let i=2;i<s.length;i++)n+=(s[i-1][0]-x)*(s[i][1]-y)-(s[i-1][1]-y)*(s[i][0]-x);
    return Math.abs(n);
  }
  // Any ambiguous or expensive query stays visible. The polygon area
  // tolerance only affects pieces many orders below the padding above.
  outer:for(const f of items){
    const l=f.l-pad,t=f.t-pad,r=f.r+pad,h=f.h+pad;
    if((h-t)*(r-l)>.00092){keep[f.j]=1;continue}
    let list=[[[l,t],[r,t],[r,h],[l,h]]];
    for(let i=cell(l);i<=cell(r);i++)for(let m=cell(t,1);m<=cell(h,1);m++){
      for(const b of grid[m*N+i]){
        if(b.max<f.max+.0014||l>=b.r||r<=b.l||h<=b.t||t>=b.h)continue;
        if(b.token===f.j)continue;
        b.token=f.j;
        if(b.min<f.max+.0014){
          const near=b.gz+(b.gx>0?l:r)*b.gx+(b.gy>0?t:h)*b.gy;
          if(near<f.max+.0014)continue;
        }
        const out=[];
        for(const p of list)reduce(p,b.lines,out);
        list=out;
        if(list.length===0)continue outer;
        if(list.length>32){keep[f.j]=1;continue outer}
      }
    }
    keep[f.j]=1;
  }
  return keep;
}
export function pilotBake(models){
  const pilot={};
  shipParts((id,pose)=>{
    if(!models[id]||pilot[id])return;
    const g=models[id](),eye=new Vector3(...helmEye).applyMatrix4(pose.clone().invert());
    // All these items are rigid, painted steel, glass, rubber or cloth.
    // Early depth for the main image relies on this same condition.
    if(!continuousPaint(g))throw Error('Non-solid occluder on '+id);
    if(id==='fender'||id==='ringBracket')return;
    const index=eliminateFlat(g.index.array,g.attributes.position.array);
    g.setIndex(new BufferAttribute(index,1));
    const keep=coveredFaces(g,eye);
    if(!keep)return;
    const data=Buffer.alloc(Math.ceil(keep.length/8));
    let kept=0;
    for(let i=0;i<keep.length;i++)if(keep[i]){
      kept++;
      data[i>>3]|=1<<(i&7);
    }
    if(kept===0)throw Error('No visible faces on '+id);
    if(kept<keep.length*.94)pilot[id]={data:data.toString('base64'),count:keep.length,kept};
  });
  return pilot;
}
