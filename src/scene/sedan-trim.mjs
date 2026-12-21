import {K,color,minus,norm,tire,steel,tone} from './crossing-kit.mjs';
import {stock} from './stock.mjs';
import {optic} from './cargo-cab.mjs';

const ash=tone(steel,.625),strip=tone(tire,.887);
const black=color(K.COMPOSITE,[.029,.034,.037]),frame=color(K.TIN,[.114,.121,.123]);
const glassRed=color(K.LENS,[.315,.024,.009]);

export function sedanTrim(k,T,hurt,mode,small){
  const {lathe,casing,pipe}=stock(k,small);
  const {tube,beam,box}=k;
  const F=(x,y,z)=>T(-x,y,-z),axis=norm(minus(T(1,0,0),T(0,0,0)));
  const at=(x,y,z)=>T(x,y,z);
  for(const s of [-1,1]){
    const p=(x,y,z)=>T(x,y,s*z),D=(x,y,z)=>T(-s*z,y,x*s);
    // The rear fixed light has a separate slim quarter pane and a soft
    // rolled rubber channel running back to the waist strip.
    const top=p(.852,1.395,.665),end=p(1.221,.906,.858);
    pipe(strip,[p(-.094,.873,.867),p(-.047,1.421,.676),top,end,p(-.092,.867,.867)],.017,.056,5);
    beam(frame,p(.625,1.397,.667),p(.815,.891,.859),.024,.036);
    beam(strip,p(.638,1.396,.669),p(.826,.897,.86),.011);
    if(!hurt||s<0){
      pipe(strip,[p(-1.248,.847,.863),p(-.587,1.358,.693),p(-.071,1.427,.665)],.015,.061,5);
    }
    // Boot lid: turned edge, stamped shut lines and a replaceable
    // lamp frame separate from the registration and release barrel.
    pipe(frame,[p(1.106,1.314,.646),p(1.735,.92,.828),p(2.113,.906,.745),
      p(2.175,.826,.729),p(2.181,.779,.756)],.012,.059,5);
    tube(black,p(1.725,.922,0),p(1.728,.925,.738),.018,.018,5);
    tube(ash,p(2.177,.817,0),p(2.178,.817,.718),.013,.015,5);
    pipe(strip,[p(2.18,.803,.371),p(2.18,.746,.307),p(2.18,.476,.307),p(2.182,.452,.262)],.009,.025,5);
    casing(glassRed,D,.845,.653,-2.069*s,.042,.131,.197,.042,.009,1,optic(glassRed),false);
    // Side rail and dark gaskets under the handles. Small off-centre
    // key barrel goes in the driver's door, not on both sides.
    pipe(black,[p(-1.006,.535,.888),p(-.121,.554,.893),p(.975,.569,.889)],.023,.042,5);
    if(s>0)tube(steel,p(-.209,.694,.899),p(-.209,.694,.916),.017,.016,6,'front');
    if(!small){
      // The side marker sits over the outer panel, ahead of the door.
      casing(frame,D,.895,.666,1.033*s,.029,.061,.135,.021,.007,1,null,false);
      const indicator=color(K.LENS,[.61,.19,.026]);
      casing(indicator,D,.916,.667,1.033*s,.024,.041,.098,.016,.006,1,optic(indicator),false);
    }
    if(!hurt&&!mode){
      const start=p(-1.31,.842,.337),tip=p(-1.201,.922,.321);
      beam(strip,start,tip,.021);
      beam(ash,T(-1.261,.895,s*.331-.216),T(-1.184,.935,s*.331+.239),.015,.02);
    }
    if(hurt||s<0||mode)continue;
    casing(frame,F,2.146,.594,.001,.062,.169,.489,.029,.014,1,null,false);
    for(let i=-2;i<=2;i++)box(ash,T,-2.181,.598+i*.033,.0,.021,.011,.452);
  }
  // Sealed front and rear screen returns with the inset stop lamp.
  beam(strip,T(1.128,1.296,-.644),T(1.128,1.296,.644),.028,.03);
  casing(black,T,1.678,.962,0,.061,.063,.404,.019,.011,1);
  casing(glassRed,T,1.714,.966,0,.017,.039,.349,.014,.006,1,optic(glassRed),false);
  beam(strip,at(2.181,.451,-.288),at(2.181,.451,.288),.011);
  casing(frame,T,2.202,.713,.0,.062,.086,.568,.033,.016,2);
  casing(black,T,2.237,.699,.0,.021,.028,.24,.012,.006,1,null,false);
  lathe(steel,at(2.223,.723,.188),axis,[[.005,.022],[.015,.018]],8,'front');
  // A little portable aerial, swaged into the rear wing.
  const foot=T(1.917,.916,-.604);
  if(hurt||mode){
    tube(black,T(1.917,.868,-.604),foot,.031,.024,8,true);
    tube(ash,foot,T(1.967,1.279,-.642),.009,.005,5);
  }
}
