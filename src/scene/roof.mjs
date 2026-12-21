import * as T from 'three';
import {P} from './plan.mjs';
import {ribbed} from './sweep.mjs';
import {seeded} from './kit.mjs';

function mesh(k,kind,vertices,shade){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  // Preserve major breaks and soften only neighbouring small facets.
  // Never weld the intact underside into the exposed edge.
  if(kind==='spall'){
    const {position:p,normal:n}=geo.attributes;
    const adjacent=new Map(),data=[];
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
      const dir=new T.Vector3().fromBufferAttribute(n,i);
      if(!adjacent.has(key))adjacent.set(key,[]);
      adjacent.get(key).push(dir);
      data.push({dir,key});
    }
    for(const [i,{dir,key}] of data.entries()){
      const avg=new T.Vector3();
      for(const other of adjacent.get(key)){
        const d=dir.dot(other);
        if(d>.47)avg.addScaledVector(other,Math.min(1,(d-.47)*3.61));
      }
      const out=avg.normalize().lerp(dir,.224).normalize();
      n.setXYZ(i,out.x,out.y,out.z);
    }
  }
  k.tag(kind);
  k.put(geo,0,0,0,1,1,1,shade);
}
const at=(pts,y)=>pts.map(([x,s])=>[x,y,-s]);

// The forms and broken edge all use the same vertices. In particular, no
// vertical extrusion of the original hole remains behind the exposed section.
export function lipProfile(line){
  const random=seeded(531928),points=[];
  for(let i=0;i<line.length;i++){
    const [x,s]=line[i],[bx,bs]=line[(i+1)%line.length];
    const d=Math.hypot(bx-x,bs-s),pieces=Math.ceil(d/.137);
    for(let q=0;q<pieces;q++){
      const t=q===0?0:(q-.28+.56*random())/pieces;
      const width=Math.min(.074,Math.min(Math.abs(bs-s)/pieces,.126)*.71+.003);
      const edge=q===0?0:(random()-.5)*width/d;
      points.push([x+t*(bx-x)+(bs-s)*edge,s+t*(bs-s)-(bx-x)*edge]);
    }
  }
  // Recess the bottom spalled edge and leave small ledges of exposed coarse
  // concrete. The shear below is confined to the unsupported edge.
  // Most rings pull towards a common centre. Neighbouring chips
  // share a direction at sharp corners so their triangles cannot fan past
  // one another as they would with independent face-normal displacements.
  const axes=points.map(([x,s])=>{
    const west=Math.min(1,Math.max(0,(x+4.42)*3.3),Math.max(0,(s-6.44)*1.25),Math.max(0,(11.472-s)*1.83));
    const dx=-4.89-x-west,ds=(8.73-s)*(1-west),d=Math.hypot(dx,ds);
    return [dx/d,ds/d,Math.min(1,d/2.94),random()];
  });
  const bands=[[0,0,0,0],[.035,.05,.046,.08],[.128,.114,.086,.109],
    [.203,.225,.103,.098],[.148,.354,.119,.094],[.122,.458,.083,.093],[.048,.54,.063,0]];
  return bands.map(([depth,height,chip,range])=>points.map(([x,s],i)=>{
    const [u,v,scale,fleck]=axes[i];
    // A section has sheared down with the lower reinforcement. Its upper
    // surface stays level with the rest of the roof. No floating overlay.
    const shear=Math.exp(-((x+3.853)**2/.56+(s-9.119)**2/.259));
    const roll=depth===0?0:Math.max(0,1-Math.max(height-.114,0)/.342);
    const amount=scale*(depth*(.73+.39*fleck)+chip*(random()-.49));
    return [x+u*amount-.124*roll*shear,P.roof+height+(random()-.5)*range-.152*roll*shear,-s-v*amount];
  }));
}

// Local cover loss beside the breach. It opens only on the bottom of
// the slab. The unbroken top keeps out sky rays. Both ends of each bar
// are still embedded in the shell, visible at the edge of the pocket.
export const pocketSteel=[
  [[-3.184,5.358,7.774],[-3.181,5.356,8.331],[-3.194,5.346,8.851],[-3.199,5.334,9.513],[-3.18,5.357,10.113]],
  [[-2.59,5.383,9.237],[-3.06,5.384,9.237],[-3.713,5.38,9.237]]
];
const pocket=[
  [-3.223,8.061],[-3.116,8.138],[-3.104,8.264],[-2.939,8.326],[-3.006,8.561],
  [-2.818,8.733],[-2.79,8.928],[-2.68,9.054],[-2.738,9.148],[-2.731,9.336],
  [-2.93,9.385],[-2.947,9.551],[-3.074,9.59],[-3.122,9.815],[-3.247,9.934],
  [-3.257,9.689],[-3.415,9.506],[-3.38,9.354],[-3.549,9.298],[-3.487,9.192],
  [-3.582,9.116],[-3.562,8.876],[-3.421,8.828],[-3.469,8.716],[-3.368,8.664],
  [-3.312,8.36],[-3.214,8.284]
];
export function slabWithOpening(k,outline,line,vents){
  const plane=[],section=[],exposed=[],rings=lipProfile(line),rand=seeded(743152);
  const depth=P.roof+.54;
  const point=([x,,z])=>new T.Vector2(x,-z);
  const flat=(y,edge,up)=>{
    const border=at(outline,y),holes=[edge,...vents.map(h=>at(h,y))];
    if(!up)holes.push(at(pocket,P.roof));
    const verts=[...border,...holes.flat()];
    const tri=T.ShapeUtils.triangulateShape(border.map(point),holes.map(h=>h.map(point)));
    for(const [i,j,l] of tri){
      if(up)plane.push(...verts[i],...verts[j],...verts[l]);
      else plane.push(...verts[l],...verts[j],...verts[i]);
    }
  };
  const span=(verts,lo,hi,inside)=>{
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length;
      const [a,b,c,d]=inside?[lo[j],lo[i],hi[i],hi[j]]:[lo[i],lo[j],hi[j],hi[i]];
      if(rand()<.5)verts.push(...a,...b,...c,...a,...c,...d);
      else verts.push(...a,...b,...d,...b,...c,...d);
    }
  };
  flat(P.roof,rings[0],false);flat(depth,rings.at(-1),true);
  span(plane,at(outline,P.roof),at(outline,depth),false);
  for(const h of vents)span(plane,at(h,P.roof),at(h,depth),true);
  for(let i=1;i<rings.length;i++)span(section,rings[i-1],rings[i],true);
  let before=at(pocket,P.roof);
  for(const [height,factor] of [[.023,.94],[.069,.873],[.14,.762]]){
    const after=pocket.map(([x,s])=>[-3.184+(x+3.184)*factor,P.roof+height+(height===.14?0:(rand()-.5)*.031),
      -9.-(s-9.)*(.7+.3*factor)]);
    span(exposed,before,after,true);
    before=after;
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(before.map(point),[]))
    exposed.push(...before[c],...before[b],...before[a]);
  mesh(k,'ceiling',plane,1);
  mesh(k,'spall',section,.845);
  mesh(k,'spall',exposed,.619);
  for(const path of pocketSteel)ribbed(k,path,.013,.716,1.265);
}
