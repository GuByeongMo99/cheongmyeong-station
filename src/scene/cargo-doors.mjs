import {K,age,amber,color,dark,minus,norm,red,steel,tire,tone} from './crossing-kit.mjs';
import {stock} from './stock.mjs';

const seal=tone(tire,1.51),jamb=tone(steel,.534),worn=tone(age,.715);
const chrome=tone(steel,1.228),sleeve=color(K.RUBBER,[.094,.059,.034]);
const gold=color(K.LENS,[.623,.195,.021]),glass=color(K.LENS,[.356,.029,.012]);
const latch=[.872,1.582,2.173],hinges=[.886,1.51,2.131];

// Fold the skins back into an actual rebate at the door seal. The
// centre joint, two spindles and release levers remain in the distant
// opaque hull, including the hull used to cast the sun shadow.
export function cargoDoors(k,T,m){
  const {tube,face,strip,beam,box}=k;
  const outward=norm(minus(T(1,0,0),T(0,0,0)));
  box(jamb,T,2.568,1.534,0,.047,1.614,1.951);
  for(const sign of [-1,1]){
    const Z=.487*sign;
    function oct(x,h,w,r){
      return [[-h,-w+r],[-h+r,-w],[h-r,-w],[h,-w+r],[h,w-r],[h-r,w],[-h+r,w],[-h,w-r]]
        .map(([y,z])=>T(x,y+1.535,Z+z));
    }
    const rim=oct(2.619,.773,.471,.032);
    const fold=oct(2.628,.751,.447,.044);
    const panel=oct(2.614,.732,.427,.05);
    strip(seal,oct(2.584,.787,.479,.028),rim,true);
    strip(chrome,rim,fold,true);strip(tone(m,.817),fold,panel,true);
    // The UV origin is on the bottom hinge side of each door. Dust,
    // hinge seepage and the shadow of the spindle use the same layout.
    const uv=[[.06,0],[0,.035],[0,.965],[.06,1],[.94,1],[1,.965],[1,.035],[.94,0]];
    face(tone([K.CARGO_SHEET,...m.slice(1)],.952),panel,outward,
      uv.map(([x,y])=>[sign>0?1-x:x,y]));
    const z=.349*sign;
    tube(steel,T(2.661,.743,z),T(2.661,2.324,z),.022,.022,8);
    // A single bent handle pivots about the vertical spindle. Its free
    // end returns towards the door but leaves room for a gloved hand.
    beam(jamb,T(2.66,1.307,z),T(2.738,1.304,.453*sign),.039,.046);
    beam(steel,T(2.732,1.304,.444*sign),T(2.724,1.241,.725*sign),.034,.039);
    for(const y of hinges)beam(jamb,T(2.621,y,.761*sign),T(2.633,y,.953*sign),.023,.071);
    box(tire,T,2.643,.571,Z,.18,.151,.765);
    box(red,T,2.732,.571,.668*sign,.029,.107,.267);
    box(amber,T,2.732,.571,.821*sign,.03,.107,.054);
  }
  // Pressed underride guard and two welded arms, under the lamp tray.
  for(const z of [-.59,.59])beam(jamb,T(1.946,.441,z),T(2.591,.31,z),.116,.106);
  box(jamb,T,2.597,.327,0,.106,.101,1.895);
}

