import * as T from 'three';
import {P,LIGHT_ROW as row} from './plan.mjs';
import {sweep} from './sweep.mjs';
import {lampFrame,fitting} from './fixture-plan.mjs';
import {ballast,porcelain,shade} from './lamp-metalwork.mjs';

const {centres,radius,top,hanger,glass}=fitting;
const hex=new T.CylinderGeometry(.5,.5,1,6);
const rose=new T.LatheGeometry([[0,-.055],[.022,-.055],[.024,-.049],[.024,-.042],
  [.038,-.036],[.051,-.026],[.057,-.016],[.061,-.014],[.061,-.004],[.059,0],[0,0]]
  .map(p=>new T.Vector2(...p)),24);
const junction=new T.LatheGeometry([[0,-.068],[.031,-.068],[.042,-.065],[.056,-.056],
  [.064,-.044],[.064,-.039],[.066,-.038],[.066,-.033],[.062,-.032],[.061,-.006],
  [.065,-.004],[.065,0],[0,0]].map(p=>new T.Vector2(...p)),16);
const tube=new T.CylinderGeometry(.5,.5,1,28,14);
const farTube=new T.CylinderGeometry(.5,.5,1,12,5);
const sides=[-1,1];

function suspension(k,s,i,frame,close){
  const x=row.x;
  function world(x,y,z){
    const p=new T.Vector3(x,y,-z).applyMatrix4(frame);
    return [p.x,p.y,-p.z];
  }
  for(const dir of sides){
    const z=s+dir*hanger;
    k.tag('trim');
    k.put(rose,x,P.roof,z,1,1,1,.75);
    k.put(hex,x,P.roof-.062,z,.034,.014,.034,.71);
    k.rod(world(0,top+.023,dir*hanger),[x,P.roof-.069,z],.0089,.71);
    if(!close)continue;
    k.tag('socket');
    for(const a of sides)k.put(hex,x+.049*a,P.roof-.026,z,.012,.011,.012,.71);
  }
  const feed=i>=2?5.045:P.roof;
  const ox=x-.384,at=s-.855;
  k.tag('enamel');
  k.put(junction,ox,feed,at,1,1,1,.76);
  k.tag('trim');
  k.put(hex,ox,feed-.077,at,.047,.018,.047,.78);
  k.tag('socket');k.rod([ox,feed-.102,at],[ox,feed-.086,at],.016,.61);
  const end=world(-.007,top+.024,-.514);
  const [ex,ey,es]=end;
  const loop=i===1?.126:i===2?.229:.082;
  sweep(k,'wire',[[ox,feed-.098,at],[ox+.001,feed-.187,at-.009],
    [ox+.014,ey+.294-loop*.42,at-.013],[ox+.086,ey+.167-loop,at+.011],
    [ex-.108,ey+.13-loop*.43,es-.116],[ex-.012,ey+.099,es-.032],end],
    .0081,.87,{sides:close?9:6,steps:close?5:2});
}
function bridge(k,dir,close){
  // This is the entire end yoke. Its arched underside stays clear of the
  // light path between the sockets; the ends of both tubes remain visible.
  const z=.619*dir;
  k.tag('enamel');
  const profile=[[-.017,.103],[.017,.103],[.028,.099],[.042,.086],[.058,.072],
    [.078,.068],[.085,.063],[.086,.050],[.053,.050],[.047,.056],
    [.035,.071],[.014,.080],[-.014,.080],[-.035,.071],[-.047,.056],
    [-.053,.050],[-.086,.050],[-.085,.063],[-.078,.068],[-.058,.072],[-.042,.086],[-.028,.099]];
  k.shape(profile,'s',z+.014,.028,.83);
  if(close){
    k.tag('trim');
    k.rod([0,.09,z+.014*dir],[0,.09,z+.02*dir],.0097,.859);
    k.put(hex,0,.09,z+.022*dir,.014,.004,.014,.77,[Math.PI/2,0,.33]);
  }
}
function connector(k,x,dir,empty,close){
  const along=(material,start,end,r,shade)=>{
    k.tag(material);k.rod([x,0,start*dir],[x,0,end*dir],r,shade);
  };
  porcelain(k,x,.619*dir,close);
  // Separate bakelite socket, crimped ferrule and the neck of the tube.
  along('socket',.596,.602,.0219,.94);
  if(close){
    along('trim',.636,.638,.012,.53);
    along('socket',.638,.640,.006,.52);
    k.tag('trim');
    k.rod([x,.033,.636*dir],[x,.033,.639*dir],.004,.89);
  }
  if(empty){
    for(const a of sides){
      k.tag('trim');
      k.rod([x+.0063*a,0,.593*dir],[x+.0063*a,0,.596*dir],.0027,.46);
    }
    return;
  }
  along('socket',.592,.596,.0179,.6);
  along('trim',.573,.592,.0207,1.108);
  along('socket',glass,.573,.0197,.88);
  if(close){
    along('trim',.5748,.577,.0218,1.19);
    along('trim',.587,.5892,.0217,1.06);
  }
}
function body(k,i,close){
  ballast(k,close);
  shade(k,i,close);
  for(const dir of sides){
    bridge(k,dir,close);
    k.tag('trim');
    const u=dir*hanger;
    k.rod([0,top,u],[0,top+.007,u],.023,.83);
    k.put(hex,0,top+.015,u,.032,.016,.032,.72);
    k.rod([0,.087,u],[0,.1005,u],.011,.72);
    if(close)k.put(hex,0,.085,u,.015,.004,.015,.81);
  }
  k.tag('socket');
  k.rod([-.007,top,-.514],[-.007,top+.024,-.514],.014,.76);
  const single=i===2||i===5||i===8;
  for(const side of sides){
    const x=centres*side,empty=single&&side<0;
    for(const dir of sides)connector(k,x,dir,empty,close);
    if(empty)continue;
    k.tag('opal');
    k.put(close?tube:farTube,x,0,0,2*radius,2*glass,2*radius,side>0?.98:.86,[Math.PI/2,0,0]);
  }
  if(!close)return;
  // A pair of twist-in starters under the narrow spine.
  for(const z of [-.502,.502]){
    k.tag('socket');k.rod([0,.09,z],[0,.1005,z],.0166,.94);
    k.tag('enamel');k.rod([0,.069,z],[0,.09,z],.0124,.91);
    k.tag('trim');k.rod([0,.068,z],[0,.069,z],.0106,1.09);
  }
  if(i===2){
    sweep(k,'wire',[[-.069,.018,.621],[-.076,.031,.592],[-.083,.012,.555],
      [-.086,-.042,.448],[-.083,-.054,.326],[-.075,-.014,.204],[-.04,.099,.119]],
      .0032,.66,{sides:6});
  }
}
export function luminaires(k){
  for(let i=-1;i<=8;i++){
    const s=row.first+i*row.pitch,close=i>=0&&i<=3;
    const frame=lampFrame(i),first=k.parts.length;
    body(k,i,close);
    for(const part of k.parts.slice(first))part.m.premultiply(frame);
    suspension(k,s,i,frame,close);
  }
}
