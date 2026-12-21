import {plates} from '../scene/outpost-signs.mjs';
import {labels} from '../scene/quay-ink.mjs';
const index=Object.keys(plates);
const upper=Object.keys(labels);
export function quayInk(name,negative=false){
  if(!Object.hasOwn(labels,name))throw Error('Unknown quay legend '+name);
  return 601+2*upper.indexOf(name)+Number(negative);
}
// The existing evacuation map and text are registered in a single B
// channel. Attach that UV rectangle to the cap of the replacement panel.
export function ink(name,negative=false){
  if(!Object.hasOwn(plates,name))throw Error('Unknown legend '+name);
  return 501+2*index.indexOf(name)+Number(negative);
}
export function mountPrint(g){
  const {uv,stamp}=g.attributes;
  for(let i=0;i<stamp.count;i++){
    const n=stamp.getY(i)-501;
    if(n<0)continue;
    const [x,y,w,h]=n<100?plates[index[n>>1]]:labels[upper[(n-100)>>1]];
    uv.setXY(i,(x+w*uv.getX(i))/2048,1-(y+h*uv.getY(i))/1024);
  }
  return g;
}
