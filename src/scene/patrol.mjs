// The harbour master's launch. All dimensions in metres in the same
// d/up/s frame as the bridge. The scantlings, gunwales and rubbing strip
// follow the same intersecting sections as the inside of the clinker hull.
import {seeded} from './kit.mjs';
import {builder,world,body,plus,lerp,mul,norm,minus,cross,PI,TAU,sin,cos,K,
  color,tone,char,tire,amber,ivory,steel,stone,age,dark,dry,slate} from './crossing-kit.mjs';
import {dock,PIER,trunks} from './pier-plan.mjs';
import {boardwalk} from './boardwalk.mjs';
import {terminal} from './terminal.mjs';
import {channel,mooring} from '../game/channel.mjs';

export const marine={...K,BRASS:18,ROPE:19,GRIP:20,DIAL:21,FIRE:22,SIDE:23,NONSLIP:24,
  OAK:25,VINYL:26,PORT:27,STARBOARD:28,WHITE:29,BEAM:30,BUOY:40,REDLAMP:32,SLAT:33,STAMP:34,MAIL:35,BULB:36,PLATE:37,BOARD:38};
import {stations,wheelAt,wheelSlope,gauges,lever,dialPivot,art} from './launch-plan.mjs';
export {art};
const russet=color(K.RUST,[.245,.079,.033]),navy=color(K.TIN,[.031,.111,.129]),
  hull=color(K.PAINT,[.164,.315,.33]),cream=color(K.PAINT,[.696,.629,.499]),
  copper=color(marine.BRASS,[.496,.273,.092]),hemp=color(marine.ROPE,[.452,.312,.151]),
  red=color(K.PAINT,[.623,.052,.017]),orange=color(K.PAINT,[.82,.177,.023]),
  grip=color(marine.GRIP,[.026,.023,.02]),rubber=color(marine.VINYL,[.025,.038,.035]),
  wood=color(marine.OAK,[.268,.12,.041]),steps=color(marine.NONSLIP,[.19,.198,.176]);
const gloss=color(marine.DIAL,[.77,.75,.644]),side=color(marine.SIDE,[.69,.672,.611]);
const paint=(k,T,m,x,y,s,w,h,label)=>{
  const uv=art[label].map((v,i)=>v/(i%2?1024:2048));
  k.quad(m,T(x,y+h/2,s-w/2),T(x,y+h/2,s+w/2),T(x,y-h/2,s+w/2),T(x,y-h/2,s-w/2),uv);
};
function elbow(k,m,o,a,b,r,l,from=0,to=TAU,count=16,n=6){
  const axis=norm(cross(a,b));
  k.sweep(m,count,n,(u,phi)=>{
    const t=from+(to-from)*u;
    const ray=plus(mul(a,cos(t)),mul(b,sin(t)));
    const normal=plus(mul(ray,cos(phi)),mul(axis,sin(phi)));
    return [plus(plus(o,mul(ray,r)),mul(normal,l)),normal];
  });
}
const D=[1,0,0],U=[0,1,0],S=[0,0,1];

