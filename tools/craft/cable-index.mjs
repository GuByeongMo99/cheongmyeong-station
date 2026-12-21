// Distance cuts for continuous metalwork. Retain the artist's centreline
// using only existing vertex indices. Never thicken rails or print over
// missing geometry. Run offline after simplification and before packing.
import {Vector3} from 'three';
import {bridgeRings} from './inspect.mjs';

const xyz=(p,j)=>new Vector3().fromBufferAttribute(p,j);
const center=(p,ring)=>{
  const v=new Vector3();
  for(const j of ring)v.add(xyz(p,j));
  return v.multiplyScalar(1/ring.length);
};
const at=(r,i)=>r.start+i*r.stride;
const ring=(r,i)=>Array.from({length:r.sides},(_,k)=>at(r,i)+k);
const diameter=(g)=>g.boundingBox.getSize(new Vector3()).length();

// Simplification can leave both end caps intact but nothing between them.
// Classify the actual rings, including curves whose ends overlap in an
// elevation. The long straight portion of a handrail needs only two rows.
function profile(p,r,scale){
  if(r.rows<2||r.sides<3)return;
  const first=center(p,ring(r,0)),last=center(p,ring(r,r.rows-1));
  let radius=first.distanceTo(xyz(p,r.start));
  const stock=Math.min(scale,1.128);
  if(r.kind==='turn'&&first.distanceTo(last)<Math.max(.08,2.18*radius,stock*.077))return;
  const path=[],dis=[0];
  for(let j=0;j<r.rows;j++){
    const v=center(p,ring(r,j));
    path.push(v);
    radius=Math.max(radius,v.distanceTo(xyz(p,at(r,j))));
    if(j)dis.push(dis[j-1]+v.distanceTo(path[j-1]));
  }
  const len=dis[r.rows-1];
  // Keep the uninterrupted lengths that actually span hardware. Stitching,
  // upholstery piping and fine grilles already sit on a solid backing.
  if(r.kind==='hanger')return {...r,path,dis,len,radius,scale:Math.min(scale,.38)};
  if(radius<.00385||len<Math.max(.11,stock*.111,2.2*radius))return;
  const span=Math.max(...path.map(v=>v.distanceTo(first)));
  if(span<Math.max(.076,stock*.068)||len>span*24)return;
  if(r.kind==='turn'&&len<radius*1.67)return;
  return {...r,path,dis,len,radius,scale:Math.min(scale,1.122)};
}

function segments(path,tolerance){
  const result=[0];
  const recurse=(lo,hi)=>{
    const a=path[lo],diff=path[hi].clone().sub(a),extent=diff.lengthSq();
    let mid=-1,best=tolerance*tolerance;
    for(let j=lo+1;j<hi;j++){
      const delta=path[j].clone().sub(a);
      const t=extent?Math.min(1,Math.max(0,diff.dot(delta)/extent)):0;
      const d=delta.addScaledVector(diff,-t).lengthSq();
      if(d>best){best=d;mid=j}
    }
    if(mid>=0){recurse(lo,mid);recurse(mid,hi)}
    else result.push(hi);
  };
  recurse(0,path.length-1);
  return result;
}

