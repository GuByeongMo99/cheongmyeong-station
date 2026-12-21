// Formed sheet metal and pipework for the middle distance. Metres, same
// survey axes as crossing-kit. Write directly to the region's indexed mesh.
// The sweep shares rings; cap vertices keep their flat normals.
import {plus,minus,mul,dot,norm,cross,sin,cos,PI,TAU,lerp} from './crossing-kit.mjs';
const axis=[1,0,0],up=[0,1,0];
const len=v=>Math.hypot(...v);
function frame(d){
  const u=norm(cross(d,Math.abs(d[1])>.86?axis:up));
  return [u,cross(d,u)];
}
export function stock(k,small=false){
  // Roll the sides of an enclosure between two real rims. Use the exposed
  // +D face for a baked print. A fitted box can omit the hidden rear cap.
  function casing(m,T,x,y,z,l,h,w,r,b=.008,n=2,letter=null,back=true){
    const a=Math.min(l*.47,b,r*.62),s=Math.min(r,Math.min(w,h)*.479);
    const bevel=Math.min(a,s*.796),steps=small?1:n;
    const u=minus(T(1,0,0),T(0,0,0)),v=minus(T(0,1,0),T(0,0,0)),t=minus(T(0,0,1),T(0,0,0));
    const edge=[];
    // In the Y,Z plane, the perimeter winds towards positive D.
    for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
      const theta=(j+i/steps)*PI*.5;
      edge.push([(j===1||j===2?-1:1)*(h*.5-s),j>=2?s-w*.5:w*.5-s,cos(theta),sin(theta)]);
    }
    const shape=(j,offset,shrink)=>{
      const [oy,oz,c,d]=edge[j];
      return T(x+offset,y+oy+(s-shrink)*c,z+oz+(s-shrink)*d);
    };
    const rings=bevel>.0001?[[-l*.5,bevel,-.856],[-l*.5+bevel,0,-.188],[l*.5-bevel,0,.188],[l*.5,bevel,.856]]:
      [[-l*.5,0,0],[l*.5,0,0]];
    k.sweep(m,rings.length-1,edge.length,(f,phi)=>{
      const [ox,shrink,nx]=rings[Math.round(f*(rings.length-1))];
      const j=(edge.length-Math.round(phi*edge.length/TAU))%edge.length,[,,a,b]=edge[j];
      const N=plus(mul(u,nx),mul(plus(mul(v,a),mul(t,b)),Math.sqrt(1-nx*nx)));
      return [shape(j,ox,shrink),N];
    });
    for(const sign of back?[-1,1]:[1]){
      const list=edge.map((q,i)=>shape(i,sign*l*.5,bevel));
      if(sign<0)list.reverse();
      if(letter&&sign>0){
        const {paint,uv:[u0,v0,u1,v1]}=letter;
        const uv=edge.map(([y,z,c,d])=>[
          (u1+u0)*.5-(u1-u0)*((s-bevel)*d+z)/(w-2*bevel),
          (v1+v0)*.5-(v1-v0)*((s-bevel)*c+y)/(h-2*bevel)]);
        k.face(paint,list,u,uv);
      }else k.face(m,list,mul(u,sign));
    }
  }
  // Closed or hollow axial sections. Offsets on the axis may backtrack
  // along the inside of a lip. Caps are only made at real ends.
  function lathe(m,O,direction,rows,n=12,cap=true){
    const d=norm(direction),[a,b]=frame(d),last=rows.length-1;
    const N=small?Math.max(6,Math.ceil(n*.65)):n;
    const radial=phi=>plus(mul(a,cos(phi)),mul(b,sin(phi)));
    const normals=rows.map(([x,r],i)=>{
      let A=0,B=0;
      for(const j of [i-1,i+1])if(rows[j]){
        const dx=rows[j][0]-x,dr=rows[j][1]-r;
        const s=(j<i?-1:1)/Math.hypot(dx,dr);
        A+=dx*s;B-=dr*s;
      }
      const m=1/(Math.hypot(A,B)||1);
      return [A*m,B*m];
    });
    k.sweep(m,last,N,(f,phi)=>{
      const j=Math.round(f*last),[x,r]=rows[j],R=radial(-phi),[c,h]=normals[j];
      return [plus(plus(O,mul(d,x)),mul(R,r)),plus(mul(R,c),mul(d,h))];
    });
    if(cap)for(const sign of [-1,1]){
      if(cap==='front'&&sign<0||cap==='back'&&sign>0)continue;
      const [x,r]=rows[sign<0?0:last],p=plus(O,mul(d,x));
      k.face(m,Array.from({length:N},(_,i)=>plus(p,mul(radial(sign*i*TAU/N),r))),mul(d,sign));
    }
  }
  // Straight runs and tangent knees share complete circular sections,
  // including the inner radius. Parallel transport keeps the seam closed.
  function pipe(m,path,r,bend=0,n=8,cap=false){
    const points=[path[0]];
    for(let i=1;i<path.length-1;i++){
      const p=path[i],da=minus(path[i-1],p),db=minus(path[i+1],p);
      const scale=Math.min(bend,.423*len(da),.423*len(db));
      if(scale<.0001||dot(norm(da),norm(db))<-.984){points.push(p);continue}
      const u=plus(p,mul(norm(da),scale)),v=plus(p,mul(norm(db),scale));
      const count=small?2:4;
      for(let j=0;j<=count;j++){
        const t=j/count;
        points.push(lerp(lerp(u,p,t),lerp(p,v,t),t));
      }
    }
    points.push(path.at(-1));
    const N=small?Math.max(4,n-2):n;
    let a;
    const frames=points.map((p,i)=>{
      const prev=i?norm(minus(p,points[i-1])):[0,0,0];
      const next=points[i+1]?norm(minus(points[i+1],p)):[0,0,0];
      const d=norm(plus(prev,next));
      if(!a)a=frame(d)[0];
      const b=norm(cross(d,a));
      a=norm(cross(b,d));
      return [a,b,d];
    });
    const point=(j,phi)=>{
      const [a,b]=frames[j],N=plus(mul(a,cos(phi)),mul(b,sin(phi)));
      return [plus(points[j],mul(N,r)),N];
    };
    const last=points.length-1;
    k.sweep(m,last,N,(f,phi)=>point(Math.round(f*last),-phi));
    if(cap)for(const sign of [-1,1]){
      const j=sign===1?last:0;
      k.face(m,Array.from({length:N},(_,i)=>point(j,sign*i*TAU/N)[0]),mul(frames[j][2],sign));
    }
  }
  function bolt(m,o,d,r=.023){
    const A=norm(d);
    k.tube(m,plus(o,mul(A,-.003)),plus(o,mul(A,r*.91)),r,r*.91,6,true);
  }
  return {casing,lathe,pipe,bolt};
}
