import * as T from 'three';
import {names,siding} from '../scene/waterside.mjs';
import {windowLayers} from '../scene/housing.mjs';
import {housingGlass} from './casements.mjs';
import {townSurface} from './region-mesh.mjs';
import vertex from '../shaders/crossing.vert.glsl';
import trees from '../shaders/boughs.glsl';
import fragment from '../shaders/embankment.glsl';
import air from '../shaders/estuary-air.glsl';

function signage(){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=96*names.length;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
  for(const [i,word] of names.entries()){
    c.font=(i%5===0?'900':'700')+' 75px "Malgun Gothic",sans-serif';
    const space=676/Math.max(word.length,5);
    [...word].forEach((ch,j)=>c.fillText(ch,384+(j-(word.length-1)*.5)*space,96*i+45,space*.961));
    if(i<11)c.fillRect(63,96*i+91,648,3);
  }
  const pixels=c.getImageData(0,0,768,canvas.height).data;
  const mask=new Uint8Array(pixels.length>>2);
  for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3];
  const tex=new T.DataTexture(mask,768,canvas.height,T.RedFormat);
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.needsUpdate=true;tex.anisotropy=2;return tex;
}
export function embankment(u,small,renderer,prepared){
  const root=new T.Group(),{geometry:data,x,z,day,sky:top}=prepared??townSurface(small);
  const sun=new T.DataTexture(day,x,z,T.RedIntegerFormat,T.UnsignedShortType);
  sun.needsUpdate=true;
  const sky=new T.DataTexture(top,x/2,z/2,T.RedFormat);
  sky.magFilter=sky.minFilter=T.LinearFilter;sky.needsUpdate=true;
  const signs=signage(),windows=housingGlass(small);
  // The loading view faces the river. The apartments behind the player
  // are culled, so compiling that view alone will never allocate their
  // texture array. Start its per-window mip chain during boat assembly.
  for(const image of [windows,sun,sky,signs])renderer.initTexture(image);
  const shader=new T.ShaderMaterial({
    glslVersion:T.GLSL3,side:T.DoubleSide,defines:{...siding,CASE_COUNT:windowLayers},uniforms:{...u,casements:{value:windows},
      heightShadow:{value:sun},topHorizon:{value:sky},shopText:{value:signs}},
    vertexShader:vertex,fragmentShader:air+'\n'+trees+'\n'+fragment
  });
  shader.name='Near shore';
  shader.addEventListener('dispose',()=>{sun.dispose();sky.dispose();windows.dispose();signs.dispose()});
  for(const geometry of data){
    const a=new T.Mesh(geometry,shader);
    a.name=geometry.name;a.matrixAutoUpdate=false;root.add(a);
  }
  const planes=new T.Frustum(),vp=new T.Matrix4();
  root.userData.cull=camera=>{
    planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const a of root.children)a.visible=planes.intersectsBox(a.geometry.boundingBox);
  };
  root.name='전파사 골목';
  return root;
}
