import * as T from 'three';
import {antenna} from '../method/antenna.mjs';
import * as checks from './inspect.mjs';

// Apply the validated teaching-viewer repair at build time. Only the
// affected index lists survive shipping. No tag arrays or duplicate VBOs.
export function fittings(models,distances){
  const report={};
  for(const id of ['harbour','receiver']){
    if(!models[id]||!distances[id])continue;
    const g=models[id](),m=g.userData.features;
    const n=g.attributes.position.count;
    const socket=new Uint8Array(n),shaft=new Uint8Array(n);
    socket.fill(10,m.socket,m.tip);
    for(let i=0;i<(id==='harbour'?4:1);i++)shaft.fill(i+1,m['pole'+i],m['end'+i]);
    g.setAttribute('partNumber',new T.Uint8BufferAttribute(socket,1));
    g.setAttribute('shaft',new T.Uint8BufferAttribute(shaft,1));
    const levels=[g,...distances[id].map(({bytes,size})=>{
      const a=Uint8Array.from(Buffer.from(bytes,'base64'));
      const index=size===2?new Uint16Array(a.buffer):new Uint32Array(a.buffer);
      const l=new T.BufferGeometry();l.attributes={...g.attributes};l.setIndex(new T.BufferAttribute(index,1));return l;
    })];
    const {fixes,record}=antenna(id,g,levels,checks);
    if(fixes[0])throw Error('Near geometry must reach the tip without repair');
    for(const [j,fix]of fixes.slice(1).entries())if(fix){
      const {error}=distances[id][j];
      distances[id][j]={...fix,error};
    }
    report[id]=record;
  }
  return report;
}