// Check that at least one connected group of triangles spans the run.
// Join rings by index (a narrow UV seam duplicates a single row vertex).
// Also look for unsupported stretches of a curve so a long straight chord
// through a loop cannot stand in for the actual falling cable.
export function soundPath(run,ix,level=0){
  if(ix.length<6)return false;
  const {start,rows,stride,dis,radius,len,path}=run;
  const footprint=level?run.scale/[1,296,82,25][level]:0;
  const endpoint=Math.min(Math.max(radius*1.06,.42*footprint),len*.062);
  const row=v=>Math.floor((v-start)/stride);
  const live=new Uint8Array(rows);
  const parent=Array.from({length:rows},(_,j)=>j);
  const root=v=>{while(parent[v]!==v)v=parent[v];return v};
  for(let i=0;i<ix.length;i+=3){
    const a=row(ix[i]),b=row(ix[i+1]),c=row(ix[i+2]);
    live[a]=live[b]=live[c]=1;
    const k=root(a);parent[root(b)]=k;parent[root(c)]=k;
  }
  const a=live.indexOf(1),b=live.lastIndexOf(1);
  if(a===b||dis[a]>endpoint||len-dis[b]>endpoint||root(a)!==root(b))return false;
  // A single sliver can have the correct length but no visible width.
  // Check how many distinct radial samples remain around each end.
  if(level){
    const sides=run.sides;
    const minSides=Math.min(sides,radius>.041?5:radius>.017?4:3);
    const start=new Set(),end=new Set();
    for(const i of ix){
      const j=row(i),slot=(i-run.start-j*stride)%sides;
      if(dis[j]<=endpoint)start.add(slot);
      if(len-dis[j]<=endpoint)end.add(slot);
    }
    if(start.size<minSides||end.size<minSides)return false;
  }
  const group=root(a);
  const anchors=segments(path,Math.max(radius*2.35,.48*footprint));
  for(const j of anchors){
    let ok=false;
    for(let k=a;k<=b;k++){
      if(live[k]&&root(k)===group&&Math.abs(dis[j]-dis[k])<=Math.max(radius*3.5,footprint*.86)){ok=true;break}
    }
    if(!ok)return false;
  }
  return true;
}

function tube(run,level){
  const {radius,len,path}=run;
  const span=run.scale/[1,296,82,25][level];
  const keep=segments(path,Math.min(len*.046,Math.max(span*.39,radius*[0,.56,1.18,1.76][level])));
  // A later check needs each well-defined bend. Always retain those
  // junctions, even if a coarse endpoint falls on the same center.
  const rows=new Set([...keep,...segments(path,Math.max(span*.48,radius*2.35))]);
  const count=Math.min(run.sides,(radius>.039?6:radius>.017?5:4)+(level===1?1:0));
  // Along a bent rail, the highest piece of metal can lie between two
  // centreline samples, on the outer radius. Preserve the actual extreme
  // row AND the angular slot. Share that angular grid over the entire run.
  const angles=new Set();
  for(let j=0;j<count;j++)angles.add(Math.round(j*run.sides/count)%run.sides);
  for(const v of run.extrema){
    rows.add(Math.floor((v-run.start)/run.stride));
    angles.add((v-run.start)%run.stride%run.sides);
  }
  const rim=[...angles].sort((a,b)=>a-b);
  return bridgeRings([...rows].sort((a,b)=>a-b).map(j=>rim.map(a=>at(run,j)+a)),rim.length);
}

// An alternating sequence of interlocking rings. For inspection distance
// retain a triangular cross-section at the bends. At middle distance the
// hole and outline are still important. Use inner and outer samples from
// the same measured rim, retaining a real hole at grazing angles.
function links(p,run,level){
  const rows=[0,2,4,5,7,9,11,12];
  if(run.rows!==15||run.sides!==6)throw Error('Changed link profile');
  const loops=rows.map(i=>ring(run,i));
  if(level===1)return bridgeRings([...loops,loops[0]],3);
  const mid=center(p,loops.flat());
  const points=loops.map(a=>{
    const v=a.map(i=>[xyz(p,i).distanceToSquared(mid),i]).sort((a,b)=>a[0]-b[0]);
    return [v[0][1],v.at(-1)[1]];
  });
  const out=[];
  for(let j=0;j<points.length;j++){
    const [a,b]=points[j],[c,d]=points[(j+1)%points.length];
    out.push(a,b,d,a,d,c);
  }
  return out;
}

