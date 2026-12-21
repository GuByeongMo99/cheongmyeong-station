import {riverCuts} from './craft/distant.mjs';
import {pilotBake} from './craft/helm.mjs';
import {fittings} from './craft/rigging.mjs';
import {traceProfiles} from '../src/equipment/foundry.mjs';
import {traceCuts} from './craft/cable-index.mjs';
import {guardOutline,selective} from './craft/outline.mjs';
// Orthographic visibility integration over a Fibonacci sphere. Done on
// CPU while bundling. At runtime only one byte of irradiance per vertex.
import {createHash} from 'node:crypto';
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import * as T from 'three';
import {MeshoptSimplifier as reducer} from 'three/addons/libs/meshopt_simplifier.module.js';
const {abs,floor,ceil,min,max,sqrt}=Math;
export function contact(g,count=72,grid=824){
  const vs=g.attributes.position.array,ns=g.attributes.normal.array,idx=g.index.array;
  const solidInk=!!g.userData.structural;
  const N=vs.length/3,depth=new Float32Array(grid*grid);
  const x=new Float32Array(N),y=new Float32Array(N),z=new Float32Array(N);
  const total=new Float32Array(N),light=new Float32Array(N);
  for(let f=0;f<count;f++){
    const d=1-2*(f+.5)/count,r=sqrt(1-d*d),a=2.399963229728653*f;
    const L=new T.Vector3(r*Math.cos(a),d,r*Math.sin(a));
    const U=new T.Vector3(L.z,0,-L.x).normalize(),V=L.clone().cross(U);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<N;i++){
      const p=vs[3*i],q=vs[3*i+1],s=vs[3*i+2];
      const u=U.x*p+U.y*q+U.z*s,v=V.x*p+V.y*q+V.z*s;
      x0=min(x0,u);x1=max(x1,u);y0=min(y0,v);y1=max(y1,v);
      x[i]=u;y[i]=v;z[i]=L.x*p+L.y*q+L.z*s;
    }
    const su=(grid-7)/(x1-x0),sv=(grid-7)/(y1-y0);
    const texel=1/min(su,sv);
    for(let i=0;i<N;i++){x[i]=(x[i]-x0)*su+3;y[i]=(y[i]-y0)*sv+3}
    depth.fill(-1e6);
    for(let j=0;j<idx.length;j+=3){
      const p=idx[j],q=idx[j+1],s=idx[j+2];
      // Thin printed overlays never occlude the plate underneath.
      const stamp=g.attributes.stamp.array[2*p+1];
      if(stamp>.5&&(!solidInk||stamp<101))continue;
      const px=x[p],py=y[p],pz=z[p],qx=x[q],qy=y[q],sx=x[s],sy=y[s];
      let ax=qx-px,ay=qy-py,bx=sx-px,by=sy-py;
      const denom=ax*by-ay*bx;
      if(abs(denom)<.001)continue;
      const a=ceil(min(px,qx,sx)),b=floor(max(px,qx,sx)),c=ceil(min(py,qy,sy)),e=floor(max(py,qy,sy));
      if(a>b||c>e)continue;
      ay/=-denom;ax/=denom;bx/=-denom;by/=denom;
      const h=z[q]-pz,k=z[s]-pz;
      // A metre-long folded lip may be only a pixel thick at this
      // angle. Restrict the inner loop to a conservative scanline span,
      // solving the same three barycentric inequalities as below.
      const thin=solidInk&&(b-a)>38&&(b-a)*(e-c)>abs(denom)*3;
      for(let v=c;v<=e;v++){
        let u0=(a-px)*by+(v-py)*bx,u1=(a-px)*ay+(v-py)*ax;
        let left=a,right=b;
        if(thin){
          let lo=0,hi=b-a;
          if(by>0)lo=max(lo,-u0/by);else if(by<0)hi=min(hi,-u0/by);
          if(ay>0)lo=max(lo,-u1/ay);else if(ay<0)hi=min(hi,-u1/ay);
          if(ay+by>0)hi=min(hi,(1-u0-u1)/(ay+by));
          else if(ay+by<0)lo=max(lo,(1-u0-u1)/(ay+by));
          if(lo>hi+.00001)continue;
          left+=max(0,floor(lo)-1);right=min(b,a+ceil(hi)+1);
          u0+=(left-a)*by;u1+=(left-a)*ay;
        }
        for(let u=left,t=v*grid+left;u<=right;u++,t++,u0+=by,u1+=ay){
          if(u0<0||u1<0||u0+u1>1)continue;
          const d=pz+h*u0+k*u1;
          if(d>depth[t])depth[t]=d;
        }
      }
    }
    for(let i=0;i<N;i++){
      const a=ns[3*i],b=ns[3*i+1],c=ns[3*i+2],w=L.x*a+L.y*b+L.z*c;
      if(w<.025)continue;
      const ox=(U.x*a+U.y*b+U.z*c)*.51,oy=(V.x*a+V.y*b+V.z*c)*.51;
      const t=floor(x[i]+ox+.5)+grid*floor(y[i]+oy+.5),h=depth[t]-z[i];
      const bias=texel*(.89/max(.43,w)+.081);
      total[i]+=w;
      if(h<=bias)light[i]+=w;
      else light[i]+=.106*w*min(1,h/.092);
    }
  }
  return Uint8Array.from(light,(l,i)=>Math.round(255*min(1,l/max(.1,total[i]))));
}
export function bakeContact(models,quick=false){
  const data={};
  mkdirSync('.work/foundry',{recursive:true});
  for(const [name,model] of Object.entries(models)){
    const g=model(),hash=createHash('sha256').update((g.userData.structural?'solid-ink4':'visibility3')+String(quick))
      .update(g.attributes.stamp.array)
      .update(g.attributes.position.array).update(g.attributes.normal.array).update(g.index.array).digest('hex');
    const file='.work/foundry/'+name+'-'+hash.slice(0,21)+'.bin';
    if(!existsSync(file)){
      const start=performance.now();
      writeFileSync(file,contact(g,quick?24:84,quick?576:912));
      console.log(name,g.index.count/3,'tri',g.attributes.position.count,'vertices',Math.round(performance.now()-start),'ms');
    }
    data[name]=readFileSync(file).toString('base64');
  }
  return data;
}
// Smaller index buffers share the exact same vertices and surface samples.
// Preserve narrow silhouettes and UV seams. The limit is relative to the
// largest extent, not the size of the entire station.
// Freeze a few extreme points, the small dial needle, and the four
// corners of each printed element. Otherwise a one-pixel aerial can
// lose its entire length when reducing the smallest mesh.
function anchors(g,runs){
  const {position:p,uv,stamp,alloy}=g.attributes;
  const lock=new Uint8Array(p.count);
  function outline(start,end){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      if(!i&&!j&&!k)continue;
      let best=-Infinity,at;
      for(let v=start;v<end;v++){
        const a=i*p.getX(v)+j*p.getY(v)+k*p.getZ(v);
        if(a>best){best=a;at=v}
      }
      lock[at]=1;
    }
  }
  outline(0,p.count);
  // The model's perimeter cannot protect the parts hanging underneath it.
  for(const {start,end,kind}of runs)if(kind==='fixture')outline(start,end);
  const a=g.index.array,extrema=lock.slice();
  for(let i=0;i<a.length;i+=3){
    if(!extrema[a[i]]&&!extrema[a[i+1]]&&!extrema[a[i+2]])continue;
    lock[a[i]]=lock[a[i+1]]=lock[a[i+2]]=1;
    extrema[a[i]]=extrema[a[i+1]]=extrema[a[i+2]]=0;
  }
  for(let v=0;v<p.count;v++){
    if(alloy.getW(v)===18||stamp.getY(v)>0&&
       Math.abs(uv.getX(v)-.5)>.499&&Math.abs(uv.getY(v)-.5)>.499)lock[v]=1;
  }
  return lock;
}
// For very tall objects and thin raised returns a relative tolerance
// can be larger than the part itself. Limit displacement in metres on
// these cuts before checking cables and the orthographic silhouettes.
const errorCaps={
  treeBed:[1,1,.072],backBed:[1,1,.072],
  cabDoor:[1,1,.023],guides:[1,.016,.023],
  pontoon:[.012,1,1],tyre:[1,1,.041]
};
export async function distanceMeshes(models,light){
  await reducer.ready;
  const levels={};
  for(const [name,build] of Object.entries(models)){
    const {g,runs}=traceProfiles(build);
    const support=traceCuts(g,runs);
    const {position:p,normal:n,stamp,uv}=g.attributes;
    const ao=Buffer.from(light[name],'base64'),i=g.index.array;
    const attr=new Float32Array(7*p.count);
    for(let j=0;j<p.count;j++){
      const hasInk=stamp.getY(j)>.5;
      attr.set([n.getX(j),n.getY(j),n.getZ(j),ao[j]/255,stamp.getX(j),
        hasInk?uv.getX(j):0,hasInk?uv.getY(j):0],7*j);
    }
    const lock=anchors(g,runs);
    // Prune tiny disconnected elements before collapse on the final
    // tier. Pruning during collapse would discard whole tapered rods.
    const rigid=g.userData.structural;
    const body=rigid?i:reducer.simplifyPrune(i,p.array,3,.008);
    const recipe=g.userData.structural?[[.184,.0037],[.073,.0098],[.0078,.033]]:[[.153,.005],[.032,.016],[.0078,.037]];
    const errors=[];
    const scale=Math.max(...g.boundingBox.getSize(new T.Vector3()).toArray());
    const coarse=recipe.map(([fraction,threshold],level)=>{
      if(errorCaps[name])threshold=Math.min(threshold,errorCaps[name][level]/scale);
      const [ii,error]=reducer.simplifyWithAttributes(fraction<.01?body:i,p.array,3,attr,7,[.0017,.0017,.0017,.0027,.0007,.004,.004],
        fraction<.01||rigid?lock:null,3*ceil(i.length/3*fraction),threshold,fraction<.01||rigid?['RegularizeLight']:['Prune','RegularizeLight']);
      if(!ii.length||!Number.isFinite(error)||ii.length>i.length)throw Error('Invalid LOD '+name);
      errors.push(error);
      return support?support.improve(ii,level+1).index:ii;
    });
    // The telescopic antennas have their own measured station rings and
    // socket limits. All other fittings are checked from nine directions
    // at build time. Only index lists reach the shipping game.
    const fixed=g.userData.features.tip?coarse:selective(g,coarse,guardOutline(g,coarse),support?.chains);
    levels[name]=fixed.map((index,j)=>{
      const bytes=Buffer.from(index.buffer,index.byteOffset,index.byteLength);
      return {bytes:bytes.toString('base64'),size:index.BYTES_PER_ELEMENT,error:errors[j]};
    });
  }
  return levels;
}
export function equipmentPlugin(models,quick=false,distances=false){
  return {name:'local-equipment',setup(b){
    b.onResolve({filter:/^virtual:workshop$/},()=>({path:'tooling',namespace:'hardware'}));
    b.onLoad({filter:/.*/,namespace:'hardware'},async()=>{
      const data=bakeContact(models,quick);
      if(distances){
        data.distance=await distanceMeshes(models,data);
        fittings(models,data.distance);
        if(models.consoleDesk){
          data.pilot=pilotBake(models);
          data.shore=await riverCuts(models,data.distance);
        }
      }
      return {contents:JSON.stringify(data),loader:'json'};
    });
  }};
}
