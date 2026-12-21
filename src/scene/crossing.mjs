import * as T from 'three';
import {K} from './crossing-kit.mjs';
import {crossingVisibility} from './crossing-detail.mjs';
import {bridgeSurface} from '../engine/region-mesh.mjs';
import {EVENING_WIDTH,EVENING_HEIGHT,SUN_WIDTH,SUN_HEIGHT,SKY_WIDTH,SKY_HEIGHT} from './crossing-sun.mjs';
import {crossingInk} from './crossing-ink.mjs';
import air from '../shaders/estuary-air.glsl';
import vertex from '../shaders/crossing.vert.glsl';
import trees from '../shaders/boughs.glsl';
import fragment from '../shaders/crossing.frag.glsl';
export {CROSSING_WASH} from './crossing-model.mjs';

export function makeCrossing(u,small=false,renderer,prepared){
  const root=new T.Group(),{geometry:all,day,evening,sky}=prepared??bridgeSurface(small);
  const map=new T.DataTexture(day,SUN_WIDTH,SUN_HEIGHT,T.RedIntegerFormat,T.UnsignedShortType);
  map.needsUpdate=true;
  const lowSun=new T.DataTexture(evening,EVENING_WIDTH,EVENING_HEIGHT,T.RedIntegerFormat,T.UnsignedShortType);
  lowSun.needsUpdate=true;
  renderer?.initTexture(lowSun);
  const overhead=new T.DataTexture(sky,SKY_WIDTH,SKY_HEIGHT,T.RedFormat);
  overhead.minFilter=overhead.magFilter=T.LinearFilter;overhead.needsUpdate=true;
  const lettering=crossingInk();
  const material=new T.ShaderMaterial({
    glslVersion:T.GLSL3,side:T.DoubleSide,defines:K,
    uniforms:{...u,crossingSun:{value:map},crossingSky:{value:overhead},crossingInk:{value:lettering}},
    vertexShader:vertex,fragmentShader:air+'\n'+trees+'\n'+fragment
  });
  material.addEventListener('dispose',()=>{map.dispose();lowSun.dispose();overhead.dispose();lettering.dispose()});
  for(const geometry of all){
    const part=new T.Mesh(geometry,material);
    part.name=geometry.name;part.matrixAutoUpdate=false;
    root.add(part);
  }
  // A close side view intersects the original retaining wall, not the far
  // bank. Test these long strips by their real extent for the eye and the
  // mirror separately. No camera-distance threshold changes the silhouette.
  const cull=crossingVisibility(root,u);
  root.userData.cull=(camera,h)=>{
    material.uniforms.crossingSun.value=u.dusk.value>0?lowSun:map;
    cull(camera,h);
  };
  root.name='솔섬대교';
  return root;
}
