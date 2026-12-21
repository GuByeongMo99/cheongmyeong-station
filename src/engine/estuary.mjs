import * as T from 'three';
import {launchScene} from './launch.mjs';
import {colony} from '../scene/swifts.mjs';
import {optics} from '../game/optics.mjs';
import {embankment} from './embankment.mjs';
import {leafPattern} from './boughs.mjs';
import {makeCrossing,CROSSING_WASH} from '../scene/crossing.mjs';
import {makeSkyline} from '../scene/skyline.mjs';
import {pierLocal,pierWorld} from '../scene/pier-plan.mjs';
import {QUAY} from '../scene/quay-plan.mjs';
import {mirrorCamera} from './reflections.mjs';
import air from '../shaders/estuary-air.glsl';
import skyShader from '../shaders/sky.glsl';
import water from '../shaders/river.glsl';

// One infinite dome per camera. gl_Position.w gives a true far plane at
// every direction, with no horizontal card cutting the tops off buildings.
export function skyDome(u,underground=true){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{...u,skyUnder:{value:underground}},glslVersion:T.GLSL3,depthWrite:false,
    vertexShader:`out vec3 skyDirection;
    void main(){
      vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
      skyDirection=transpose(mat3(viewMatrix))*ray;
      gl_Position=vec4(position.xy,1.,1.);
    }`,fragmentShader:air+'\n'+skyShader
  }));
  mesh.name='cloud field';mesh.frustumCulled=false;mesh.renderOrder=22;
  return mesh;
}
function river(u){
  const wakeSites={value:CROSSING_WASH.map(site=>new T.Vector4(...site))};
  const geometry=new T.PlaneGeometry(3700,3700,1,1);
  geometry.rotateX(-Math.PI/2);geometry.translate(-836,QUAY.tide,-13);
  const surface=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{...u,wakeSites},glslVersion:T.GLSL3,defines:{SITES:wakeSites.value.length},
    vertexShader:`out vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:air+'\n'+water
  }));
  surface.name='river';surface.renderOrder=7;
  return surface;
}
export function estuary(renderer,u,small){
  const background=new T.Scene(),eye=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera();
  const vp=new T.Matrix4(),last=new T.Matrix4(),angle=new T.Matrix4();
  const frustum=new T.Frustum(),aim=new T.Quaternion(),at=new T.Vector3();
  const pool=new T.Box3(new T.Vector3(-675,1.97,-715),new T.Vector3(-24.8,2.04,715));
  const opening=new T.Box3(new T.Vector3(-15.88,4.4,-14.84),new T.Vector3(-15.67,7.62,-11.18));
  // A ray to the water has to leave the deck through one of its
  // open edges before it reaches floor height. The rear edge is solid.
  // Use conservative boxes, including the far ends of the canopy.
  const lips=[[-16.83,4.85,16.83,5.01],[-16.83,-3.6,-16.21,4.99],[16.21,-3.6,16.83,4.99]].map(([a,b,c,d])=>{
    const box=new T.Box3();
    for(const x of [a,c])for(const z of [b,d])box.expandByPoint(new T.Vector3(...pierWorld(x,4.19,z)));
    return box;
  });
  function seesWater(){
    if(eye.position.x>=-21.35||!frustum.intersectsBox(pool))return false;
    if(u.buoyStep.value<5||eye.position.x> -268.)return true;
    const [x,h,z]=pierLocal(eye.position.x,eye.position.y,eye.position.z);
    if(h<4.31||Math.abs(x)>16.16||z< -2.73||z>4.841)return true;
    for(const b of lips){
      b.max.y=h+.018;
      if(frustum.intersectsBox(b))return true;
    }
    return false;
  }
  const reflected=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const floatRings={value:Array.from({length:4},()=>new T.Vector3())};
  const local={...u,floatRings,tideVP:{value:new T.Matrix4()},waterReflection:{value:null},hasReflection:{value:false}};
  const sky=skyDome(u,false),flood=river(local);
  background.background=new T.Color(0,0,0);
  background.add(sky,flood);
  let city,road,boat,terrace,sizeX=1,sizeY=1,eco=false,token='',shots=0,reused=0,frames=0;
  // Nothing above the exit participates in the 36 indoor reflection views.
  // Building and bridge meshes are constructed once per session, never on
  // the level's hot path during ordinary underground exploration.
  function prepare(world){
    if(city)return;
    const trees=leafPattern(),riverside={...u,leafPattern:{value:trees}};
    city=makeSkyline(riverside,small,world?.city);
    road=makeCrossing(riverside,small,renderer,world?.bridge);
    const district=embankment(riverside,small,renderer,world?.town);
    // Opaque hull, bridge and near shore can reject city fragments
    // before their material runs, for both the direct and reflected eye.
    road.renderOrder=district.renderOrder=-1;
    city.children[0].material.addEventListener('dispose',()=>trees.dispose());
    background.add(city,road,district,optics(u,true),colony(u));
    boat=launchScene(background,u,small,[city,road,district],floatRings.value);
    background.onBeforeRender=(renderer,scene,camera)=>{
      const h=renderer.getRenderTarget()?.height??renderer.domElement.height;
      city.userData.cull?.(camera);road.userData.cull?.(camera,h);
      district.userData.cull(camera);boat.before(camera,h);
      if(terrace){
        terrace.visible=u.dusk.value>0.;
        if(terrace.visible)terrace.userData.cull?.(camera,h);
      }
    };
    background.updateMatrixWorld(true);
    background.matrixWorldAutoUpdate=false;
  }
  function resize(x,y,low){
    const ratio=low?.59:Math.min(.83,Math.sqrt((small?482000:1520000)/(x*y)));
    sizeX=Math.max(4,Math.round(x*ratio));sizeY=Math.max(4,Math.round(y*ratio));eco=low;
    token='';
  }
  function visible(camera,gate){
    if(camera.position.x< -15.64)return true;
    if(gate===0||camera.position.x> -10.84)return false;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    return frustum.intersectsBox(opening);
  }
  function reflect(){
    const responding=u.dusk.value>0||u.answerAge.value>=0&&u.answerAge.value<29;
    const tick=Math.floor(u.seconds.value*(responding?(eco?12:24):6));
    const key=u.layers.value.toArray().join(',')+Number(eco)+'/'+tick+'/'+u.dusk.value+'/'+u.buoyStep.value;
    // Only the day terrace and a fully moored launch can reuse a
    // reflection. Reproject the surface on every frame in either case.
    const same=(u.dusk.value===0||u.buoyStep.value>=5)&&token===key&&angle.equals(eye.projectionMatrix);
    // A slightly wider reflection lens permits a small rotation without
    // resampling any geometry. Reprojection follows the existing 3D ray.
    if(same&&last.equals(eye.matrixWorld)){reused++;return}
    if(same&&Math.abs(aim.dot(eye.quaternion))>1.-.000068/(eye.zoom*eye.zoom)&&
       at.distanceToSquared(eye.position)<(eco?.038:.0049)/(eye.zoom*eye.zoom)){reused++;return}
    reflected.setSize(sizeX,sizeY);
    mirrorCamera(eye,mirror,QUAY.tide);
    mirror.near=.35;mirror.updateProjectionMatrix();
    local.tideVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    u.passID.value=4;local.waterReflection.value=null;
    flood.visible=false;
    renderer.setRenderTarget(reflected);renderer.render(background,mirror);
    last.copy(eye.matrixWorld);angle.copy(eye.projectionMatrix);
    aim.copy(eye.quaternion);at.copy(eye.position);
    token=key;shots++;
  }
  function render(camera,target){
    prepare();
    eye.position.copy(camera.position);eye.quaternion.copy(camera.quaternion);
    eye.near=u.dusk.value>0?.132:.35;eye.far=4500;eye.zoom=camera.zoom;
    eye.fov=camera.fov;eye.aspect=camera.aspect;
    eye.updateProjectionMatrix();eye.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    const waterInFrame=seesWater();
    const use=waterInFrame&&u.reflections.value&&u.wet.value&&!u.clayView.value&&u.stage.value===0;
    if(use)reflect();
    local.hasReflection.value=use;
    local.waterReflection.value=use?reflected.texture:null;
    flood.visible=waterInFrame;
    u.passID.value=0;
    renderer.setRenderTarget(target);renderer.render(background,eye);frames++;
  }
  function quay(root){
    terrace=root;root.visible=false;root.name='강 위에서 본 1번 출구';
    background.add(root);root.updateMatrixWorld(true);
  }
  return {render,visible,prepare,resize,quay,get boat(){return boat},stats:()=>({shots,reused,frames,ready:!!city}),background};
}
