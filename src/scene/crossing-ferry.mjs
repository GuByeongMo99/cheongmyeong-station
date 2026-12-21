// Solseom No. 3. The hull is lofted from the keel up through the chine and
// rubbing strip. Bow, pilot house, deck machinery and fenders heel together.
import {stock} from './stock.mjs';
import {seeded} from './kit.mjs';
import {PI,TAU,sin,cos,plus,lerp,body,K,color,tone,age,steel,ivory,slate,amber,char,
  tire,dark,lamp,red,glass,label} from './crossing-kit.mjs';
const hulled=color(K.PAINT,[.186,.067,.038]);
const stack=color(K.PAINT,[.526,.143,.036]);
const rim=color(K.PAINT,[.031,.129,.132]);
const rail=color(K.IRON,[.535,.498,.404]);
const faded=color(K.PAINT,[.561,.518,.413]);
const band=color(K.PAINT,[.056,.264,.232]);
const trim=color(K.RUBBER,[.052,.053,.044]);
const stencil=color(K.SIGN,[.048,.159,.144]);
const marking=color(K.INSTRUMENT,[.627,.59,.495]);
const painted=color(K.PAINT,[.732,.233,.033]);
const board=color(K.SLATTED,[.231,.164,.094]);
const dacron=color(K.CLOTH,[.152,.23,.221]),footing=color(K.DECKING,[.137,.172,.176]);
export const HULL=[112,1.638,53];
export const HULL_YAW=1.649;
export const ferryTransform=body(HULL,HULL_YAW,-.102,.122);
const T=ferryTransform;
const lines=[
  [-12.04,.084,.543],[-11.543,.83,.422],[-10.79,1.607,.287],[-9.671,2.362,.193],
  [-8.21,2.936,.101],[-6.66,3.227,.012],[-4.1,3.318,0],[.01,3.339,0],
  [5.32,3.318,0],[8.32,3.199,.052],[10.104,2.796,.168],[10.784,2.034,.308]
];
const deckAt=(row,sg,y=0,v=0)=>T(row[0],1.387+row[2]+y,sg*(row[1]+v));

