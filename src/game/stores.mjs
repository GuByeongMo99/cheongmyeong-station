import * as T from 'three';
import {half} from '../equipment/foundry.mjs';

export function reliefStores(gear){
  const add=(id,x,y,s,yaw=half,scale=1,tilt=0)=>{
    const p=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,tilt,'YXZ')).setPosition(x,y,-s);
    if(typeof scale==='number')gear.add(id,p,scale);
    else gear.add(id,p.scale(new T.Vector3(...scale)));
  };
  const flask=(x,y,s,k=1,yaw=half-.09)=>add('canteen',x,y,s,yaw,[k*1.13,k*.936,k*1.13]);
  add('quilt',-5.508,.493,19.338);
  add('coolQuilt',-5.501,.497,31.291);
  flask(-5.499,.4978,20.155,.87);
  // The open compartments keep their original contents. They receive
  // hardware lighting independently from the shared row of locker doors.
  flask(-5.769,.758,27.527,.79,half+.13);
  add('sealed',-5.852,.758,27.669,.706);
  for(const part of ['shelves','binders'])add(part,-5.688,0,42.136);
  add('intercom',-3.974,1.391,43.739,0);
  add('bulletin',-6.243,1.631,22.164);
  add('notices',-4.728,1.59,43.919,Math.PI);
  add('rainCover',-5.96,0,37.123,0);
  add('boothEnds',-4.858,0,42.107,0);
  add('hatchBoards',-4.858,0,40.409,0);
  for(const part of ['servingDesk','stallHead'])add(part,-3.618,0,42.107);
  add('receipt',-3.356,1.024,41.442,half+.274);
  add('journal',-3.339,1.024,42.634,half-.071);
  add('cup',-3.334,1.024,42.144,-1.365);
  flask(-3.507,1.024,41.861);
  add('sealed',-3.404,1.024,43.438,.81);
  add('plainTin',-3.29,1.024,43.469,1.381,.82);
  for(let j=0;j<4;j++)add(j%2?'plainTin':'sealed',-5.568,1.506,42.694+.192*j,.523+.371*j,1.42);
  flask(-4.941,.369,39.778,1.29);
  flask(-5.023,.369,39.53,1.06,.952);
  add('openTin',-3.257,.054,40.085,.785,1,-half);
  add('openTin',-2.766,.054,43.807,2.117,1,-half);
}
