// Optional sensitivity study, installed BEFORE cmStart only in the close-up
// experiment. The main field matrix and the shipped game never install it.
// The reference arm keeps LOD0. The test arm can independently select a pass
// or protect nearby equipment after the normal screen-size decision.
export function installFocus(){
  if(globalThis.cmReady)throw Error('Start the close-up study in a fresh page');
  const source=globalThis.cmSource,original=source.study;
  const probe=globalThis.cmFocus={plan:null,log:null,version:1};
  source.study=async(...args)=>{
    const v=await original(...args);
    const gear=v.props.gear,update=gear.update;
    const count=gear.list.length;
    const fullLOD=128;
    gear.update=(camera,height,matrix=null)=>{
      const plan=probe.plan;
      const pass=v.uniforms.passID.value;
      const mask=globalThis.__cmOff,reference=(mask&fullLOD)!==0;
      if(!plan||pass===3||reference&&plan.against!=='shipped')return update(camera,height,matrix);
      if(reference){
        // This alternate comparison uses the shipped LOD selection as A.
        globalThis.__cmOff=mask&~fullLOD;
        try{return update(camera,height,matrix)}finally{globalThis.__cmOff=mask}
      }
      const active=plan.pass==='both'?pass===0||pass===2:pass===plan.pass;
      if(active&&plan.all){
        globalThis.__cmOff=mask|fullLOD;
        try{return update(camera,height,matrix)}finally{globalThis.__cmOff=mask}
      }
      update(camera,height,matrix);
      if(!active&&!probe.log)return;
      const eye=v.camera.position;
      for(let j=0;j<count;j++){
        const e=gear.list[j];if(!e.mesh.visible)continue;
        const before=e.levels[pass];
        if(before<0)continue;
        if(!probe.log&&plan.ids&&!plan.ids.includes(e.id))continue;
        const distance=e.box.distanceToPoint(eye);
        if(probe.log&&before>0){
          const key=e.id+'#'+j;
          probe.log[key]??={id:e.id,index:j,near:distance,cost:e.row[0].index.count/3,structural:!!e.row[0].userData.structural,passes:{}};
          const r=probe.log[key];r.passes[pass]=before;r.near=Math.min(r.near,distance);
        }
        if(before===0||!active||distance>(plan.limit??Infinity))continue;
        const forced=Math.min(before,plan.level??0);
        if(before===forced)continue;
        e.mesh.geometry=e.row[forced];e.levels[pass]=forced;
        // Any existing early-depth seed must reference this exact mesh.
        if(e.depth?.visible){
          const seed=e.seeds[forced];
          if(seed)e.depth.geometry=seed;
          e.depth.visible=!!seed;
        }
      }
    };
    return v;
  };
}
