import {K,age,color,dark,lamp,minus,norm,steel,tire,tone} from './crossing-kit.mjs';
import {stock} from './stock.mjs';

const frame=tone(steel,.596),strip=tone(tire,.721),oxide=tone(age,.688);
const rubber=color(K.COMPOSITE,[.058,.061,.057]),seat=color(K.SEAT,[.174,.104,.068]);
const signal=color(K.LENS,[.824,.273,.038]);
export const optic=m=>({paint:[K.OPTIC_GLASS,...m.slice(1)],uv:[0,0,1,1]});
export const cabOpen=id=>id===3||id===11;

// A missing pane exposes the cab. Only those vans need an interior.
// Dashboard, column, switchgear and the tilted wheel sit behind the
// windscreen, in the same road frame as the lower door skins.
function interior(k,T,small){
  const {lathe,casing,pipe}=stock(k,small);
  const {box,tube,beam}=k;
  box(dark,T,-1.618,1.056,0,1.084,.042,1.703);
  box(rubber,T,-1.082,1.538,.026,.069,.89,1.612);
  casing(rubber,T,-2.003,1.168,0,.384,.221,1.63,.071,.054,2);
  casing(dark,T,-1.941,1.268,.47,.173,.143,.49,.057,.046,2);
  // Soft edge over the lower dash. Three separate binnacles and a
  // ribbed demister grille sit under a sun hood on the driver's side.
  pipe(strip,[T(-2.069,1.134,-.858),T(-1.824,1.152,-.823),
    T(-1.811,1.162,-.07),T(-1.848,1.139,.753),T(-2.061,1.136,.841)],.018,.084,6);
  for(const z of [.355,.467,.579]){
    const r=z===.467?.061:.037;
    tube(frame,T(-1.896,1.267,z),T(-1.839,1.271,z),r+.006,r,10);
    tube(dark,T(-1.859,1.269,z),T(-1.837,1.271,z),r*.88,r*.93,10,'front');
    beam(oxide,T(-1.833,1.271,z),T(-1.832,1.271+r*.52,z-r*.47),.005,.004);
  }
  for(const s of [-1,1]){
    casing(tire,T,-1.824,1.212,s*.716,.037,.081,.143,.024,.008,1,null,false);
    for(let j=0;j<3;j++)box(rubber,T,-1.802,1.193+j*.02,s*.716,.012,.009,.119);
    for(let j=0;j<5;j++)box(strip,T,-2.104+j*.021,1.281,s*.491,.009,.011,.388);
  }
  casing(tire,T,-1.812,1.185,-.051,.072,.138,.289,.034,.018,1,null,false);
  box(dark,T,-1.771,1.21,-.049,.023,.008,.221);
  for(const z of [-.142,.039]){
    tube(frame,T(-1.78,1.165,z),T(-1.744,1.165,z),.024,.021,8,'front');
    tube(rubber,T(-1.753,1.165,z),T(-1.74,1.165,z),.022,.019,8,'front');
  }
  casing(rubber,T,-1.448,1.114,.021,.466,.108,.184,.043,.027,1);
  lathe(tire,T(-1.581,1.151,.04),norm(minus(T(0,.46,.02),T(0,0,0))),
    [[0,.072],[.037,.071],[.045,.056],[.054,.059],[.068,.039],[.08,.031]],8,'front');
  for(const s of [-1,1]){
    const z=.432*s;
    const c=Math.cos(.137),r=Math.sin(.137);
    const back=(x,y,z)=>T(-1.264+c*x+r*y,1.332+c*y-r*x,z);
    // A padded squab on runners, side bolsters, piping and webbing.
    // Both seats leave a passage for the selector and handbrake.
    casing(tire,T,-1.454,1.097,z,.408,.077,.421,.027,.012,1);
    casing(seat,T,-1.469,1.163,z,.415,.114,.492,.064,.063,3);
    casing(seat,back,0,0,z,.18,.537,.478,.077,.053,3);
    const seam=tone(seat,.541);
    for(const h of [-1,1]){
      const side=z+.186*h;
      pipe(seam,[T(-1.664,1.202,side),T(-1.619,1.221,side),T(-1.381,1.221,side),
        back(-.084,-.043,side),back(-.086,.198,side),back(-.061,.246,side-.028*h)],.008,.031,5);
    }
    casing(seam,back,-.088,.036,z,.029,.317,.332,.045,.013,1);
    for(const j of [-1,0,1])box(tone(seat,.63),back,-.103,.032+j*.071,z,.006,.012,.291);
    // The loose belt stays on the seat. The red button is inboard.
    beam(tire,back(-.084,.213,z+.18*s),back(-.125,-.134,z-.202*s),.052,.019);
    box(dark,T,-1.364,1.209,z-.281*s,.064,.112,.051);
    box(color(K.COMPOSITE,[.457,.044,.013]),T,-1.366,1.269,z-.281*s,.043,.014,.036);
    casing(tone(seat,.68),back,0,.358,z,.163,.146,.32,.059,.047,2);
    for(const f of [-1,1])tube(steel,back(0,.236,z+f*.108),back(0,.324,z+f*.108),.014,.014,5);
    const visor=(x,y,d)=>T(-1.82+.92*x-.392*y,1.838+.392*x+.92*y,d);
    casing(tone(rubber,1.461),visor,0,0,z,.183,.036,.519,.016,.01,1);
    tube(tire,T(-1.786,1.896,z+.163*s),T(-1.816,1.841,z+.163*s),.014,.011,6);
    // Inner door ledge below the glass, trimming the stamped panel.
    const near=(x,y,d)=>T(-s*d,y,s*x);
    casing(rubber,near,.848,1.047,1.664*s,.078,.091,1.139,.037,.018,2);
    tube(tire,T(-2.214,1.092,.863*s),T(-1.121,1.092,.863*s),.016,.016,7);
  }
  const at=T(-1.754,1.391,.436);
  const axis=norm(minus(at,T(-1.994,1.05,.436)));
  lathe(tire,at,axis,[[-.019,.184],[-.012,.2],[.008,.203],[.021,.189],[.016,.169],[-.011,.164],[-.019,.184]],28,false);
  lathe(rubber,at,axis,[[-.336,.042],[-.024,.037],[-.016,.074],[.023,.072],[.031,.054]],12);
  lathe(frame,at,axis,[[.03,.033],[.034,.031]],10,'front');
  tube(strip,T(-1.802,1.293,.441),T(-1.778,1.371,.673),.012,.015,6,true);
  tube(tire,T(-1.78,1.358,.623),T(-1.772,1.378,.713),.02,.019,7,true);
  for(const s of [-1,1])beam(tire,at,T(-1.756,1.392,.436+.18*s),.033,.027);
  beam(tire,at,T(-1.605,1.285,.436),.032,.038);
  tube(frame,T(-1.602,1.046,.027),T(-1.549,1.268,.055),.009,.011,6);
  tube(tire,T(-1.552,1.263,.056),T(-1.537,1.308,.065),.028,.025,8,true);
}

