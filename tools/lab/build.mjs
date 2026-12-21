import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename} from 'node:path';
import {poses} from '../craft/views.mjs';
import {bits,scenes} from './design.mjs';

const read=p=>readFileSync(p,'utf8').replace(/\r\n?/g,'\n');
const digest=s=>createHash('sha256').update(s).digest('hex');
const on=k=>'!(globalThis.__cmOff&'+bits[k]+')';
const patches={
 'torch.mjs':[
   ['if(valid&&key===state&&cachedPose.equals(','if('+on('shadow')+'&&valid&&key===state&&cachedPose.equals(']
 ],
 'reflections.mjs':[
   ['if(same&&pose.equals(','if('+on('reflection')+'&&same&&pose.equals('],
   ['if(elapsed>0&&elapsed<.045','if('+on('reflection')+'&&elapsed>0&&elapsed<.045'],
   ['if(!skipped&&state===lastDeck','if('+on('reflection')+'&&!skipped&&state===lastDeck'],
   ['const restricted=rect.z<deck.width||rect.w<deck.height;','const restricted='+on('area')+'&&(rect.z<deck.width||rect.w<deck.height);'],
   ['drawn+=rect.z*rect.w;','drawn+=restricted?rect.z*rect.w:deck.width*deck.height;']
 ],
 'estuary.mjs':[
   ['if(same&&last.equals(','if('+on('reflection')+'&&same&&last.equals('],
   ['if(same&&Math.abs(aim.dot(','if('+on('reflection')+'&&same&&Math.abs(aim.dot(']
 ],
 'sections.mjs':[
   ['const domain=stationDomain(camera.position);','const labCull='+on('visibility')+';const domain=labCull?stationDomain(camera.position):-1;'],
   ['const exitOnly=camera.position.x','const exitOnly=labCull&&camera.position.x'],
   ['const flightHidden=camera.position.x','const flightHidden=labCull&&camera.position.x'],
   ['const disconnected=(onTrack','const disconnected=labCull&&(onTrack'],
   ['const blocked=box=>!frustum.intersectsBox(box)||','const blocked=box=>!frustum.intersectsBox(box)||labCull&&('],
   ['||behindPier(camera.position,box));','||behindPier(camera.position,box)));'],
   ['if(mesh.visible&&pass===0&&!mesh.userData.punched','if('+on('opaque')+'&&mesh.visible&&pass===0&&!mesh.userData.punched']
 ],
 'study.mjs':[
   ['depth.visible=true;sky.visible=', 'depth.visible='+on('depth')+';sky.visible='],
   ['return {assembly,scene,camera,resize,draw,','return {assembly,scene,camera,resize,draw,historyReset:distant.reset,']
 ],
 'station-batch.mjs':[
   ['function update(pass,hidden){','function update(pass,hidden){if(globalThis.__cmOff&'+bits.batch+'){carrier.visible=false;return}']
 ],
 'parts.mjs':[
   ['const level=Math.max(floor,screenLevel(diameter,levels[pass]));','const level=pass===3||'+on('lod')+'?Math.max(floor,screenLevel(diameter,levels[pass])):0;'],
   ['const pre=pass===0&&','const pre='+on('depth')+'&&pass===0&&'],
   ['const dryPier=port?sealedFinish(port):null;',`const dryPier=port?sealedFinish(port):null;
    const livePort=port?coatingMaterial(u,false,{}):null;
    const liveDry=livePort?sealedFinish(livePort):null;`],
   ['const location=matrix?world.copy(center)',`if(port&&entry.material===port){
        const sealed=entry.solid&&(mesh.material===entry.solid||mesh.material===liveDry);
        mesh.material=(globalThis.__cmOff&`+bits.pier+`)?(sealed?liveDry:livePort):(sealed?entry.solid:port);
      }
      const location=matrix?world.copy(center)`]
 ],
 'river-history.mjs':[
   ['if(!enabled||(u.dusk.value','if((globalThis.__cmOff&'+bits.history+')||!enabled||(u.dusk.value']
 ]
};
function instrumentation(seen){
  return {name:'lab-switches',setup(b){
    b.onLoad({filter:/[\\/]src[\\/](engine|equipment)[\\/][^/\\]+\.mjs$/},({path})=>{
      const file=basename(path),edits=patches[file];
      if(!edits)return;
      if(seen.has(file))throw Error('Double patch '+file);
      seen.add(file);
      let contents=read(path);
      for(const [from,to] of edits){
        if(contents.split(from).length!==2)throw Error('Expected exactly one match in '+file+' for '+from);
        contents=contents.replace(from,()=>to);
      }
      return {contents,loader:'js'};
    });
  }};
}
export async function buildLab({options,blocks,licence,sha}){
  mkdirSync('.work/lab',{recursive:true});mkdirSync('review/lab',{recursive:true});
  const used=new Set();
  const cameras={};
  for(const [,name] of Object.values(scenes)){
    if(!poses[name])throw Error('Missing pose '+name);
    cameras[name]=poses[name];
  }
  const engine=await build({...options,entryPoints:['tools/lab/engine.mjs'],
    define:{LAB_POSES:JSON.stringify(cameras),LAB_SHA:JSON.stringify(sha)},
    plugins:[instrumentation(used),...options.plugins]});
  if(used.size!==Object.keys(patches).length)throw Error('Missing switches '+[...used]);
  const text=engine.outputFiles[0].text,cache='.work/lab/';
  writeFileSync(cache+'engine.js',text);
  writeFileSync(cache+'assets.html',blocks.join('\n')+'\n'+licence);
  writeFileSync(cache+'engine.json',JSON.stringify({sha,core:digest(text),files:[...used].sort(),cameras},null,2));
  console.log('Validated game '+sha+' / renderer '+digest(text));
  const {compose}=await import('./compose.mjs');await compose();
}
