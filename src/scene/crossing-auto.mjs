import {cabOpen} from './cargo-cab.mjs';
import {cargoDoors} from './cargo-doors.mjs';
import {stock} from './stock.mjs';
import {cos,sin,PI,plus,lerp,K,color,tone,age,steel,ivory,amber,dark,tire,lamp,red,glass,label} from './crossing-kit.mjs';

const painted=m=>[K.BODYWORK,...m.slice(1)];
const trim=color(K.TIN,[.106,.108,.102]);
const signal=color(K.LENS,[.769,.253,.034]);
const satin=color(K.IRON,[.434,.426,.389]);
const soot=tone(tire,.67);
const rim=tone(steel,.757);
const screen=color(K.SCREEN_GLASS,[.024,.044,.052]),windowpane=color(K.SIDE_GLASS,[.022,.032,.037]);
const seat=color(K.WOOD,[.153,.108,.087]);
function tireAt(k,T,x,side,w,y=.317,detailed=true){
  // One closed tyre and the recessed shadow of its steel wheel are enough
  // for the skyline and shadow maps. The visible bead and brake assembly
  // are fitted once in rolling(), including on the accessible broken span.
  const at=d=>T(x,y,(w+d)*side);
  k.tube(tire,at(-.204),at(-.054),y*.981,y*.971,detailed?16:12,true);
  k.tube(tone(steel,.39),at(-.055),at(-.041),y*.576,y*.522,10,'front');
}
function roadster(k,T,m,hurt,detailed){
  const {casing}=stock(k,!detailed);
  const {box,quad,beam,tube}=k;
  const rear=1.337,front=-1.329,w=.893;
  // The beltline and the lower rocker panel rise independently towards
  // the two bumpers. Skin above each tyre follows a real arched opening.
  const belt=x=>.869+.027*x-.097*Math.max(0,-x-1.391);
  const width=x=>w-.066*Math.max(0,Math.abs(x)-1.593);
  const height=(x,side)=>belt(x)-(hurt&&side>0?.136*Math.max(0,-x-1.712):0);
  box(soot,T,0,.35,0,4.033,.249,1.265);
  box(trim,T,0,.724,0,3.962,.123,1.547);
  for(const side of [-1,1]){
    const sideAt=(x,y,extra=0)=>T(x,y,side*(width(x)+extra));
    const shoulder=x=>sideAt(x,height(x,side),-.041);
    const edge=x=>sideAt(x,height(x,side)-.116);
    const low=(x,y)=>sideAt(x,y,-.039);
    const sill=[[-2.117,.253]];
    for(const x of [front,rear]){
      const d=detailed?9:5;
      const rim=[];
      for(let j=0;j<=d;j++){
        const u=x-.364*cos(PI*j/d),y=.315+.362*sin(PI*j/d);
        sill.push([u,y]);rim.push(low(u,y));
      }
      if(detailed)k.string(tire,rim,.022,4);
      tireAt(k,T,x,side,w,.314,detailed);
    }
    sill.push([2.173,.311]);
    for(let j=1;j<sill.length;j++){
      const [x0,y0]=sill[j-1],[x1,y1]=sill[j];
      quad(m,low(x0,y0),low(x1,y1),edge(x1),edge(x0));
      quad(m,edge(x0),edge(x1),shoulder(x1),shoulder(x0));
    }
    const glassAt=(x,y,z)=>T(x,y,side*z);
    const A=shoulder(-1.301),B=shoulder(-.112),C=shoulder(1.23),D=shoulder(1.739);
    const a=glassAt(-.606,1.352,.682),b=glassAt(-.044,1.427,.66),c=glassAt(.871,1.39,.652);
    const last=glassAt(1.114,1.299,.672);
    if(!hurt||side<0)quad(windowpane,A,B,b,a,[0,0,1,1]);
    else{
      k.triangle(glass,A,a,lerp(a,b,.131));
      k.triangle(glass,B,lerp(A,B,.773),lerp(B,b,.349));
    }
    quad(tone(windowpane,.78),B,C,c,b,[0,0,1,1]);quad(m,C,c,last,D);
    beam(m,A,a,.059,.062);beam(trim,B,b,.109,.078);
    beam(m,last,D,.107,.068);beam(m,a,b,.047,.039);
    beam(m,b,c,.053,.049);beam(m,c,last,.096,.086);
    tube(trim,T(-.979,.891,side*.779),T(-.943,.944,side*.982),.035,.029,5);
    if(detailed)casing(m,T,-.942,.957,side*.976,.13,.121,.227,.049,.027,2);
    else box(m,T,-.942,.957,side*.977,.133,.11,.206);
    if(detailed){
      beam(trim,A,B,.035,.041);beam(trim,B,C,.035,.039);
      for(const x of [-.997,-.106,.921]){
        const x1=x>.4?x-.135:x;
        beam(tone(trim,.46),sideAt(x1,.283,-.029),sideAt(x,.659,.007),.014,.013);
        beam(tone(trim,.43),sideAt(x,.659,.008),sideAt(x,belt(x)-.102,.007),.013,.012);
      }
      box(tone(m,.813),T,-.021,.261,side*.853,1.873,.08,.067);
      tube(satin,sideAt(-.997,.56),sideAt(.967,.589),.018,.018,4);
      // Two lamp chambers, independent corner lens and steel bumper trim.
      const dx=hurt&&side>0?.137:0;
      casing(trim,T,-2.124+dx,.587,.522*side,.089,.183,.534,.037,.016,2);
      for(const z of [.402,.586]){
        const shade=hurt&&side>0?soot:z>.48?lamp:tone(lamp,.739);
        box(shade,T,-2.171+dx,.586,z*side,.028,.108,.146);
      }
      box(signal,T,-2.118,.58,.761*side,.089,.114,.089);
      box(red,T,2.159,.644,.587*side,.098,.163,.431);
    }
  }
  const cross=(x,y,z)=>[T(x,y,-z),T(x,y,z)];
  const link=(m,a,b)=>quad(m,a[0],a[1],b[1],b[0]);
  const A=cross(-2.117,.692,.818),B=cross(-1.299,belt(-1.299),.852),C=cross(-.606,1.352,.682);
  const D=cross(-.044,1.427,.66),E=cross(.871,1.39,.652),F=cross(1.114,1.299,.672);
  const G=cross(1.739,belt(1.739),width(1.739)-.041),H=cross(2.173,belt(2.173),width(2.173)-.041);
  link(m,cross(-2.117,.221,.831),A);
  if(hurt){
    const p0=T(-2.036,.734,-.814),p1=T(-2.051,.976,.574),p2=T(-1.931,.817,.772);
    k.triangle(m,p0,p1,B[0]);k.triangle(m,p1,p2,B[1]);k.triangle(tone(m,.876),p1,B[0],B[1]);
    link(dark,A,B);
    box(age,T,-1.874,.737,0,.28,.111,.873);
    box(trim,T,-1.754,.742,.259,.343,.163,.355);
    const crack=[lerp(B[0],C[0],.22),lerp(B[0],B[1],.74),lerp(B[1],C[1],.428)];
    k.triangle(glass,B[0],crack[0],crack[1]);k.triangle(glass,B[1],crack[1],crack[2]);
    quad(glass,C[0],C[1],lerp(C[1],B[1],.239),lerp(C[0],B[0],.141));
    for(const s of [-1,1]){
      box(seat,T,.092,.991,.402*s,.13,.413,.441);
      box(soot,T,.098,1.211,.402*s,.134,.147,.282);
      const c=T(-1.299,.833,.851*s),a=T(-.605,1.352,.682*s);
      beam(soot,c,a,.024,.062);
    }
  }else{
    link(m,A,B);quad(screen,B[0],B[1],C[1],C[0],[0,0,1,1]);
    if(detailed){
      tube(tire,T(-1.27,.872,-.485),T(-1.182,.915,-.031),.018,.018,4);
      tube(tire,T(-1.27,.872,.147),T(-1.182,.915,.694),.018,.018,4);
    }
  }
  // The roof skin rises away from both rain channels. Fold the return
  // at the tail lamp separately from the deck of the boot.
  function top(A,B){
    const a=plus(lerp(...A,.5),[0,.043,0]),b=plus(lerp(...B,.5),[0,.043,0]);
    quad(m,A[0],a,b,B[0]);quad(m,a,A[1],B[1],b);
  }
  top(C,D);top(D,E);top(E,F);
  quad(color(K.BACK_GLASS,[.024,.032,.041]),G[1],G[0],F[0],F[1],[0,0,1,1]);
  // Two pressed returns, an inclined edge and the tail panel of the boot.
  const end=cross(2.135,belt(2.173)-.028,width(2.173)-.042);
  const lip=cross(2.174,belt(2.173)-.083,width(2.173)-.026);
  link(m,G,end);link(tone(m,.861),end,lip);link(m,lip,cross(2.173,.249,.824));
  for(const i of [0,1]){
    k.triangle(m,end[i],lip[i],H[i]);
    k.triangle(m,G[i],end[i],H[i]);
  }
  for(const [a,b]of [[C,D],[E,F]])k.triangle(m,...(a===C?a:b),plus(lerp(...(a===C?a:b),.5),[0,.043,0]));
  box(tire,T,-2.136,.557,0,.049,.148,.568);
  if(!detailed)box(tone(m,.74),T,-2.133,.351,0,.148,.168,1.646);
  box(tire,T,-2.214,.302,0,.044,.062,1.352);
  if(!detailed)box(tone(m,.73),T,2.157,.358,0,.104,.154,1.638);
  if(detailed){
    casing(tone(m,.871),T,-2.134,.361,0,.168,.227,1.693,.104,.044,3);
    casing(tone(m,.874),T,2.16,.367,0,.121,.212,1.663,.097,.044,2);
    for(let i=0;i<4;i++)box(steel,T,-2.168,.504+.041*i,0,.027,.018,.522);
    for(const side of [-1,1]){
      box(tire,T,-2.19,.382,side*.677,.084,.071,.218);
      box(tone(lamp,.786),T,-2.235,.383,side*.668,.014,.055,.107);
    }
  }else for(const s of [-1,1])box(lamp,T,-2.138,.601,.558*s,.047,.112,.431);
}

