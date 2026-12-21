import {UP,RIGHT,LEFT,DOWN,BACK,half,PI,cos,sin,tau} from './foundry.mjs';
import {finish as M,shade,ironwork} from './ironwork.mjs';

export function ladder(reduced=false){
  const k=ironwork(reduced),{pipe,disc,nut,panel,shoe,gusset,ring,sweep}=k;
  for(const sign of [-1,1]){
    const x=sign*446;
    shoe(x,0,0,209,228,21,22,M.iron);
    const curve=[[x,24,0],[x,115,0],[x,948,0]];
    for(let i=0;i<=9;i++){
      const a=i*half/9;
      curve.push([x,1128+173*sin(a),173*(1-cos(a))]);
    }
    for(let i=0;i<=9;i++){
      const a=i*half/9;
      curve.push([x,1128+173*cos(a),861+173*sin(a)]);
    }
    curve.push([x,924,1034],[x,111,1034],[x,-313,1034],[x,-2779,1034]);
    sweep(M.zinc,curve,38.8,20);
    disc(M.scale,x,-2776,1034,38.94,14,DOWN);
    // Cast foot, joining ferrule and a coarse grip on the dry side.
    for(const [y,r,h,m,z]of [[23,62,18,M.iron,0],[38,48,77,M.slate,0],[106,48,16,M.zinc,0],
      [155,41,63,M.yellow,0],[231,41,22,M.yellow,0],[895,43,67,M.iron,1034],[-1327,43,74,M.iron,1034]]){
      disc(m,x,y,z,r,h,UP,20,2.3);
    }
    disc('rubber',x,1301,262,46,513,null,22,5.2);
    for(const z of [253,772])disc(M.iron,x,1301,z,48,12,null,22,1.47);
    if(!reduced)for(let j=0;j<21;j++)ring('rubbed',x,1301,278+j*23.98,45.8,1.84,null,18,4);
    for(const y of [-304,-2221]){
      panel(M.iron,x,y,484,212,262,32,17,4.37);
      for(const i of [-1,1])for(const j of [-1,1])nut(x+i*69,y+j*89,499,15);
      pipe(M.slate,[x,y,493],[x,y,1018],39,14,{lip:3.14});
      disc(M.iron,x,y-59,1034,49.2,118,UP,18,3.2);
      nut(x,y,1082,12);
    }
    // Bolted angle feet bridging the wooden deck and the outboard rungs.
    for(const d of [-1,1])gusset(M.iron,x,24,39*d,63,88,10,d>0?RIGHT:LEFT);
  }
  for(let i=0;i<10;i++){
    const y=-2504+i*313;
    const m=i===8?M.yellow:i<3?M.scale:M.zinc;
    pipe(m,[-432,y,1034],[432,y,1034],27,16,{cap:false});
    for(const sign of [-1,1]){
      disc(M.iron,sign*392,y,1034,33,33,sign>0?RIGHT:LEFT,16,3);
      ring(M.scale,sign*392,y,1034,28.1,3.5,RIGHT,16);
    }
    if(i>=6)for(let s=-1;s<=1;s++)
      pipe(M.iron,[-356,y+24.4-4*s*s,1034+14*s],[356,y+24.4-4*s*s,1034+14*s],3.81,6);
  }
  return k.finish('승하선용 사다리 · 벤딩 손잡이');
}
export function railPost(reduced=false){
  const k=ironwork(reduced),{disc,nut,shoe,turn,panel,ring}=k;
  shoe(0,0,0,166,175,17,15,M.slate);
  turn(M.mint,0,18,0,[[0,55],[12,54,.86],[16,45],[57,43.2],[64,39,.91],[77,35],[830,35],[1006,34],[1046,34,.29]],18,UP);
  for(const y of [408,716]){
    disc(M.iron,0,y-35,0,41,71,UP,14,3);
    disc(M.zinc,-65,y,0,16.3,130,RIGHT,12,1.6);
    for(const d of [-1,1])disc(M.iron,64*d,y,0,15.5,17,d>0?RIGHT:LEFT,6);
  }
  disc(M.scale,0,976,0,39,42,UP,16,3);
  disc(M.iron,-71,1037,0,44.2,142,RIGHT,20,2.31);
  for(const d of [-1,1]){
    ring(M.zinc,61*d,1037,0,43,4,RIGHT,18);
    nut(51*d,1037,-41,8.1,BACK);
  }
  return k.finish('도색된 난간 지주 · 케이블 고정구');
}
export function railSpan(reduced=false){
  const k=ironwork(reduced),{disc,sweep,turn,nut}=k;
  turn(M.ash,0,1037,0,[[-997,33],[-979,35,.36],[957,35,.4],[997,33]],18,RIGHT,false);
  for(const d of [-1,1]){
    const t=d>0?RIGHT:LEFT;
    disc(M.iron,d*890,1037,0,36.86,43,t,18,1.13);
    disc(M.scale,d*931,1037,0,39,32,t,18,1.13);
    disc(M.yellow,d*804,1037,0,36.36,55,t,18,.77);
  }
  for(const [i,y]of [408,716].entries()){
    const path=[];
    for(let j=0;j<=10;j++){
      const a=j/10;
      path.push([-965+1930*a,y-(i?133:267)*a*(1-a),0]);
    }
    sweep(M.iron,path,12,10);
    for(const d of [-1,1]){
      const t=d>0?RIGHT:LEFT;
      disc(M.zinc,d*844,y-(i?6:12),0,16.7,82,t,10,2);
      disc(M.black,d*921,y-3,0,21,32,t,6);
    }
  }
  return k.finish('계류 구역 · 난간과 두 줄 강선');
}