// The pins, collars and plates share the regional traffic index. Their
// dimensions are in metres. The spindle passes inside each collar.
export function cargoHardware(k,T,small){
  const {pipe,lathe,casing}=stock(k,small);
  const {box,tube,beam}=k;
  const up=norm(minus(T(0,1,0),T(0,0,0)));
  const stud=(x,y,z,r=.011)=>tube(chrome,T(x-.013,y,z),T(x+.008,y,z),r*1.17,r,6,'front');
  const pin=(m,x,y,z,r,h,n=7)=>tube(m,T(x,y-h*.5,z),T(x,y+h*.5,z),r,r,n);
  for(const side of [-1,1]){
    box(tire,T,2.717,.674,.194*side,.111,.034,.096);
    tube(steel,T(2.738,.633,.266*side),T(2.773,.634,.266*side),.012,.011,6,'front');
    const z=.349*side;
    for(const y of hinges){
      // One fixed fork straddles the hinge leaf on the door.
      const v=side*.968;
      box(worn,T,2.592,y,v,.099,.151,.048);
      pin(steel,2.652,y,v,.015,.17);
      pin(chrome,2.652,y,v,.029,.074);
      for(const s of [-1,1]){
        pin(jamb,2.652,y+.06*s,v,.027,.038);
        if(!small)stud(2.636,y,.836*side+.051*s);
      }
      tube(worn,T(2.652,y+.081,v),T(2.652,y+.093,v),.024,.019,7,true);
    }
    for(const y of latch){
      box(seal,T,2.62,y,z,.021,.117,.184);
      box(jamb,T,2.633,y,z,.013,.091,.166);
      tube(chrome,T(2.661,y-.041,z),T(2.661,y+.041,z),.038,.038,8,true);
      if(!small){
        for(const i of [-1,1])stud(2.64,y,z+.064*i,.0097);
      }
    }
    for(const [y,dir] of [[.759,1],[2.304,-1]]){
      box(jamb,T,2.618,y,z,.107,.073,.171);
      pin(worn,2.663,y,z,.038,.086);
      tube(dark,T(2.661,y,z),T(2.661,y-.048*dir,z),.025,.026,7,true);
    }
    // The pivot at the rod, the catch behind the grip, and its lock eye.
    lathe(jamb,T(2.661,1.307,z),up,[[-.054,.031],[-.042,.052],[.036,.052],[.055,.034]],9);
    stud(2.697,1.306,.361*side,.019);
    const end=.683*side;
    box(jamb,T,2.623,1.241,end,.024,.149,.105);
    box(dark,T,2.651,1.241,end,.062,.082,.064);
    pipe(worn,[T(2.628,1.197,end),T(2.764,1.197,end),T(2.764,1.281,end),T(2.632,1.281,end)],.014,.034,6);
    stud(2.636,1.186,end);
    const arm=T(2.731,1.296,.481*side);
    const dir=norm(minus(T(2.726,1.263,.624*side),arm));
    lathe(sleeve,arm,dir,[[0,.028],[.011,.033],[.028,.029],[.121,.029],[.136,.033],[.146,.028]],8,false);
    tube(steel,T(2.699,1.305,.447*side),T(2.755,1.305,.447*side),.032,.032,8,true);
    if(!small)for(const d of [.031,.055,.079,.103]){
      const x=arm.map((p,i)=>p+d*dir[i]);
      lathe(tire,x,dir,[[0,.029],[.004,.031],[.007,.029]],8,false);
    }
    // Lens cluster is set into a gasket. A small return flange casts
    // a dark line above each of the two bays in raking sunlight.
    beam(jamb,T(2.49,.342,.633*side),T(2.653,.568,.635*side),.082,.087);
    beam(jamb,T(2.541,.654,.711*side),T(2.176,.471,.713*side),.068,.104);
    box(worn,T,2.537,.585,.901*side,.063,.207,.092);
    const x=2.753;
    box(jamb,T,2.675,.648,.682*side,.228,.021,.388);
    for(const [v,col] of [[.59,glass],[.721,red],[.819,gold]]){
      const width=v>.8?.059:.117;
      const optic={paint:[K.OPTIC_GLASS,...col.slice(1)],uv:[0,0,1,1]};
      casing(col,T,x,.574,v*side,.046,.104,width,.018,.009,1,optic,false);
    }
    if(!small){
      for(const y of [.741,2.333])for(const v of [.097,.487,.842])stud(2.599,y,v*side);
      box(tone(red,.779),T,2.652,.328,.775*side,.008,.072,.287);
      beam(jamb,T(2.363,.492,.616*side),T(2.581,.34,.822*side),.052,.052);
      for(const y of [1.773,1.894,2.015])box(tone(steel,.752),T,2.619,y,.144*side,.014,.018,.126);
    }
  }
}
