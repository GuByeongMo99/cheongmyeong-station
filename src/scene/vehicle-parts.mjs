import {K,plus,minus,lerp,norm,color,steel,tone,age,tire,dark,amber,red,lamp,glass,PI,TAU,sin,cos} from './crossing-kit.mjs';
import {cargoCab,optic} from './cargo-cab.mjs';
import {sedanTrim} from './sedan-trim.mjs';
import {cargoHardware} from './cargo-doors.mjs';
import {stock} from './stock.mjs';

const zinc=tone(steel,1.184),dull=tone(steel,.471),old=tone(age,.692);
const lead=color(K.COMPOSITE,[.036,.046,.048]),rubber=tone(tire,1.14),leather=color(K.SEAT,[.128,.078,.062]);
const foil=color(K.TIN,[.161,.17,.147]);
const from=(T,a,b,c)=>norm(minus(T(a,b,c),T(0,0,0)));

// Secondary parts are drawn for close views or through a scope. Do not
// include body panels or lights required to read a car against the sky.
function rolling(k,T,van,detailed,eco){
  const {lathe}=stock(k,eco);
  const w=van?1.004:.893,h=van?.352:.314;
  const xs=van?[-1.751,1.55]:[-1.329,1.337];
  for(const x of xs)for(const s of [-1,1]){
    const o=T(x,h,w*s),d=from(T,0,0,s);
    // One continuous shoulder, sidewall and inner bead, on the same hub
    // as the distant wheel. No two discs share a plane under the spokes.
    const rings=eco?12:detailed?23:18;
    lathe(tire,o,d,[[-.126,h],[-.047,h*1.005],[-.024,h*.94],[-.017,h*.773],[-.024,h*.603]],rings,false);
    lathe(dull,o,d,[[-.046,h*.647],[-.012,h*.63],[-.006,h*.564],[-.036,h*.506]],rings,false);
    const at=z=>T(x,h,(w+z)*s);
    k.tube(dark,at(-.041),at(-.032),h*.509,h*.516,12,'front');
    k.tube(old,at(-.032),at(-.021),h*.389,h*.384,13,'front');
    for(let i=0;i<5;i++){
      const a=TAU*i/5+x,y=h*.561;
      const p=(r,depth,angle)=>T(x+r*cos(angle),h+r*sin(angle),s*(w+depth));
      k.beam(dull,p(.047,.011,a),p(y,-.014,a+.126),.043,.028);
      if(detailed)k.beam(foil,p(.056,.017,a),p(.974*y,-.003,a+.095),.019,.014);
      if(!eco)k.tube(old,p(.054,.016,a),p(.054,.029,a),.011,.01,6,'front');
    }
    lathe(zinc,o,d,[[-.029,.069],[.012,.074],[.022,.062],[.025,.039]],9,'front');
    if(!eco)lathe(lead,o,d,[[.024,.034],[.029,.028]],9,'front');
  }
}
function cabDetails(k,T,van,hurt,mode,small,id){
  const {casing,pipe,lathe}=stock(k,small),{tube,beam,box,quad}=k;
  const F=(x,y,z)=>T(-x,y,-z),axis=from(F,1,0,0);
  if(van){
    cargoHardware(k,T,small);
    cargoCab(k,T,id,small);
    for(const s of [-1,1]){
      casing(lead,T,-2.219,1.311,1.047*s,.127,.304,.213,.054,.037,2);
      casing(glass,T,-2.149,1.31,1.046*s,.026,.263,.174,.039,.007,2,null,false);
    }
    if(mode){
      for(const x of [-1.136,2.168])for(const s of [-1,1]){
        box(tire,T,x,.386,s*.89,.056,.538,.213);
      }
      for(let i=0;i<6;i++)box(tone(steel,.72),T,.827,2.399,-.821+i*.33,3.265,.037,.031);
    }
    return;
  }
  sedanTrim(k,T,hurt,mode,small);
  // Door mirrors, belt mouldings, door seals and the lamp trays on the
  // uncrushed side. Pressure moulding follows the taper of each panel.
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const h=d<0?.564:.652,x=d<0?-2.14:2.193;
      const m=d<0?lamp:red;
      if(d<0&&s<0&&hurt)continue;
      const A=d<0?F:T;
      // A pressed bezel is proud of the old low-poly marker. Two sealed
      // beams share a gasket; the damaged corner has no replacement lens.
      const e=Math.abs(x)+(d<0?.045:.028),w=.531;
      casing(tire,A,e-.034,h,s*w,.091,.195,.49,.041,.014,2,null,false);
      casing(dull,A,e+.012,h,s*w,.023,.162,.461,.041,.009,2,null,false);
      for(const a of [.431,.633]){
        const c=a>.6&&d>0?amber:m;
        casing(lead,A,e+.024,h,s*a,.024,.144,.198,.036,.007,2,null,false);
        casing(c,A,e+.041,h,s*a,.026,.127,.174,.032,.008,2,optic(c),false);
      }
    }
    const at=(x,y)=>T(x,y,s*.895);
    for(const [x,y]of [[-.298,.718],[.687,.742]]){
      casing(lead,(x,y,z)=>T(-s*z,y,x*s),.899,y,-s*x,.031,.059,.206,.023,.006,1);
      pipe(dull,[at(x-.068,y),T(x-.068,y,.941*s),T(x+.071,y,.941*s),at(x+.071,y)],.011,.041,6);
    }
    pipe(dull,[T(-1.251,.833,.854*s),T(-.13,.871,.854*s),T(1.219,.902,.854*s)],.015,.119,5);
    pipe(tire,[T(-1.249,.837,.859*s),T(-.113,.879,.859*s),T(1.22,.903,.861*s)],.012,.117,5);
    if(!mode)for(const a of [-.981,-.106,.824])beam(tire,T(a,.284,.864*s),at(a,.748),.011);
    const z=.974*s;
    casing(glass,T,-.871,.957,z,.024,.091,.178,.036,.006,2,null,false);
    const x=-1.329;
    if(hurt||mode)for(let i=0;i<9;i++){
      const p=a=>T(x-.37*cos(a),.322+.368*sin(a),s*.882);
      tube(dull,p(i*PI/9),p((i+1)*PI/9),.017,.017,6);
    }
  }
  lathe(old,T(2.025,.249,-.51),from(T,1,0,0),[[0,.038],[.222,.043],[.261,.038],[.261,.028],[.158,.029]],9,false);
  if(!hurt)return;
  for(const i of [-1,1]){
    const s=.748*i;
    const p=(x,y,z)=>T(x,y,i*z);
    // Fold a real return over the A-pillar, retaining the bottom lip of
    // the broken windscreen and the channel for rain above the rear door.
    pipe(lead,[p(-1.301,.836,.861),p(-.608,1.387,.694),p(-.031,1.46,.678),p(.879,1.428,.681),p(1.146,1.304,.695)],.016,.078,6);
    tube(lead,T(-1.309,.832,0),T(-1.297,.832,s),.023,.023,6);
    tube(dull,T(-.585,1.364,0),T(-.601,1.337,.678*i),.018,.018,6);
    pipe(tire,[p(-2.083,.376,.84),p(-2.205,.36,.823),p(-2.219,.342,.723),p(-2.221,.341,.087)],.026,.065,5);
    pipe(tire,[p(1.991,.363,.822),p(2.228,.353,.823),p(2.232,.352,.671),p(2.233,.352,0)],.022,.117,6);
  }
  // A torn hood skin, cooler and crash bar. Do not cover the cavity with
  // an intact bumper or a plane of simulated glass.
  casing(dark,F,2.087,.706,-.329,.075,.217,.562,.039,.011,2);
  for(let i=0;i<11;i++)box(old,T,-2.13,.703,.074+i*.046,.019,.151,.012);
  for(let i=0;i<5;i++)tube(dull,T(-2.146,.662+i*.031,.032),T(-2.123,.67+i*.028,.564),.008,.007,6);
  for(const z of [.103,.468]){
    pipe(old,[T(-1.691,.744,z),T(-1.854,.826,z+.118),T(-2.102,.756,z),T(-2.107,.637,z-.083)],.024,.119,6);
  }
  pipe(tire,[T(-2.117,.594,.56),T(-2.194,.556,.669),T(-2.22,.293,.694),T(-2.159,.369,.816)],.016,.053,5);
  casing(dark,F,2.135,.546,-.568,.083,.181,.492,.037,.011,2,null,false);
  lathe(lead,T(-2.179,.557,.61),axis,[[-.015,.084],[.031,.087],[.038,.073],[.013,.061]],12,false);
  lathe(dull,T(-2.179,.557,.415),axis,[[-.014,.081],[.027,.082],[.036,.067],[.015,.064]],12,false);
  tube(dark,T(-2.166,.557,.415),T(-2.194,.557,.415),.059,.065,9,true);
  pipe(old,[T(-2.149,.568,.424),T(-2.244,.526,.416),T(-2.253,.443,.381),T(-2.224,.447,.357)],.01,.024,6);
  tube(amber,T(-2.23,.457,.351),T(-2.275,.434,.329),.024,.029,7,true);
  tube(steel,T(-2.149,.557,.611),T(-2.188,.561,.611),.037,.042,9,true);
  tube(lamp,T(-2.188,.562,.611),T(-2.212,.565,.611),.019,.016,7,true);
  const corner=T(-2.051,.976,.574);
  quad(old,corner,T(-1.931,.817,.772),T(-1.971,.784,.769),T(-2.088,.898,.574));
  beam(foil,T(-2.047,.965,.574),T(-1.384,.82,-.67),.018);
  // Cockpit, seat fabric and windscreen wiper seen through broken glass.
  casing(lead,T,-.921,.848,0,.455,.264,1.558,.073,.031,3);
  for(const s of [-1,1]){
    casing(leather,T,.088,.979,.398*s,.176,.472,.476,.096,.067,3);
    casing(leather,T,.138,1.241,.398*s,.152,.155,.314,.073,.048,2);
    tube(dark,T(-1.303,.856,.319*s-.27),T(-1.222,.921,.313*s+.261),.013,.014,6);
  }
  const center=T(-.576,1.026,.417),z=norm(minus(center,T(-.856,.808,.417)));
  tube(lead,T(-.849,.829,.417),center,.027,.035,8);
  const a=from(T,0,0,1),b=from(T,-.614,.794,0);
  const spoke=t=>center.map((v,j)=>v+.179*(a[j]*cos(t)+b[j]*sin(t)));
  lathe(tire,center,z,[[-.017,.17],[-.009,.194],[.012,.193],[.018,.172],[.003,.161],[-.017,.17]],18,false);
  for(let j=0;j<3;j++)tube(lead,center,spoke(j*TAU/3),.018,.014,6);
  lathe(lead,center,z,[[-.016,.049],[.031,.043]],9);
}
export function vehicleDetails(k,T,van,hurt,mode,small,id){
  rolling(k,T,van,mode,small);
  cabDetails(k,T,van,hurt,mode,small,id);
}
