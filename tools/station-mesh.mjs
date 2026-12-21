// Build a single, reproducible mesh for the CPU baker and the WebGL renderer.
// A separate 2D chart belongs to each planar face of a solid, not every triangle.
import {Vector3 as V, Matrix3} from 'three';
import {kit} from '../src/scene/kit.mjs';
import {structure} from '../src/scene/structure.mjs';
import {railway} from '../src/scene/railway.mjs';
import {fittings} from '../src/scene/fittings.mjs';
import {overhang} from '../src/scene/overhang.mjs';
import {P} from '../src/scene/plan.mjs';
import {quay} from '../src/scene/quay.mjs';
import {outpost} from '../src/scene/outpost.mjs';
import {maintenance} from '../src/scene/maintenance.mjs';
import {SKY_WINDOW} from '../src/scene/quay-plan.mjs';
import {surfaces,SUN,shaft,boreShaft} from '../src/scene/daylight.mjs';

const rounded=new Set(['wire','socket','enamel','trim','opal','reflector','carBody','boreLiner','outCanvas','outPorcelain']);
const axis=[new V(1,0,0),new V(0,1,0),new V(0,0,1)];
const sun=new V(...SUN).normalize();
const typeIDs=Object.keys(surfaces);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const position=(face,u,v)=>face.p.clone().addScaledVector(face.du,u).addScaledVector(face.dv,v);
const dotAlong=(p,o,dir)=>p.clone().sub(o).dot(dir)/dir.lengthSq();
function splitPart({g,m,kind,shade},rays){
  const {position:positions,normal:normals}=g.attributes;
  const ids=g.index?.array;
  const groups=new Map();
  const normalMatrix=new Matrix3().getNormalMatrix(m);
  const points=[],norms=[];
  for(let i=0;i<positions.count;i++){
    points.push(new V().fromBufferAttribute(positions,i).applyMatrix4(m));
    norms.push(new V().fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize());
  }
  const rgb=surfaces[kind].map(x=>x*shade);
  const sheet=['joint','wetMark','tactile'].includes(kind);
  for(let i=0;i<(ids?.length||positions.count);i+=3){
    const ids3=ids?[ids[i],ids[i+1],ids[i+2]]:[i,i+1,i+2];
    const [a,b,c]=ids3.map(j=>points[j]);
    const u=b.clone().sub(a),v=c.clone().sub(a);
    const n=new V().crossVectors(u,v);
    if(n.lengthSq()<1e-16)continue;
    n.normalize();
    const key=[n.x,n.y,n.z,n.dot(a)].map(x=>Math.round(x*50000)).join('/');
    let f=groups.get(key);
    if(!f){f={n,vertices:[],rgb,kind,sheet};groups.set(key,f)}
    for(const j of ids3){
      const uv=g.attributes.surfaceUV; // The sign, loose tile and steel reuse two local coordinates.
      const shard=uv?[uv.getX(j),uv.getY(j)]:kind==='tileShard'?(normals.getY(j)>.92?[positions.getX(j),-positions.getZ(j)]:[-99,-99]):null;
      f.vertices.push({p:points[j],normal:norms[j],shard});
    }
    // The thin gravel mantle shares its irradiance receiver with the bed.
    // Only the backing slab occludes rays, so the ballast isn't sampled underground.
    if(!sheet&&kind!=='flood'&&(kind!=='boreBed'||g.type==='BoxGeometry'))rays.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,kind==='leaf'?-rgb[0]:rgb[0],rgb[1],rgb[2]);
  }
  return groups.values();
}

// Use the smallest of the projected axis and edge-aligned rectangles.
// A sloping handrail should cost about the same as a horizontal one.
function rectangle(face){
  const {vertices,n}=face,p0=vertices[0].p;
  const dirs=[...axis];
  for(let i=0;i<3;i++)dirs.push(vertices[i].p.clone().sub(vertices[(i+1)%3].p));
  let best=Infinity;
  for(const d of dirs){
    const b=new V().crossVectors(n,d);
    if(b.lengthSq()<1.e-13)continue;
    b.normalize();
    const a=new V().crossVectors(b,n);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const {p} of vertices){
      const x=p.dot(a),y=p.dot(b);
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    const area=(x1-x0)*(y1-y0);
    if(area>best*.999999)continue;
    best=area;
    face.p=n.clone().multiplyScalar(n.dot(p0)).addScaledVector(a,x0).addScaledVector(b,y0);
    face.du=a.multiplyScalar(x1-x0);face.dv=b.multiplyScalar(y1-y0);
  }
  if(face.du.lengthSq()<face.dv.lengthSq())[face.du,face.dv]=[face.dv,face.du];
  face.length=face.du.length();face.width=face.dv.length();
}