function lifeRing(k,q,r,side){
  const point=i=>T(q[0]+r*cos(TAU*i/20),q[1]+r*sin(TAU*i/20),q[2]);
  for(let i=0;i<20;i++)k.tube(i%5===0?ivory:painted,point(i),point(i+1),r*.205,r*.205,6);
  k.box(tone(steel,.627),T,q[0],q[1]-r*.726,q[2]-side*.094,r*1.8,.094,.238);
}
function tireFender(k,x,y,w,r){
  const q=i=>{
    const a=TAU*i/18;
    return T(x+r*cos(a),y+r*sin(a),w+.041*sin(a*2));
  };
  for(let i=0;i<18;i++)k.tube(tire,q(i),q(i+1),r*.323,r*.323,7);
  const side=Math.sign(w);
  const anchors=[x+.274,x-.356].map(X=>{
    let j=0;
    while(lines[j+1][0]<X)j++;
    const row=lerp(lines[j],lines[j+1],(X-lines[j][0])/(lines[j+1][0]-lines[j][0]));
    const z=(row[1]-.067)*side,Y=1.387+row[2];
    k.tube(age,T(X,Y-.053,z),T(X,Y+.156,z),.058,.061,6);
    k.tube(zinc,T(X,Y+.142,z),T(X,Y+.174,z),.101,.099,6,true);
    return T(X,Y+.112,z);
  });
  k.string(tone(char,1.89),[anchors[0],q(3),q(6),anchors[1]],.031,5);
}
function hull(k){
  const {box,tube,quad}=k;
  const section=(row,side)=>{
    const [x,w,h]=row,bow=Math.max(0,-x-7.672);
    return [T(x+bow*.379,-1.814,side*w*.238),T(x+bow*.216,-1.03,side*w*.768),
      T(x+bow*.099,.021,side*w*.918),T(x+bow*.032,.892+h,side*w*.986),
      T(x,1.287+h,side*w),T(x,1.387+h,side*w),T(x,1.387+h,0)];
  };
  for(const sg of [-1,1]){
    const surface=lines.map(row=>section(row,sg));
    for(let j=1;j<surface.length;j++){
      const a=surface[j-1],b=surface[j];
      for(let i=1;i<7;i++)quad([null,hulled,hulled,rim,faded,trim,footing][i],a[i-1],a[i],b[i],b[i-1]);
      tube(tire,a[4],b[4],.081,.081,6);
      tube(rail,a[3],b[3],.027,.027,5);
      if(j<6||j>8){
        const u=lines[j-1],v=lines[j];
        const count=Math.ceil((v[0]-u[0])/1.178);
        for(let t=j===1||j===9?0:1;t<=count;t++){
          const row=lerp(u,v,t/count);
          tube(zinc,deckAt(row,sg,-.051,-.102),deckAt(row,sg,.883,-.102),.027,.027,4);
        }
        for(const h of [.417,.876])tube(h>.5?rail:steel,deckAt(u,sg,h,-.102),deckAt(v,sg,h,-.102),.032,.032,5);
      }
    }
    const rear=surface.at(-1),front=surface[0];
    for(const edge of [rear,front])for(let i=1;i<6;i++){
      const mid=j=>{
        const p=edge[j],q=section(edge===rear?lines.at(-1):lines[0],-sg)[j];
        return lerp(p,q,.5);
      };
      quad(i<3?hulled:i===5?trim:rim,edge[i-1],edge[i],mid(i),mid(i-1));
    }
    for(const [d,s] of [[-9.631,2.489],[-6.031,3.421],[-3.292,3.58],[.823,3.592],[4.233,3.555],[8.319,3.461]]){
      const r=.293+Math.sin(8*d)*.047;
      tireFender(k,d,1.173+Math.sin(d)*.061,s*sg,r);
    }
    for(const d of [-7.791,6.902]){
      const y=1.455+(d<0?.099:0);
      box(steel,T,d,y,2.574*sg,.89,.124,.447);
      for(const x of [d-.251,d+.251]){
        tube(trim,T(x,y,2.574*sg),T(x,y+.288,2.574*sg),.091,.096,8);
        tube(age,T(x,y+.253,2.574*sg),T(x,y+.324,2.574*sg),.152,.153,8,true);
      }
    }
    tube(age,T(-10.046,.814,sg*2.091),T(-10.083,.814,sg*2.212),.192,.192,10,true);
    tube(dark,T(-10.069,.814,sg*2.177),T(-10.109,.814,sg*2.242),.143,.144,10,true);
  }
  box(trim,T,-8.854,1.667,0,1.012,.281,1.574);
  for(const s of [-.512,.512]){
    tube(steel,T(-8.854,1.691,s),T(-8.854,2.057,s),.182,.171,8,true);
    for(const h of [1.842,2.034])tube(age,T(-8.854,h,s),T(-8.854,h+.042,s),.246,.242,9,true);
  }
  k.string(char,[T(-8.843,1.881,.362),T(-9.433,1.83,.646),T(-11.943,1.96,.144),T(-12.163,1.27,.211),T(-12.681,-2.091,.358)],.044);
}
const zinc=color(K.IRON,[.394,.391,.33]);
function cabin(k,r){
  const {box,quad,tube,beam}=k;
  const {casing}=stock(k);
  box(tone(footing,.667),T,.461,1.416,0,14.231,.126,5.208);
  for(const sg of [-1,1]){
    box(faded,T,.461,1.864,2.547*sg,14.238,1.077,.117);
    box(rim,T,.461,1.743,2.53*sg,14.347,.21,.247);
    box(faded,T,.449+7.064*sg,1.871,0,.126,1.066,5.187);
    for(let j=0;j<10;j++){
      if(j===2||j===8)continue;
      const d=-5.891+j*1.362;
      casing(tone(board,.721),T,d,1.936,1.424*sg,.582,.118,1.672,.049,.017,1);
      casing(tone(board,.689),T,d+.242,2.189,1.424*sg,.119,.614,1.671,.048,.019,1);
      for(const z of [.821,2.119])tube(age,T(d,1.476,z*sg),T(d,1.932,z*sg),.047,.047,5);
      tube(steel,T(d+.249,2.331,.624*sg),T(d+.249,3.57,.624*sg),.029,.029,5);
    }
  }
  box(tone(slate,.423),T,.409,3.582,0,14.409,.261,5.341);
  box(faded,T,.554,3.846,0,14.881,.324,5.81);
  box(band,T,.568,3.931,0,15.036,.132,5.947);
  casing(footing,T,.643,4.036,0,14.586,.141,5.544,.068,.028,2);
  // Gaps in the side elevation are open, with through views into the
  // passenger cabin and across to the glass on the opposite side.
  for(const sg of [-1,1]){
    const z=2.581*sg;
    for(let j=0;j<11;j++){
      const x=-6.576+1.287*j,y=1.415;
      if(j!==2&&j!==9){
        const a=x+.106,b=x+1.184;
        box(tone(steel,.44),T,x+.646,2.406,z,1.162,.11,.143);
        if(j!==4&&j!==7&&!(j===3&&sg===1))quad(glass,T(a,2.454,z),T(b,2.454,z),T(b,3.468,z),T(a,3.468,z));
        else{
          const a0=T(a,2.454,z),b0=T(b,2.454,z),a1=T(a,3.468,z),b1=T(b,3.468,z);
          k.triangle(glass,a0,T(a+.367,2.454,z),T(a,2.926,z));
          k.triangle(glass,b1,T(b-.297,3.468,z),T(b,3.061,z));
        }
        tube(tire,T(a,3.301,z),T(b,3.301,z),.027,.027,4);
      }else{
        box(tone(rim,.764),T,x+.653,2.512,z,1.139,2.197,.171);
        box(tire,T,x+.653,2.92,z+.094*sg,.887,.926,.079);
        box(glass,T,x+.653,2.92,z+.141*sg,.782,.809,.031);
        box(steel,T,x+1.111,2.32,z+.122*sg,.071,.23,.091);
      }
      box(faded,T,x,2.902,z,.208,1.164,.151);
      if(j%2===0)box(tone(rim,.617),T,x,2.152,z-.92*sg,.142,.423,1.103);
    }
    box(faded,T,7.543,2.922,z,.192,1.147,.153);
    label(k,T,marking,sg===1?'R':'L',[-5.313,2.131,2.626*sg],2.336,.477,'ferry');
    lifeRing(k,[-2.109,2.137,2.756*sg],.321,sg);
    lifeRing(k,[4.096,2.051,2.743*sg],.315,sg);
    for(const x of [-6.586,7.487])tube(steel,T(x,1.372,3.127*sg),T(x,3.838,2.82*sg),.061,.061,6);
    // Upper promenade, vent stacks and weathered slatted seats.
    for(let j=0;j<13;j++){
      const x=-6.37+j*1.153;
      tube(rail,T(x,4.017,sg*2.695),T(x,4.934,sg*2.695),.024,.024,4);
    }
    for(const y of [4.513,4.925]){
      tube(rail,T(-6.371,y,sg*2.695),T(7.499,y,sg*2.695),.033,.033,5);
      tube(rail,T(-6.371,y,sg*2.695),T(-6.371,y,sg*2.01),.033,.033,5);
      tube(rail,T(7.499,y,sg*2.695),T(7.499,y,.927*sg),.033,.033,5);
    }
    for(let j=0;j<4;j++){
      const x=.571+j*1.46;
      for(let j=0;j<4;j++)box(tone(board,.598+.083*(j%2)),T,x-.149+j*.104,4.34,1.456*sg,.097,.061,1.349);
      for(let j=0;j<4;j++)box(tone(board,.738+.11*(j%2)),T,x+.184+j*.015,4.449+j*.106,1.456*sg,.054,.101,1.346);
      for(const s of [.972,1.946]){
        beam(age,T(x-.209,4.28,s*sg),T(x+.212,4.28,s*sg),.057);
        beam(steel,T(x+.19,4.281,s*sg),T(x+.291,4.793,s*sg),.056);
      }
      for(const z0 of [.973,1.946])tube(age,T(x,4.016,z0*sg),T(x,4.37,z0*sg),.063,.063,4);
    }
    tube(age,T(6.356,4.046,1.365*sg),T(6.356,5.99,1.365*sg),.289,.289,10);
    for(const [y,h,m,w] of [[4.18,1.226,stack,.336],[5.406,.216,ivory,.338],[5.622,.352,trim,.346]]){
      tube(m,T(6.356,y,1.365*sg),T(6.356,y+h,1.365*sg),w,w,10);
    }
    tube(tire,T(6.356,5.913,1.365*sg),T(6.356,5.989,1.365*sg),.284,.284,10,true);
  }
  for(const x of [-6.619,7.541]){
    box(tone(rim,.424),T,x,2.902,0,.073,1.166,5.046);
    for(let j=0;j<5;j++){
      const pane=(u,y,z)=>T(x+Math.sign(x)*u,y,Math.sign(x)*z);
      casing(tire,pane,.044,2.93,(j-2)*.994,.075,.973,.922,.091,.019,2,null,false);
      casing(glass,pane,.081,2.93,(j-2)*.994,.023,.879,.843,.069,.007,2,null,false);
    }
  }
  // Pilot house with raked front windows. Above it a damaged reflector,
  // antenna insulators, mast and sagging aerials break up the silhouette.
  casing(ivory,T,-4.571,4.573,0,4.221,.997,4.071,.218,.059,3);
  box(rim,T,-4.58,4.86,0,4.267,.174,4.123);
  box(steel,T,-4.693,6.47,0,4.933,.217,4.461);
  casing(tone(footing,1.98),T,-4.701,6.526,0,5.024,.131,4.546,.062,.023,2);
  box(amber,T,-4.701,6.393,0,5.029,.151,4.569);
  for(let j=0;j<5;j++){
    const z=-1.986+j*.796;
    quad(glass,T(-6.64,5.017,z),T(-6.64,5.017,z+.797),T(-7.012,6.396,z+.797),T(-7.012,6.396,z));
    beam(faded,T(-6.657,4.979,z),T(-7.031,6.423,z),.091,.101);
    if(j!==2)tube(trim,T(-7.089,6.347,z+.351),T(-6.894,5.602,z+.168),.025,.025,4);
  }
  beam(faded,T(-6.657,4.979,1.995),T(-7.031,6.423,1.995),.091,.101);
  box(tone(rim,.712),T,-2.482,5.719,0,.073,1.436,4.11);
  casing(band,T,-2.406,5.188,-1.281,.143,2.096,.973,.114,.023,2);
  casing(trim,T,-2.336,5.188,-1.281,.051,1.969,.846,.104,.019,2,null,false);
  casing(faded,T,-2.298,5.183,-1.281,.071,1.913,.796,.091,.014,2,null,false);
  casing(tire,T,-2.263,5.662,-1.281,.072,.691,.591,.113,.019,2,null,false);
  casing(glass,T,-2.221,5.662,-1.281,.037,.583,.491,.084,.012,2,null,false);
  label(k,T,stencil,'B',[-2.247,4.801,-1.281],.508,.193,'wheelhouse');
  casing(stack,T,-2.204,4.651,1.368,.667,1.146,1.249,.116,.037,2);
  casing(painted,T,-1.851,4.661,1.368,.056,.998,1.143,.056,.017,1,null,false);
  label(k,T,marking,'B',[-1.81,4.701,1.368],.867,.262,'locker');
  for(const sg of [-1,1]){
    quad(glass,T(-6.65,5.061,2.017*sg),T(-2.474,5.061,2.017*sg),T(-2.474,6.409,2.017*sg),T(-6.988,6.409,2.017*sg));
    for(let j=0;j<3;j++)box(ivory,T,-2.481-j*1.352,5.74,2.017*sg,.109,1.391,.137);
    label(k,T,stencil,sg>0?'R':'L',[-4.585,4.562,sg*2.086],3.249,.571,'ferry');
    tube(zinc,T(-6.109,6.59,1.669*sg),T(-6.109,6.921,1.669*sg),.124,.111,7);
    tube(sg>0?red:band,T(-6.109,6.938,1.669*sg),T(-6.109,7.076,1.669*sg),.118,.096,7,true);
    tube(age,T(-3.364,6.598,1.521*sg),T(-3.54,8.78,sg*1.978),.036,.017,5);
    const a=T(-4.517,9.658,.121),b=T(6.418,5.934,sg*1.435);
    const path=[];
    for(let i=0;i<=10;i++){
      const t=i/10,p=lerp(a,b,t);
      p[1]-=(sg===1?.611:1.113)*4*t*(1-t);
      path.push(p);
    }
    k.string(tire,path,.019,3);
  }
  for(const x of [-4.864,-4.193])tube(steel,T(x,6.487,0),T(-4.549,8.647,.239),.067,.057,5);
  tube(faded,T(-4.549,8.601,.239),T(-4.496,10.214,.093),.113,.069,7);
  tube(char,T(-4.496,10.177,.092),T(-4.477,11.53,.18),.034,.018,4);
  tube(steel,T(-4.549,8.598,-1.214),T(-4.549,8.598,1.537),.052,.052,5);
  tube(steel,T(-4.49,9.442,-.866),T(-4.49,9.442,1.038),.038,.038,5);
  box(faded,T,-4.728,8.19,.22,.281,.176,1.648);
  tube(ivory,T(-5.869,6.494,.391),T(-5.869,6.86,.391),.326,.319,12,true);
  tube(age,T(-6.149,6.539,-.41),T(-6.149,6.961,-.41),.081,.081,6);
  tube(steel,T(-6.099,6.939,-.41),T(-6.49,6.978,-.41),.148,.191,9,true);
  tube(lamp,T(-6.476,6.985,-.41),T(-6.524,6.993,-.41),.177,.173,10,true);
  // Steel ladder to the roof and a torn starboard sun awning.
  for(const z of [-.283,.283])tube(rail,T(-2.321,4.11,z),T(-2.321,6.797,z),.041,.041,5);
  for(let i=0;i<9;i++)tube(steel,T(-2.321,4.28+i*.289,-.289),T(-2.321,4.28+i*.289,.289),.031,.031,4);
  for(const x of [-.836,4.756]){
    for(const z of [-2.313,2.313])tube(rail,T(x,4.1,z),T(x,6.379,z),.049,.049,5);
    tube(zinc,T(x,6.349,-2.313),T(x,6.349,2.313),.047,.047,5);
  }
  for(const z of [-2.314,0,2.315])tube(rail,T(-.836,6.35,z),T(4.756,6.35,z),.058,.058,5);
  awning(k,r);
}

