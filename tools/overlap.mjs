// Intersect coplanar, equally oriented triangles in world space. Opposite
// normals are legitimate butted parts. A shared vertex or edge has zero area.
import {Vector3 as V} from 'three';
function overlap(a,b,n){
  let poly=a;
  for(let i=0;i<3;i++){
    const p=b[i],across=new V().subVectors(b[(i+1)%3],p).cross(n);
    const side=x=>across.dot(x)-across.dot(p);
    const next=[];
    for(let j=0;j<poly.length;j++){
      const x=poly[j],y=poly[(j+1)%poly.length];
      const u=side(x),v=side(y);
      if(u<=0)next.push(x);
      if((u<0&&v>0)||(u>0&&v<0))next.push(x.clone().lerp(y,u/(u-v)));
    }
    poly=next;
    if(poly.length<3)return 0;
  }
  let area=0;
  for(let i=2;i<poly.length;i++){
    const o=poly[0];
    area+=new V().subVectors(poly[i-1],o).cross(new V().subVectors(poly[i],o)).length()*.5;
  }
  return area;
}
function bounds(points){
  return ['x','y','z'].map(k=>{
    const p=points.map(v=>v[k]);
    return [Math.min(...p),Math.max(...p)];
  });
}
export function coplanar(parts,areaLimit=.000001){
  const groups=new Map(),found=[];
  for(const [id,{g,m,kind}] of parts.entries()){
    const p=g.attributes.position;
    const pos=Array.from({length:p.count},(_,i)=>new V().fromBufferAttribute(p,i).applyMatrix4(m));
    const seq=g.index?.array;
    for(let i=0;i<(seq?.length||p.count);i+=3){
      const tri=[i,i+1,i+2].map(j=>pos[seq?seq[j]:j]);
      const [a,b,c]=tri;
      const n=new V().subVectors(b,a).cross(new V().subVectors(c,a)).normalize();
      if(n.lengthSq()<.99)continue;
      const key=[...n,n.dot(a)].map(v=>Math.round(v*50000)).join('/');
      if(!groups.has(key))groups.set(key,[]);
      const box=bounds(tri),list=groups.get(key);
      for(const prev of list){
        if(box.some(([min,max],j)=>min>prev.box[j][1]+1e-6||max<prev.box[j][0]-1e-6))continue;
        const area=overlap(tri,prev.tri,n);
        if(area>areaLimit){
          const range=box.map(([lo,hi],j)=>[Math.max(lo,prev.box[j][0]),Math.min(hi,prev.box[j][1])]);
          found.push({a:prev.kind,b:kind,ids:[prev.id,id],range,area});
        }
      }
      list.push({tri,box,id,kind});
    }
  }
  return found;
}
