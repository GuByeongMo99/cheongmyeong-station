import * as T from 'three';

// Small closed solids for stamped fittings. Rings are in local right-handed
// XYZ. The rolled lip, underside and upper face share the same boundary.
function skin(k,kind,points,triangles,shade,uv){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  if(uv)g.setAttribute('surfaceUV',new T.Float32BufferAttribute(uv.flat(),2));
  g.setIndex(triangles);
  g.computeVertexNormals();
  k.tag(kind);k.put(g,0,0,0,1,1,1,shade);
}
function capped(k,kind,loops,alongY,shade){
  const pts=loops.flat(),ix=[],m=loops[0].length;
  // The loop order in XZ is the reverse of that in XY.
  function tri(a,b,c,flip=false){if(flip!==alongY)ix.push(c,b,a);else ix.push(a,b,c)}
  for(let l=1;l<loops.length;l++)for(let i=0;i<m;i++){
    const a=(l-1)*m+i,b=(l-1)*m+(i+1)%m;
    tri(a,b,b+m);tri(a,b+m,a+m);
  }
  for(const far of [false,true]){
    const base=pts.length,ring=loops[far?loops.length-1:0];
    const centre=ring.reduce((q,p)=>p.map((v,d)=>v/m+q[d]),[0,0,0]);
    pts.push(...ring,centre);
    for(let i=0;i<m;i++)tri(base+m,base+i,base+(i+1)%m,!far);
  }
  skin(k,kind,pts,ix,shade);
}
// A slim ballast cover with a semicircular return at both ends. The
// underside fits directly against the raised land of the reflector.
export function ballast(k,close){
  const n=close?10:5;
  const profile=close?[[.103,.048],[.109,.054],[.127,.053],[.144,.049],[.158,.043],[.167,.034],[.17,.024]]:
    [[.103,.048],[.12,.054],[.157,.043],[.17,.024]];
  const loops=profile.map(([y,r])=>{
    const points=[];
    for(const side of [1,-1]){
      for(let j=0;j<=n;j++){
        const a=Math.PI*j/n;
        points.push([side*r*Math.cos(a),y,side*(.573+r*Math.sin(a))]);
      }
    }
    return points;
  });
  capped(k,'enamel',loops,true,.87);
}
export function porcelain(k,x,s,close){
  const n=close?13:5;
  const slices=close?[[-.017,.78],[-.015,.94],[-.01,1],[.01,1],[.015,.94],[.017,.78]]:[[-.017,.9],[-.012,1],[.012,1],[.017,.9]];
  const loops=slices.map(([z,r])=>{
    const points=[];
    for(const side of [1,-1]){
      for(let j=0;j<=n;j++){
        const a=Math.PI*j/n,radius=side>0?.0198:.027;
        points.push([x+side*r*radius*Math.cos(a),.002+(side>0?.034:0)+side*r*radius*Math.sin(a),z-s]);
      }
    }
    return points;
  });
  capped(k,'socket',loops,false,1.75);
}
// A thin pressed wave in the middle feeds two shallow parabolic wings.
// Their free ends are cut back around the ceramic sockets. There is no
// perimeter frame across the tubes or flat end board behind the sockets.
export function shade(k,i,close){
  const half=close?[[0,.1005],[.017,.1005],[.032,.097],[.056,.095],[.074,.093],
    [.091,.088],[.107,.079],[.119,.067],[.125,.057],[.127,.051],[.130,.050]]:
    [[0,.1005],[.034,.097],[.074,.093],[.106,.079],[.125,.057],[.13,.05]];
  const profile=half.slice(1).reverse().map(([u,y])=>[-u,y]).concat(half);
  const lengths=close?[-1,-.962,-.872,-.786,-.626,-.493,-.326,-.144,0,.144,.326,.493,.626,.79,.88,.957,1]:[-1,-.83,.83,1];
  const pts=[],uv=[],ix=[],nx=profile.length,ny=lengths.length,N=nx*ny;
  for(const thickness of [0,.0025]){
    for(const t of lengths)for(const [x,h] of profile){
      const u=Math.abs(x)/.13;
      const edge=Math.pow(u,4.7);
      // The small centre tab reaches to the yoke at each end.
      const tab=T.MathUtils.smoothstep(Math.abs(x),.017,.06);
      const end=.605-tab*(.034+.018*u*u+.077*edge);
      const z=t*end;
      // A local curl of sheet metal where one tube fell out by the stairs.
      const outer=T.MathUtils.smoothstep(Math.abs(x),.046,.13);
      const damage=i===2&&x<0?outer*Math.exp(-((z+.309)**2)/.031):0;
      const ripple=u**3*(.0028*Math.cos(7*z+.64*i+x*10)+.00091*Math.sin(33*z+i));
      const y=h+thickness+.014*outer*Math.pow(Math.abs(t),9)+ripple*tab+.049*damage;
      pts.push([x+.017*damage,y,z]);
      uv.push([.13-Math.abs(x),end-Math.abs(z)]);
    }
  }
  const quad=(a,b,c,d)=>ix.push(a,b,c,a,c,d);
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const a=j*nx+i;
    quad(a,a+1,a+nx+1,a+nx);
    quad(a+N,a+N+nx,a+N+nx+1,a+N+1);
  }
  // Duplicate boundary vertices to keep the break in surface normals at
  // the millimetre-thick edge, without changing its position.
  function edge(a,b){
    const first=pts.length;
    for(const j of [a,a+N,b+N,b]){pts.push(pts[j]);uv.push(uv[j])}
    quad(first,first+1,first+2,first+3);
  }
  for(let j=0;j<ny-1;j++){
    const a=j*nx;
    edge(a+nx,a);edge(a+nx-1,a+nx*2-1);
  }
  for(let i=0;i<nx-1;i++){
    edge(i,i+1);edge(N-nx+i+1,N-nx+i);
  }
  skin(k,'reflector',pts,ix,i===2?.76:1,uv);
  // Rolled hems are round along their whole length, including the dent.
  if(close){
    for(const m of [0,nx-1]){
      const line=lengths.map((_,j)=>pts[m+j*nx]);
      const rings=line.map(([x,y,z])=>Array.from({length:7},(_,n)=>{
        const a=n*Math.PI*2/7;
        return [x+.00372*Math.cos(a),y+.002+.00372*Math.sin(a),z];
      }));
      capped(k,'trim',rings,false,.67);
    }
  }
}
