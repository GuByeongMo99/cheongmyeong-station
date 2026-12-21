// Local copy of the project owner's realistic-3d-props geometry checks.
// Independent of the renderer. Inspect only referenced vertices: coarser
// levels may share every attribute with the original and use fewer indices.
export function inspectGeometry(g, {
  required=['position','normal'], landmarks={}, normalTolerance=.005
}={}) {
  const attrs=g.attributes,p=attrs.position,n=attrs.normal;
  if(!p||p.itemSize!==3||!p.count||required.some(k=>!attrs[k]||attrs[k].count!==p.count))throw Error('attribute mismatch');
  if(n&&n.itemSize!==3)throw Error('normal size');
  const index=g.getIndex(), start=g.drawRange.start, total=index?.count??p.count;
  const end=Math.min(total,start+g.drawRange.count);
  if(!Number.isInteger(start)||start<0||!Number.isInteger(end)||end<=start||(end-start)%3)throw Error('invalid draw range');
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  const entries=Object.entries(landmarks),seen=new Uint8Array(p.count),hits=Object.fromEntries(entries.map(([k])=>[k,0]));
  let usable=0,degenerate=0;
  const read=i=>{
    const j=index?index.getX(i):i;
    if(!Number.isInteger(j)||j<0||j>=p.count)throw RangeError('bad index '+j);
    const point=[p.getX(j),p.getY(j),p.getZ(j)];
    if(!seen[j]){
      if(!point.every(Number.isFinite))throw Error('nonfinite position '+j);
      if(n&&!(Math.abs(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))-1)<=normalTolerance))throw Error('nonunit normal '+j);
      for(const name of required){
        const a=attrs[name];
        if(a===n||a===p)continue;
        for(let c=0;c<a.itemSize;c++)if(!Number.isFinite(a.getComponent(j,c)))throw Error(name+' at '+j);
      }
      for(let c=0;c<3;c++){min[c]=Math.min(min[c],point[c]);max[c]=Math.max(max[c],point[c])}
      seen[j]=1;usable++;
    }
    return [j,...point];
  };
  for(let i=start;i<end;i+=3){
    const a=read(i),b=read(i+1),c=read(i+2);
    const x=b[1]-a[1],y=b[2]-a[2],z=b[3]-a[3],u=c[1]-a[1],v=c[2]-a[2],w=c[3]-a[3];
    if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)===0){degenerate++;continue}
    for(const [name,predicate] of entries)
      if(predicate(g,a[0],b[0],c[0]))hits[name]++;
  }
  const triangles=(end-start)/3;
  if(degenerate===triangles)throw Error('all triangles degenerate');
  return {triangles,vertices:usable,allocated:p.count,degenerate,min,max,hits};
}
export function verifyLevels(geometries,{boundsTolerance,strictlyDecreasing=false,...geometryChecks}={}) {
  if(!geometries.length)throw Error('missing levels');
  if(boundsTolerance!=null&&(!Number.isFinite(boundsTolerance)||boundsTolerance<0))throw Error('invalid bounds tolerance');
  const rows=[];
  for(const [level,g] of geometries.entries()){
    const row=inspectGeometry(g,geometryChecks);
    for(const [key,hits] of Object.entries(row.hits))if(!hits)throw Error('lost '+key+' at level '+level);
    if(level){
      const diff=row.triangles-rows.at(-1).triangles;
      if(diff>0||strictlyDecreasing&&diff===0)throw Error('level '+level+' did not reduce triangles');
      if(boundsTolerance!=null)for(const side of ['min','max'])for(let axis=0;axis<3;axis++)
        if(Math.abs(row[side][axis]-rows[0][side][axis])>boundsTolerance)throw Error('bounds drift at level '+level);
    }
    rows.push(row);
  }
  return rows;
}

// Approximate diameter of a world-space bounding sphere in render pixels.
// Update the projection & inverse world matrices before calling. Only call
// after frustum culling. Choose a separate history for each pass and object.
export function projectedDiameter(camera,height,center,radius) {
  if(!(height>0&&radius>=0&&[height,radius,center.x,center.y,center.z].every(Number.isFinite)))
    throw RangeError('invalid world sphere or viewport');
  const scale=height*Math.abs(camera.projectionMatrix.elements[5])*radius;
  if(camera.isOrthographicCamera)return scale;
  if(!camera.isPerspectiveCamera)throw TypeError('supply a perspective or orthographic camera');
  const e=camera.matrixWorldInverse.elements;
  const z=-(e[2]*center.x+e[6]*center.y+e[10]*center.z+e[14]);
  if(z+radius<=0)return 0;
  return z<=radius?Infinity:scale/z;
}
export function selectLevel(pixels,cuts,previous=-1,band=.08) {
  if(!(pixels>=0&&band>=0&&band<1&&Number.isInteger(previous)&&previous>=-1&&previous<=cuts.length)||
     cuts.some((c,i)=>!Number.isFinite(c)||c<=0||i>0&&c>=cuts[i-1]))throw RangeError('invalid diameter, levels or band');
  for(let i=0;i<cuts.length;i++){
    const threshold=cuts[i]*(previous<0?1:previous<=i?1-band:1+band);
    if(pixels>=threshold)return i;
  }
  return cuts.length;
}

// For slender features, a retained tip and the right bounds do not prove a
// retained shaft. Project nondegenerate triangles of ONE feature onto its
// long axis and return uncovered intervals. This is not a topology proof.
export function uncoveredSpans(g,{
  axis=[0,1,0], from, to, tolerance=0, include=()=>true
}={}){
  if(!Array.isArray(axis)||axis.length!==3||!axis.every(Number.isFinite)||!Math.hypot(...axis)||
     ![from,to,tolerance].every(Number.isFinite)||to<=from||tolerance<0)throw RangeError('invalid coverage interval');
  const l=Math.hypot(...axis),p=g.attributes.position;
  const project=i=>(axis[0]*p.getX(i)+axis[1]*p.getY(i)+axis[2]*p.getZ(i))/l;
  const segments=[];
  inspectGeometry(g,{required:['position'],landmarks:{
    span:(mesh,a,b,c)=>{
      if(!include(mesh,a,b,c))return false;
      const x=project(a),y=project(b),z=project(c);
      const lo=Math.max(from,Math.min(x,y,z)),hi=Math.min(to,Math.max(x,y,z));
      if(hi>lo)segments.push([lo,hi]);
      return hi>lo;
    }
  }});
  segments.sort((a,b)=>a[0]-b[0]);
  let end=from;
  const gaps=[];
  for(const [lo,hi] of segments){
    if(lo-end>tolerance)gaps.push([end,lo]);
    end=Math.max(end,hi);
  }
  if(to-end>tolerance)gaps.push([end,to]);
  return gaps;
}

// Stitch sparse source rings using the original vertex indices. Pass rings
// in path order and consistent angular order, without repeated seam vertices.
// The result is an open tube. Keep hardware or a cap at either end.
export function bridgeRings(rings,sides=5){
  if(!Number.isInteger(sides)||sides<3||!Array.isArray(rings)||rings.length<2)
    throw RangeError('at least two rings with three or more sides are needed');
  const points=rings.map(r=>{
    if(!r||!Number.isInteger(r.length)||r.length<sides||new Set(r).size!==r.length||
       !Array.from(r).every(i=>Number.isSafeInteger(i)&&i>=0))throw Error('invalid ring');
    return Array.from({length:sides},(_,j)=>r[Math.round(j*r.length/sides)%r.length]);
  });
  const out=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      out.push(a[j],a[k],b[k],a[j],b[k],b[j]);
    }
  }
  return out;
}
