import * as T from 'three';

// Single source of truth for collision, CPU tracing and browser geometry.
export function kit(){
  const parts=[],blocks=[];
  let kind="plaster";
  function tag(next){kind=next}
  const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,12);
  const v=(x,y,s)=>new T.Vector3(x,y,-s),up=v(0,1,0);
  function put(g,x,y,s,w,h,d,shade=1,rotation){
    const m=new T.Matrix4();
    const q=rotation instanceof T.Quaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...(rotation||[0,0,0])));
    m.compose(v(x,y,s),q,new T.Vector3(w,h,d));
    parts.push({g,m,shade,kind});
  }
  function box(x,y,s,w,h,d,shade,rot){put(cube,x,y,s,w,h,d,shade,rot)}
  function block(x,y,s,w,h,d){blocks.push({x,z:-s,base:y-h/2,top:y+h/2,w,d})}
  function solid(...a){box(...a);block(...a)}
  function rod(a,b,r,k=.82){
    const va=v(...a),vb=v(...b),len=va.distanceTo(vb),m=va.clone().lerp(vb,.5);
    put(cyl,m.x,m.y,-m.z,2*r,len,2*r,k,new T.Quaternion().setFromUnitVectors(up,vb.sub(va).normalize()));
  }
  function shape(points,axis,t,depth,shade=1,holes=[]){
    const path=(ps)=>ps.map(([x,y])=>new T.Vector2(x,y));
    const poly=new T.Shape(path(points));
    for(const p of holes)poly.holes.push(new T.Path(path(p)));
    const geo=new T.ExtrudeGeometry(poly,{depth,bevelEnabled:false,curveSegments:12});
    if(axis==='y')put(geo,0,t,0,1,1,1,shade,[-Math.PI/2,0,0]);
    else if(axis==='s')put(geo,0,0,t,1,1,1,shade);
    else put(geo,t,0,0,1,1,1,shade,[0,Math.PI/2,0]);
  }
  // Wrapped geometry is a contact caster for the CPU bake only. Its
  // replacement is drawn by the equipment pass in the identical frame.
  function caster(build){
    const first=parts.length;build();
    for(let i=first;i<parts.length;i++)parts[i].caster=true;
  }
  return {box,solid,rod,shape,put,block,blocks,parts,tag,caster};
}
export function seeded(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
