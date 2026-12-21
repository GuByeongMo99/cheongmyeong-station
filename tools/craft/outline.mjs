// Compare the filled silhouette at the same size in all four cuts.
// Bounds alone miss a broken post if both end caps survive. Use the
// physical vertices and triangles (no labels, back-face culling, lighting
// or camera-dependent alpha). Opposite directions have identical coverage
// under an orthographic projection. The game still uses perspective.
import {Vector3} from 'three';

const directions=[
  [0,0,1],[1,0,0],[0,1,0],[1,.42,1],[-1,.42,1],[1,-.42,1],[-1,-.42,1],
  [.34,1,.67],[-.67,1,.34]
];
function flatten(g,dim,dir){
  const z=new Vector3(...dir).normalize();
  const x=new Vector3().crossVectors(Math.abs(z.y)>.95?new Vector3(0,0,1):new Vector3(0,1,0),z).normalize();
  const y=z.clone().cross(x);
  const pos=g.attributes.position.array;
  const count=pos.length/3,U=new Float32Array(count),V=new Float32Array(count);
  let lo=Infinity,hi=-Infinity,bottom=Infinity,top=-Infinity;
  for(let i=0,p=0;i<count;i++,p+=3){
    const u=pos[p]*x.x+pos[p+1]*x.y+pos[p+2]*x.z;
    const v=pos[p]*y.x+pos[p+1]*y.y+pos[p+2]*y.z;
    U[i]=u;V[i]=v;
    lo=Math.min(lo,u);hi=Math.max(hi,u);bottom=Math.min(bottom,v);top=Math.max(top,v);
  }
  const span=Math.max(hi-lo,top-bottom);
  const f=(dim-5)/span;
  for(let i=0;i<count;i++){
    U[i]=(U[i]-(lo+hi)*.5)*f+dim*.5;
    V[i]=(V[i]-(top+bottom)*.5)*f+dim*.5;
  }
  return {U,V,span,step:1/f};
}
function mask({U,V},ix,w,owner=null){
  // Scan convert, including nearly edge-on triangles without traversing
  // the entire rectangle of a diagonal aerial or a hanging power line.
  const out=new Uint8Array(w*w);
  for(let j=0;j<ix.length;j+=3){
    let a=ix[j],b=ix[j+1],c=ix[j+2],t;
    if(V[a]>V[b]){t=a;a=b;b=t}
    if(V[b]>V[c]){t=b;b=c;c=t}
    if(V[a]>V[b]){t=a;a=b;b=t}
    const x0=U[a],x1=U[b],x2=U[c],y0=V[a],y1=V[b],y2=V[c];
    const ab=y1===y0?0:(x1-x0)/(y1-y0),bc=y2===y1?0:(x2-x1)/(y2-y1);
    const ac=(x2-x0)/(y2-y0);
    for(let y=Math.ceil(y0);y<y2;y++){
      const l=x0+(y-y0)*ac,r=y<y1?x0+(y-y0)*ab:x1+(y-y1)*bc;
      const p=y*w,left=p+Math.ceil(Math.min(l,r)),end=p+Math.ceil(Math.max(l,r));
      if(owner)for(let i=left;i<end;i++)owner[i]=j;
      if(end-left>18)out.fill(1,left,end);
      else for(let i=left;i<end;i++)out[i]=1;
    }
  }
  return out;
}
// Chebyshev distance in source image pixels. Keep changed area, missing
// pixels with no neighbour, and the longest unsupported portion separate.
function distance(m,w){
  const d=new Uint16Array(m.length);
  for(let y=0,i=0;y<w;y++)for(let x=0;x<w;x++,i++){
    if(m[i])continue;
    let a=x?d[i-1]:w;
    if(y){
      a=Math.min(a,d[i-w]);
      if(x)a=Math.min(a,d[i-w-1]);
      if(x+1<w)a=Math.min(a,d[i-w+1]);
    }
    d[i]=a+1;
  }
  for(let y=w-1,i=m.length-1;y>=0;y--)for(let x=w-1;x>=0;x--,i--){
    if(!d[i])continue;
    let a=x+1<w?d[i+1]:w;
    if(y+1<w){
      a=Math.min(a,d[i+w]);
      if(x)a=Math.min(a,d[i+w-1]);
      if(x+1<w)a=Math.min(a,d[i+w+1]);
    }
    d[i]=Math.min(d[i],a+1);
  }
  return d;
}