// Only faces in the footprint of the shaft need the fine direct-light atlas.
// Clip the local unit square in the direction of the sun, not the camera.
function sunWindow(face){
  if(face.n.dot(sun)<-.006&&face.kind!=='leaf')return;
  const center=position(face,.5,.5);
  const {x0,x1,y,z0,z1}=center.x< -12.4?SKY_WINDOW:center.z< -49.47?boreShaft:shaft;
  const pad=.115;
  const projected=(u,v)=>{
    const p=position(face,u,v);
    return p.addScaledVector(sun,(y-p.y)/sun.y);
  };
  const p=projected(0,0),a=projected(1,0).sub(p),b=projected(0,1).sub(p);
  let points=[[0,0],[1,0],[1,1],[0,1]];
  for(const [k,edge,sign] of [['x',x0,1],['x',x1,-1],['z',z0,1],['z',z1,-1]]){
    const dist=([u,v])=>(p[k]+a[k]*u+b[k]*v-edge)*sign+pad;
    const out=[];
    for(let i=0;i<points.length;i++){
      const A=points[i],B=points[(i+1)%points.length];
      const da=dist(A),db=dist(B);
      if(da>=0)out.push(A);
      if((da<0)!==(db<0)){
        const t=da/(da-db);
        out.push([A[0]+t*(B[0]-A[0]),A[1]+t*(B[1]-A[1])]);
      }
    }
    if(out.length===0)return;
    points=out;
  }
  const u=points.map(q=>q[0]),v=points.map(q=>q[1]);
  const U0=Math.min(...u),U1=Math.max(...u),V0=Math.min(...v),V1=Math.max(...v);
  if((U1-U0)*(V1-V0)<1e-10)return;
  return {p:position(face,U0,V0),n:face.n,
    du:face.du.clone().multiplyScalar(U1-U0),dv:face.dv.clone().multiplyScalar(V1-V0)};
}

function density(f,quality){
  let lo=Infinity,hi=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const {p} of f.vertices){
    lo=Math.min(lo,-p.z);hi=Math.max(hi,-p.z);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
  }
  // No need to subdivide the outside, the bottom of the slabs, or buried risers.
  if(f.n.y<-.98&&maxY<.015||f.n.y>.98&&minY>5.8&&f.kind==='ceiling'||
    f.n.x>.99&&f.p.x>P.right+.06||f.n.z>.99&&f.p.z>-P.back+.05||
    f.kind==='wall'&&f.n.x<-.99&&f.p.x<P.left-.1||
    f.kind==='steps'&&f.n.y<-.9||hi< -8&&f.n.z>.9)return .6;
  let d=hi<-3?5:lo>70?2.6:lo>48?10:lo>27?4:lo>16?7:14;
  if(f.kind==='boreBed')d=8;
  if(f.kind.startsWith('car'))d=lo>70?3:11.5;
  if(f.kind==='boreLiner'||f.kind==='boreRib')d=lo>69?3.5:12;
  if(['rail','conduit','sleeper','trackBed'].includes(f.kind))d*=.72;
  if(f.kind.startsWith('out'))d=Math.max(d,10);
  if(f.kind.startsWith('quay')){
    if(f.n.y<-.98&&maxY<8.35||f.n.x>.99&&f.p.x> -18&&minY>8.6)return 1;
    d=f.kind==='quayPlate'||f.kind==='quayLetter'?15:Math.min(d,8.5);
  }
  if(f.kind==='sign')d=Math.max(14,d*1.55);
  if(f.kind==='column')d*=1.32;
  if(f.kind==='beam'||f.kind==='ceiling')d*=.78;
  if(f.kind==='steps'&&Math.abs(f.n.z)>.99)d*=.45;
  if(f.kind==='platform'&&f.n.y<.99)d*=.43;
  return d*quality;
}