// Two panels share the ridge rope. A surviving selvedge carries the load
// where the fabric has torn down to the bindings. Preserve a continuous
// shadow and a windblown hem when the small fittings are culled.
function awning(k,r){
  const x=t=>-.836+t*5.592;
  const count=36;
  const rows=Array.from({length:count+1},(_,i)=>{
    const t=i/count,w=sin(PI*t),u=.362+.287*cos(5.341*t)+.083*sin(t*19.48);
    const rip=(t<.21||t>.917?1:Math.max(.041,Math.min(.853,u+.083*r())));
    const f=(z,base)=>{
      const sag=sin(PI*Math.abs(z)),a=base*(.131+.077*w)+.032*cos(9*PI*t)+.025*sin(4.26*t+z*1.29);
      return T(x(t),6.421-sag*a-w*.034-.18*base*(1-rip)*Math.max(0,z),z*2.316);
    };
    const drop=t<.2||t>.918?.169:(.125+.728*sin(t*PI)**2)*(.67+.22*sin(t*15.4)+.173*r());
    return [[f(-1,1),f(-.729,.962),f(-.446,1),f(-.197,.812),f(0,0),f(rip*.434,1),f(rip*.793,1),f(rip,1)],
      [T(x(t),6.415,2.316),T(x(t)+.034*w,6.4-.25*drop,2.367+.071*w*sin(4.03*PI*t)),
       T(x(t)+.09*w,6.416-.639*drop,2.357+.111*w*sin(6*PI*t)),
       T(x(t)+.114*w,6.411-drop,2.329+.176*w*sin(6*PI*t+.21))]];
  });
  for(let i=1;i<=count;i++){
    for(let j=0;j<2;j++){
      const a=rows[i-1][j],b=rows[i][j];
      const m=tone(dacron,(j?.791:.891)+.063*sin(i*.746));
      for(let f=1;f<a.length;f++){
        k.triangle(m,a[f-1],a[f],b[f-1]);k.triangle(m,b[f-1],a[f],b[f]);
      }
      const A=a.at(-1),B=b.at(-1);
      if(i%9===0&&j===0)k.string(tone(dacron,.427),b,.011,4);
      if(j===1||i%4!==1)k.tube(tone(dacron,1.26),A,B,.012,.012,4);
      if(i>7&&i<34&&r()>.77)k.string(tone(dacron,.607),[A,plus(A,[.038,-.096,.018]),plus(A,[.078,-.16-r()*.21,-.022])],.009,3);
    }
  }
}
function gangway(k){
  const {box,tube,beam}=k;
  const n=12,dx=.22,rise=.204,z0=.927,X=7.873,Y=4.103;
  for(let j=0;j<14;j++){
    const x=2.609+j*.357;
    box(tone(board,.678),T,x,1.404,2.951,.11,.114,.627);
  }
  for(const s of [-1,1]){
    const z=s*z0;
    beam(age,T(X-.301,Y+.038,z),T(X+(n+.5)*dx,Y-(n+.5)*rise,z),.124,.179);
    const upper=T(X,Y+.84,z),lower=T(X+n*dx,Y+.84-n*rise,z);
    tube(rail,T(7.499,4.925,z),upper,.038,.038,6);
    tube(rail,upper,lower,.042,.042,6);
    for(const j of [0,4,8,n]){
      const x=X+j*dx,y=Y-j*rise;
      tube(steel,T(x,y-.04,z),T(x,y+.846,z),.036,.036,6);
    }
    tube(steel,T(7.499,4.055,z),T(7.499,4.934,z),.041,.041,6);
    tube(rail,T(7.499,4.513,z),T(X,Y+.41,z),.03,.03,6);
    tube(rail,T(X,Y+.41,z),T(X+n*dx,Y+.41-n*rise,z),.03,.03,6);
    tube(rail,T(10.789,2.571,1.936*s),T(10.789,2.571,0),.032,.032,6);
    tube(steel,T(10.789,2.103,1.936*s),T(10.789,2.103,0),.029,.029,6);
    tube(rail,T(10.789,1.676,z),T(10.789,2.571,z),.034,.034,6);
  }
  for(let j=1;j<n;j++){
    const x=X+j*dx,y=Y-j*rise;
    box(footing,T,x,y,0,.282,.089,1.789);
    box(tone(amber,.781),T,x+.112,y+.019,0,.063,.062,1.788);
    box(tone(steel,.504),T,x-.124,y-.038,0,.052,.158,1.779);
  }
}
export function crossingFerry(k){
  hull(k);cabin(k,seeded(461417));gangway(k);
  k.chunk('Solseom No. 3 • stranded ferry');
}