export function compareCuts(levels,dim=256,eyes=directions){
  const [g,...tiers]=levels;
  const results=tiers.map(()=>({pixels:0,occupied:0,common:0,missing:0,extra:0,gap:0,excess:0,extent:0,missDir:-1,source:0}));
  for(let d=0;d<eyes.length;d++){
    const flat=flatten(g,dim,eyes[d]);
    const ref=mask(flat,g.index.array,dim);
    const refD=distance(ref,dim);
    for(let k=0;k<tiers.length;k++){
      const sample=mask(flat,tiers[k].index.array,dim),far=distance(sample,dim);
      let pixels=0,occupied=0,common=0,missing=0,extra=0,gap=0,excess=0;
      for(let i=0;i<sample.length;i++){
        pixels+=ref[i];occupied+=sample[i];
        if(ref[i]&&sample[i])common++;
        else if(ref[i]){
          if(far[i]>2)missing++;
          gap=Math.max(gap,far[i]);
        }else if(sample[i]){
          if(refD[i]>2)extra++;
          excess=Math.max(excess,refD[i]);
        }
      }
      const a=results[k];
      a.pixels+=pixels;a.occupied+=occupied;a.common+=common;
      a.missing+=missing;a.extra+=extra;
      a.excess=Math.max(excess,a.excess);
      if(gap>a.gap){a.gap=gap;a.missDir=d}
      a.extent=Math.max(a.extent,gap*flat.step);
      a.source=Math.max(a.source,flat.span);
    }
  }
  return {size:dim,views:eyes.length,results};
}

export function guardOutline(g,levels,dim=216,eyes=directions){
  const base=g.index.array;
  const p=g.attributes.position.array;
  const guards=levels.map(()=>new Uint8Array(p.length/3));
  const owner=new Uint32Array(dim*dim);
  const thresholds=[2,2,3];
  for(let d=0;d<eyes.length;d++){
    const flat=flatten(g,dim,eyes[d]);
    const ref=mask(flat,base,dim,owner);
    const {U,V}=flat;
    for(let k=0;k<levels.length;k++){
      const sample=mask(flat,levels[k],dim),far=distance(sample,dim);
      const guard=guards[k];
      const threshold=thresholds[k];
      for(let i=0;i<sample.length;i++)if(ref[i]&&far[i]>threshold){
        const j=owner[i];
        const x=i%dim,y=(i-x)/dim;
        let closest=1e8,vertex;
        for(let s=0;s<3;s++){
          const t=base[j+s],u=U[t]-x,v=V[t]-y,q=u*u+v*v;
          if(q<closest){closest=q;vertex=t}
        }
        guard[vertex]=Math.max(guard[vertex],far[i]);
      }
    }
  }
  return guards;
}

// Replace only disconnected pieces that fell out of the silhouette. Join
// the components of the four index lists so a triangle is never cut and a
// hidden screw cannot pull a whole cabinet back into high detail.
export function selective(g,reduced,guards,chains=[]){
  // The cable pass already replaces full link runs atomically. It must
  // not be spliced to an isolated link from another distance.
  for(const run of chains)for(const v of guards)v.fill(0,run[0].start,run.at(-1).end);
  const lists=[g.index.array,...reduced];
  const count=g.attributes.position.count;
  const parent=Int32Array.from({length:count},(_,i)=>i);
  const root=a=>{while(a!==parent[a]){parent[a]=parent[parent[a]];a=parent[a]}return a};
  for(const ix of lists)for(let i=0;i<ix.length;i+=3){
    const v=root(ix[i]);
    parent[root(ix[i+1])]=v;
    parent[root(ix[i+2])]=v;
  }
  for(let i=0;i<count;i++)parent[i]=root(i);
  const sizes=lists.map(ix=>{
    const size=new Int32Array(count);
    for(let i=0;i<ix.length;i+=3)size[parent[ix[i]]]++;
    return size;
  });
  const best=new Uint8Array(count);
  const out=[];
  for(let j=1;j<lists.length;j++){
    const guard=guards[j-1];
    const issue=new Float32Array(count);
    for(let i=0;i<guard.length;i++)if(guard[i])issue[parent[i]]+=guard[i]**2;
    let price=lists[j].length/3;
    const rank=[];
    for(let i=0;i<count;i++)if(parent[i]===i){
      const candidate=best[i];
      const cost=sizes[candidate][i]-sizes[j][i];
      if(issue[i]&&cost>0)rank.push([issue[i]/cost,cost,i,candidate]);
      // Small components can be absent at all three cuts. Include a
      // direct path to the complete part for a pronounced gap.
      if(issue[i]>50&&candidate!==0){
        const near=sizes[0][i]-sizes[j][i];
        if(near>0)rank.push([issue[i]/near*.51,near,i,0]);
      }
      best[i]=j;
    }
    const budget=Math.min((out.at(-1)||lists[0]).length/3*.951,price*[1,1.056,1.137,1.294][j]+64);
    for(const [,cost,i,option]of rank.sort((a,b)=>b[0]-a[0])){
      if(best[i]===j&&price+cost<=budget){
        best[i]=option;
        price+=cost;
      }
    }
    const picked=new lists[j].constructor(price*3);
    let cursor=0;
    for(let m=j;m>=0;m--){
      const ix=lists[m];
      for(let i=0;i<ix.length;i+=3)if(best[parent[ix[i]]]===m){
        picked[cursor++]=ix[i];picked[cursor++]=ix[i+1];picked[cursor++]=ix[i+2];
      }
    }
    if(cursor!==picked.length)throw Error('Wrong detail allocation');
    out.push(picked);
  }
  return out;
}
