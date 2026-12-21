import * as T from 'three';
import collect from '../shaders/collect.glsl';
import {bounceMask} from './bounce-mask.mjs';

export function flashlight(renderer,scene,u,small){
  const cam=new T.PerspectiveCamera(55.5,1,.062,32);
  const size=small?512:1024;
  const lit=new T.WebGLRenderTarget(size,size,{
    depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  });
  const virtual=new T.WebGLRenderTarget(17,3,{type:T.HalfFloatType,depthBuffer:false,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const origin=new T.Vector3(),dir=new T.Vector3(),look=new T.Vector3();
  const vp=new T.Matrix4(),inverse=new T.Matrix4();
  Object.assign(u,{
    shadowTex:{value:null},virtualLights:{value:null},torchVP:{value:vp},
    torchOrigin:{value:origin},torchDir:{value:dir},lampOn:{value:false},intensity:{value:0}
  });
  const source=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material=new T.ShaderMaterial({
    uniforms:{colorTex:{value:lit.texture},depthTex:{value:lit.depthTexture},origin:{value:origin},invTorch:{value:inverse}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:collect,
    glslVersion:T.GLSL3
  });
  source.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  const masks=new Map();
  function mask(){
    if(!masks.has(lit.width)){
      const side=lit.width/8;
      const tex=new T.DataTexture(bounceMask(lit.width),side,side,T.RedFormat);
      tex.needsUpdate=true;
      masks.set(lit.width,tex);
    }
    return masks.get(lit.width);
  }
  const cachedPose=new T.Matrix4();
  let valid=false,state=0,passes=0,hits=0,eco=false,hand=false;
  function update(camera,resident){
    const live=lamp.intensity>.001;
    u.lampOn.value=live;u.intensity.value=lamp.intensity;
    if(!live||u.stage.value!==0){valid=false;return}
    // When equipped, the light belongs to the wrist rather than the lens.
    // A blink or the movement of the other arm cannot invalidate the map.
    const key=Number(u.wet.value)+2*Number(u.showLitter.value)+4*Number(u.clayView.value)+8*Number(eco)+16*((u.storyStep?.value??-1)+1)+256*(u.gateTravel?.value??0);
    const beam=resident?.beam;
    if(valid&&key===state&&hand===!!beam&&(beam?
      origin.distanceToSquared(beam.origin)<.000001&&dir.dot(beam.direction)>.99999994:
      cachedPose.equals(camera.matrixWorld))){
      hits++;return;
    }
    hand=!!beam;
    cam.up.set(0,1,0);
    if(beam){
      origin.copy(beam.origin);dir.copy(beam.direction);
      look.copy(origin).add(dir);
    }else{
      origin.set(.085,-.119,-.029).applyMatrix4(camera.matrixWorld);
      look.set(0,0,-5.4).applyMatrix4(camera.matrixWorld);
      dir.subVectors(look,origin).normalize();
      cam.up.applyQuaternion(camera.quaternion);
    }
    cam.position.copy(origin);
    cam.lookAt(look);cam.updateMatrixWorld();
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    inverse.copy(vp).invert();
    // In the shadow pass the depth texture is an attachment. Reuse its
    // sampler slot for the mask so the WebGL 2 texture budget is unchanged.
    u.passID.value=2;u.shadowTex.value=mask();u.virtualLights.value=null;
    renderer.setRenderTarget(lit);renderer.render(scene,cam);
    renderer.setRenderTarget(virtual);renderer.render(source,flat);
    renderer.setRenderTarget(null);
    u.shadowTex.value=lit.depthTexture;
    u.virtualLights.value=virtual.texture;
    passes++;cachedPose.copy(camera.matrixWorld);valid=true;state=key;
  }
  function economy(enabled){
    eco=enabled;valid=false;
    const side=enabled?512:size;
    lit.setSize(side,side);
  }
  const lamp={source,update,economy,intensity:0,target:virtual,shadow:{autoUpdate:false},stats:()=>({passes,hits})};
  return lamp;
}
