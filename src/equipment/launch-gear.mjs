import * as T from 'three';
import {consoleDesk} from './bridge-panel.mjs';
import {stations} from '../scene/launch-plan.mjs';
import {rescueRing} from './rescue.mjs';
import {outboard} from './outboard.mjs';
import {pedestal,lazarette} from './vessel.mjs';
import {hatch,fender,ringBracket} from './foredeck.mjs';
export const fittings={consoleDesk,outboard,pedestal,lazarette,hatch,fender,ringBracket,lifeRing:r=>rescueRing(r,true)};
// Starboard = +x, aft = +z on the workbench. Transform once to survey axes.
// The same poses are used by the on-board occlusion field at build time.
export function shipParts(add){
  const at=(d=0,y=0,s=0,pitch=0)=>new T.Matrix4().makeRotationZ(-pitch).multiply(new T.Matrix4().makeRotationY(Math.PI/2)).setPosition(-d,y,-s);
  add('consoleDesk',at());
  add('outboard',at(-2.642));
  add('pedestal',at(-1.47,.221,-.059));
  add('lazarette',at(-2.411));
  add('hatch',at(1.353,.685,0,.107));
  for(const i of [1,2,4])for(const dir of [-1,1]){
    const [d,w,y]=stations[i],v=.5*(stations[i+1][1]-stations[i-1][1]);
    // The running lights and forward rail sockets share frame 4.
    const p=i===4?at(.444,.617,.917*dir):at(d,y-.004,(w-.056)*dir);
    p.multiply(new T.Matrix4().makeRotationY((dir<0?Math.PI:0)-dir*v*.826));
    add('fender',p);
  }
  const left=(y,s)=>at(-.123,y,s).multiply(new T.Matrix4().makeRotationY(-Math.PI*.5));
  add('ringBracket',left(.221,-.599));
  add('lifeRing',left(.579,-.692).scale(new T.Vector3(.682,.682,.682)));
}
