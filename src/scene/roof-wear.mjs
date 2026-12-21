import {triangleAttribute} from '../engine/mesh-stream.mjs';
import {Vector3,Ray,CatmullRomCurve3} from 'three';
import {P} from './plan.mjs';
import {seeded} from './kit.mjs';
import {ceilingSteel} from './reinforcement.mjs';

// Project physical details onto the underside, x [-9.24,-.74], s [4.75,13.25].
// R measures distance to the actual broken edge, G to the exposed steel,
// B to a stress crack. A is the contact field of stone embedded in the lip.
export function roofWear({geometry,meta},batch,size,field){
  const random=seeded(387501),ppm=size/8.5;
  const coords=triangleAttribute(geometry,'position'),type=triangleAttribute(geometry,'surfaceID');
  const point=()=>new Vector3();
  const da=point(),db=point(),normal=point(),p=point();
  const facets=[],edges=[];
  const cuts=[];
  function stroke(x,y,dx,dy,r,ch,value=0){
    x+=9.24;y-=4.75;
    const x0=Math.max(0,Math.floor((x+Math.min(0,dx)-r)*ppm));
    const x1=Math.min(size,Math.ceil((x+Math.max(0,dx)+r)*ppm));
    const y0=Math.max(0,Math.floor((y+Math.min(0,dy)-r)*ppm));
    const y1=Math.min(size,Math.ceil((y+Math.max(0,dy)+r)*ppm));
    const length=dx*dx+dy*dy;
    for(let i=x0;i<x1;i++)for(let j=y0;j<y1;j++){
      const u=(i+.5)/ppm-x,v=(j+.5)/ppm-y;
      const t=length>0?Math.max(0,Math.min(1,(u*dx+v*dy)/length)):0;
      const d=Math.sqrt((u-dx*t)**2+(v-dy*t)**2)/r;
      const index=4*(i+j*size)+ch;
      if(d<1)field[index]=Math.min(field[index],Math.round(value+(255-value)*d));
    }
  }
  function crack(x,s,a,len,fork){
    const n=Math.ceil(len/.046);
    for(let i=0;i<n;i++){
      const angle=a+(random()-.5)*1.55;
      const d=len/n,dx=d*Math.cos(angle),ds=d*Math.sin(angle);
      stroke(x,s,dx,ds,.081,2,(fork?0:13)+Math.round(29*i/n));
      if(fork&&i%5===3&&random()>.55)crack(x,s,a+(random()<.5?-1.143:1.143),len*(.08+.34*random()),false);
      x+=dx;s+=ds;
      a+=(random()-.5)*.245;
    }
  }
  const rate=size<400?54:138;
  for(let i=0;i<coords.count;i+=3){
    if(meta.materials[type.getX(i)]!=='spall')continue;
    const tri=[0,1,2].map(j=>point().fromBufferAttribute(coords,i+j));
    facets.push(tri);
    const [a,b,c]=tri;
    const bottom=tri.filter(v=>Math.abs(v.y-P.roof)<.0001);
    if(bottom.length===2)edges.push(bottom);
    normal.crossVectors(da.subVectors(b,a),db.subVectors(c,a));
    const count=Math.floor(.5*normal.length()*rate+random());
    normal.normalize();
    for(let j=0;j<count;j++){
      const u=Math.sqrt(random()),v=random();
      p.copy(a).addScaledVector(da,u*(1-v)).addScaledVector(db,u*v);
      const width=.012+.061*random()**2.06;
      const shade=.024+.174*random()**1.89;
      stroke(p.x+.41*(p.y-P.roof),-p.z+.279*(p.y-P.roof),0,0,width*.84,3,57);
      p.addScaledVector(normal,-.188*width);
      batch.item('GRAVEL',p.x,p.y,-p.z,width,width*(.68+.42*random()),width*(.73+.27*random()),
        [shade,shade*(.81+.19*random()),shade*(.59+.34*random())],random()*4,random()*5,random()*3);
    }
  }
  const crackRand=seeded(21987);
  for(const [a,b] of edges){
    stroke(a.x,-a.z,b.x-a.x,a.z-b.z,.384,0);
    if(crackRand()>.84){
      const angle=Math.atan2(-a.z-8.8,a.x+4.92)+(crackRand()-.5)*.98;
      crack(a.x,-a.z,angle,.131+.779*crackRand()**1.8,true);
    }
  }
  // Follow each actual curved centreline until it first leaves the concrete.
  // These stains stay on the edge in every camera and in the puddle.
  const ray=new Ray(),hit=point(),closest=point();
  for(const [radius,,nodes] of ceilingSteel){
    const path=new CatmullRomCurve3(nodes.map(([x,y,s])=>new Vector3(x,y,-s)),false,'centripetal');
    const steps=path.getPoints((nodes.length-1)*4);
    for(let i=1;i<steps.length;i++){
      const a=steps[i-1],b=steps[i];
      ray.origin.copy(a);ray.direction.subVectors(b,a).normalize();
      let near=Infinity;
      for(const [u,v,w] of facets){
        if(!ray.intersectTriangle(u,v,w,false,hit))continue;
        const t=hit.distanceTo(a);
        if(t<=a.distanceTo(b)+.0001&&t<near){closest.copy(hit);near=t}
      }
      if(!Number.isFinite(near))continue;
      cuts.push(closest.clone());
      const dx=a.x-b.x,ds=b.z-a.z;
      const extend=.176/Math.max(.03,Math.hypot(dx,ds));
      stroke(closest.x,-closest.z,dx*extend,ds*extend,.132+radius*3,1);
      break;
    }
  }
  return {edges:edges.length,cuts};
}