// Manufactured closed-cell foam torus with four reflective bands. Build
// the white sections in the same surface so even shallow angles are stable.
export function rescueRing(reduced=false,aboard=false){
  const k=ironwork(reduced),{vertex,quad,group,pipe,sweep,nut,cord,disc,ring,panel}=k;
  const n=reduced?40:96,m=reduced?10:20,R=365;
  for(let j=0;j<n;j++){
    const a=tau*j/n,b=tau*(j+1)/n;
    const band=Math.abs(sin((a+b+PI*.5)))<.321;
    const part=band?M.chalk:'orange';
    for(let l=0;l<m;l++){
      const v=(q,w)=>{
        const r=R+86*cos(w),z=79*sin(w);
        return vertex(part,r*cos(q),r*sin(q),z,cos(q)*cos(w),sin(q)*cos(w),sin(w),.217+.132*sin(q*4));
      };
      const x=tau*l/m,y=tau*(l+1)/m;
      quad(v(a,x),v(b,x),v(b,y),v(a,y));
    }
  }
  for(const sign of [-1,1]){
    // Both fingers return over the lip of the ring and are pinned to
    // the centre rail upright. A steel saddle takes the load off the cord.
    const x=sign*213;
    group([x,-284,-99],[0,0,sign*.594],()=>{
      sweep(M.iron,[[0,82,-8],[0,-58,-8],[0,-87,15],[0,-98,53],[0,-98,144],[0,-79,176],[0,-14,183]],13,10);
      disc(M.zinc,0,-82,181,19,58,UP,12,2.28);
      nut(0,29,3,10);
    });
  }
  panel(M.slate,0,-271,-133,589,119,39,29,7);
  for(const sign of [-1,1]){
    panel(M.iron,0,sign*153,-136,96,456,41,12,4);
    nut(0,-264+sign*37,-111,13);
  }
  for(let j=0;j<4;j++){
    const a=(j+.5)*half;
    const anchor=t=>[449*cos(t),449*sin(t),0];
    const path=[anchor(a)];
    for(let l=1;l<12;l++){
      const t=l/12,q=a+t*half;
      const r=457+48*sin(PI*t);
      path.push([r*cos(q),r*sin(q)-19*sin(PI*t),19*sin(t*PI)]);
    }
    path.push(anchor(a+half));sweep(M.strand,path,10.9,8);
    group(anchor(a),[0,0,a],()=>{
      panel('web',1,0,0,34,46,53,13,3.5);
      nut(11,0,26,6);
    });
  }
  panel(M.chalk,0,362,78,197,52,7,8,1,null,{art:aboard?116:106,seg:4});
  for(const d of [-1,1])k.screw(d*84,362,81,4.62);
  return k.finish(aboard?'해솔호 · 구명환':'선착장 구명환 · 걸쇠와 둘레줄');
}
export function safetyChain(reduced=false,short=false){
  const k=ironwork(reduced),{disc,pipe,panel,rim,nut,ring,shoe,link,cord,turn}=k;
  const w=short?2390:4726,halfSpan=w*.5;
  for(const x of [-halfSpan,halfSpan]){
    shoe(x,0,0,206,218,21,18,M.slate);
    for(const [a,b,m,r]of [[21,62,M.slate,72],[62,223,M.iron,61],[223,570,M.signal,57],[570,680,M.black,61],[680,1154,M.signal,57],
      [1154,1310,M.chalk,57],[1310,1436,M.iron,63],[1436,1471,M.vermilion,58]]){
      pipe(m,[x,a,0],[x,b,0],r,20,{lip:1.73});
    }
    turn(M.zinc,x,1470,0,[[0,58],[6,62,.67],[11,59],[20,39],[24,11]],20,UP);
    for(const y of [624,1386]){
      const d=x>0?-1:1;
      k.fixture(()=>ring(M.iron,x+78*d,y,0,31,9.1,null,16));
      nut(x,y,62,11.8);
    }
  }
  for(const [j,y] of [624,1386].entries()){
    const sag=j?246:183;
    const count=short?34:68,pitch=(w-177)/count;
    for(let a=0;a<count;a++){
      const t=(a+.5)/count,dy=4*sag*(2*t-1)/count;
      const len=Math.hypot(pitch,dy)+19;
      link(Math.floor(a/4)%2?M.yellow:M.black,-halfSpan+88.5+pitch*(a+.5),y-4*sag*t*(1-t),0,len,23.6,9.3,Math.atan2(dy,pitch),a%2?1.306:.241);
    }
  }
  // The notice is supported by two wire hooks passing through grommets.
  for(const d of [-1,1]){
    const x=d*439,y=1140+246*(x/(halfSpan-88.5))**2;
    cord(M.zinc,[[x,1042,26],[x,y-34,-9],[x,y,-28],[x,y+32,-8],[x,y+32,21],[x,y-4,48],[x,1041,76],[x,1014,68],[x,1015,38]],6.127,8,4,'hanger');
    disc(M.iron,x,1022,66,20,5,null,16);
    nut(x,1022,70,12);
  }
  panel(M.slate,0,926,48,1227,261,24,29,4);
  rim(M.zinc,0,926,57,1231,265,31,11,17,3);
  panel(M.yellow,0,926,61,1196,232,9,19,2.81,null,{art:105,grid:74,seg:5});
  return k.finish('선착장 폐쇄 · 안전 사슬');
}
