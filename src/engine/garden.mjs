import * as T from 'three';
import {gardenScatter} from '../scene/quay-trees.mjs';
import vertex from '../shaders/garden.vert.glsl';
import fragment from '../shaders/garden.frag.glsl';
import {seeded} from '../scene/kit.mjs';

const up=new T.Vector3(0,1,0);
const normal=new T.Vector3(),right=new T.Vector3(),v=new T.Vector3();
export function riverGarden(u){
  const root=new T.Group(),TYPES=['leaves','ivy','reeds','seeds','litter','twigs'];
  const foliage=new T.ShaderMaterial({uniforms:u,glslVersion:T.GLSL3,vertexShader:vertex,
    fragmentShader:fragment,side:T.DoubleSide});
  const cells=new Map(),rand=seeded(74317);
  function cell(p){
    const id=Math.floor(-p.z/6);
    if(!cells.has(id))cells.set(id,{points:[],vectors:[],tex:[],index:[],attrib:[]});
    return cells.get(id);
  }
  const tally=Array(6).fill(0);
  function leaf(p,d,w,len,light,seed,id){
    const {points,vectors,tex,index,attrib}=cell(p);
    const offset=points.length/3;
    const grass=id===2,reed=id===3,fallen=id===4,twig=id===5;
    const n=fallen||grass||reed||twig?3:id===1?6:4;
    right.crossVectors(d,up).normalize().applyAxisAngle(d,(seed-.5)*(fallen?.12:1.724));
    normal.crossVectors(right,d).normalize();
    const bend=twig?0:fallen?.05:reed?.084:grass?.221:.163;
    for(let i=0;i<=n;i++){
      const t=i/n;
      const width=grass?1.-t*t:reed?t<.75?.224:1-t:twig?1-t*.7:
        (id===1?[.034,.86,1,.713,.397,.18,.006][i]:Math.sqrt(Math.max(.0006,Math.sin(t*3.14159265)))*(1.1-.43*t));
      for(const sign of [-1,1]){
        v.copy(p).addScaledVector(d,len*t)
          .addScaledVector(normal,len*bend*(Math.sin(t*3.141593)*.574-(fallen?0:t*t*.491)))
          .addScaledVector(right,w*.5*width*sign+(twig?0:w*.09*t*t+len*(seed-.5)*.072*Math.sin(5*t)));
        if(grass||reed)v.y-=len*t*t*(grass?.21:.056);
        points.push(v.x,v.y,v.z);
        vectors.push(normal.x+d.x*(t-.5)*.64,normal.y+d.y*(t-.5)*.64,normal.z+d.z*(t-.5)*.64);
        tex.push(sign*width,t);attrib.push(light,seed,id);
      }
      if(i){
        const a=offset+2*i;
        index.push(a-2,a-1,a,a-1,a+1,a);
      }
    }
    tally[id]++;
  }
  function stem(a,b,r1,r2,n){
    if(n!==3&&r1!==.009)return;
    const axis=b.clone().sub(a);
    const len=axis.length();
    if(len<.0001)return;
    leaf(a,axis.normalize(),r1*2,len,.61,rand(),5);
  }
  gardenScatter(leaf,stem);
  let triangles=0;
  for(const [i,{points,vectors,tex,index,attrib}] of cells){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(vectors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    g.setAttribute('pigment',new T.Float32BufferAttribute(attrib,3));
    g.setIndex(index);
    triangles+=index.length/3;g.computeBoundingSphere();
    g.boundingSphere.radius+=.22;
    const m=new T.Mesh(g,foliage);m.name='waterside '+i;root.add(m);
  }
  root.name='river garden';
  root.userData={triangles,tally:Object.fromEntries(TYPES.map((k,i)=>[k,tally[i]]))};
  return root;
}
