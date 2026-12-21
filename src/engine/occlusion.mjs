import {triangleAttribute} from './mesh-stream.mjs';
import * as T from 'three';
import {omittedSurfaces} from './secondary.mjs';

// Seed the depth buffer with the broad, solid surfaces first. Only include
// exact source triangles. Never seal a gap with a proxy box or fill a cutout.
export function solidDepth(source,defs,u,minArea=.01){
  const exclude=new Set(['BENCH','TACTILE','FLOOD','JOINT','WETMARK','BOREYELLOW'].map(k=>defs[k]));
  const ids=triangleAttribute(source,'surfaceID'),p=triangleAttribute(source,'position');
  const omit=omittedSurfaces(defs),base=[],extras=[];
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),ab=a.clone(),ac=a.clone();
  for(let i=0;i<p.count;i+=3){
    const kind=ids.getX(i);
    // The outdoor terrace, second flight and bypass wire have separate
    // visibility rules. Seeding them when absent punches black holes in
    // the sky above the stair landing.
    if(exclude.has(kind)||kind>=defs.QUAYSTONE&&kind<=defs.QUAYLETTER)continue;
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
    if(ab.subVectors(b,a).cross(ac.subVectors(c,a)).lengthSq()<4*minArea*minArea)continue;
    const points=omit.has(ids.getX(i))?extras:base;
    points.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(base.concat(extras),3));
  const depth=new T.ShaderMaterial({
    colorWrite:false,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:0,
    uniforms:{passID:u.passID,waterY:u.waterY},glslVersion:T.GLSL3,
    vertexShader:'out float y;void main(){y=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform int passID;uniform float waterY;in float y;out vec4 unused;void main(){if(passID==1&&y<=waterY+.00013)discard;unused=vec4(0.);}'
  });
  const mesh=new T.Mesh(geometry,depth);
  mesh.name='solid depth';mesh.renderOrder=-3;
  const compactCount=base.length/3;
  mesh.userData.quality=eco=>geometry.setDrawRange(0,eco?compactCount:Infinity);
  return mesh;
}

// The two depth ranges meet at the terminal's actual quay wall. Re-emit its
// two sides into the near depth range only, preserving the river colour.
// This stops submerged rooms overwriting the shore when looking sideways.
export function landDepth(){
  const geometry=new T.BoxGeometry(83,7.485,165);
  const kerb=new T.BoxGeometry(1.024,.173,164.99);
  const wall=new T.MeshBasicMaterial({colorWrite:false});
  const root=new T.Group();
  for(const s of [2.25-82.5,23.8+82.5]){
    const m=new T.Mesh(geometry,wall);
    m.position.set(16.554,5.098,-s);
    const rim=new T.Mesh(kerb,wall);
    rim.position.set(-24.589,8.86,-s);
    m.renderOrder=rim.renderOrder=-7;root.add(m,rim);
  }
  root.renderOrder=-7;
  return root;
}