// When the opening of a link is smaller than a pixel, trace the sag from
// anchor to anchor. Use a ring on the end of the first and last link and
// intermediate rings on the *actual* chain. Never connect two separate
// lengths on the same barrier, or adjacent points on different chains.
function distantChain(p,runs){
  if(runs.length===1)return links(p,runs[0],2);
  const loop=r=>Array.from({length:r.rows-1},(_,i)=>ring(r,i));
  const points=runs.map(r=>center(p,loop(r).flat()));
  // The end contact eyes face along the chain, not necessarily local +X.
  const extreme=(j,sign)=>{
    const u=points[j+sign].clone().sub(points[j]).normalize();
    const rings=loop(runs[j]);
    return rings.map(a=>[center(p,a).dot(u),a]).sort((a,b)=>a[0]-b[0])[0][1];
  };
  const head=extreme(0,1),tail=extreme(runs.length-1,-1);
  const axis=points.at(-1).clone().sub(points[0]).normalize();
  let normal=new Vector3(0,0,1);
  if(Math.abs(normal.dot(axis))>.9)normal.set(0,1,0);
  const side=normal.clone().cross(axis).normalize();
  normal=axis.clone().cross(side);
  // The silhouette is formed by the two alternating links. Choose the
  // nearest surface point in three common directions to avoid twisting.
  const frame=(range)=>{
    const mid=center(p,range);
    const result=[];
    for(let j=0;j<3;j++){
      const t=j*Math.PI*2/3;
      const d=side.clone().multiplyScalar(Math.cos(t)).addScaledVector(normal,Math.sin(t));
      let chosen=-1,best=-Infinity;
      for(const i of range){
        const delta=xyz(p,i).sub(mid);
        const score=d.dot(delta)-.39*Math.abs(axis.dot(delta));
        if(score>best&&!result.includes(i)){chosen=i;best=score}
      }
      result.push(chosen);
    }
    return result;
  };
  const rings=[frame(head)];
  const step=runs.length>9?4:2;
  for(let j=0;j<runs.length-1;j+=step){
    const k=Math.min(runs.length-2,j+Math.floor(step*.5)-1);
    rings.push(frame([...loop(runs[k]).flat(),...loop(runs[k+1]).flat()]));
  }
  rings.push(frame(tail));
  return bridgeRings(rings,3);
}

// Connect only consecutive links drawn in the same run. The two jamb
// hooks are separate links placed after the diagonal runs on the grille.
function linkRows(p,items){
  const out=[];
  let prev;
  for(const r of items){
    if(r.kind!=='link')continue;
    const mid=center(p,Array.from({length:r.rows-1},(_,j)=>ring(r,j)).flat());
    let extent=0;
    for(let i=r.start;i<r.end;i++)extent=Math.max(extent,mid.distanceTo(xyz(p,i)));
    if(!prev||prev.run.end!==r.start||mid.distanceTo(prev.mid)>1.26*(extent+prev.extent))out.push([]);
    out.at(-1).push(r);
    prev={mid,extent,run:r};
  }
  return out;
}