// Shelf packing, largest first. Always address the centre of the outer texels.
// These textures are filtered linearly without mipmaps.
function layout(items,width){
  items.sort((a,b)=>b.h-a.h||b.w-a.w);
  const shelves=[];
  let height=1,used=0;
  for(const item of items){
    const {w,h}=item;
    if(w>width||h>width)throw Error('Face exceeds lightmap size');
    let shelf=shelves.find(row=>row.x+w<=width&&row.h>=h);
    if(!shelf){
      shelf={y:height,x:0,h};
      shelves.push(shelf);height+=h;
    }
    item.x=shelf.x;item.y=shelf.y;shelf.x+=w;used+=w*h;
  }
  return {width,height,used};
}
function chart(o,d,small=false,limit=2048){
  const size=a=>Math.max(small?2:1,Math.min(limit,a*d<.85?1:1+Math.round(d*a)));
  const w=size(o.du.length()),h=size(o.dv.length());
  return {p:o.p,n:o.n,du:o.du,dv:o.dv,w,h};
}

function contactChart(f,quality){
  const scale=quality*quality;
  if((!f.broad&&f.kind!=='boreLiner')||f.length<.12||f.kind==='leaf'||f.kind==='branch')return;
  if(f.kind==='platform'||f.kind==='ceiling'||f.kind==='duct'||f.kind==='grate'||f.kind==='tunnel')return;
  const {kind,n}=f;
  const p=position(f,.5,.5);
  if(p.z< -49.58&&p.z> -69.56&&p.y> -1.39&&p.y<4.18&&!(n.y<-.92&&p.y<-.4)){
    const d=['boreLiner','boreRib','boreScar','boreBed','sleeper'].includes(kind)?34:
      kind.startsWith('car')||['boreMetal','boreBox','borePipe','boreHazard'].includes(kind)?49:0;
    if(d&&f.width>.04)return chart(f,Math.max(.23,scale)*d,false,4096);
  }
  if(kind.startsWith('out')&&f.width>.06)return chart(f,Math.max(.32,scale)*45,false,4096);
  if(kind.startsWith('quay')&&f.width>.055&&p.x< -15.22&&p.y>4.34&&p.y<12.6&&p.z< -2.&&p.z> -24.&&!(n.y<-.92&&p.y<8.84)){
    const rate=kind==='quayPaver'?48:kind==='quayStone'?28:32;
    return chart(f,Math.max(.28,scale)*rate,false,4096);
  }
  if(p.z< -47||p.y>5.6||p.y< -1.4||p.x>P.right+.05||n.y<-.92&&p.y<.04)return;
  let d=0;
  if(kind==='rubble'||kind==='bench'||kind==='column'||kind==='sign')d=62;
  if(kind==='beam'||kind==='fracture')d=24;
  if(kind==='steps'&&Math.abs(n.z)<.01&&n.y>=0)d=36;
  if(kind==='wall'&&(Math.abs(n.x)>.99||Math.abs(n.z)>.99)){
    if(p.x<P.left-.08&&n.x<0)return;
    d=p.z< -18?20:34;
  }
  if(kind==='trackBed'||kind==='sleeper')d=28;
  if(d===0)return;
  return chart(f,Math.max(.23,scale)*d,false,4096);
}

