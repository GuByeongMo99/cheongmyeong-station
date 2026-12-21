import * as T from 'three';
import {seeded} from './kit.mjs';

// Chip a few exposed corners of the actual seeded hull. Retain all of the
// survey points for the far end of the morph, including the buried base.
// Every cut across a shared edge uses the same point on both incident faces.
export function spall(source,salt){
  const p=source.attributes.position;
  const r=seeded(salt),lookup=new Map(),faces=[],points=[];
  for(let i=0;i<p.count;i++){
    const v=new T.Vector3().fromBufferAttribute(p,i),key=v.toArray().join(',');
    if(!lookup.has(key)){
      const point={v,base:v,score:v.y+.39*r()+.09*Math.abs(v.x),edges:new Map(),ring:new Map()};
      lookup.set(key,point);points.push(point);
    }
    if(i%3===0)faces.push([]);
    faces.at(-1).push(lookup.get(key));
  }
  const tips=points.sort((a,b)=>b.score-a.score).slice(0,4);
  for(const a of tips)a.extent=.17+.106*r();
  function corner(a,b){
    if(!a.extent)return a;
    if(!a.edges.has(b)){
      const t=a.extent*(.58+.88*r());
      a.edges.set(b,{v:a.v.clone().lerp(b.v,t),base:a.base});
    }
    return a.edges.get(b);
  }
  const positions=[],coarse=[],uv=[];
  // Use the otherwise unused stone UV to encode the cut target (12+12+16
  // significant bits). Source position is exact, so the last frame before
  // a cell switches back to its regular geometry coincides with that mesh.
  const pack=x=>Math.min(4095,Math.max(0,Math.round(2048+2048*x)));
  function emit(a,b,c){
    for(const {base,v} of [a,b,c]){
      positions.push(v.x,v.y,v.z);
      coarse.push(base.x,base.y,base.z);
      if(v===base)uv.push(0,0);
      else uv.push(pack(v.x)*4096+pack(v.y),v.z);
    }
  }
  function fan(loop){
    for(let i=2;i<loop.length;i++)emit(loop[0],loop[i-1],loop[i]);
  }
  for(const face of faces){
    const loop=[];
    for(let i=0;i<3;i++){
      const a=face[i],start=corner(a,face[(i+2)%3]),end=corner(a,face[(i+1)%3]);
      loop.push(start);
      if(start!==end){
        loop.push(end);
        a.ring.set(end,start);
      }
    }
    fan(loop);
  }
  for(const tip of tips){
    const loop=[],start=tip.ring.keys().next().value;
    let p=start;
    do{
      if(!p||loop.length>=tip.ring.size)throw Error('Open ballast fracture');
      loop.push(p);p=tip.ring.get(p);
    }while(p!==start);
    fan(loop);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.computeVertexNormals();
  geom.setAttribute('position',new T.Float32BufferAttribute(coarse,3));
  geom.setAttribute('itemType',new T.Float32BufferAttribute(new Float32Array(coarse.length/3).fill(source.attributes.itemType.getX(0)),1));
  return geom;
}
