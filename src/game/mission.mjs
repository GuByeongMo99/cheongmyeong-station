import * as T from 'three';
import {QUAY as Q} from '../scene/quay-plan.mjs';
import {xyz,yaw,CAB,local,carLocal} from '../scene/bore-plan.mjs';
import {STOPS} from '../scene/plan.mjs';
import {mooring,channel} from './channel.mjs';
import {initial,validLinks,circuit} from './circuit.mjs';

export const CM_SAVE='cm.two-lights.v1';
export const EP={bench:0,desk:1,train:2,fuse:3,circuit:4,gate:5,radio:6,home:7};
export const CALL=1015;
export const dialRange=[982,1048];
export const panelTransform=new T.Matrix4().makeRotationY(yaw(54.31)+Math.PI/2)
  .setPosition(...xyz(54.31,-2.289,.392));
export const trainTransform=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,CAB.yaw,CAB.roll,'YXZ'))
  .setPosition(CAB.x,CAB.y,-CAB.s);
const pin=(m,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(m).toArray();
export const items={
  bench:{at:[-5.469,.608,-5.748],near:2.18,label:'수신기 집기',point:'빛이 깜박이는 벤치'},
  desk:{at:[-3.303,1.034,-42.644],near:1.84,label:'구호소 기록 읽기',point:'임시 구호소 창구'},
  train:{at:pin(trainTransform,1.563,1.469,-.673),near:1.194,label:'예비 퓨즈 꺼내기',point:'4107호 오른쪽 보관함'},
  fuse:{at:pin(panelTransform,.342,.285,.254),near:1.921,label:'도자기 퓨즈 끼우기',point:'B-17 배전함'},
  gate:{at:[Q.gate+.473,5.59,-Q.axis-Q.half+.25],near:3.57,label:'1번 출구 열기',point:'1번 출구 철문'},
  boat:{at:[-33.309,9.913,-mooring[1]],near:2.024,label:'해솔호에 오르기',point:'난간 사다리 옆 해솔호'},
  radio:{at:[-31.69,9.972,-16.58],near:1.915,label:'강 건너로 송신하기',point:'비상 교신소'}
};
export const sequence=['bench','desk','train','fuse','fuse','gate','radio',null];
export const targets=[
  '벤치에서 수신기 찾기','구호소에 남은 기록 읽기','4107호에서 예비 퓨즈 찾기','B-17 배전함에 퓨즈 끼우기',
  '배전함의 끊어진 회로 잇기','승강장으로 돌아가 1번 출구 열기','강변 교신소에서 신호 보내기','해솔호를 타고 강 건너기'
];
export const notes=[
  '천장이 뚫린 곳 아래에 낡은 벤치가 있다. 소리는 두 번씩 울린다.',
  '노란 선을 따라 터널 쪽으로 걷자. 끝에서 왼쪽, 임시 구호소 창구에 장부가 있다.',
  '승강장 맨 끝의 작은 계단으로 선로에 내려선 뒤 오른쪽으로 돈다. 터널 속 열차 오른쪽, 손잡이 사이에 노란 보관함이 있다.',
  '승강장 쪽으로 돌아가자. 물웅덩이가 끝나면 오른쪽에 B-17이 있다. 맨 오른쪽 자리가 비어 있다.',
  '회전판을 돌려 위쪽과 아래쪽으로 전기를 보내자. 회로에 남은 끊긴 선도 모두 이어야 한다.',
  '터널을 나와 왼쪽 난간 끝에서 승강장으로 올라간다. 비상등을 따라 무너진 벽 옆 큰 계단을 오르면 철문이다.',
  '계단을 끝까지 올라가자. 강변 난간 오른쪽의 안테나 아래에 송신기가 있다. 구호소에서 멈춘 시각을 기억하자.',
  '교신소 왼쪽 난간에 해솔호가 묶여 있다. 저녁에 여울이 초록 등표를 켜면 강나루 선착장까지 따라가자.'
];
export const discoveries=[
  {name:'멈춘 벽시계',at:[-3.017,2.904,-25.26],zone:'station',min:1.7,max:19,
   text:'대피 방송이 끊긴 건 10시 15분. 여울은 그 시각을 우리 둘만의 주파수로 썼다.'},
  {name:'712번 버스',at:[-76.626,9.62,13.623],zone:'bank',min:25,max:87,
   text:'매일 마지막 차를 타던 여울은 강을 건너면 창가에 손전등을 대고 두 번씩 켜곤 했다.'},
  {name:'솔섬 3호',at:[-112,6.2,-53],zone:'bank',min:47,max:125,
   text:'물이 들이치던 날 마지막으로 역을 떠난 배. 망가진 갑판 위로 어린 나무 한 그루가 자랐다.'},
  {name:'청명방송국',at:[-455,86,-90],zone:'bank',min:322,max:496,
   text:'옥상의 접시 안테나는 아직 강 이쪽을 향해 있다. 누군가 매일 수신기를 켜 둔 것이다.'}
];
export const stageName=['벤치','구호소','4107호','예비 퓨즈','B-17','비상 전원','강변','답신'];
export function blank(){return {stage:0,angles:[...initial],frequency:997,found:0,seconds:0,leg:-1,aboard:false,home:false,ashore:false,ticket:false}}
export function loadSave(raw){
  try{
    const data=JSON.parse(raw);
    if(!data||!Number.isInteger(data.stage)||data.stage<0||data.stage>7||
      !validLinks(data.angles)||!Number.isInteger(data.frequency)||data.frequency<dialRange[0]||
      data.frequency>dialRange[1]||!Number.isInteger(data.found)||data.found<0||data.found>=1<<discoveries.length||
      !Number.isFinite(data.seconds)||data.seconds<0||data.stage>4&&!circuit(data.angles).complete)return null;
    const {stage,angles,frequency,found,seconds,leg=-1,aboard=false,home=false,ashore=false,ticket=false}=data;
    if(!Number.isInteger(leg)||leg< -1||leg>channel.length||typeof aboard!=='boolean'||
      typeof home!=='boolean'||leg>=0&&stage!==7||aboard&&leg<0||home&&stage!==7)return null;
    if(typeof ashore!=='boolean'||typeof ticket!=='boolean'||ticket&&!home||
       ashore&&(!home||!aboard||leg!==channel.length))return null;
    return {stage,angles,frequency,found,seconds,leg,aboard,home,ashore,ticket};
  }catch{return null}
}
export const spawns=[
  STOPS[0],
  {p:[-3.714,1.63,-5.909],look:[-.98,1.72,-13.281]},
  {p:[-1.859,1.63,-42.289],look:[.113,1.085,-45.592]},
  {p:xyz(64.286,1.162,.41),look:xyz(57.41,-.933,.357)},
  {p:xyz(54.36,-.736,.41),look:items.fuse.at},
  {p:xyz(54.36,-.736,.41),look:xyz(48.1,.29,.418)},
  {p:[-15.04,6.05,-12.977],look:[-22.339,8.378,-12.981]},
  {p:[-30.74,10.47,-16.129],look:[-99,16.685,-22]}
];
function step(x,s,desc,y=1.14){return {at:[x,y,-s],point:desc}}
const atBore=(d,u,point)=>({at:xyz(d,u,.325),point});
export function waypoint(stage,x,z){
  const s=-z;
  if(stage===7){
    if(x< -24.86){
      if(x> -31.07||s>14.08)return step(-31.746,11.048,'교신소 왼쪽 난간으로',9.926);
      return items.boat;
    }
    return waypoint(6,x,z);
  }
  const to=items[sequence[stage]];
  if(stage===6&&x< -16){
    if(x> -24.86)return step(-26.431,Q.axis,'강변으로 올라가기',10.29);
    return to;
  }
  if(stage<=4&&x< -5.02&&s>=10.85&&s<15.18)return step(-3.23,12.38,'승강장으로 내려가기');
  if(stage>=5&&x< -5.023&&s>10.85&&s<15.18){
    if(x> -12.34)return step(-13.467,13.024,'1번 출구로 올라가기',5.848);
    if(stage===6)return step(-18.677,13.024,'열린 문 통과하기',6.28);
    return to;
  }
  const under=s>=46.05&&(x> -1.12||s>50)||x>.68;
  if(stage===0||stage===1||stage>=5){
    if(s>=50.216)return atBore(48.826,.246,'터널 밖으로 돌아가기');
    if(under){
      if(x>.056)return step(-.392,47.142,'왼쪽 난간 돌아가기',.412);
      return step(-.44,43.347,'승강장으로 올라가기');
    }
    if(stage>=5){
      if(s>13.434||s<10.685)return step(-1.519,12.589,'비상등 따라가기');
      if(x> -5.023)return step(-5.771,12.817,'무너진 벽 옆 큰 계단');
    }
    if(stage===1&&s<38.84)return step(-1.587,40.063,'선로 옆 노란 선 따라가기');
    return to;
  }
  if(!under&&s<46.05){
    if(s<42.876||x< -1.12)return step(-.362,43.162,'노란 선 끝의 작은 계단');
    return step(-.32,46.982,'선로로 내려가기',.417);
  }
  if(x<1.687&&s<49.95)return step(2.51,47.784,'난간을 돌아 선로 쪽으로',.31);
  if(s<49.253)return step(2.437,51.16,'터널 진입',.41);
  if(stage===2){
    if(s<55.)return atBore(56.37,.518,'배전함을 지나 물가로');
    if(s<62.4)return atBore(63.031,1.13,'열차 오른쪽으로');
    // The handle is on the starboard wall. Approach beside the first
    // grab rail before turning in, so the nose cannot occlude the fuse.
    const [side,at]=carLocal(x,s);
    if(at<.43||side<1.68)return atBore(65.709,1.829,'오른쪽 운전실 옆으로');
  }else if(s>60.19){
    if(s>65.019)return atBore(64.343,1.574,'운전실 옆 통로로 돌아가기');
    return atBore(58.306,.592,'침수 선로를 따라 돌아가기');
  }else if(local(x,s)[0]>54.456)return atBore(53.85,-.884,'열린 문을 돌아 배전함 정면으로');
  return to;
}
export function prompt(stage,w){
  const x=w.x,z=w.z;
  const order=[stage===7?'boat':sequence[stage],'bench','desk','train','fuse','gate','radio'];
  for(const key of order){
    if(!key)continue;
    if(key==='bench'&&stage>0||key==='train'&&stage>=3||key==='gate'&&stage>=6||key==='radio'&&stage<6)continue;
    const target=items[key];
    const dx=target.at[0]-x,dz=target.at[2]-z,d=Math.hypot(dx,dz);
    const h=Math.abs(target.at[1]-w.eyeY);
    if(d>target.near||h>1.938)continue;
    // The shutter can be operated from the full width of the landing.
    if(key==='gate'){
      if(x< -15.763||x> -12.879||z< -15.25||z> -10.89)continue;
    }else{
      if(key==='desk'&&x< -3.099||key==='bench'&&x< -5.19)continue;
      if(key==='train'){
        const [side,at]=carLocal(x,-z);
        if(at<.427||side<1.58)continue;
      }
      if(key==='fuse'){
        const [d,u]=local(x,-z);
        if(d>54.484||u< -1.529)continue;
      }
      if(key==='boat'&&(x> -31.3||stage<7))continue;
      if(key==='radio'&&(x< -31.342||z< -17.92))continue;
      const face=(-dx*Math.sin(w.yaw)-dz*Math.cos(w.yaw))/Math.max(.001,d);
      if(face<((key==='train'||key==='fuse')?.746:(d<1.33?-.229:.182)))continue;
    }
    const label=key==='fuse'&&stage===4?'B-17 회로 잇기':key==='radio'&&stage===7?'마지막 교신 다시 듣기':
      key===sequence[stage]||key==='boat'?target.label:({fuse:'B-17 살펴보기',gate:'철문 살펴보기',train:'보관함 살펴보기',desk:'구호소 기록 읽기'})[key];
    return {key,label};
  }
  return null;
}
