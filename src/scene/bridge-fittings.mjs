// Bearings, drainage, cable saddles and optical trays fitted to the same
// survey frames as the span. Small metalwork is batched by pier.
import {deck,slip,overhang,direction,mount} from './crossing-road.mjs';
import {K,minus,norm,body,color,tone,age,steel,amber,char,tire,lamp,sin,cos,TAU} from './crossing-kit.mjs';
import {stock} from './stock.mjs';
const up=[0,1,0],down=[0,-1,0];
const trim=tone(steel,.611),zinc=tone(steel,1.114),rust=tone(age,.671);
const oxide=color(K.TIN,[.127,.196,.163]),rubber=color(K.COMPOSITE,[.034,.039,.043]);
function bearings(k,d,tall,small){
  const {box,tube,beam}=k,{lathe,bolt,pipe}=stock(k,small);
  const T=body(deck(d,-14,0),direction(d));
  const w=tall?10.844:5.966;
  for(const x of [-.343,.343]){
    const sign=Math.sign(x);
    for(const y of [3.4,5.9,8.33]){
      box(trim,T,x,y,w+.017,.278,.327,.048);
      for(const z of [-1,1])tube(rust,T(x,y+.106*z,w+.038),T(x,y+.106*z,w+.089),.038,.034,6,true);
      tube(age,T(x,y-.072,w+.16),T(x,y+.074,w+.16),.056,.054,7,true);
    }
    const a=tall?10.577:7.524;
    pipe(trim,[T(x,9.012,w+.16),T(x,9.173,w+.217),T(x,9.977,a+.107),
      T(x,12.379,a+.148),T(x,12.377,a-.317),T(x,11.554,a-.317)],.041,.138,7);
    for(const y of [9.444,10.696,11.391])tube(trim,T(x,y,a-.283),T(x,y,a+.176),.047,.046,6);
    tube(oxide,T(sign*1.213,3.161,w-.281),T(sign*1.213,3.185,w-.064),.107,.109,8,true);
  }
  for(let j=0;j<8;j++){
    const y=9.192+j*.327,z=w+.223+Math.min(1,(y-9.188)/.779)*(tall?-.311:1.472);
    tube(steel,T(-.364,y,z),T(.364,y,z),.031,.031,5);
  }
  // A pipe cage bends at the same elevation as the service ladder.
  for(const h of [4.532,6.219,7.963]){
    const arc=Array.from({length:11},(_,i)=>T(.469*cos(i*Math.PI/10),h,w+.149+.692*sin(i*Math.PI/10)));
    pipe(rust,[T(.344,h,w+.16),...arc,T(-.344,h,w+.16)],.024,0,5);
  }
  for(const j of [2,5,8]){
    const a=j*Math.PI/10;
    const p=h=>T(.469*cos(a),h,w+.149+.692*sin(a));
    tube(steel,p(4.501),p(7.987),.019,.019,5);
  }
  for(const x of [-1.29,1.29]){
    for(const z of [-4.98,0,4.98]){
      for(const y of [11.81,11.91,11.973]){
        box(y===11.91?oxide:rubber,T,x,y,z,.905,.024,1.682);
      }
      if(z===0&&small)continue;
      for(const s of [-1,1]){
        for(const h of [-.748,.748])bolt(age,T(x+s*.467,11.802,z+h),up,.059);
        box(dull,T,x+s*.624,11.808,z,.129,.292,.519);
        box(trim,T,x+s*.621,11.708,z,.19,.089,.932);
        bolt(steel,T(x+s*.644,11.741,z+.352),up,.052);
      }
    }
    for(const sign of [-1,1]){
      const z=sign*(tall?10.432:7.367);
      tube(rust,T(x,10.764,z),T(x,10.769,z+.146*sign),.098,.101,7,true);
    }
  }
  // Stiffeners and expansion plates bolt to the underside of the flange.
  for(const sign of [-1,1]){
    const by=tall?3.942:2.789;
    for(const z of [-4.98,0,4.98]){
      const x=sign*by;
      box(oxide,T,x,12.049,z,.966,.124,2.388);
      for(let i=0;i<4;i++){
        const dx=x+(i-1.5)*.217;
        if(small&&i%2)continue;
        for(const side of [-1,1])bolt(trim,T(dx,11.991,z+side*.98),down,.041);
      }
      for(const side of [-1,1])beam(trim,T(x,12.04,z+side*1.199),T(x,13.51,z+side*1.784),.132,.134);
    }
    const x=sign*(tall?2.913:2.182);
    for(const z of [-6.641,-2.273,2.291,6.458]){
      box(oxide,T,x,11.064,z,.117,.641,.743);
      const V=norm(minus(T(sign,0,0),T(0,0,0)));
      lathe(rust,T(x,11.021,z),V,[[.023,.257],[.086,.232],[.112,.199]],9,'front');
      for(let j=0;j<4;j++)bolt(trim,T(x+.106*sign,11.021+.128*cos(j*TAU/4),z+.128*sin(j*TAU/4)),V,.043);
    }
    const height=10.789;
    for(const z of [1.511,4.115,6.334])tube(steel,T(x,height,z),T(x+sign*.304,height,z),.05,.046,5);
    pipe(char,[T(x+sign*.23,11.409,.594),T(x+sign*.23,height,.876),T(x+sign*.23,height,6.649),
      T(x+sign*.228,11.441,6.917),T(x,11.816,7.048)],.048,.283,6);
  }
}
const dull=tone(steel,.465);
function lampWorks(k,T,d,s,tilt,lift,small){
  const {lathe,casing,pipe}=stock(k,small);
  const P=body(T(d,.534,7.941*s),direction(d),tilt,lift);
  const y=norm(minus(P(0,1,0),P(0,0,0)));
  lathe(trim,P(0,.111,0),y,[[-.086,.211],[-.018,.222],[.071,.216],[.074,.172],[.226,.147]],9,false);
  for(const sign of [-1,1]){
    casing(trim,P,.124*sign,.863,0,.059,.368,.149,.047,.018,1);
    k.tube(trim,P(.091*sign,7.21,-1.864*s),P(.113*sign,7.156,-2.273*s),.018,.017,5);
  }
  lathe(rust,P(0,5.64,0),y,[[0,.091],[.047,.11],[.111,.109],[.142,.069]],8,false);
  const tip=P(0,7.217,-2.034*s);
  lathe(tire,tip,y,[[-.011,.073],[.149,.073],[.171,.057]],8,'front');
  pipe(char,[P(.032,7.111,-.369*s),P(.032,7.082,-1.105*s),P(.02,7.172,-1.743*s)],.012,.163,5);
  for(let j=0;j<5;j++){
    const z=(1.812+j*.107)*-s;
    k.tube(tone(lamp,.726),P(-.081,7.122,z),P(.081,7.122,z),.016,.015,5);
  }
}
function conduits(k,T,start,end,runs,small){
  const {box,tube,beam}=k,{bolt,pipe,lathe}=stock(k,small);
  const length=(end-start)/runs;
  const lo=T===deck&&start>120;
  for(let i=0;i<runs;i++){
    const d=start+length*(i+.457);
    const a=mount(T,d,0),D=norm(minus(a(1,0,0),a(0,0,0)));
    for(const z of [7.013,lo?7.259:7.212]){
      lathe(trim,T(d,lo?-.731:-.703,z),D,[[-.087,.092],[-.062,.126],[.053,.127],[.074,.093]],7,false);
    }
    box(oxide,T,d,-.862,7.149,.101,.068,.863);
    for(const z of [6.823,7.493])tube(age,T(d,-.957,z),T(d,-.461,z),.034,.034,5);
    if(i%3===1){
      const X=mount(T,d-.615,0);
      box(dull,X,0,-1.04,7.1,.743,.507,.437);
      box(oxide,X,0,-1.027,7.363,.674,.492,.112);
      box(amber,X,0,-1.071,7.436,.238,.151,.036);
      pipe(char,[X(0,-.714,7.092),X(-.661,-.75,7.056),X(-.727,-1.143,7.027),X(.0,-1.157,7.092)],.043,.147,6);
      for(const s of [-1,1])beam(steel,X(.257*s,-1.251,7.024),X(.257*s,-.468,6.94),.073);
    }
    if(i%2===0)for(const s of [0,4.98]){
      box(oxide,T,d,-1.91,s,.183,.077,2.518);
      for(const v of [-1,1])bolt(rust,T(d,-1.95,s+1.089*v),down,.043);
    }
  }
}
function signMount(k,d,T,damage,small){
  const A=mount(T,d,0),tilt=damage?-.131:0;
  const frame=body(A(0,0,0),direction(d),tilt,damage?-.092:0);
  const {pipe,bolt}=stock(k,small);
  for(const [s,w,h] of [[2.826,7.745,2.273],[-3.981,5.073,2.47]]){
    const E=damage&&s>0?body(frame(-.964,6.164,s),direction(d),.121,-.212)
      :body(frame(-.506,6.306,s),direction(d),tilt,damage?-.092:0);
    const U=norm(minus(E(1,0,0),E(0,0,0)));
    for(const side of [-1,1]){
      const z=w*.352*side;
      k.box(trim,E,.182,.333,z,.143,.313,.369);
      for(const i of [-1,1])bolt(age,E(.241,.346,z+i*.127),U,.046);
      pipe(char,[E(.191,.172,z),E(.306,.127,z+.317),E(.213,1.3,z+.246),
        E(.113,h*.541,z),E(-.593,h*.584,z)],.025,.148,6);
      for(const q of [-1,1])k.tube(steel,E(.146,h*.447*q,z),E(.138,h*.027*q,z-.672*side),.033,.031,5);
      if(side>0)for(const y of [-h*.484,h*.485])k.box(oxide,E,.083,y,0,.082,.057,w-.054);
      if(!small)for(let j=0;j<6;j++)k.tube(tire,E(-.671+j*.029,h*.642,z-.179),E(-.671+j*.029,h*.642,z+.179),.012,.012,5);
    }
  }
}
export function bridgeFittings(k,small,chunk){
  for(const d of [43,58.85,147,244]){
    bearings(k,d,d>=140,small);
    chunk('솔섬대교 교좌장치 '+d,.059);
  }
  for(const [d,s,tilt] of [[32,-1,.063],[39,1,.047],[52,1,.048]])lampWorks(k,deck,d,s,tilt,0,small);
  conduits(k,deck,32,59.7,5,small);
  chunk('강변 진입등과 배관',.038);
  for(const [d,tilt,lift] of [[67,.051,-.24],[83,-.324,.831]])lampWorks(k,slip,d,-1,tilt,lift,small);
  conduits(k,slip,60,87.61,6,small);
  chunk('끊긴 동쪽 상판 배관',.048);
  lampWorks(k,overhang,129,1,.031,.131,small);
  signMount(k,118.326,overhang,true,small);
  conduits(k,overhang,110.94,134.74,5,small);
  chunk('솔섬대교 파손 표지판',.054);
  for(const d of [141,163,185])for(const s of [-1,1])lampWorks(k,deck,d,s,0,0,small);
  conduits(k,deck,135,193.896,9,small);
  chunk('솔섬대교 상판 배관',.046);
  signMount(k,275.714,deck,false,small);
  chunk('청명역 표지판 정비등',.042);
}
