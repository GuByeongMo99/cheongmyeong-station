import * as T from 'three';
import {faceSelection} from './station-faces.mjs';

// A reflected surface may cover only a few pixels. Keep solid architectural
// parts, the rails, pipe runs and train panels. Secondary renders do not need
// leaf veins, cable ties or screws. Only distant cells use it in the main view.
// Share all vertex attributes, never edit the full-resolution index buffer.
export function omittedSurfaces(defs){
  return new Set(['LEAF','BRANCH','BOLT','REBAR','TIE','WIRE','TRIM','SOCKET',
    'AGGREGATE','BOREMETAL','CARSTEEL','CARMARK'].map(n=>defs[n]));
}
export function compactSections(parts,defs,material){
  const omit=omittedSurfaces(defs);
  const table=parts.map(mesh=>{
    const main=mesh.geometry,normal=mesh.material,source=main.index.array;
    const reduced=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(main.attributes))reduced.setAttribute(name,attr);
    const id=main.getAttribute('surfaceID'),begin=main.drawRange.start;
    const indices=new Uint32Array(main.drawRange.count);
    let size=0;
    for(let i=begin;i<begin+indices.length;i+=3){
      if(omit.has(id.getX(source[i])))continue;
      indices[size++]=source[i];indices[size++]=source[i+1];indices[size++]=source[i+2];
    }
    if(size===indices.length)return {main,normal,reduced:main,mesh,box:main.boundingBox};
    reduced.setIndex(new T.BufferAttribute(indices.subarray(0,size),1));
    reduced.boundingBox=main.boundingBox;
    reduced.boundingSphere=main.boundingSphere;
    if(normal.side===T.FrontSide&&!mesh.userData.quay)faceSelection(reduced);
    return {main,normal,reduced,mesh,box:main.boundingBox};
  });
  return function switchPass(secondary,camera){
    for(const {main,normal,reduced,mesh,box} of table){
      const distant=camera&&box.distanceToPoint(camera.position)>26*camera.zoom;
      mesh.material=secondary?material:normal;
      mesh.geometry=secondary||distant?reduced:main;
    }
  };
}
