// A local, human-readable record of the displayed camera. No file path,
// account, device name or microphone data is ever part of the record.
export function viewpoint(view,name,width,height,mask,touch=false){
  const {camera,uniforms:u}=view;
  const {x,y,z}=camera.position;
  const {y:yaw,x:pitch,z:roll}=camera.rotation;
  const degrees=a=>Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI;
  const angles=[yaw,pitch,roll].map(degrees);
  const digits=v=>Number(v.toFixed(4));
  const pos=[x,y,z].map(digits).join(', ');
  const aim=angles.map(digits).join(', ');
  const direction=(a,plus,minus)=>Math.abs(a)<.5?'':(a>0?plus:minus)+' '+Math.round(Math.abs(a))+'°';
  const facing=[direction(angles[0],'왼쪽','오른쪽'),direction(angles[1],'위','아래')].filter(Boolean).join(' · ')||'정면';
  const state=[mask,u.stage.value,Number(u.clayView.value),Number(u.reflections.value),
    Number(u.wet.value),Number(u.showLitter.value),Number(u.lampOn.value)].join('');
  const zoom=camera.zoom===1?'':' · '+camera.zoom+'배';
  const text='청명역 · '+name+' · 위치 '+pos+' m · 시선 '+aim+'° · '+width+'×'+height+' · '+state+(touch?'t':'')+zoom;
  return {text,facing:facing+zoom,pos:[x,y,z].map(a=>Number(a.toFixed(2))).join(' / ')+' m'};
}
