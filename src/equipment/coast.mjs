import * as T from 'three';
import {collectStrip} from './distance.mjs';
import {screenLevel,projectedDiameter,detailHistory} from './screen.mjs';
import air from '../shaders/estuary-air.glsl';

// On the return voyage the large-range river camera replaces the narrow
// station depth range. Share the actual packed geometry at close range,
// including the lettering channel, instead of leaving the old proxy behind.
// The transceiver has its own entry on the launch route.
export function coastFurniture(shore,u,entries){
  const m=new T.ShaderMaterial({name:'강 건너 1번 출구',uniforms:entries[0].mesh.material.uniforms,glslVersion:T.GLSL3,
    side:T.DoubleSide,vertexShader:`
    in vec4 indexInfo,farPaint;
    out vec4 lab;
    out vec3 P,N;
    flat out int item;
    out vec2 plateUV;
    void main(){
      P=position;N=normal;plateUV=uv;
      item=int(indexInfo.y*255.+.5);
      lab=vec4(farPaint.rgb*farPaint.rgb,farPaint.a);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:air+`
    in vec4 lab;
    in vec3 P,N;
    flat in int item;
    in vec2 plateUV;
    uniform sampler2D letters,stencilSheet;
    uniform bool clayView;
    out vec4 frag;
    void main(){
      vec3 base=lab.rgb;
      if(item>=3){
        vec2 text=texture(letters,plateUV).bg;
        base=mix(base,(item&1)==0?vec3(.812,.763,.613):vec3(.011,.016,.014),item<5?text.x:text.y);
      }else if(item==1){
        vec4 ink=texture(stencilSheet,plateUV);
        base=mix(base,ink.rgb*ink.rgb,ink.a);
      }
      if(clayView)base=vec3(.459,.442,.411);
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 e=eveningLight(n,.693,1.)+vec3(.017,.022,.028);
      frag=vec4(estuaryAir((base*e+.004)*lab.a,P),distance(P,cameraPosition));
    }`});
  const continuous=detailHistory(),vp=new T.Matrix4(),frustum=new T.Frustum();
  const zones=[[],[],[]];
  for(const e of entries){
    const node=new T.Mesh(e.row[3],e.mesh.material);
    node.name=e.mesh.name;node.matrixAutoUpdate=false;node.matrix.copy(e.mesh.matrix);
    shore.add(node);
    zones[e.center.z> -10?0:e.center.z< -16?2:1].push({...e,mesh:node,levels:new Int8Array(5).fill(-1)});
  }
  const strips=zones.filter(g=>g.length).map(list=>{
    const mesh=new T.Mesh(collectStrip(list,3),m);
    const box=list.reduce((all,q)=>all.union(q.box),new T.Box3());
    mesh.matrixAutoUpdate=false;mesh.name='강변 광장 원경';shore.add(mesh);
    return {list,mesh,box,far:new Uint8Array(5)};
  });
  return function cull(eye,h){
    const pass=u.passID.value,keep=continuous(pass,eye,h);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    const range=h*Math.abs(eye.projectionMatrix.elements[5])*.0198;
    for(const {list,mesh,box,far}of strips){
      const seen=frustum.intersectsBox(box);
      const cheap=seen&&box.distanceToPoint(eye.position)>range*(keep&&far[pass]?.917:1.052);
      mesh.visible=cheap;far[pass]=cheap;
      for(const e of list){
        if(!keep)e.levels[pass]=-1;
        e.mesh.visible=seen&&!cheap&&frustum.intersectsBox(e.box);
        if(!e.mesh.visible)continue;
        const d=projectedDiameter(eye,h,e.center,e.feature,e.radius-e.feature);
        const l=e.levels[pass]=screenLevel(d,e.levels[pass]);
        e.mesh.geometry=e.row[l];
      }
    }
  };
}
