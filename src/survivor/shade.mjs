import * as T from 'three';
import vertexShader from './person.vert.glsl';

// Slot a second occluder pass around the face only. The station itself has
// fully baked shadows. The tightly cropped map can follow the jaw and fringe
// without rasterising the entire platform when the traveller looks up.
export function fringeLight(uniforms,parts,small,model,center){
  const size=small?384:768;
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)});
  const group=new T.Group(),scene=new T.Scene();
  group.matrixAutoUpdate=false;scene.add(group);
  for(const {role,geometry} of parts){
    if(role!=='skin'&&role!=='locks')continue;
    const shader=new T.ShaderMaterial({
      uniforms,defines:{[role.toUpperCase()]:1},vertexShader,glslVersion:T.GLSL3,
      colorWrite:false,side:T.DoubleSide,
      fragmentShader:`
        uniform sampler2D strands;
        in vec2 st;
        out vec4 frag;
        void main(){
          #ifdef LOCKS
          if(texture(strands,st).a<.366)discard;
          #endif
          frag=vec4(0.);
        }
      `
    });
    const caster=new T.Mesh(geometry[role==='skin'?1:0],shader);
    caster.frustumCulled=false;
    group.add(caster);
  }
  const lamp=new T.OrthographicCamera(-.219,.219,.219,-.219,.32,1.24);
  const vp=new T.Matrix4().multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);
  uniforms.shadeVP={value:vp};
  uniforms.shadeDepth={value:target.depthTexture};
  uniforms.shadeAmount={value:0};
  const frustum=new T.Frustum(),mat=new T.Matrix4(),sphere=new T.Sphere(center,.206);
  let stamp=-1,draws=0;
  function update(renderer,eye,u){
    const t=u.seconds.value;
    uniforms.shadeAmount.value=0;
    if(u.stage.value||u.clayView.value||uniforms.eyeView.value)return;
    sphere.center.copy(center);
    const screen=renderer.domElement.height*.119*eye.projectionMatrix.elements[5]/Math.max(.24,eye.position.distanceTo(center));
    if(screen<99||!frustum.setFromProjectionMatrix(mat.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsSphere(sphere))return;
    const amount=T.MathUtils.smoothstep(screen,99,230);
    uniforms.shadeAmount.value=amount;
    if(stamp<0||t<stamp||t-stamp>1/(screen>270?52:28)||!model.matrixWorld.equals(group.matrix)){
      group.matrix.copy(model.matrixWorld);group.matrixWorldNeedsUpdate=true;
      lamp.position.copy(uniforms.keyDir.value).setLength(.78).add(center);
      lamp.lookAt(center);lamp.updateMatrixWorld();
      vp.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(target);renderer.render(scene,lamp);renderer.setRenderTarget(previous);
      stamp=t;draws++;
    }
  }
  return {scene,lamp,update,reset(){stamp=-1},get draws(){return draws}};
}