function delivery(k,T,m,detailed,open){
  const {casing}=stock(k,!detailed);
  const {box,quad,beam,tube}=k;
  box(tone(tire,.71),T,0,.444,0,4.203,.361,1.482);
  casing(m,T,.811,1.534,0,3.516,1.636,1.983,.068,.021,2);
  box(tone(m,.73),T,.836,2.348,0,3.547,.082,2.025);
  casing(m,T,-1.668,.746,0,1.45,.627,1.873,.107,.081,3);
  casing(m,T,-1.435,1.964,0,1.073,.139,1.702,.064,.035,3);
  // Bow the windshield to meet both A pillars. The gasket, blade and
  // glass share the same frame, even once the deck has rolled over.
  const pane=(u,v)=>T(-2.378+.436*v-.034*(1-u*u),1.054+.869*v,(.926-.091*v)*u);
  for(let i=-2;i<2;i++){
    const u=i*.5;
    quad(screen,pane(u,0),pane(u+.5,0),pane(u+.5,1),pane(u,1),[u*.5+.5,0,u*.5+.75,1]);
  }
  box(trim,T,-.968,1.359,0,.102,1.332,1.733);
  for(const side of [-1,1]){
    const s=.945*side;
    const a=T(-2.377,1.054,s),b=T(-1.941,1.959,s*.881),c=T(-1.024,1.937,s*.881),d=T(-1.024,1.049,s);
    if(open&&side>0){
      // The lower glass and a shard remain in the channel.
      quad(glass,a,d,lerp(d,c,.057),lerp(a,b,.129));
      k.triangle(glass,c,lerp(c,d,.264),lerp(c,b,.128));
    }else quad(windowpane,a,d,c,b,[0,0,1,1]);
    beam(m,T(-2.378,1.047,s),T(-1.943,1.956,.839*side),.074,.079);
    beam(m,T(-1.029,1.042,s),T(-1.029,1.967,.841*side),.102,.072);
    // The return is flush with the front corner. A separate rubber
    // insert and its screws fit inside it on the close vehicle.
    const face=(x,y,z)=>T(-side*z,y,x*side);
    casing(tone(m,.724),face,.931,.838,2.268*side,.049,.28,.226,.053,.013,1,null,false);
    casing(tone(m,.68),face,.927,.559,2.273*side,.041,.316,.217,.061,.016,1,null,false);
    for(const x of [-1.751,1.55])tireAt(k,T,x,side,1.004,.352,detailed);
    box(tone(m,.786),T,.106,.543,s,2.078,.369,.079);
    box(tone(m,.72),T,2.303,.536,s,.477,.378,.087);
    box(trim,T,.836,.734,.995*side,3.521,.098,.089);
    box(amber,T,2.517,.78,.979*side,.078,.114,.162);
    box(red,T,2.548,.523,.901*side,.082,.329,.102);
    box(tire,T,-2.219,1.311,1.047*side,.077,.235,.158);
    tube(steel,T(-2.241,1.071,s*.936),T(-2.203,1.241,s*1.129),.026,.021,5);
    box(lamp,T,-2.409,.855,.622*side,.049,.143,.412);
    box(signal,T,-2.399,.848,.854*side,.038,.151,.071);
    {
      for(const x of [-.93,.867,2.497])box(steel,T,x,1.551,1.007*side,.048,1.573,.041);
      box(tone(m,.5),T,-1.151,.818,s,.022,.571,.062);
      box(satin,T,.835,2.413,.927*side,3.51,.046,.059);
      box(tone(lamp,.73),T,-.93,2.273,.915*side,.102,.085,.147);
    }
  }
  cargoDoors(k,T,m);
  box(dark,T,-2.411,.782,0,.051,.242,.762);
  box(tone(trim,.64),T,-2.341,.451,0,.243,.211,1.836);
  box(steel,T,-2.474,.504,0,.047,.099,1.614);
  box(tone(ivory,.851),T,-2.502,.487,0,.03,.18,.414);
  for(let j=0;j<4;j++)box(steel,T,-2.441,.699+j*.051,0,.029,.019,.719);
}
const privatePlate=color(K.INSTRUMENT,[.543,.546,.471]),truckPlate=color(K.INSTRUMENT,[.638,.333,.061]);
const freight=color(K.SIGN,[.021,.156,.196]);
export function roadVehicle(k,T,m,van,hurt,quality,id){
  m=painted(m);
  const reg='reg'+id;
  if(van){
    delivery(k,T,m,quality,cabOpen(id));
    if(id!==11&&id!==17)for(const s of [-1,1]){
      const side=(x,y,z)=>T(-s*z,y,x*s);
      stock(k).casing(rim,side,1.012,1.61,.058*s,.054,.536,1.766,.052,.012,1);
      label(k,T,freight,s===1?'R':'L',[-.058,1.61,1.049*s],1.673,.462,'freight');
    }
    // The plate sits on the crossmember below the doors; the pair can
    // actually swing apart without the plate straddling their joint.
    k.box(trim,T,2.698,.568,0,.109,.188,.575);
    label(k,T,truckPlate,'B',[2.764,.568,0],.511,.14,reg);
    label(k,T,truckPlate,'F',[-2.524,.487,0],.398,.147,reg);
  }else{
    roadster(k,T,m,hurt,quality);
    k.box(trim,T,-2.213,.36,0,.046,.166,.476);
    label(k,T,privatePlate,'F',[-2.246,.36,0],.441,.128,reg);
    k.box(tire,T,2.195,.569,0,.071,.189,.518);
    label(k,T,privatePlate,'B',[2.238,.57,0],.477,.148,reg);
  }
}
