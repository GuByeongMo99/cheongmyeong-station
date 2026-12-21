import {Vector3} from 'three';
import {poses,tube} from './views.mjs';
import {items} from './catalogue.mjs';

export const fps=30,width=2560,height=1440;
export const frameW=1278,frameH=1152,top=104;
const floor=items.reduce((d,v)=>({...d,[v.id]:v.title}),{});
// Durations, lateral and forward travel (metres), lens, vertical travel.
// Explicit translations keep the scale of parallax on the two sides identical.
const stations=[
 ['pontoons',4,.79,.068,1.174,'난간과 안내판을 고정한 자리부터 물에 잠긴 발판까지',-.09],
 ['whiteout',4,0,0,1.752,'수면 아래 반사 카메라로 다시 본 터널 입구'],
 ['blocks',5,0,0,2.236,'같은 속도로 옆으로 걸으며 창틀과 외벽을 비교하세요'],
 ['stoptail',3,.731,.13,1.024,'문마다 다른 잠금장치와 반쯤 열린 보관함'],
 ['bench',3,-.713,.124,.929,'타공판을 구부리고 프레임 위에 고정한 좌석',-.115],
 ['tea',3,.237,.038,1.324,'손잡이 안쪽, 말린 입구와 컵 밑에 번진 물자국'],
 ['panel',3,-.296,.061,1.386,'단자대와 차단기, 전선이 이어지는 경로',-.197],
 ['railJoint',2.6,.394,.0,1.827,'침목에서 올라와 레일 밑을 잡아 주는 고정쇠'],
 ['trainFace',3.4,1.077,.257,1.034,'깨진 앞유리와 와이퍼에서 아래쪽 연결기까지',-.217],
 ['driverView',2.6,-.172,.025,.983,'기울어진 운전실 안에 남은 계기와 제동 레버'],
 ['aboveStair',2.8,.48,.204,.974,'손스침이 꺾이는 곳과 미끄럼 방지재의 단면'],
 ['fieldStation',3,-.616,.179,1.162,'송수신기 뒤까지 이어지는 선과 장비를 받치는 책상'],
 ['lorry',2.6,1.63,.23,1.04,'교량 위 화물칸의 문짝과 수직 잠금봉'],
 ['helm',3.4,0,0,1,'실제 조작에 따라 돌아가는 핸들과 계기 바늘'],
 ['drums',3,.749,.064,1.116,'두드려 낸 금속 띠와 바닥에 닿는 테두리',-.114],
 ['tickets',3.6,-.416,.012,1.417,'마지막으로 남은 두 장의 표와 라디오']
];
let frame=0;
export const chapters=stations.map(([id,duration,shift,push,zoom,caption,rise=0])=>{
 const part={id,title:floor[id],caption,shift,push,zoom,rise,frame,count:Math.round(fps*duration)};
 frame+=part.count;
 return part;
});
export const frames=frame,seconds=frames/fps;
export function move(part,j){
 const {id,count,shift,push,zoom,rise}=part;
 const u=j/(count-1);
 const t=(part.frame+j)/fps;
 const v=.64*u+.36*u*u*(3-2*u)-.5;
 let shot={...poses[id],zoom,t};
 if(id==='helm'){
   const b=shot.boat;
   shot.boat={...b,d:b.d+14*v,s:b.s+2.56*v,helm:.28*Math.sin(5.67*v),rpm:.58+.162*v,
    yaw:b.yaw-.052*Math.cos(v*4.7),throttle:.56+.23*v,speed:4.32+1.54*v};
   shot.angle={yaw:.019+.136*v,pitch:-.31-.16*v,chase:false};
 }else if(id==='whiteout'){
   // Move up to the opening without crossing the measurement interval.
   const distance=47.676+2.099*(v+.5);
   shot={...tube([distance,-1.735,.41],[60.315,.414,.136],zoom,39),t};
 }else{
   const p=new Vector3(...shot.p),target=new Vector3(...shot.look);
   const dir=target.clone().sub(p).normalize();
   const right=dir.clone().cross(new Vector3(0,1,0)).normalize();
   if(id==='blocks'){
     const offset=right.multiplyScalar(j*.022-.174);
     p.add(offset);target.add(offset);
   }else{
     const offset=right.clone().multiplyScalar(shift*v);
     p.add(offset).addScaledVector(dir,push*v);
     p.y+=rise*v;
     target.addScaledVector(offset,.226);
     target.y+=rise*v*.47;
     if(id==='stoptail')target.addScaledVector(right,.765);
   }
   shot.p=p.toArray();shot.look=target.toArray();
 }
 return shot;
}
export const samples=Object.fromEntries(chapters.flatMap(ch=>[.033,.5,.967].map((x,i)=>
 [ch.id+i,move(ch,Math.round((ch.count-1)*x))])));
