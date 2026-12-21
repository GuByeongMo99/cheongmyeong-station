import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {curtain} from './exit.mjs';
import {white,gold,green} from './wayfinding.mjs';

const nickel=[.32,.335,.309,21],metal=[.14,.183,.174,37],
  teal=[.057,.226,.174,37],leaf=[.083,.249,.191,12],stripe=[.563,.497,.369,12],
  dirty=[.497,.456,.383,37];
function casing(k){
  const {panel,disc,nut,pipe,rim}=k;
  panel('rubber',0,1210,43,2776,2414,94,11,3.74);
  for(const q of [-1,1]){
    const x=q*1319;
    panel(nickel,x,1148,149,83,2289,172,9,2.6,null,{grid:111});
    panel(M.iron,x,1156,224,98,2300,54,8,2.69);
    panel(M.scale,x,184,252,117,368,28,11,2.7,null,{grid:54});
    for(let i=0;i<5;i++)nut(x,145+480*i,i?251:266,12);
    panel(metal,x,2342,153,141,401,298,22,5.84);
  }
  panel(teal,0,2386,163,2896,293,340,26,5.47,null,{grid:92});
  panel(M.zinc,0,2546,183,2927,426,38,12,3.8,[-half+.036,0,0]);
  panel(M.iron,0,2528,387,2943,54,19,7,2.6);
  for(let i=-3;i<=3;i++)nut(i*431,2384,334,11);
}

export function storefront(reduced=false){
  const k=ironwork(reduced),{panel,disc,ring,nut,screw,group,turn,rim,sweep,pipe}=k;
  casing(k);
  for(let i=0;i<27;i++){
    // The bottom four slats have begun to come away from the race.
    const h=77+i*83;
    const m=i%7===0?teal:shade(dirty,.769+.163*cos(i*7.86));
    curtain(k,h,m,2587,151+(i<4?4.2*(4-i):0));
    if(i%4===0)for(const j of [-1,1])nut(1221*j,h,187,8);
  }
  panel('rubber',0,18,169,2584,36,107,11,2.5);
  panel(gold,0,62,178,2584,73,119,11,3.81,null,{grid:73});
  panel(M.iron,-80,182,216,216,212,119,16,5.21);
  panel(nickel,-80,172,282,196,179,41,13,2.67,null,{grid:28});
  for(const j of [-1,1])for(const t of [-1,1])nut(-80+68*j,172+64*t,302,10);
  disc('rubber',-80,172,301,47,9,null,22);
  turn('brass',-80,172,309,[[0,43],[6,43],[14,38],[17,31]],24);
  panel('ebony',-80,172,326,12,42,3,4,.52,[0,0,-.073]);
  for(const q of [-1,1]){
    const x=854*q;
    panel(M.iron,x,299,188,257,74,38,9,2.94);
    sweep('steel',[[x-99,289,198],[x-99,251,239],[x-91,249,258],[x-76,249,262],
      [x+73,249,262],[x+93,249,254],[x+98,249,231],[x+98,287,201]],11,12);
    for(const v of [-1,1])nut(x+77*v,307,206,9);
  }
  panel(dirty,0,2396,343,2560,232,23,19,3.48,null,{grid:77});
  panel(green,0,2427,378,1245,683,59,17,4.93,null,{grid:58});
  rim(nickel,0,2427,379,1259,698,23,42,18,3.8);
  panel(green,0,2427,408,1149,617,22,19,3.6,null,{art:quayInk('station',true),grid:43});
  for(const q of [-1,1]){
    for(const i of [-1,1])nut(q*581,2427+i*306,411,11);
    panel(metal,q*414,2574,191,72,381,359,12,3.1);
  }
  return mountPrint(k.finish('한들전파사  /  수동 셔터와 열쇠통'));
}

