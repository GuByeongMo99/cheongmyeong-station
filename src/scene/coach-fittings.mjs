import {K,color,plus,minus,norm,tone,steel,age,amber,tire,char,glass,red,TAU,sin,cos} from './crossing-kit.mjs';
import {stock} from './stock.mjs';
const vinyl=color(K.SEAT,[.047,.123,.148]),rubber=color(K.COMPOSITE,[.043,.054,.054]);
const slate=color(K.BODYWORK,[.052,.168,.208]),porcelain=color(K.COMPOSITE,[.531,.527,.448]);
const pale=tone(steel,1.026),vent=tone(steel,.437),brass=color(K.IRON,[.451,.235,.091]);
// The location and attitude of these small fittings inherit the actual
// broken-span bus transform, including the 4.2 percent cross slope.
export function coachFittings(k,T,small){
  const {box,tube,quad}=k,{pipe,casing,lathe}=stock(k,small);
  const F=(x,y,z)=>T(-x,y,-z),normal=(x,y,z)=>norm(minus(T(x,y,z),T(0,0,0)));
  const up=normal(0,1,0);
  // Fan vents. The surviving grilles sit proud of the rubber strip. At the
  // missing guard, angled aluminium blades are visible inside the well.
  for(const x of [-.725,.259,1.248])for(const s of [-1,1]){
    const at=(u,y,z)=>T(x+u,y,.401*s+z),O=at(0,3.446,0);
    lathe(vent,O,up,[[-.014,.349],[.013,.366],[.039,.361],[.044,.317],[.017,.306],[-.013,.306]],16,false);
    lathe(steel,O,up,[[0,.053],[.031,.063],[.047,.044]],9);
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const p=(t,r,h)=>at(r*cos(t),3.451+h,r*sin(t));
      quad(i===3?vent:steel,p(a,.044,.0),p(a+.359,.284,.005),p(a+.841,.273,.026),p(a+.513,.054,.019));
    }
    if(s<0||x>0){
      const step=small?2:1;
      for(let i=-5;i<=5;i+=step){
        const z=i*.056,d=Math.sqrt(.325*.325-z*z);
        tube(vent,at(-d,3.493,z),at(d,3.493,z),.012,.012,4);
      }
      tube(steel,at(0,3.499,-.352),at(0,3.499,.352),.016,.016,5);
    }
  }
  for(const x of [-3.194,3.83]){
    for(const z of [-.323,.323])tube(age,T(x-.386,3.267,z),T(x+.386,3.267,z),.021,.021,6);
    for(let i=-3;i<=3;i++)box(pale,T,x+i*.095,3.264,0,.053,.061,.558);
  }
  // Door handrails, transverse guards and a dark ribbed aisle.
  box(rubber,T,.167,.909,0,9.591,.024,.922);
  for(const s of [-1,1]){
    const surround=(x,y,z)=>T(-s*z,y,x*s);
    for(let i=0;i<8;i++){
      const x=-3.797+i*1.092;
      const y=2.962;
      casing(vent,T,x,y,.684*s,.956,.074,.237,.03,.009,1);
      casing(porcelain,T,x,2.911,.684*s,.876,.048,.177,.022,.007,1);
    }
    box(vent,T,.0,2.978,1.129*s,10.23,.052,.168);
    box(tone(steel,.651),T,.17,.933,.441*s,9.544,.021,.037);
    for(let i=0;i<7;i++){
      const x=-3.873+i*1.273;
      tube(steel,T(x,2.611,.591*s),T(x,3.022,.591*s),.026,.026,6);
      tube(s<0?vent:steel,T(x,2.931,.591*s),T(x,3.01,.591*s),.058,.058,6);
    }
    for(let j=0;j<9;j++){
      const x=-3.587+j*.946,z=.797*s;
      if(s<0&&(j===4||j===5))continue;
      casing(tone(vinyl,.836),T,x+.147,1.431,z,.045,.508,.436,.074,.017,1);
      pipe(vent,[T(x+.193,1.735,z-.194),T(x+.205,1.819,z-.173),T(x+.205,1.819,z+.173),T(x+.193,1.735,z+.194)],.016,.048,5);
      tube(vent,T(x+.304,1.624,.519*s),T(x+.304,1.798,.519*s),.037,.037,6);
      if(j%3===0){
        casing(rubber,T,x+.299,1.842,.518*s,.079,.183,.096,.027,.012,1);
        tube(red,T(x+.337,1.87,.518*s),T(x+.35,1.87,.518*s),.026,.026,8,true);
      }
      // Flexible passenger loops, hanging in gravity rather than rigidly
      // matching the angle of the vehicle.
      if(j%3!==1){
        const a=T(x+.046,2.637,.589*s);
        const lean=.012*sin(2.9*j+s);
        const b=plus(a,[lean,-.19,.033*s]);
        tube(char,a,b,.021,.018,5);
        pipe(j%4===0?amber:porcelain,[b,plus(b,[-.087,-.147,.007]),plus(b,[.087,-.147,.007]),b],.015,.033,5);
      }
    }
    for(const x of [-3.64,-1.371,1.646,3.121,4.883]){
      casing(vent,surround,1.269,.92,-x*s,.031,.095,.233,.024,.007,1);
      tube(steel,T(x-.087,.913,1.295*s),T(x+.087,.913,1.295*s),.016,.016,5);
    }
    for(const v of [.358,.794]){
      tube(tire,T(5.449,v,s*.984),T(5.47,v,.984*s),.087,.082,8);
      tube(v<.7?red:amber,T(5.464,v,s*.984),T(5.48,v,.984*s),.063,.061,10,true);
    }
  }
  // Ticket reader, hinged card flap and partition behind the driver's seat.
  casing(slate,T,-4.081,1.347,-.365,.221,.331,.303,.051,.016,2);
  casing(rubber,T,-3.967,1.397,-.364,.024,.167,.252,.031,.008,2);
  box(glass,T,-3.953,1.426,-.364,.013,.092,.191);
  box(steel,T,-3.945,1.334,-.364,.046,.019,.159);
  for(const z of [.268,1.149])tube(steel,T(-3.981,.89,z),T(-3.981,3.057,z),.022,.021,5);
  box(rubber,T,-3.964,1.258,.697,.043,.727,.901);
  for(const x of [-3.697,-.038]){
    tube(amber,T(x,.876,-.401),T(x,2.912,-.401),.026,.026,6);
    tube(vent,T(x,.866,-.401),T(x,1.031,-.401),.056,.053,6);
  }
  for(const z of [.419,.637,.812,.991])lathe(steel,T(-4.666,1.336,z),normal(1,.61,0),[[0,.077],[.033,.083],[.055,.076]],11);
  casing(tone(vinyl,.741),T,-4.347,1.034,.739,.648,.181,.571,.052,.029,2);
  // Wiper motor, riveted grille and resilient front bumper corners.
  for(const s of [-1,1]){
    pipe(rubber,[T(-5.473,.474,s*.882),T(-5.473,.474,s*1.13),T(-5.272,.474,s*1.226)],.039,.107,7);
    for(let i=0;i<4;i++)tube(brass,F(5.478,.647+.048*i,s*.513),F(5.506,.647+.048*i,s*.513),.011,.012,6,true);
  }
}