const rail=(i,j,w=0,h=0)=>{
  const [d,b,y]=stations[i];return [d,y+h,(b+w)*j];
};
function topsides(k,small){
  const {quad,tube,beam,triangle}=k;
  const box=(m,...a)=>k.box(m,world,...a);
  function shell(i,sign,t,u){
    const [d,w,y,keel]=stations[i];
    return [d-.218*(1-t),keel+(y-keel)*t,w*u*sign];
  }
  // Shape-preserving cubic interpolation along each strake. The double
  // chine, sheer, rubbing strip and inner return share identical sections.
  const fractions=small?3:5;
  function at(i,j){
    const a=stations[i],b=stations[i+1],t=j/fractions;
    const slope=(p,q)=>p*q<=0?0:2*p*q/(p+q);
    return a.map((v,k)=>{
      const w=b[k],lo=i?stations[i-1][k]:2*v-w,hi=stations[i+2]?.[k]??2*w-v;
      const d=slope(v-lo,w-v),e=slope(w-v,hi-w);
      return v+(w-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*d-t*e);
    });
  }
  for(const dir of [-1,1]){
    const frames=[[.0,0,russet],[.312,.749,russet],[.359,.806,hull],[.689,.951,navy],
      [.727,.956,cream],[.858,.99,cream],[.962,1,tire],[1,1,cream],[1,.873,cream],
      [.84,.876,tone(cream,.717)],[.48,.769,tone(navy,1.31)],[.314,.644,tone(navy,.81)],[.307,0,navy]];
    for(let j=1;j<stations.length;j++){
      const a=j-1,b=j;
      for(let h=0;h<fractions;h++){
        const q=at(a,h),r=at(a,h+1);
        const end=([d,w,y,k],t,u)=>[d-.218*(1-t),k+(y-k)*t,w*u*dir];
        for(let i=1;i<frames.length;i++){
          const [t,u,m]=frames[i-1],[v,w]=frames[i];
          quad(m,end(q,t,u),end(r,t,u),end(r,v,w),end(q,v,w));
        }
        const edge=([d,b,y],x,z)=>[d,y+x,dir*(b+z)];
        const cap=(j===1&&!h)||(j===stations.length-1&&h===fractions-1);
        tube(steel,edge(q,-.023,.001),edge(r,-.023,.001),.015,.015,8,cap);
        tube(tire,edge(q,-.081,.009),edge(r,-.081,.009),.042,.042,10,cap);
        if(j>4){
          const hand=([d,b,y])=>[d,y+.216,dir*Math.max(.018,b-.056)];
          tube(steel,hand(q),hand(r),.017,.017,9);
        }
      }
      if(j>=4&&(j<=7||j>=9)){
        const p=rail(j,dir,-Math.min(stations[j][1]-.018,.056),0);
        tube(steel,p,plus(p,[0,.219,0]),.014,.014,10);
        tube(copper,p,plus(p,[0,.016,0]),.029,.029,12,true);
        tube(steel,plus(p,[0,.183,0]),plus(p,[0,.215,0]),.019,.021,10,true);
        tube(steel,plus(p,[0,.204,-.023]),plus(p,[0,.204,.023]),.012,.012,9,true);
      }
    }
    for(let j=0;j<5;j++){
      const p=rail(j,dir,-.149,-.021);
      beam(tone(cream,.7),plus(p,[-.039,-.414,.117*-dir]),p,.074,.037);
    }
    const tp=rail(4,dir,-.079,.018);
    const col=color(dir>0?marine.STARBOARD:marine.PORT,dir>0?[.019,.748,.361]:[.936,.038,.004]);
    tube(tire,tp,plus(tp,[0,.051,0]),.064,.063,10,true);
    tube(col,plus(tp,[0,.051,0]),plus(tp,[0,.101,0]),.058,.057,12,true);
    tube(steel,plus(tp,[0,.105,0]),plus(tp,[0,.119,0]),.06,.06,12,true);
    for(let n=0;n<4;n++){
      const i=n*PI/2;
      const a=plus(tp,[cos(i)*.058,.043,sin(i)*.058]);
      tube(char,a,plus(a,[0,.063,0]),.005,.005,4);
    }
    const logo=body([-1.604,.407,dir*.944],-dir*1.493,0,-dir*.026);
    k.box(navy,logo,0,0,0,.048,.178,.677);
    paint(k,logo,side,-.026,0,0,.618,.132,'number');
  }
  const last=stations.length-1;
  // Each chine ends on the very same polygon at the stem and transom.
  // A single flat closing quad exposed wedges along the rubbing strake.
  for(const j of [0,last]){
    const steps=[[.312,.749],[.359,.806],[.689,.951],[.727,.956],[.858,.99],[.962,1],[1,1]];
    const edge=(sign,i)=>shell(j,sign,...steps[i]);
    triangle(russet,edge(-1,0),edge(1,0),shell(j,1,0,0));
    for(let i=1;i<steps.length;i++)quad(j?cream:navy,edge(-1,i-1),edge(1,i-1),edge(1,i),edge(-1,i));
  }
  for(let j=4;j<last;j++){
    const top=(i,d)=>rail(i,d,-.063,-.027);
    quad(steps,top(j,-1),top(j,1),top(j+1,1),top(j+1,-1));
  }
  box(cream,.672,.387,0,.103,.452,1.681);
  box(steps,-.762,.183,0,3.117,.077,1.532);
  // Across the open transom, a reinforced mounting beam on the inside.
  box(navy,-2.301,.361,0,.194,.262,1.481);
  for(let j=0;j<10;j++){
    const s=(j-4.5)*.145;
    tube(steel,[-2.454,.39,s],[-2.422,.39,s],.018,.017,8,true);
  }
}
function wheel(k){
  const {tube,beam}=k;
  const origin=[0,0,0];
  // Moulded rim, 14 palm swells, inner nickel pinstripe, brass spinner.
  k.sweep(grip,84,14,(u,v)=>{
    const a=u*TAU,R=.191,t=.0177+.00171*Math.cos(14*a);
    const side=cos(v)*t,up=sin(a),right=cos(a);
    return [[-sin(v)*t,(R+side)*up,(R+side)*right],[-sin(v),cos(v)*up,cos(v)*right]];
  });
  elbow(k,steel,[-.006,0,0],S,U,.176,.0047,0,TAU,64,6);
  for(const [a,b,r,t,m]of [[.056,.019,.048,.059,copper],[.019,-.022,.059,.061,steel],
    [-.022,-.032,.062,.056,copper],[-.032,-.041,.056,.045,tire],[-.041,-.045,.036,.034,steel],
    [-.045,-.049,.031,.029,navy]])tube(m,[a,0,0],[b,0,0],r,t,28,true);
  for(let j=0;j<5;j++){
    const a=(j+.25)*TAU/5,y=sin(a),s=cos(a);
    const p=(x,r,q=0)=>[x,r*y+s*q,r*s-y*q];
    for(const d of [-1,1])tube(steel,p(.014,.043,.018*d),p(.003,.181,.006*d),.0081,.0061,8,true);
    tube(copper,p(0,.177,-.018),p(0,.177,.018),.012,.012,9,true);
    tube(tire,p(-.03,.046),p(.018,.046),.009,.009,8,true);
    tube(steel,p(-.037,.046),p(-.029,.046),.005,.005,6,true);
  }
  tube(steel,[-.079,.143,.123],[.014,.143,.123],.011,.011,12,true);
  for(const [a,b,x,y,m]of [[-.017,-.028,.024,.024,copper],[-.028,-.062,.022,.029,wood],[-.062,-.078,.029,.026,wood],
    [-.078,-.087,.026,.017,wood],[-.087,-.089,.017,.011,copper]])tube(m,[a,.143,.123],[b,.143,.123],x,y,18,true);
}
export function launchParts(small){
  const k=builder();
  topsides(k,small);k.chunk('해솔호');
  wheel(k);k.chunk('키');
  const off=lever;
  k.tube(steel,[0,-.008,0],[0,.204,0],.021,.014,12,true);
  for(const [s,t,r,r1,m]of [[-.052,-.037,.019,.031,steel],[-.037,.038,.031,.031,copper],[.038,.05,.034,.036,steel],
    [.05,.143,.036,.033,grip],[.143,.159,.033,.029,grip],[.159,.166,.028,.019,copper]]){
    k.tube(m,[0,.203,s],[0,.203,t],r,r1,16,true);
  }
  for(let i=0;i<7;i++)k.tube(grip,[0,.203,.056+i*.013],[0,.203,.061+i*.013],.037,.037,16,true);
  k.chunk('스로틀');
  for(const id of ['속력','회전수']){
    k.beam(orange,[0,-.023,0],[0,.071,0],.0047,.0041);
    k.tube(copper,[-.008,0,0],[.007,0,0],.0123,.0091,12,true);
    k.tube(cream,[0,0,0],[0,.013,0],.008,.007,9,true);k.chunk(id);
  }
  return k.regions.map((geometry,i)=>{
    const g=gauges[i-3];
    const pivot=i===1?wheelAt:i===2?off:g?dialPivot(g):[0,0,0];
    return {geometry,pivot:[-pivot[0],pivot[1],-pivot[2]],slope:i===1?wheelSlope:g?-.286:0};
  });
}

