import * as T from 'three';
import vertexShader from './person.vert.glsl';

// The terrain light is baked. Only the moving human needs a new silhouette.
// Project the low-cost pose into a small sun-space cutout, then reconstruct
// receivers in the existing film pass (the material texture units are full).
export function bodyShadow(uniforms,parts,small,model){
  const size=small?256:512;
  const target=new T.WebGLRenderTarget(size,size,{
    depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  });
  const group=new T.Group(),scene=new T.Scene(),pivot=new T.Vector3();
  const extent=1.24,lamp=new T.OrthographicCamera(-extent,extent,extent,-extent,.82,5.32);
  group.matrixAutoUpdate=false;scene.add(group);
  const mat=new T.Matrix4();
  const params={castVP:{value:mat},castDepth:{value:target.depthTexture},castAmount:{value:0}};
  for(const {role,geometry} of parts){
    if(!['skin','locks','suit'].includes(role))continue;
    const material=new T.ShaderMaterial({
      uniforms,defines:{[role.toUpperCase()]:1},vertexShader,glslVersion:T.GLSL3,
      side:T.DoubleSide,colorWrite:false,fragmentShader:'out vec4 frag;void main(){frag=vec4(0.);}'
    });
    const mesh=new T.Mesh(geometry[role==='suit'?2:3],material);
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  let stamp=-1,draws=0;
  function update(renderer,u,enabled,revision){
    const {x,z}=model.position;
    const exposed=x< -19||x> -6.52&&(-z>2.3&&-z<14.45||-z>48.3&&-z<66.3);
    params.castAmount.value=0;
    if(!enabled||!exposed||u.layers.value.x===0||u.stage.value||u.clayView.value||u.dusk.value>0)return;
    params.castAmount.value=1;
    if(stamp===revision&&group.matrix.equals(model.matrixWorld))return;
    group.matrix.copy(model.matrixWorld);group.matrixWorldNeedsUpdate=true;
    pivot.copy(model.position);pivot.y+=.891;
    lamp.position.copy(u.sun.value).multiplyScalar(3.02).add(pivot);
    lamp.lookAt(pivot);lamp.updateMatrixWorld();
    mat.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    renderer.setRenderTarget(target);renderer.render(scene,lamp);renderer.setRenderTarget(previous);
    stamp=revision;draws++;
  }
  return {scene,lamp,params,update,get draws(){return draws}};
}
