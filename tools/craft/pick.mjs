import * as T from 'three';
import {FOV} from '../../src/scene/plan.mjs';
import {poses} from './views.mjs';
import {watersideModel} from '../../src/scene/waterside.mjs';
import {crossingModel} from '../../src/scene/crossing-model.mjs';
import {skylineData} from '../../src/scene/skyline-city.mjs';
const [key,...probes]=process.argv.slice(2),lens=poses[key],cam=new T.PerspectiveCamera(FOV,16/9,.1,2500);
cam.zoom=lens.zoom??1;cam.updateProjectionMatrix();
cam.position.fromArray(lens.p);cam.lookAt(...lens.look);cam.updateMatrixWorld();
const surfaces=[...watersideModel(),...crossingModel(),...skylineData(false).geometry];
const mat=new T.MeshBasicMaterial({side:T.DoubleSide}),objects=surfaces.map(g=>new T.Mesh(g,mat));
const r=new T.Raycaster();
for(const region of probes){
  const [x,y]=region.split(',').map(Number);
  r.setFromCamera({x:2*x-1,y:1-2*y},cam);
  const rows=r.intersectObjects(objects).slice(0,3);
  console.log(region,rows.map(({point,object,face})=>object.geometry.name+' '+point.toArray().concat(face.normal.toArray()).map(x=>x.toFixed(2)).join(' ')).join(' | '));
}
