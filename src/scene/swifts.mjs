import * as T from 'three';
import {seeded} from './kit.mjs';
import air from '../shaders/estuary-air.glsl';
import flight from '../shaders/flight.glsl';

// Black-backed river gulls. The upper arm, wrist and primaries bend at
// different phases. No billboard or image is used to draw the flock.
export function gullBody(){
  const positions=[],paint=[],wings=[];
  const feathers=[.692,.676,.621],pearl=[.496,.522,.534],slate=[.051,.058,.066];
  const put=(p,c,w)=>{positions.push(...p);paint.push(...c);wings.push(w)};
  const tri=(a,b,c,color,w=0)=>{for(const p of [a,b,c])put(p,color,w)};
  const quad=(a,b,c,d,color,w=0)=>{tri(a,b,c,color,w);tri(a,c,d,color,w)};
  // Local +Z is forward, ±X are lateral, Y is ventral/dorsal.
  const ring=(z,y,w,h)=>Array.from({length:7},(_,i)=>[w*Math.cos(i*.897598),y+h*Math.sin(i*.897598),z]);
  let last=ring(-.246,.043,.018,.015);
  for(const section of [[-.071,0,.084,.067],[.049,0,.08,.084],[.166,.033,.043,.054],[.199,.065,.056,.063],[.251,.068,.033,.033],[.335,.067,.001,.003]]){
    const next=ring(...section);
    for(let j=0;j<last.length;j++){
      const n=(j+1)%last.length;
      quad(last[j],last[n],next[n],next[j],section[0]>.31?[.692,.336,.041]:j<3?pearl:feathers);
    }
    last=next;
  }
  for(const sign of [-1,1]){
    const edge=(x,y,z)=>[sign*x,y,z];
    const parts=[
      [.057,.02,.089,-.134],[.219,.048,.155,-.179],[.401,.068,.127,-.157],
      [.539,.057,.031,-.137],[.672,.031,-.082,-.176],[.797,.026,-.273,-.283]
    ];
    for(let i=1;i<parts.length;i++){
      const [x,y,z,r]=parts[i-1],[X,Y,Z,R]=parts[i];
      const A=edge(x,y,z),B=edge(X,Y,Z);
      const C=edge(X,Y+.036,(Z+R)*.5),D=edge(x,y+.036,(z+r)*.5);
      quad(A,B,C,D,i<4?pearl:i===4?[.229,.25,.272]:slate,1);
      quad(D,C,edge(X,Y-.021,R),edge(x,y-.021,r),i<4?feathers:slate,1);
    }
    for(let j=0;j<7;j++){
      const x=.401+j*.039,z=-.014-(x-.401)*.32;
      const h=.045-.003*j;
      tri(edge(x,h,z),edge(x+.067,h,z-.019),edge(x+.104,h-.031,-.232-.012*j),j<2?pearl:slate,1);
    }
    quad(edge(.007,.011,-.136),edge(.046,.022,-.135),edge(.114,.056,-.35),edge(-.016,.046,-.367),feathers);
    tri(edge(.052,.076,.219),edge(.055,.079,.211),edge(.057,.07,.209),slate);
  }
  const attributes={position:[positions,3],feather:[paint,3],bend:[wings,1]};
  const g=new T.InstancedBufferGeometry();
  for(const [name,[array,n]] of Object.entries(attributes))g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  g.computeVertexNormals();return g;
}
export function colony(u){
  const g=gullBody(),r=seeded(7162);
  const data=[];
  for(let j=0;j<26;j++)data.push(j,6.28*r(),.769+.541*r(),r()-.5);
  g.instanceCount=data.length/4;
  g.setAttribute('drift',new T.InstancedBufferAttribute(new Float32Array(data),4));
  const shader=new T.ShaderMaterial({uniforms:u,glslVersion:T.GLSL3,side:T.DoubleSide,vertexShader:flight,
    fragmentShader:air+`\nin vec3 world,coat;
    out vec4 frag;
    uniform vec3 layers;
    void main(){
      vec3 c=coat*dot(layers,vec3(.63,.29,.08));
      if(layers.y>0.)c=estuaryAir(c,world);
      frag=vec4(c,length(world-cameraPosition));
    }`});
  const mesh=new T.Mesh(g,shader);mesh.frustumCulled=false;
  mesh.name='물새';
  return mesh;
}
