import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {skinMaterial,eyeMaterial,hairMaterial} from './shading.mjs'
import {booth} from './light.mjs'
import {scale,toWorld} from './read.mjs'
export const deg=T.MathUtils.degToRad
export async function stage(canvas,url,plates=[]){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,.02,14)
 const hemi=new T.HemisphereLight(0xd3e1ff,0xffd4c4,1.43)
 const light=(c,p,i)=>{const a=new T.DirectionalLight(c,i);a.position.fromArray(p);scene.add(a);return a}
 scene.add(hemi)
 const key=light(0xffe5d3,[-3,3.4,4],2.34)
 const fill=light(0xe1eeff,[3,1,3],.58)
 const rim=light(0xb7d6ff,[2,2,-3],2.6)
 const background=await booth(scene,plates,{hemi,key,fill,rim})
 const gltf=await new GLTFLoader().loadAsync(url)
 const avatar=gltf.scene
 scene.add(avatar)
 const models=[]
 const head=new T.Group();head.position.set(0,-.051,0);avatar.add(head)
 const clay=new T.MeshStandardMaterial({color:0xa19d96,roughness:.68,side:T.DoubleSide})
 const eyes=[],eye=new T.Vector3()
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 key.castShadow=true
 key.shadow.mapSize.set(1536,1536);key.shadow.radius=3.2;key.shadow.intensity=.63
 Object.assign(key.shadow.camera,{left:-.20,right:.20,top:.21,bottom:-.24,near:4.9,far:7.9})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00008;key.shadow.normalBias=.00035
 avatar.traverse(obj=>{
  if(!obj.isMesh)return
  const mat=obj.material
  obj.castShadow=true;obj.receiveShadow=true
  if(mat.map)mat.map.anisotropy=8
  if(obj.userData.role==='face')skinMaterial(mat)
  if(obj.userData.role==='stubble'){mat.transparent=true;mat.opacity=.54;mat.depthWrite=false;obj.castShadow=false;mat.forceSinglePass=true}
  if(obj.userData.role==='fibres'){mat.transparent=true;mat.opacity=.62;mat.depthWrite=false;obj.castShadow=false;mat.forceSinglePass=true;mat.roughness=1.}
  if(obj.userData.role==='locks'){mat.alphaToCoverage=true;mat.alphaTest=.217;mat.map.anisotropy=4;mat.shadowSide=T.DoubleSide;hairMaterial(mat)}
  if(obj.userData.role==='eye'){
    obj.material=mat.clone()
    obj.material.map=mat.map.clone()
    eyeMaterial(obj.material,obj.userData.side,eye)
    obj.castShadow=false
    eyes.push(obj)
  }
  models.push({obj,mat:obj.material})
 })
 for(const {obj} of models){
   if(['cloth','trim','metal'].includes(obj.userData.role))continue
   obj.position.y+=.051
   head.add(obj)
 }
 function draw({yaw=0,pitch=0,height=1370,at=[0,622,390],blink=0,focus=0,calm=0,dx=0,dy=0,solid=false,light='neutral',headX=0,headY=0,headZ=0,rise=0,offset=0}={}){
  eye.set(dx,dy,blink)
  background(light,camera.aspect,1,yaw,pitch,height)
  head.rotation.set(deg(headX),deg(headY),deg(headZ),'YXZ');avatar.position.y=rise*scale
  const aspect=camera.aspect
  const d=(height*scale)*.5/Math.tan(deg(camera.fov)/2)
  const target=new T.Vector3(...toWorld(at))
  camera.position.setFromSphericalCoords(d,Math.PI/2-deg(pitch),deg(yaw)).add(target)
  camera.lookAt(target)
  camera.setViewOffset(aspect*2048,2048,offset*2048*aspect,0,aspect*2048,2048)
  for(const {obj,mat} of models){
   if(obj.morphTargetInfluences)obj.morphTargetInfluences.splice(0,3,blink,focus,calm)
   obj.visible=!(solid&&['locks','stubble','fibres'].includes(obj.userData.role))
   obj.material=solid?clay:mat
   if(obj.userData.role==='eye'){
    mat.map.offset.set(-dx/180,-dy/120)
   }
  }
  renderer.render(scene,camera)
 }
 function size(w,h){
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setSize(w,h,false)
 }
 size(innerWidth,innerHeight)
 return {scene,renderer,camera,models,avatar,draw,size,hemi,key,fill,rim,clips:gltf.animations}
}