function collect(ix,lookup,n){
  const faces=Array.from({length:n},()=>[]);
  for(let i=0;i<ix.length;i+=3){
    const a=lookup[ix[i]];
    if(a&&lookup[ix[i+1]]===a&&lookup[ix[i+2]]===a)faces[a-1].push(ix[i],ix[i+1],ix[i+2]);
  }
  return faces;
}
export function traceCuts(g,runs){
  if(!runs.length)return null;
  const p=g.attributes.position;
  if(!g.boundingBox)g.computeBoundingBox();
  const scale=diameter(g),profiles=[];
  for(const source of runs){
    if(source.start<0||source.end>p.count)throw Error('Unexpected geometry extent '+g.name);
    if(source.kind==='fixture')continue;
    // Telescopic aerials have dedicated, hand-authored section rings
    // that also bridge the screw-on foot. Leave those to rigging.mjs.
    const {socket,tip}=g.userData.features||{};
    if(source.start>=socket&&source.end<=tip)continue;
    const r=source.kind==='link'?{...source}:profile(p,source,scale);
    if(r){r.id=profiles.length;profiles.push(r)}
  }
  if(!profiles.length)return null;
  const tags=new Uint16Array(p.count);
  for(const d of profiles)tags.fill(d.id+1,d.start,d.end);
  const chains=linkRows(p,profiles);
  const paths=profiles.filter(a=>a.kind!=='link');
  // At most six additional anchors per complete object. Choose only
  // referenced vertices, ignoring spare UV poles and helper points.
  for(const run of paths)run.extrema=[];
  if(paths.length){
    const high=new Float64Array(6).fill(-Infinity),tip=new Uint32Array(6);
    const a=p.array;
    for(const i of g.index.array)for(let axis=0;axis<3;axis++){
      const x=a[3*i+axis];
      if(x>high[axis]){tip[axis]=i;high[axis]=x}
      if(-x>high[axis+3]){tip[axis+3]=i;high[axis+3]=-x}
    }
    for(const i of tip)profiles[tags[i]-1]?.extrema?.push(i);
  }
  function improve(ix,tier){
    const faces=collect(ix,tags,profiles.length);
    const replace=new Map();
    const repairs=[];
    for(const run of paths){
      if(soundPath(run,faces[run.id],tier))continue;
      const patch=tube(run,tier);
      if(!soundPath(run,patch,tier))throw Error('Path no longer continuous '+g.name+' '+run.id);
      repairs.push(run.id);
      replace.set(run.id,patch);
    }
    for(const chain of chains){
      if(tier===3){
        for(const r of chain)replace.set(r.id,[]);
        replace.set(chain[0].id,distantChain(p,chain));
      }else for(const r of chain)replace.set(r.id,links(p,r,tier));
    }
    if(!replace.size)return {index:ix,repairs};
    const dst=[];
    for(let i=0;i<ix.length;i+=3){
      const a=tags[ix[i]];
      if(a&&replace.has(a-1)&&tags[ix[i+1]]===a&&tags[ix[i+2]]===a)continue;
      dst.push(ix[i],ix[i+1],ix[i+2]);
    }
    for(const list of replace.values())for(const j of list)dst.push(j);
    return {index:new ix.constructor(dst),repairs};
  }
  // Verify paths after all packing and elimination of vanishing faces.
  function assess(ix,tier=0){
    const faces=collect(ix,tags,profiles.length);
    const missing=paths.filter(run=>!soundPath(run,faces[run.id],tier)).map(run=>run.id);
    const gaps=[];
    for(const [j,chain] of chains.entries()){
      // A projection along the full chord must include the joined eyes.
      const first=chain[0],last=chain.at(-1);
      const a=center(p,ring(first,0)),z=center(p,ring(last,7));
      const axis=z.clone().sub(a).normalize();
      let lo=Infinity,hi=-Infinity;
      const spans=[];
      const low=first.start,high=last.end;
      for(let k=low;k<high;k++){
        const q=xyz(p,k).dot(axis);
        lo=Math.min(lo,q);hi=Math.max(hi,q);
      }
      for(let k=0;k<ix.length;k+=3){
        if(ix[k]<low||ix[k]>=high||ix[k+1]<low||ix[k+1]>=high||ix[k+2]<low||ix[k+2]>=high)continue;
        const qs=[0,1,2].map(t=>xyz(p,ix[k+t]).dot(axis));
        spans.push([Math.min(...qs),Math.max(...qs)]);
      }
      let at=lo;
      const tolerance=.016;
      for(const [x,y]of spans.sort((a,b)=>a[0]-b[0])){
        if(x>at+tolerance)gaps.push([j,x-at]);
        at=Math.max(at,y);
      }
      if(at<hi-tolerance)gaps.push([j,hi-at]);
    }
    return {missing,gaps};
  }
  return {paths,chains,improve,assess};
}
