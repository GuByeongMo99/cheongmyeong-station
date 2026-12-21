import * as T from 'three';
import {seeded} from './kit.mjs';
import {blade} from './overhang.mjs';
import {xyz} from './bore-plan.mjs';
import {sweep} from './sweep.mjs';

// Ferns and woodbine on ground with soil and a view of the sky. Model the
// larger silhouettes here so they shade each other, the lining and the rails.
export function pioneers(k){
  const r=seeded(6754111),up=new T.Vector3(0,1,0),V=T.Vector3;
  const geology=k.parts.filter(p=>['boreScar','boreMud','boreRib','boreBed'].includes(p.kind)).map(p=>{
    const mesh=new T.Mesh(p.g);mesh.matrixWorld.copy(p.m);return mesh;
  });
  const down=new T.Raycaster(new V(),new V(0,-1,0),.01,2.81);
  const proto=Array.from({length:5},(_,i)=>blade(18776+i*173));
  const pencil=new T.CylinderGeometry(.36,.58,1,5,1,true);
  function basis(base,dir,roll){
    const axis=dir.clone().normalize(),side=axis.clone().cross(up).normalize().applyAxisAngle(axis,roll);
    const normal=side.clone().cross(axis);
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,axis,normal));
  }
  function stem(a,c,radius){
    const q=c.clone().sub(a),mid=a.clone().lerp(c,.5);
    k.tag('branch');k.put(pencil,mid.x,mid.y,-mid.z,2*radius,q.length()+radius,2*radius,.57,
      new T.Quaternion().setFromUnitVectors(up,q.normalize()));
  }
  function leaf(root,direction,w,h,value,roll){
    k.tag('leaf');
    k.put(proto[Math.floor(5*r())],root.x,root.y,-root.z,w,h,h*.69,value,basis(root,direction,roll));
  }
  function fern(p,size,count){
    const phase=r()*6.28;
    for(let j=0;j<count;j++){
      const l=size*(.638+.52*r()),angle=phase+j*2.39996;
      const v=new V(Math.cos(angle),0,Math.sin(angle)),side=v.clone().cross(up);
      const rise=1.12+r()*.45,fall=.89-.52*r(),reach=.25+fall*.58;
      const at=t=>p.clone().addScaledVector(v,l*reach*t).addScaledVector(up,l*(rise*t-fall*t*t));
      const n=7+Math.floor(5*r());
      let prev=p;
      for(let i=1;i<=n;i++){
        const t=i/n,root=at(t);
        stem(prev,root,.0028*size*(1.12-.68*t));prev=root;
        if(t<.19)continue;
        for(const s of [-1,1]){
          const h=size*(.068+.124*Math.sin(Math.PI*t))*(.72+.46*r());
          const dir=side.clone().multiplyScalar(s).addScaledVector(v,.39+t*.61).addScaledVector(up,r()*.37-.16);
          leaf(at(t-r()*.046),dir,h*(.232+.186*r()),h,.496+.367*r()+.104*t,(r()-.5)*.775);
        }
      }
      leaf(prev,prev.clone().sub(at(.92)),l*.029,l*.114,.73,.11);
    }
  }
  function broad(p,size){
    for(let i=0;i<11;i++){
      const a=6.28*r(),dir=new V(Math.cos(a),r()*.69-.12,Math.sin(a));
      const l=size*(.114+r()*.267);
      const tip=p.clone().addScaledVector(dir,l*.379).addScaledVector(up,l*.743);
      stem(p,tip,.0024);
      leaf(tip,dir,l*(.57+.21*r()),l,.52+.45*r(),r()-.5);
    }
  }
  for(const [d,u,h,n] of [[61.73,-1.347,.517,6],[62.59,-1.67,.635,8],[62.77,-1.03,.34,5],
    [63.19,-1.816,.31,0],[63.54,-1.334,.29,5],[61.588,-1.72,.44,0],
    [61.21,-1.877,.35,4],[60.923,-1.574,.24,0],[62.07,-.956,.22,0],
    [60.426,1.965,.438,7],[60.251,1.819,.25,0],[60.56,1.903,.276,4],
    [60.742,2.077,.307,4],[61.384,1.88,.32,0],[60.87,1.862,.235,0],
    [54.867,-1.993,.271,4],[53.836,-2.08,.29,0],[54.66,1.962,.289,5]]){
    const p=new V(...xyz(d,u,1.03));
    down.ray.origin.copy(p);
    const hit=down.intersectObjects(geology,false)[0];
    p.y=Math.min(.733,Math.max(hit?.point.y||-1.21,-1.198))-.021;
    if(n)fern(p,h,n);else broad(p,h*1.65);
  }
  // A few woody runners cling to the lip and the damaged cab brow.
  for(const path of [
    [[63.87,-1.89,3.85],[64.208,-1.82,2.966],[64.73,-1.62,2.386],[65.18,-1.45,2.262],[65.034,-1.37,1.947],[64.985,-1.421,1.51],[65.08,-1.31,1.226]],
    [[64.255,-1.632,3.81],[64.573,-1.948,2.73],[64.708,-1.833,1.994],[64.62,-1.873,1.249],[64.8,-1.613,1.053]],
    [[60.3,-1.638,3.77],[60.057,-1.656,3.033],[60.256,-2.054,2.358],[60.463,-1.816,1.867],[60.447,-1.967,1.227],[60.39,-1.873,1.069]],
    [[63.42,1.781,3.75],[63.326,1.972,2.276],[63.201,1.928,1.59],[63.449,2.02,.983]]
  ]){
    const pts=path.map(v=>{const [x,y,z]=xyz(...v);return [x,y,-z]});
    const {line,length}=sweep(k,'branch',pts,.0068,.74,{steps:3,sides:6});
    const n=Math.ceil(length*14.41);
    for(let j=0;j<n;j++){
      const t=(j+.6*r())/n,origin=line.getPointAt(t),a=j*2.402+.83*r();
      const dir=new V(Math.cos(a),.39-r()*1.24,Math.sin(a));
      const h=(.107+r()*.146)*(1-.49*t);
      leaf(origin,dir,h*.78,h,.493+.446*r(),1.678*(r()-.5));
    }
  }
}