function guidePost(k,i,d,s,small){
  // Use the high side of the material byte for the anchor number. All
  // four markers and their lanterns stay in one indexed draw call.
  const tag=color(marine.BUOY+i,[.153,.71,.269]);
  const tube=([kind,r,g,b],...args)=>k.tube([48*(i+1)+kind,r,g,b],...args);
  const o=body([d,2,s],i*.437),n=small?10:16;
  const drum=(m,h,v,r,z=r,cap=false)=>tube(m,o(0,h,0),o(0,v,0),r,z,n,cap);
  const raw=([kind,r,g,b])=>[48*(i+1)+kind,r,g,b];
  // Each section shares its rim with the next. Rounded shoulders, bumper,
  // bolted upper ring and gasket seat under the translucent lantern.
  const rows=[[-.33,.462,tire],[.067,.595,navy],[.117,.621,navy],[.195,.623,tire],
    [.207,.652,tire],[.238,.668,tire],[.263,.659,tire],[.284,.623,amber],
    [.431,.529,amber],[.462,.486,amber],[.47,.449,steel],[.489,.421,steel],
    [.548,.354,steel],[.558,.312,navy],[.576,.304,hull],[.641,.262,hull],
    [.696,.24,steel],[.703,.179,tire],[.722,.142,cream],[1.028,.13,navy],
    [1.154,.125,cream],[1.302,.121,navy],[1.488,.114,copper],[1.514,.189,russet],
    [1.541,.25,steel],[1.589,.249,steel],[1.608,.167,tire],[1.62,.125,tag],
    [1.841,.125,steel],[1.855,.16,steel],[1.882,.179,steel],[1.914,.14,grip],
    [1.947,.114,grip],[1.97,.066,steel]];
  for(let j=1;j<rows.length;j++){
    const [a,r,m]=rows[j-1],[b,t]=rows[j];
    drum(m,a,b,r,t,j===rows.length-1);
  }
  const brace=tone(steel,.55);
  for(let j=0;j<4;j++){
    const angle=j*TAU/4,x=cos(angle),z=sin(angle);
    const p=(h,r)=>o(r*x,h,r*z);
    tube(brace,p(.482,.405),p(1.556,.187),.017,.017,small?5:7);
    tube(steel,p(1.57,.201),p(1.878,.149),.012,.011,5);
    tube(steel,p(.464,.41),p(.585,.381),.037,.026,7);
    if(!small){
      tube(copper,p(1.588,.207),p(1.625,.199),.023,.019,7);
      tube(brace,p(1.052,.285),p(1.052,.103),.016,.023,6);
      // Four eyes welded into the outside skirt, including their bore.
      elbow(k,raw(copper),p(.441,.518),[-z,0,x],U,.056,.017,-.39,PI+.39,8,5);
    }
  }
  if(!small){
    for(let j=0;j<10;j++){
      const p=o(.371*cos(j*TAU/10),.499,.371*sin(j*TAU/10));
      tube(copper,p,plus(p,[0,.093,0]),.023,.024,6,true);
    }
    for(let i=0;i<4;i++)drum(steel,1.65+i*.052,1.658+i*.052,.131,.131);
    elbow(k,raw(brace),o(0,1.049,0),D,S,.286,.014,0,TAU,20,5);
    for(let j=0;j<3;j++){
      const y=.705+j*.225,p=.405-(y-.482)*.202;
      tube(amber,o(p,y,0),o(0,y,p),.018,.018,6);
    }
  }
}
export const harbourLights=[];
for(let i=-3;i<=3;i++)harbourLights.push(dock(i*4.13,7.381,3.32));
harbourLights.push(dock(-5.112,10.112,6.984));

