import {sliceStrip,clipStrip} from './visible-range.mjs';
import * as T from 'three';
import {builder} from './crossing-kit.mjs';
import {vehicles,BUS_BODY} from './crossing-traffic.mjs';
import {bridgeFittings} from './bridge-fittings.mjs';
import {ferryFittings} from './ferry-fittings.mjs';
import {coachFittings} from './coach-fittings.mjs';
import {vehicleDetails} from './vehicle-parts.mjs';
import {slip,mount} from './crossing-road.mjs';
// Secondary fittings are omitted once their narrow feature is well below
// a pixel. The watertight shell and colour blocks stay in crossingModel,
// along with the geometry that determines passage and the static shadow.
export function crossingDetail(small=false){
  const k=builder();
  function chunk(name,size){
    k.chunk(name);k.regions.at(-1).userData.width=size;
  }
  let lane=[];
  for(const [j,[surface,d,s,a,index,van]] of vehicles.entries()){
    const from=k.cursor;
    vehicleDetails(k,mount(surface,d,s,a),!!van,index===3,d>109&&d<140,small||d>179,j);
    lane.push({id:j,from,to:k.cursor});
    if([1,5,8,10,13,15,17,19].includes(j)){
      chunk('솔섬대교 차량 세부 '+j,.035);
      const g=k.regions.at(-1);
      const q=new T.Vector3(),p=g.attributes.position;
      for(const c of lane){
        c.box=new T.Box3();
        for(let i=c.from;i<c.to;i++)c.box.expandByPoint(q.fromBufferAttribute(p,g.index.array[i]));
        c.box.expandByScalar(.025);
      }
      g.userData.lane=lane;lane=[];
    }
  }
  coachFittings(k,mount(slip,...BUS_BODY),small);
  chunk('712번 운전실과 공조기',.038);
  ferryFittings(k,small,chunk);
  bridgeFittings(k,small,chunk);
  return k.regions;
}
// Several vehicles share each draw. An oblique lens may resolve a mirror
// on the first car while the other three are behind the eye. Keep complete
// vehicles, with separate hysteresis for the reflection, and submit only
// the interval from the first visible vehicle to the last.
function trafficSlice(g){
  const lane=g.userData.lane;
  if(!lane)return null;
  const states=lane.map(()=>new Uint8Array(5));
  return (frustum,camera,pass,radius)=>{
    let first=Infinity,last=0;
    for(let i=0;i<lane.length;i++){
      const {box,from,to}=lane[i],state=states[i];
      const r=radius*(state[pass]?1.089:.976);
      state[pass]=box.distanceToPoint(camera.position)<r;
      if(!state[pass]||!frustum.intersectsBox(box))continue;
      first=Math.min(first,from);last=to;
    }
    g.setDrawRange(last?first:0,last?last-first:0);
    return last>0;
  };
}
export function crossingVisibility(root,u){
  const frustum=new T.Frustum(),vp=new T.Matrix4();
  const rows=root.children.map(m=>[m,m.geometry.boundingBox,m.geometry.userData.width,
    new Uint8Array(5),m.geometry.userData.lane?null:sliceStrip(m.geometry,4,8,7),trafficSlice(m.geometry)]);
  return (camera,height=1080)=>{
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const pass=u.passID.value;
    const scale=Math.abs(camera.projectionMatrix.elements[5])*height*(pass===4?.258:.894);
    for(const [part,box,width,state,ranges,lane] of rows){
      part.visible=frustum.intersectsBox(box)&&clipStrip(frustum,part.geometry,ranges);
      if(!part.visible||!width)continue;
      if(lane){part.visible=lane(frustum,camera,pass,width*scale);continue}
      const r=width*scale*(state[pass]?1.089:.976);
      part.visible=box.distanceToPoint(camera.position)<r;
      state[pass]=part.visible;
    }
  };
}
