import {crossingModel} from '../src/scene/crossing-model.mjs';
import {watersideModel} from '../src/scene/waterside.mjs';
import {skylineData} from '../src/scene/skyline-city.mjs';
import {channel,underway,floodChart,launch} from '../src/game/channel.mjs';
import {seeded} from '../src/scene/kit.mjs';
const maps=[...crossingModel(),...watersideModel(),...skylineData().geometry];
const map=floodChart(maps),r=seeded(838);
let failures=0,drives=Number(process.argv[2]||1600);
for(let i=0;i<drives;i++){
  let s=0;
  const boat=launch(map,i%5);
  const rate=[20,30,48,60,90,144][i%6];
  if(i>4){
    let d,z;
    while(!d){const x=36+r()*243,y=r()*168-57;if(map.margin(x,y)>3.35){d=x;z=y}}
    Object.assign(boat,{d,s:z,yaw:r()*6.283});
  }
  const start=[boat.d.toFixed(3),boat.s.toFixed(3)];
  boat.pilot();
  while(!boat.arrived&&s<150){
    s+=1/rate;
    const before=boat.leg;
    boat.step(1/rate);
    if(map.margin(boat.d,boat.s)<3.34)throw Error('grounding');
    if(!i&&boat.leg!==before)console.log(s.toFixed(2),boat.leg,boat.d.toFixed(3),boat.s.toFixed(3));
  }
  if(!boat.arrived){
    if(failures<4)console.log(i,start,'stuck',boat.leg,boat.d,boat.s,boat.yaw,boat.speed,boat.way.slice(0,2));failures++;
  }
}
console.log({drives,failures});
if(failures)process.exitCode=1;