export function cargoCab(k,T,id,small){
  const {pipe,casing}=stock(k,small),{box,tube,beam}=k;
  const F=(x,y,z)=>T(-x,y,-z);
  if(cabOpen(id))interior(k,T,small);
  const pane=(u,v,s=0)=>T(-2.378+.436*v-.034*(1-u*u)-s,1.054+.869*v,(.926-.091*v)*u);
  for(const h of [0,1]){
    const frameLine=Array.from({length:5},(_,i)=>pane(i*.5-1,.016+h*.973,.003));
    pipe(strip,frameLine,h?.024:.037,.011,6);
  }
  for(const s of [-1,1]){
    const D=(x,y,z)=>T(-s*z,y,x*s);
    pipe(strip,[T(-1.056,1.069,.949*s),T(-2.326,1.069,.949*s),
      T(-1.914,1.906,.862*s),T(-1.065,1.898,.846*s),T(-1.054,1.085,.949*s)],.023,.061,5);
    casing(tire,D,.957,.841,2.267*s,.014,.199,.168,.023,.004,2,null,false);
    for(let j=0;j<5;j++){
      const y=.772+j*.034;
      beam(rubber,T(-2.328,y,.969*s),T(-2.201,y,.969*s),.014,.017);
    }
    for(const y of [.718,.957])for(const x of [-2.329,-2.205])
      tube(steel,T(x,y,.949*s),T(x,y,.961*s),.01,.008,6,'front');
    pipe(frame,[T(-1.19,.911,.934*s),T(-1.202,.911,.992*s),
      T(-1.372,.911,.992*s),T(-1.379,.911,.934*s)],.011,.028,5);
    casing(tire,D,.946,.913,1.284*s,.024,.063,.197,.025,.009,1,null,false);
    tube(steel,T(-1.064,.689,.932*s),T(-1.068,.688,.974*s),.021,.018,7,true);
    // Roof drip channel, heel step with a turned edge, raised wheel
    // arch. An individual gasket separates the wing from the door.
    pipe(frame,[T(-2.021,1.942,.84*s),T(-1.853,2.033,.836*s),T(-.95,2.027,.85*s)],.027,.054,6);
    pipe(strip,[T(-2.135,.454,.947*s),T(-2.18,.927,.952*s),
      T(-2.253,1.03,.948*s),T(-1.078,1.051,.95*s),T(-1.086,.451,.937*s)],.009,.053,4);
    const arch=[];
    for(let j=0;j<=9;j++){
      const t=Math.PI*j/9;
      arch.push(T(-1.751-.409*Math.cos(t),.345+.403*Math.sin(t),.978*s));
    }
    pipe(rubber,arch,.031,0,6);
    casing(frame,D,.992,.346,1.195*s,.166,.06,.32,.024,.017,1);
    for(const z of [.987,1.021,1.054])box(tire,T,-1.191,.382,z*s,.257,.016,.012);
    // Left and right wiper shoes and blades sit on the curved glass.
    const u=s<0?-.659:.229;
    const a=pane(u,.027,.046),b=pane(u+.263,.144,.057);
    tube(frame,pane(u,.027),a,.032,.028,6,true);
    beam(strip,a,b,.022,.025);
    beam(frame,pane(u+.143,.116,.045),pane(u+.523,.183,.044),.021,.019);
    beam(strip,pane(u+.034,.091,.019),pane(u+.612,.198,.019),.026,.023);
    tube(frame,b,pane(u+.266,.144,.019),.022,.017,6);
    // Weather lip, prism cover and separate amber indicator.
    casing(rubber,F,2.422,.85,.619*s,.056,.214,.49,.038,.016,2);
    casing(frame,F,2.454,.85,.571*s,.042,.18,.377,.042,.009,2,null,false);
    casing(lamp,F,2.476,.852,.571*s,.032,.137,.333,.031,.011,2,optic(lamp),false);
    casing(signal,F,2.461,.852,.816*s,.043,.156,.068,.024,.011,1,optic(signal),false);
    pipe(frame,[F(2.423,.698,.378*s),F(2.455,.683,.411*s),F(2.446,.667,.867*s)],.018,.04,5);
    // Galvanised corner extrusion, small rivets, a side door seal and
    // the grip of a second folded latch beside the freight lettering.
    const x=2.389;
    pipe(strip,[T(.892,.781,1.006*s),T(.892,2.269,1.006*s),T(x,2.269,1.006*s),T(x,.78,1.006*s)],.013,.028,5);
    box(frame,T,1.646,2.294,1.019*s,1.538,.044,.05);
    tube(steel,T(1.084,.743,1.055*s),T(1.084,2.297,1.055*s),.019,.019,6);
    for(const y of [.795,1.251,2.249])box(oxide,T,1.084,y,1.033*s,.138,.057,.092);
    pipe(frame,[T(1.093,1.146,1.047*s),T(1.126,1.146,1.141*s),
      T(1.406,1.088,1.121*s),T(1.413,1.092,1.017*s)],.016,.046,6);
    for(const y of [.899,1.527,2.122]){
      box(frame,T,2.339,y,1.025*s,.211,.049,.044);
      tube(oxide,T(2.398,y-.059,1.049*s),T(2.398,y+.059,1.049*s),.021,.022,6,true);
    }
    if(!small){
      for(let j=0;j<8;j++){
        const x=1.343+j*.125;
        tube(frame,T(x,.847,.991*s),T(x,2.252,.991*s),.014,.014,5);
      }
      for(const x of [-.93,2.497])for(let i=0;i<7;i++){
        const y=.811+i*.239;
        tube(steel,T(x,y,1.024*s),T(x,y,1.039*s),.013,.009,6,'front');
      }
    }
  }
}
