import * as T from 'three';
import {channel} from './channel.mjs';
import {harbourLights} from '../scene/patrol.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {lampFrame} from '../scene/fixture-plan.mjs';
import {seeded} from '../scene/kit.mjs';
import {receiverTransform,boxTransform} from './props.mjs';
import vertex from '../shaders/lit-streaks.vert.glsl';
import fragment from '../shaders/lit-streaks.frag.glsl';
const point=(m,...p)=>new T.Vector3(...p).applyMatrix4(m).toArray();

export const beacons=[
  // x, y, z, launch delay, drift, initial speed
  [-446,50,-103,1.34,-1,45.88],[-449,50,-104,2.69,1,48.3],
  [-399,42,18,7.17,.37,43.33],[-379,37,-162,8.58,.17,47.817],
  [-493,63,-256,10.6,-.69,45.89],[-498,51,78,11.321,.89,44.37],
  [-354,27,-19,12.82,.07,44.22],[-409,57,-138,14.76,-.47,42.48],
  [-371,48,156,15.92,-.72,44.94]
];
// Scene-space optical halos with a true projected bulb length. An occluded
// source cannot shine through the plaster or leak back from the other bank.
export function optics(u,distant=false){
  const positions=[],starts=[],ends=[],params=[],extra=[];
  function line(a,b,radius,power,mode,id=0,launch=0,drift=0,speed=0,delay=0){
    for(const [x,y] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]){
      positions.push(x,y,0);starts.push(...a);ends.push(...b);
      params.push(radius,power,mode,id);extra.push(launch,drift,speed,delay);
    }
  }
  function dot(p,...args){line(p,p,...args)}
  if(!distant){
    for(let i=-1;i<=8;i++){
      const m=lampFrame(i);
      line(point(m,.069,-.024,-.532),point(m,.069,-.024,.532),.367,.218,0,i);
    }
    dot(point(receiverTransform,.006,.253,.021),.265,.921,1);
    dot(point(boxTransform,-.086,-.157,.121),.169,.781,2);
    for(const s of [-1,1])dot([-15.433,7.263,-13.015+s*1.289],.369,.445,3);
    dot([-.484,2.371,-49.364],.49,.442,3);
    dot([-31.695,10.011,-16.854],.108,.398,3);
  }else{
    dot(QUAY.beacon,13.3,1.41,4);
    for(const [i,{marker:[d,s]}] of channel.slice(0,-1).entries())dot([-d,3.731,-s],2.672,2.17,8,i);
    for(const [i,[d,y,s]] of harbourLights.entries())dot([-d,y,-s],i===7?4.1:1.716,i===7?1.591:.797,9,i);
    for(const [i,[x,y,z,time,d,speed]] of beacons.entries()){
      const at=[x,y,z];
      dot(at,27.,5.96,5,i,time,d,speed,0);
      for(let j=0;j<45;j++){
        const age=(j+.7)/45;
        dot(at,.616+age*4.693,.536-.357*age,6,i,time,d,speed,age*2.973);
      }
      for(let j=0;j<23;j++)
        dot(at,.381+j*.025,.912-j*.038,7,i,time,d,speed,.024*(j+1));
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,arr,n] of [['position',positions,3],['fromWorld',starts,3],['toWorld',ends,3],
     ['source',params,4],['flight',extra,4]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  const m=new T.ShaderMaterial({
    glslVersion:T.GLSL3,vertexShader:vertex,fragmentShader:fragment,uniforms:u,
    side:T.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  });
  const mesh=new T.Mesh(g,m);
  mesh.name=distant?'답신':'점등';mesh.frustumCulled=false;
  mesh.renderOrder=32;
  // Single draw for normal play. The additional flight paths stay off the
  // GPU command stream until an answer actually arrives.
  if(distant)mesh.onBeforeRender=()=>g.setDrawRange(0,u.answerAge.value<0||u.answerAge.value>30?(u.dusk.value>0?(harbourLights.length+channel.length)*6:6):Infinity);
  return mesh;
}
