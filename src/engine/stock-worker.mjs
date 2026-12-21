import {terrainData} from './terrain.mjs';
import {equipmentModels} from '../equipment/works.mjs';
import {packLevels} from '../equipment/packing.mjs';
import {continuousPaint} from '../equipment/opaque.mjs';
import {skylineData} from '../scene/skyline-city.mjs';
import {bridgeSurface,townSurface} from './region-mesh.mjs';
import {sendGeometry} from './transfer.mjs';

function job(key,buffers){
  if(key==='fittings'){
    const all={};
    for(const [id,make]of Object.entries(equipmentModels)){
      const g=make();
      g.userData.solid=continuousPaint(g);
      packLevels([g]);
      all[id]=sendGeometry(g,buffers);
    }
    return all;
  }
  const data=key==='bridge'?bridgeSurface(false):key==='town'?townSurface(false):skylineData(false);
  for(const a of [data.day,data.sky,data.evening,data.shadow?.data])if(a)buffers.add(a.buffer);
  data.geometry=data.geometry.map(g=>sendGeometry(g,buffers));
  return data;
}
self.onmessage=({data:{tasks,surface}})=>{
  const buffers=new Set(),payload={};
  for(const name of tasks){
    payload[name]=name==='terrain'?terrainData(surface,buffers):job(name,buffers);
  }
  self.postMessage(payload,[...buffers]);
  self.close();
};
