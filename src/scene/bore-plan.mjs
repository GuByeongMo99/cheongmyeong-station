// Metres along the track (d), across it to the right (u), and above sea datum (y).
// Actual scene coordinates remain (x,y,-s). The exit tangent continues under the wreck.
export const BORE={start:50,cx:2.55,bend:16,radius:46,bed:-1.22,arch:2.37,spring:1.33,
  water:-1.143,end:82.5,cap:68.616,nose:65.25,offset:-.38,heel:-.1,roll:.067,skew:-.049};
const {start,cx,bend,radius,nose,offset,bed,heel,skew}=BORE;
export function yaw(d){return Math.min(bend,Math.max(0,d-start))/radius}
export function point(d,u=0){
  const a=yaw(d),si=Math.sin(a),co=Math.cos(a),t=d-start-radius*a;
  return [cx+radius*(co-1)+u*co-t*si,start+(radius+u)*si+t*co];
}
export function local(x,s){
  if(s<=start)return [s,x-cx];
  const h=x-cx+radius,v=s-start,a=Math.min(bend/radius,Math.atan2(v,h));
  return [start+radius*a+v*Math.cos(a)-h*Math.sin(a),h*Math.cos(a)+v*Math.sin(a)-radius];
}
export function xyz(d,u,y){const [x,s]=point(d,u);return [x,y,-s]}
export function kitPoint(d,u,y){const [x,s]=point(d,u);return [x,y,s]}
const [x0,s0]=point(nose,offset);
export const CAB={x:x0,s:s0,y:bed+heel,yaw:yaw(nose)+skew,roll:BORE.roll};
export function carLocal(x,s){
  const dx=x-CAB.x,ds=s-CAB.s,sn=Math.sin(CAB.yaw),cs=Math.cos(CAB.yaw);
  return [dx*cs+ds*sn,ds*cs-dx*sn];
}
export function inBore(x,s){
  const [d,u]=local(x,s);
  if(Math.abs(u)>2.19||d>=BORE.cap)return false;
  // The leading toes of two fallen slabs extend beyond the main block
  // colliders at shin height. Follow the slumped bank up to the cab skirt.
  if(d>=60.74&&d<65.19){
    const toe=Math.max(-1.12,-.74-1.71*Math.abs(d-61.19),-.225-.477*Math.abs(d-63.864));
    if(u<toe)return false;
  }
  if(d<BORE.nose-1.15)return true;
  const [l,w]=carLocal(x,s);
  // Coupler, crash skirt and the rounded corners of the leading cab.
  if(w<-.67)return true;
  if(w<-.17)return Math.abs(l)>.32;
  return l>Math.min(1.445,1.31+.39*(w+.17));
}
export function boreWater(d,u){
  // Foot contact follows the same raised ballast slope as the render geometry.
  return Math.min(d-(55.96+.21*u+.33*Math.cos(3.6*u)),64.04-.3*Math.sin(4*u)-d,2.1-Math.abs(u));
}
export const BORE_STOPS=[
  {key:'N',name:'터널 안쪽',p:xyz(51.23,.28,.41),look:xyz(59.4,.30,.20)},
  {key:'U',name:'배전함',p:xyz(53.76,-.24,.41),look:xyz(54.31,-2.042,.39)},
  {key:'K',name:'침수 선로',p:xyz(57.36,.58,-.21),look:xyz(64.91,-.31,.29),low:true},
  {key:'Y',name:'탈선 열차',p:xyz(61.65,1.04,.41),look:xyz(65.72,-.45,.47)}
];