function quayLights(k,small,drawEquipment){
  const {beam,tube,quad}=k;
  const box=(m,...a)=>k.box(m,dock,...a);
  const r=seeded(7121015);
  const lamp=color(marine.BEAM,[.991,.69,.219]);
  for(const [i,p] of harbourLights.entries()){
    const roof=i===7;
    if(roof){
      // The searchlight hangs in front of the sign, clear of the letters.
      const mast=(y,z)=>dock(-5.112,y,z);
      tube(age,mast(8.912,5.478),mast(10.512,5.478),.066,.056,8);
      tube(steel,mast(10.51,5.478),mast(10.51,6.985),.057,.052,8);
      beam(steel,mast(9.647,5.478),mast(10.476,6.674),.067);
      tube(steel,mast(10.272,6.984),mast(10.54,6.984),.052,.053,8,true);
      tube(tone(cream,.63),mast(10.209,6.984),mast(10.365,6.984),.357,.141,20,true);
      for(const dir of [-1,1]){
        const x=-5.112+dir*.321;
        beam(age,dock(x,9.18,5.478),dock(x,9.18,5.66),.074);
        beam(steel,mast(9.694,5.478),dock(x,9.179,5.478),.037);
      }
    }
  }
  for(const z of [2.66,4.17]){
    for(let j=0;j<6;j++){
      const a=-12.393+j*4.13;
      let p=dock(a,7.73,z);
      for(let q=1;q<=7;q++){
        const t=q/7,v=dock(a+t*4.13,7.73-t*(1-t)*(.852+j*.064),z);
        tube(char,p,v,.013,.013,4);p=v;
      }
    }
  }
  // Luggage and relief supplies beneath the surviving awning.
  for(let j=0;j<trunks.length*2;j++){
    const [a,b]=trunks[Math.floor(j/2)];
    const x=a+.018*r(),z=b+.022*r();
    const y=4.287+.185+(j%2)*.376;
    const shade=j%2?wood:tone(wood,1.248);
    const p=dock(x,y,z);
    const T=body(p,PI*.54+(r()-.5)*.12);
    if(!drawEquipment)continue;
    k.box(shade,T,0,0,0,.714,.367,.412);
    for(const side of [-1,1])k.box(tire,T,.222*side,0,0,.034,.374,.428);
    k.box(cream,T,0,.184,0,.273,.011,.201);
  }
  boardwalk(k,marine,small);
  if(small)return;
  for(let i=0;i<38;i++){
    const x=-15.712+.761*i;
    box(tone(slate,.716+r()*.32),x,8.1,5.58,.023,.648,.083);
    tube(age,dock(x,8.144,5.588),dock(x,8.144,5.677),.029,.029,6,true);
  }
}
export function pierParts(small,drawEquipment=true){
  const k=builder();
  for(const [i,{marker}] of channel.entries()){
    if(i===channel.length-1)continue;
    guidePost(k,i,...marker,small);
  }
  k.chunk('등표');
  quayLights(k,small,drawEquipment);k.chunk('강나루 계류장');
  // At the station, the step irons follow the actual break in the balusters.
  for(const i of [-1,1]){
    const s=mooring[1]+.356*i;
    k.tube(age,[33.855,1.71,s],[33.855,9.777,s],.036,.035,10);
    elbow(k,steel,[33.686,9.777,s],D,U,.169,.035,0,PI,small?8:14,8);
    k.tube(steel,[33.517,9.778,s],[33.517,8.809,s],.035,.035,10);
    k.tube(steel,[33.517,8.807,s],[33.517,8.879,s],.076,.063,10,true);
    for(let j=0;j<5;j++){
      const y=2.462+j*1.509;
      k.beam(age,[33.561,y,s],[33.868,y,s],.068);
      k.beam(steel,[33.591,y-.192,s],[33.795,y,s],.038);
      k.box(age,world,33.597,y-.064,s,.055,.471,.163);
      k.tube(steel,[33.855,y-.075,s],[33.855,y+.076,s],.044,.044,8);
      if(!small)for(const z of [-.045,.045])for(const d of [-.181,.181])
        k.tube(steel,[33.622,y-.058+d,s+z],[33.648,y-.058+d,s+z],.021,.019,6,true);
    }
    for(const y of [8.73,9.51])k.tube(amber,[33.855,y,s],[33.855,y+.22,s],.038,.038,10);
  }
  for(let j=0;j<21;j++){
    const y=2.17+.329*j;
    k.tube(j%6===1?amber:steel,[33.855,y,mooring[1]-.35],[33.855,y,mooring[1]+.35],.028,.028,8);
    if(!small)for(const i of [-1,1]){
      const h=mooring[1]+.339*i;
      k.tube(age,[33.855,y,h],[33.855,y,h-.048*i],.034,.032,6);
    }
  }
  for(let j=0;j<3;j++){
    const s=mooring[1]+(j-1)*1.82;
    k.tube(age,[34.09,1.296,s],[34.09,3.04,s],.083,.092,12,true);
    k.tube(cream,[34.09,2.813,s],[34.09,2.912,s],.097,.097,12);
    k.tube(steel,[34.09,3.014,s],[34.09,3.058,s],.106,.102,12,true);
    k.beam(steel,[33.551,2.651,s],[34.09,2.651,s],.127);
    k.beam(age,[33.593,2.04,s],[34.09,2.57,s],.081);
    if(j!==1){
      elbow(k,tire,[34.186,2.393,s],S,U,.35,.111,0,TAU,24,10);
      for(const side of [-1,1]){
        k.tube(hemp,[34.024,2.872,s],[34.265,2.691,s+side*.149],.021,.023,6);
        k.tube(hemp,[34.265,2.691,s+side*.149],[34.183,2.58,s+side*.112],.022,.021,6);
        elbow(k,grip,[34.186+.05*side,2.393,s],S,U,.442,.014,0,TAU,16,4);
      }
    }
  }
  k.chunk('청명역 사다리');
  terminal(k,marine,small,drawEquipment);k.chunk('첫 배');
  return k.regions;
}