// Torn awning in continuous strips. Panels share their selvage, but
// sag and flutter marks vary across the spans. Empty gaps remain open.
export function shopCanopy(reduced=false){
  const k=ironwork(reduced),{panel,pipe,disc,nut,sweep,bar,cord,turn}=k;
  const end=x=>[x,2188+.067*x-47*(1-(x/1450)**2),1290+64*(1-(x/1450)**2)];
  for(const q of [-1,1]){
    const x=q*1450,pt=end(x);
    panel(metal,x,2371,59,114,1287,126,16,3.87,null,{grid:68});
    for(const y of [1811,2077,2399,2920])nut(x,y,123,15);
    bar(M.iron,[x,1883,114],pt,43,53,12,2.89);
    bar(teal,[x,3022,88],pt,56,61,16,3.54);
    for(const c of [[x,1883,114],[x,3022,88],pt]){
      disc(M.scale,c[0]-38,c[1],c[2],46,76,RIGHT,14);
      nut(c[0]+41*q,c[1],c[2],17,q<0?LEFT:RIGHT);
    }
  }
  const selvedge=Array.from({length:21},(_,i)=>end(-1450+145*i));
  sweep(teal,selvedge,23,12);
  pipe(metal,[-1450,3033,115],[1450,3033,115],48,17);
  for(const i of [0,1,2,3,6,7,9]){
    const torn=i===3||i===7,cols=12,rows=20;
    const edge=(u,v)=>{
      const x=1450-290*(i+u),[_,h,z]=end(x);
      const top=torn?.17+.156*sin(5*u+i)**2+.07*sin(16*u+i)**2:1;
      const t=v*top,r=Math.min(1,t);
      const freeEdge=Math.max(v-1,0);
      const slack=sin(PI*r);
      const y=(1-r)*3076+(h+26)*r-slack*(63+21*cos(6*u))+
        slack*(9*sin(24*u+3*r)+21*cos(x*.021))+torn*r*34*cos(16*u);
      return [x-34*freeEdge*sin(i+u),y-freeEdge*(112+54*sin(u*PI)+16*sin(17*u)),
        (1-r)*91+r*z+freeEdge*(43+21*cos(u*16))];
    };
    const m=i%2?shade(leaf,.71):shade(stripe,.741);
    for(let a=0;a<=rows;a++)for(let b=0;b<=cols;b++){
      const u=b/cols,v=a<=16||torn?a/(torn?rows:16):1+(a-16)*.25;
      const p=edge(u,v),x=edge(u+.001,v),y=edge(u,v+.001);
      const dx=x[0]-p[0],dy=x[1]-p[1],dz=x[2]-p[2],ex=y[0]-p[0],ey=y[1]-p[1],ez=y[2]-p[2];
      const t=k.vertex(m,...p,dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex,.15,u,v);
      if(a*b)k.quad(t-cols-2,t-cols-1,t,t-1);
    }
    if(!torn){
      const hem=Array.from({length:14},(_,j)=>edge(j/13,2));
      cord(m,hem,4.9,5,1);
      cord(m,Array.from({length:12},(_,j)=>edge(.004,j/11)),4.8,5,1);
    }else for(const s of [.17,.64,.74]){
      const [x,y,z]=edge(s,1);
      cord(i===7?leaf:stripe,[[x,y,z],[x-6,y-32,z+1],[x-12,y-91*s-39,z-14]],2.3,5,2);
    }
  }
  return k.finish('전파사  /  접이식 차양과 해진 끝단');
}

export function boarded(reduced=false){
  const k=ironwork(reduced),{panel,disc,pipe,screw,turn,sweep,nut,cord,group,rim}=k;
  casing(k);
  for(const q of [-1,1]){
    const p=646*q;
    panel(shade(teal,.784+.166*q),p,1107,138,1281,2195,79,17,4.48,null,{grid:72});
    panel(M.iron,p,1614,188,843,747,36,25,3.26);
    rim(nickel,p,1614,201,841,745,29,29,31,4.31);
    panel('rubber',p,1614,212,787,680,19,15,2.91);
    panel(M.glazed,p,1614,224,737,634,16,13,2.7,null,{grid:52});
    for(let j=0;j<6;j++)pipe(M.scale,[p+(j-2.5)*132,1255,248],[p+(j-2.5)*132,1977,248],12,9);
    for(const y of [1364,1844]){
      panel(M.zinc,p,y,261,819,28,26,7,1.82);
      for(const z of [-1,1])nut(p+381*z,y,274,8);
    }
    const x=p*.154;
    panel(dirty,x,1116,193,81,273,49,14,3.81);
    for(const y of [1014,1212])screw(x,y,217,9);
    sweep('steel',[[x,1155,214],[x,1155,261],[x,1146,281],[x,1128,287],[x,1034,287],
      [x,1018,274],[x,1017,216]],14,13);
    panel('rubber',p,438,178,736,441,21,12,2.81);
    for(let j=0;j<7;j++)panel(metal,p,262+j*61,203,715,33,61,8,2.73,[.43,0,0],{seg:2});
    for(const y of [279,925,1973]){
      panel(nickel,q*1227,y,192,163,134,29,7,2.29);
      disc(M.scale,q*1271,y-73,211,22,146,UP,12);
    }
  }
  for(let j=0;j<4;j++){
    const a=j%2?.212:-.193;
    // The pairs cross in two different planes. Distinct wood grain
    // and dark cut ends remain visible through each unplugged screw.
    group([0,480+318*j,304+74*(j%2)],[0,0,a],()=>{
      panel(shade(M.cedar,1+.211*cos(13*j)),0,0,0,2740,140,59,7,3.1,null,{grid:80,seg:3});
      for(const u of [-1,1]){
        const x=u*1277;
        for(const v of [-1,1])nut(x+21*v,33*v,29,10,null,M.scale);
        const length=48+74*(j%2);
        panel(foot,x,0,-29-length*.5,129,118,length,11,2.9);
      }
    });
  }
  group([0,1165,444],[0,0,-.037],()=>{
    panel(M.iron,0,0,-32,1157,332,78,12,3.74);
    panel(gold,0,0,12,1117,290,26,19,2.32,null,{art:quayInk('rail'),grid:44});
    for(const i of [-1,1])for(const j of [-1,1])nut(i*521,114*j,26,12);
  });
  return mountPrint(k.finish('봉쇄된 출입구  /  유리와 방호창·판재'));
}
const foot=[.092,.081,.06,21];
