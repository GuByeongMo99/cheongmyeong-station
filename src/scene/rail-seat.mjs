// One double-ended rail seat in metres, +X across the track. Only the
// spring, forged shoulder and screw need separate detail. The pressed
// baseplate and timber underneath are in the static illumination model.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {point,yaw,BORE} from './bore-plan.mjs';
import {seeded} from './kit.mjs';
import {P} from './plan.mjs';

export function railSeat(simple=false){
  const parts=[];
  function add(g,q){
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,q,0);
    parts.push(g);
  }
  const V=T.Vector3;
  for(const i of [-1,1]){
    const x=.115*i;
    const foot=new T.BoxGeometry(.063,.027,.116);
    const p=foot.attributes.position;
    for(let j=0;j<p.count;j++)if(p.getY(j)>0)p.setXYZ(j,p.getX(j)*.79,p.getY(j),p.getZ(j)*.83);
    foot.computeVertexNormals();
    add(foot.translate(x,.012,-.001),.77);
    if(simple){
      add(new T.CylinderGeometry(.017,.021,.036,6,1,true).translate(x,.038,0),1.26);
      add(new T.BoxGeometry(.066,.014,.036).rotateZ(-i*.286).translate(x*.862,.035,0),.74);
    }else{
      const shape=[[.027,.023],[.027,.029],[.024,.031],[.016,.031],[.016,.041]];
      add(new T.LatheGeometry(shape.map(a=>new T.Vector2(...a)),8).translate(x,0,0),.893);
      const nut=[[.019,.031],[.019,.048],[.016,.052],[.011,.052],[.011,.057],[.008,.059]];
      add(new T.LatheGeometry(nut.map(a=>new T.Vector2(...a)),6).rotateY(.213).translate(x,0,0),1.343);
      add(new T.CylinderGeometry(.008,.008,.003,6,1,false).translate(x,.058,0),.96);
      // Bent toe catches the edge of the foot 18 mm inboard of the shoulder.
      const path=[[.132,.025,-.039],[.125,.039,-.067],[.098,.044,-.076],[.066,.028,-.059],
        [.058,.026,-.021],[.062,.028,.018],[.078,.047,.051],[.12,.054,.062],[.14,.038,.051],[.137,.023,.032]];
      const line=new T.CatmullRomCurve3(path.map(([a,b,c])=>new V(i*a,b,c)));
      add(new T.TubeGeometry(line,12,.0077,5,false),1.23);
    }
  }
  const g=mergeGeometries(parts);
  for(const p of parts)p.dispose();
  return g;
}
export function railSeats(batch){
  const r=seeded(4601);
  const chair=(s,x,a=0)=>{
    const v=.69+.568*r();
    batch.item('PAD',x,BORE.bed+.02,s,1,1,1,[.136*v,.075*v,.046*v],0,a);
  };
  for(let i=0;P.back+.26+i*.62<P.end;i++){
    const s=P.back+.26+i*.62;
    for(const side of [-1,1])chair(s,P.track+side*.7175);
  }
  // The sleepers in the bend were displaced independently. Draw each
  // fastening in the local bearing frame, preserving the missing ones.
  const rnd=seeded(118609);
  for(let j=0;j<20;j++){
    const d=50.4+.62*j,skew=(rnd()-.5)*.045,shift=(rnd()-.5)*.07;
    if(j===15)continue;
    rnd();
    for(const side of [-1,1]){
      const t=d+side*skew*.692;
      const [x,s]=point(t,.7175*side+shift);
      chair(s,x,yaw(t)+skew);
      rnd();rnd();
    }
  }
}