// Lamp glass, brushed shade, sockets and wire have a continuous normal field.
// Trace at shared vertices and interpolate the returned light in the vertex
// shader. A bevel may share a position with a cap but has a different normal.
function lampProbe(vertex,cache,ambient){
  const {p,normal:n}=vertex;
  const key=[p.x,p.y,p.z,n.x,n.y,n.z].map(x=>Math.round(1e6*x)).join('/');
  let sample=cache.get(key);
  if(!sample){
    if(n.lengthSq()<.99)throw Error('Invalid luminaire normal at '+p.toArray());
    sample={p,n,du:new V(),dv:new V(),w:1,h:1};
    cache.set(key,sample);ambient.push(sample);
  }
  vertex.probe=sample;
}
export const stride=22;
export function stationMesh({quality=1,sharp=116}={}){
  const k=kit();
  structure(k);railway(k);fittings(k);overhang(k);quay(k);outpost(k);maintenance(k);
  const rays=[],faces=[],ambient=[],direct=[],close=[],floor=[];
  const lampSamples=new Map();
  let probes=0;
  for(const part of k.parts)for(const f of splitPart(part,rays)){
    if(part.caster)f.caster=true;
    faces.push(f);
    if(f.sheet)continue;
    rectangle(f);
    if(rounded.has(f.kind)){
      for(const vertex of f.vertices)lampProbe(vertex,lampSamples,ambient);
      if(f.kind==='boreLiner'){
        f.near=contactChart(f,quality);
        if(f.near)close.push(f.near);
      }
    }else{
      f.broad=chart(f,density(f,quality));
      if(f.length<.145||['bolt','leaf','branch','spall'].includes(f.kind)){
        // One oriented surface probe per tiny face. Use the actual triangle
        // centroid, which is inside the part even for chamfers and round caps.
        const c=new V();
        for(const {p} of f.vertices)c.add(p);
        f.broad={p:c.multiplyScalar(1/f.vertices.length),n:f.n,du:new V(),dv:new V(),w:1,h:1};
        probes++;
      }
      if(f.kind==='platform'&&f.n.y>.99&&f.p.y>-.001)floor.push(f);
      ambient.push(f.broad);
      f.near=contactChart(f,quality);
      if(f.near)close.push(f.near);
    }
    const cut=sunWindow(f);
    if(cut){
      const outside=f.p.x< -12.4;
      const exteriorRate=f.kind==='quayPaver'?86:Math.abs(f.n.y)>.92&&f.n.y>0?62:40;
      f.fine=chart(cut,f.kind==='leaf'||f.kind==='branch'?Math.min(sharp,22):outside?Math.min(sharp*.88,exteriorRate):sharp,true);
      if(f.kind==='leaf'&&f.n.dot(sun)<0)f.fine.n=f.n.clone().negate();
      direct.push(f.fine);
    }
  }
  probes+=lampSamples.size;
  if(k.canopy)for(const v of k.canopy)rays.push(v);
  // The slab split at the service stairs is not a lighting boundary. Both
  // concrete pieces, the metre marks and the shallow wet marks share one UV field.
  if(floor.length!==2)throw Error('Unexpected number of platform tops');
  for(const f of floor){
    ambient.splice(ambient.indexOf(f.broad),1);
    if(f.fine)direct.splice(direct.indexOf(f.fine),1);
  }
  const top={p:new V(P.left,0,-P.back),du:new V(0,0,P.back-P.end),
    dv:new V(P.edge-P.left,0,0),n:new V(0,1,0)};
  const board=chart(top,14*quality),spot=chart(sunWindow(top),sharp,true);
  ambient.push(board);direct.push(spot);
  const ground=chart(top,Math.max(16,66*quality*quality),true,4096);
  close.push(ground);
  for(const f of floor){f.broad=board;f.fine=spot;f.near=ground}
  const a=layout(ambient,2048),b=layout(direct,sharp>100?4096:2048),c=layout(close,4096);
  const verts=new Float32Array(faces.reduce((q,f)=>q+f.vertices.length*stride,0));
  let offset=0;
  const getUV=(p,t)=>[clamp(dotAlong(p,t.p,t.du))*Math.max(0,t.w-1)+t.x+.5,
                        clamp(dotAlong(p,t.p,t.dv))*Math.max(0,t.h-1)+t.y+.5];
  for(const f of faces){
    const isSign=f.kind==='sign'&&f.n.x>.999;
    const center=isSign?position(f,.5,.5):null;
    for(const {p,normal,shard,probe} of f.vertices){
      const src=f.sheet?floor[0]:f;
      const t=probe||src.broad,j=src.fine;
      const uv=t.w===1&&t.h===1?[t.x+.5,t.y+.5]:getUV(p,t);
      // Negative U flags a vertex sample. Never interpolate between the
      // atlas addresses of two independent one-pixel probes.
      if(probe)uv[0]=-uv[0];
      const sunlight=j?[dotAlong(p,j.p,j.du),dotAlong(p,j.p,j.dv),j.x+.5,j.y+.5,j.w-1,j.h-1]:[-1,-1,.5,.5,0,0];
      const local=src.near?getUV(p,src.near):[.5,.5];
      const letters=shard||(isSign?[.5-(p.z-center.z)/.705,.5+(p.y-center.y)/.265]:[-1,-1]);
      verts.set([p.x,p.y,p.z,normal.x,normal.y,normal.z,...f.rgb,...uv,...sunlight,...letters,typeIDs.indexOf(f.kind),...local],offset);
      offset+=stride;
    }
  }
  if(!verts.every(Number.isFinite)||offset!==verts.length)throw Error('Non-finite vertex');
  return {a,b,c,ambient,direct,close,verts,rays:new Float32Array(rays),blocks:k.blocks,probes,faces,canopy:k.canopy};
}
