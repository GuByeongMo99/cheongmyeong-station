import {ironwork,finish as M} from './ironwork.mjs';
import {UP,DOWN,RIGHT,PI,sin,cos,tau} from './foundry.mjs';

export function tin(reduced=false,open=false,light=false){
  const k=ironwork(reduced),{group,turn,disc,ring,cord,panel,plane,screw}=k;
  const body=light?'flax':'ferric';
  const lip=(m,q)=>turn(m,0,0,0,q,30,UP,false);
  // Rolled rim, tarnished interior and seams, with a wet ring in the
  // bottom of an opened can. The same outer stock is used on the shelf.
  lip('steel',[[3,.1],[2,38],[.5,47,.5],[0,51,.7],[1,52.6,.48],[4,52.6],[6,51],[7,49]]);
  lip(body,[[4,48],[7,50],[11,50],[12,49],[13,50],[18,50],[19,49],[20,50],
    [99,50],[101,49],[102,50],[110,50],[112,49],[114,50],[118,50]]);
  lip('nickel',[[114,50],[116,52.1],[119,52.7,.75],[121,52.3],[122,51,.65],[122,48.5],[120,48],[115,48]]);
  for(const y of [13.4,103])disc('oxidized',0,y,0,50.29,2,UP,28);
  if(open){
    lip(M.iron,[[117,48],[8,47],[6,44],[6,.1]]);
    disc('brown',0,5,0,46.7,3,UP,24);
  }
  group([open?-43:0,open?122.6:117.8,0],[0,0,open?1.731:0],()=>{
    const x=open?46:0;
    disc('steel',x,0,0,open?46.7:48.65,2.1,UP,28);
    ring('nickel',x,1.98,0,38,1.12,UP,28,5);
    ring('gun',x,2.41,0,31.4,.856,UP,26,5);
    // Folded ring pull, spot-welded to the lid.
    disc('gun',x-10,2.1,0,5.5,2,UP,12);
    cord('aluminium',[[x-10,3.77,0],[x-4,4.4,9],[x+13,6.1,10],[x+20,6.44,1],
      [x+15,6.1,-9],[x-3,4.5,-9],[x-10,3.77,0]],2.44,7);
    disc('nickel',x-10,3.34,0,3.3,3,UP,10);
  });
  plane(M.chalk,0,61,0,129,61,122,null,4,(u,v)=>{
    const a=(u-.5)*2.514,r=50.64+.273*sin(17*u);
    return [sin(a)*r-129*(u-.5),-1.13*(u-.5)+.431*sin(u*11),r*cos(a)];
  });
  return k.finish(open?'비상 식량  /  뚜껑을 젖힌 빈 캔':'비상 식량  /  이중 권체 통조림');
}
