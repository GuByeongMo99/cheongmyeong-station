import {sampleSurface,terrainScene} from './terrain.mjs';
import {receiveGeometry} from './transfer.mjs';

function unpack(payload){
  for(const [name,data] of Object.entries(payload)){
    if(name==='terrain')payload.terrain=terrainScene(data);
    else if(name==='fittings'){
      for(const [id,g] of Object.entries(data))data[id]=receiveGeometry(g);
    }else data.geometry=data.geometry.map(receiveGeometry);
  }
  return payload;
}

// A failed task returns no prepared data. The ordinary constructors for
// that district then run once on the main thread, as on touch devices.
// Only a small summary of completed tasks survives in the review view.
export function assembleInBackground(script,small,station,platform=globalThis){
  const {Worker,navigator}=platform;
  if(!script||small||!Worker||(navigator?.hardwareConcurrency??2)<4||(navigator?.deviceMemory??8)<6)return {};
  let url;
  try{url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))}
  catch{return {}}
  const completed=[];
  function launch(tasks,surface){
    return new Promise(resolve=>{
      let worker,timer,done=false;
      const finish=packet=>{
        if(done)return;
        done=true;
        clearTimeout(timer);
        worker?.terminate();
        if(!packet){resolve({});return}
        try{
          const data=unpack(packet);
          for(const key of tasks)if(data[key])completed.push(key);
          resolve(data);
        }catch{resolve({})}
      };
      try{
        worker=new Worker(url,{name:'청명역 '+tasks[0]});
        worker.onmessage=e=>finish(e.data);
        worker.onmessageerror=()=>finish();
        worker.onerror=e=>{e.preventDefault();finish()};
        timer=setTimeout(()=>finish(),12500);
        worker.postMessage({tasks,surface},surface?[surface.samples.buffer,surface.indices.buffer]:[]);
      }catch{finish()}
    });
  }
  const kit=launch(['fittings']);
  const world=Promise.all([launch(['bridge','town']),launch(['city'])]).then(list=>Object.assign({},...list));
  const bed=station.then(maps=>launch(['terrain'],sampleSurface(maps))).catch(()=>({}));
  Promise.all([kit,world,bed]).then(()=>URL.revokeObjectURL(url));
  return {kit,world,bed,completed};
}
