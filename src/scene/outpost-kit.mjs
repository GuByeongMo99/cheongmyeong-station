import * as T from 'three';
import {plates} from './outpost-signs.mjs';
import {sweep} from './sweep.mjs';

// Construction coordinates use s=-z, so an assembly with yaw=pi/2 faces the
// track. A cover's print belongs to its actual front face, never a decal
// hovering above a coincident panel.
export const right=Math.PI/2,left=-right,back=Math.PI;
const up=new T.Vector3(0,1,0);
const point=(x,y,s)=>new T.Vector3(x,y,-s);
const plain=new T.BoxGeometry(),cylinders=new Map(),labels=new Map();
function cylinder(segments){
  if(!cylinders.has(segments))cylinders.set(segments,new T.CylinderGeometry(.5,.5,1,segments));
  return cylinders.get(segments);
}
function sign(code){
  if(labels.has(code))return labels.get(code);
  const [x,y,w,h]=plates[code],g=plain.clone();
  const {normal,uv}=g.attributes;
  const data=[];
  for(let i=0;i<normal.count;i++){
    if(normal.getZ(i)<.99)data.push(-1,-1);
    else data.push((x+w*uv.getX(i))/2048,1-(y+h*(1-uv.getY(i)))/1024);
  }
  g.setAttribute('surfaceUV',new T.Float32BufferAttribute(data,2));
  labels.set(code,g);return g;
}
export function stock(k){
  function put(material,g,x,y,s,w,h,d,shade=1,rotation){
    k.tag('out'+material);k.put(g,x,y,s,w,h,d,shade,rotation);
  }
  function box(kind,...args){put(kind,plain,...args)}
  function plate(kind,code,...args){put(kind,sign(code),...args)}
  function round(kind,x,y,s,width,height,shade=1,segments=10,rotation){
    put(kind,cylinder(segments),x,y,s,width,height,width,shade,rotation);
  }
  function rod(kind,a,b,r,shade=1,segments=7){
    const p=point(...a),q=point(...b),c=p.clone().lerp(q,.5);
    const rot=new T.Quaternion().setFromUnitVectors(up,p.clone().sub(q).normalize());
    round(kind,c.x,c.y,-c.z,2*r,p.distanceTo(q),shade,segments,rot);
  }
  function wire(kind,path,r=.009,shade=.86,sides=5,steps=2){
    sweep(k,'out'+kind,path,r,shade,{sides,steps});
  }
  function shape(kind,...args){k.tag('out'+kind);k.shape(...args)}
  // Pivots are in metres, shafts face local +z. Nested assemblies cover
  // hinged doors, strapped boxes and the slightly listing second sign.
  function group(x,y,s,yaw,build,roll=0,pitch=0){
    const first=k.parts.length;build();
    const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
    transform.setPosition(x,y,-s);
    for(let i=first;i<k.parts.length;i++)k.parts[i].m.premultiply(transform);
  }
  function screw(x,y,s,r=.013,kind='Zinc'){
    round(kind,x,y,s,2*r,.009,.86,6,[right,0,.3]);
  }
  // The return lips meet the outside of the centre sheet, not its front.
  function bezel(kind,w,h,d=.044,b=.021,shade=1){
    for(const j of [-1,1]){
      box(kind,0,(h+b)*.5*j,0,w+2*b,b,d,shade);
      box(kind,(w+b)*.5*j,0,0,b,h,d,shade);
    }
  }
  function board(kind,code,w,h,{d=.028,trim='Zinc',edge=.022,bolt=true,shade=1}={}){
    plate(kind,code,0,0,0,w,h,d,shade);
    bezel(trim,w,h,d+.016,edge,.89);
    if(bolt)for(const i of [-1,1])for(const j of [-1,1])screw(i*(w*.5-.032),j*(h*.5-.032),-d*.5-.004);
  }
  return {put,box,plate,round,rod,wire,shape,group,screw,bezel,board,block:k.block,caster:k.caster};
}
