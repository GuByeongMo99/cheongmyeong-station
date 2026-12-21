// The disabled bus is a walk-around shell with cut wheel arches, a floor,
// seats, glazing fragments, folded doors and separate mirrors. The vehicle,
// its interior and the roadway use a common rigid frame on the broken span.
import {stock} from './stock.mjs';
import {roadVehicle} from './crossing-auto.mjs';
import {seeded} from './kit.mjs';
import {sin,cos,PI,plus,lerp,K,color,tone,age,steel,amber,ivory,
  char,tire,dark,lamp,red,glass,label} from './crossing-kit.mjs';
import {deck,slip,overhang,mount} from './crossing-road.mjs';
const blue=color(K.BODYWORK,[.026,.194,.368]);
const sky=color(K.BODYWORK,[.076,.336,.483]);
const upholstery=color(K.SEAT,[.063,.138,.151]);
const polish=color(K.IRON,[.514,.493,.447]);
const ink=color(K.SIGN,[.006,.013,.013]);
const plate=color(K.PAINT,[.766,.341,.016]);
const lampAmber=color(K.LENS,[.71,.164,.014]);
const lettering=color(K.SIGN,[.024,.054,.093]);
const fleet=color(K.INSTRUMENT,[.391,.289,.036]);
const spare=color(K.TIN,[.126,.128,.126]);
const greys=[color(K.PAINT,[.457,.423,.378]),color(K.PAINT,[.093,.106,.117]),
  color(K.PAINT,[.315,.332,.338]),color(K.PAINT,[.268,.055,.026]),color(K.PAINT,[.082,.117,.096])];
const axle=[-3.077,2.947];
function bus(k,T){
  const {tube,box,quad,beam}=k,r=seeded(10281);
  const {casing}=stock(k);
  const pane=(m,a,b,c,d,damage=0)=>{
    // A few panes retain safety glass. The torn opening in a broken one
    // is a real hole through which the seating and aisle are visible.
    if(!damage){quad(m,a,b,c,d);return}
    const border=[a,b,c,d],edge=[];
    const target=lerp(lerp(a,b,.5),lerp(c,d,.5),.51);
    for(let j=0;j<4;j++)for(let i=0;i<6;i++)edge.push(lerp(border[j],border[(j+1)%4],i/6));
    const inner=edge.map(p=>lerp(p,target,(.03+r()**1.1*.341)*damage));
    for(let i=0;i<edge.length;i++){
      const j=(i+1)%edge.length;
      quad(m,edge[i],edge[j],inner[j],inner[i]);
      if(r()>.56)k.triangle(tone(lamp,.581),inner[i],inner[j],lerp(inner[i],target,.027));
    }
  };
  function duct(m,x,y,s,d,h,w,n){
    box(dark,T,x,y,s,d,h,w);
    for(let i=0;i<n;i++)box(m,T,x,y+h*((i+.41)/n-.5),s,d+.011,h*.357/n,w+.009);
  }
  function wheel(x,sg){
    const z=sg*1.075,y=.477;
    const concentric=(s1,s2,w0,w1,m,n=16)=>tube(m,T(x,y,z+s1*sg),T(x,y,z+s2*sg),w0,w1,n,true);
    concentric(-.198,.103,.472,.471,tire,20);
    concentric(.101,.159,.473,.427,tire,20);
    concentric(.153,.171,.33,.326,polish);
    concentric(.168,.184,.298,.286,age);
    concentric(.182,.213,.206,.153,steel);
    concentric(.208,.226,.117,.106,age,8);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      tube(tire,T(x+.247*cos(a),y+.247*sin(a),z+.183*sg),T(x+.247*cos(a),y+.247*sin(a),z+.198*sg),.038,.034,5,true);
      if(sg>0)tube(steel,T(x+.14*cos(a),y+.14*sin(a),z+.204*sg),T(x+.14*cos(a),y+.14*sin(a),z+.224*sg),.022,.02,5,true);
    }
    box(tire,T,x+.513,.294,z,.024,.346,.328);
  }
  // Running gear, front recovery eye and transverse floor beams.
  box(dark,T,0,.536,0,10.12,.391,1.456);
  const chassis=tone(spare,.621);
  for(const side of [-1,1]){
    box(chassis,T,-.056,.437,.749*side,10.012,.253,.124);
    box(tone(age,.396),T,-.058,.293,.749*side,9.936,.067,.172);
    tube(tone(steel,.462),T(-4.96,.577,.825*side),T(4.838,.577,.825*side),.063,.062,6);
    for(let j=0;j<12;j++)box(chassis,T,-4.911+j*.873,.543,.931*side,.096,.263,.358);
    for(const d of [-4.211,4.238]){
      box(steel,T,d,.459,side*.939,1.083,.279,.332);
      for(const x of [-.34,.34])box(age,T,d+x,.437,side*.94,.052,.323,.361);
    }
  }
  for(const d of [-4.657,-3.619,-2.52,-1.307,-.025,1.383,2.394,3.606,4.811]){
    box(tone(steel,.43),T,d,.326,0,.094,.092,1.547);
  }
  for(const x of axle){
    box(tone(tire,.768),T,x,.986,0,1.068,.118,2.425);
    tube(age,T(x,.493,-1.155),T(x,.493,1.155),.126,.126,8);
    tube(chassis,T(x,.417,-.275),T(x,.417,.275),.234,.234,8,true);
    for(const side of [-1,1])for(const offset of [-.656,.656]){
      tube(chassis,T(x,.376,.792*side),T(x+offset,.624,.874*side),.073,.058,7);
    }
    for(const side of [-1,1])wheel(x,side);
  }
  box(tone(tire,1.442),T,0,.843,0,10.571,.117,1.563);
  for(const [lo,hi] of [[-5.202,axle[0]-.51],[axle[0]+.51,axle[1]-.51],[axle[1]+.51,5.202]]){
    box(tone(steel,.348),T,(lo+hi)/2,.749,0,hi-lo,.118,2.356);
  }
  for(const side of [-1,1]){
    const z=side*1.233,pos=side>0;
    // The wheel-arch throat remains open down to the rubber.
    const skirt=(x,h)=>T(x,h,z);
    const panels=[-5.213,axle[0]-.548,axle[0]+.548,axle[1]-.548,axle[1]+.548,5.213];
    for(let j=0;j<panels.length-1;j++){
      const a=panels[j],b=panels[j+1];
      if(j%2===0){
        quad(blue,skirt(a,.339),skirt(b,.339),skirt(b,1.117),skirt(a,1.117));
        box(tone(blue,.491),T,(a+b)*.5,.383,z,(b-a)-.007,.093,.038);
        box(tone(blue,.78),T,(a+b)*.5,.459,z,(b-a)-.011,.058,.028);
      }else{
        const x=(a+b)*.5;
        const rim=Array.from({length:12},(_,i)=>skirt(x-.548*cos(i*PI/11),.491+.548*sin(i*PI/11)));
        for(let i=1;i<rim.length;i++){
          const j0=x-.548*cos((i-1)*PI/11),j1=x-.548*cos(i*PI/11);
          quad(blue,rim[i-1],rim[i],skirt(j1,1.117),skirt(j0,1.117));
        }
        k.string(tire,[skirt(a,.341),...rim,skirt(b,.341)],.037,5);
      }
    }
    box(blue,T,0,1.251,z,10.425,.269,.041);
    box(ivory,T,0,1.427,z,10.428,.116,.063);
    box(amber,T,0,1.509,z,10.424,.053,.059);
    box(sky,T,0,1.565,z,10.425,.074,.05);
    box(tire,T,0,1.613,z,10.424,.079,.07);
    box(blue,T,0,2.792,z,10.419,.166,.06);
    box(ivory,T,0,2.929,z-.017*side,10.418,.151,.077);
    box(tire,T,0,2.721,z+.007*side,10.402,.044,.045);
    box(steel,T,0,2.846,z+.042*side,10.436,.023,.073);
    const intervals=!pos?[-5.19,-4.063,-3.073,-1.63,-.116,1.32,2.592,3.859,5.191]:
      [-5.19,-4.09,-2.451,-.967,.517,2.078,3.618,5.191];
    for(let j=0;j<intervals.length;j++){
      const x=intervals[j];
      box(j===0||j===intervals.length-1?blue:tire,T,x,2.154,z,.067,1.123,.107);
      if(!j)continue;
      const a=intervals[j-1]+.027,b=x-.028,mid=(a+b)*.5;
      if(!pos&&(j===1||j===5)){
        // The right-hand passenger doors are opposite the driver's seat.
        box(tire,T,mid,1.521,z-.051,b-a,2.36,.068);
        for(const u of [-1,1]){
          const center=mid+u*(b-a)*.249;
          const half=(b-a)*.223;
          box(tone(blue,.759),T,center,1.536,z-.091,2*half,2.236,.034);
          for(const [lo,hi] of [[.552,1.218],[1.389,2.526]]){
            box(tire,T,center,(lo+hi)*.5,z-.113,2*half-.046,hi-lo+.068,.022);
            pane(glass,T(center-half+.058,lo,z-.141),T(center+half-.058,lo,z-.141),T(center+half-.058,hi,z-.141),T(center-half+.058,hi,z-.141));
          }
        }
        box(steel,T,mid,.318,z-.071,b-a,.058,.149);
        continue;
      }
      const at=(x,y)=>T(x,y,z-.004*side);
      const bad=pos&&(j===4||j===6)||!pos&&j===7;
      pane(tone(glass,.86+.33*r()),at(a,1.634),at(b,1.634),at(b,2.701),at(a,2.701),bad?1.25:0);
      if(j>1){
        box(tire,T,mid,2.462,z+.012*side,b-a,.042,.025);
        box(tire,T,mid,2.59,z+.009*side,.042,.241,.036);
        box(steel,T,mid-.039,2.475,z+.021*side,.128,.032,.017);
      }
      if(j===2&&pos)label(k,T,ink,'R',[mid,2.279,z+.041],b-a-.059,.237,'route');
    }
    for(const x of [-3.859,-2.039,-.477,1.56,2.138,3.831,4.837]){
      box(tone(blue,.478),T,x,.906,z+.011*side,.015,.758,.021);
      box(steel,T,x+.128,1.067,z+.042*side,.13,.04,.032);
      if(x< -3||x>3)box(lampAmber,T,x,.597,z+side*.033,.148,.071,.047);
    }
    for(let i=0;i<10;i++)box(tone(tire,.871),T,4.371,.58+.051*i,z+.016*side,1.32,.019,.058);
    label(k,T,lettering,pos?'R':'L',[-1.258,.854,z+.073*side],1.768,.388,'side');
    label(k,T,lettering,pos?'R':'L',[2.012,.883,z+.073*side],.531,.372,'unit');
    for(let j=0;j<6;j++)box(lampAmber,T,-4.942+j*1.974,2.939,z+.027*side,.14,.057,.049);
  }
  // Rounded roof corners, weather-sealed vents and rooftop air conditioner.
  const roof=[[-1.26,2.964],[-1.203,3.077],[-1.064,3.129],[-.724,3.178],[.724,3.178],[1.064,3.129],[1.203,3.077],[1.26,2.964]];
  const end=x=>roof.map(([s,y])=>T(x,y,s));
  k.strip(ivory,end(-5.187),end(5.18));
  box(tone(steel,.706),T,0,3.025,0,10.364,.034,2.286);
  casing(tone(ivory,.863),T,.694,3.213,0,4.184,.172,1.802,.076,.029,2);
  casing(ivory,T,.733,3.344,0,3.88,.169,1.736,.072,.034,2);
  for(const side of [-1,1])for(let j=0;j<11;j++){
    box(tone(steel,.447),T,1.701+j*.076,3.335,.87*side,.043,.103,.021);
  }
  for(const x of [-.725,.259,1.248]){
    for(const side of [-1,1])tube(tire,T(x,3.419,.401*side),T(x,3.446,.401*side),.357,.357,11,true);
  }
  for(const x of [-3.194,3.83]){
    box(tire,T,x,3.177,0,.913,.053,.963);
    box(ivory,T,x,3.229,0,.836,.082,.881);
  }
  for(const side of [-1,1]){
    const s=1.056*side,w=1.254*side;
    for(const [a,b,y,h,m] of [[-5.405,-5.209,.372,1.626,blue],[-5.25,-5.21,1.624,2.734,tire],
      [-5.25,-5.21,2.734,3.074,sky],[5.402,5.21,.376,1.62,blue],[5.34,5.21,1.621,2.676,tire],[5.34,5.21,2.676,3.054,ivory]]){
      quad(m,T(a,y,s),T(b,y,w),T(b,h,w),T(a,h,s));
    }
  }
  // Cab. Windscreen on the driver's side has burst inward, revealing the
  // wheel, ticket reader, grab poles and the seat backs behind them.
  const screen=(s,v)=>T(-5.424+.185*v,1.206+1.489*v,s);
  box(tire,T,-5.246,2.801,0,.181,.472,2.213);
  label(k,T,ink,'F',[-5.349,2.856,0],2.051,.377,'route');
  box(ivory,T,-5.194,3.088,0,.139,.143,2.039);
  box(blue,T,-5.207,3.024,0,.216,.062,2.215);
  box(blue,T,-5.245,.776,0,.32,.879,2.161);
  box(tone(blue,.647),T,-5.331,.394,0,.216,.233,2.298);
  box(tire,T,-5.442,.476,0,.032,.08,2.241);
  box(tone(blackBlue(),.81),T,-5.416,1.104,0,.037,.194,2.137);
  box(amber,T,-5.422,1.003,0,.041,.051,2.13);
  box(ivory,T,-5.422,.932,0,.041,.093,2.131);
  duct(spare,-5.422,.73,0,.048,.268,1.137,6);
  for(const h of [.591,.862])box(polish,T,-5.456,h,0,.019,.018,1.184);
  for(const s of [-.572,-.38,.38,.572])box(tone(steel,.67),T,-5.449,.735,s,.023,.241,.033);
  for(const s of [-.433,.433]){
    tube(steel,T(-5.431,.377,s),T(-5.478,.377,s),.078,.067,8,true);
    tube(tire,T(-5.478,.377,s),T(-5.486,.377,s),.041,.044,8,true);
  }
  for(const s of [-1.075,0,1.075])beam(tire,screen(s,0),screen(s,1),s===0?.039:.119,.098);
  for(const side of [-1,1]){
    const a=side*.014,b=side*1.068;
    if(side>0)pane(glass,screen(a,0),screen(b,0),screen(b,1),screen(a,1),1.137);
    else quad(glass,screen(a,0),screen(b,0),screen(b,1),screen(a,1),[0,0,1,1]);
    const blade=(s,v)=>plus(screen(s*side,v),[-.043,0,0]);
    const tip=blade(.987,side<0?.428:.091),toe=blade(.261,.066);
    const pivot=blade(.591,-.017),elbow=blade(.752,.048);
    const catchpoint=lerp(toe,tip,.533);
    tube(steel,T(-5.421,1.181,.591*side),pivot,.046,.043,7,true);
    k.string(tire,[pivot,elbow,catchpoint],.015,5);
    tube(dark,toe,tip,.017,.017,5);
    tube(steel,lerp(toe,tip,.382),lerp(toe,tip,.672),.024,.022,4);
    box(tire,T,-5.423,.728,.868*side,.064,.281,.493);
    for(const z of [.751,.96]){
      const broken=z>.8&&side===1;
      const local=offset=>T(-5.449-offset,.732,z*side);
      tube(tone(polish,.793),local(0),local(.035),.107,.099,13,true);
      tube(tire,local(.034),local(.043),.094,.089,13,true);
      if(!broken){
        tube(z<.9?lamp:lampAmber,local(.041),local(.067),.084,.074,13,true);
        for(let i=-2;i<=2;i++)box(tone(z<.9?lamp:lampAmber,.62),T,-5.519,.732,z*side+.027*i,.006,.102,.008);
      }else{
        tube(steel,local(.04),local(.048),.047,.041,9,true);
        tube(lamp,local(.047),local(.071),.025,.017,6,true);
        k.string(char,[local(.041),T(-5.531,.664,.964),T(-5.515,.533,1.001)],.012,4);
        box(tone(lampAmber,.73),T,-5.527,.494,1.002,.063,.092,.052);
      }
    }
    box(steel,T,-5.459,.566,.838*side,.047,.063,.417);
    box(tire,T,-5.445,.391,.814*side,.065,.094,.279);
    box(tone(lamp,.341),T,-5.481,.395,.814*side,.024,.063,.217);
    const arm=[T(-5.178,2.857,side*1.168),T(-5.434,2.847,side*1.413),T(-5.684,2.67,side*1.49),T(-5.684,2.433,side*1.49)];
    k.string(steel,arm,.029,6);
    casing(tire,T,-5.686,2.331,side*1.489,.116,.364,.211,.057,.029,2);
    casing(polish,T,-5.623,2.338,side*1.489,.019,.324,.181,.043,.006,2,null,false);
    box(red,T,5.412,.987,side*.993,.055,.478,.078);
    box(lampAmber,T,5.421,.793,side*.993,.061,.113,.081);
  }
  // Thin branching tension cracks remain on the unbroken laminated pane.
  const fissure=tone(lamp,.341);
  const mark=(s,t)=>plus(screen(s,t),[-.0048,0,0]);
  const hit=mark(-.768,.681);
  for(let i=0;i<10;i++){
    const a=i*.628319+.394*r(),d=.061+.076*r();
    const kink=mark(-.768+cos(a)*d,.681+sin(a)*d*.678);
    const tip=mark(-.768+cos(a+.123)*d*1.913,.681+sin(a+.145)*d*1.296);
    const last=lerp(hit,kink,.797);
    k.string(fissure,[hit,kink,tip],.0039,3);
    k.tube(fissure,last,plus(last,[0,.056*sin(a+.959),.056*cos(a+.959)]),.0038,.0009,3);
  }
  box(plate,T,-5.487,.434,0,.026,.219,.506);
  label(k,T,fleet,'F',[-5.505,.434,0],.486,.197,'bus');
  box(blue,T,5.309,.89,0,.202,1.124,2.094);
  duct(steel,5.43,.912,0,.048,.586,1.695,8);
  box(tire,T,5.269,2.071,0,.16,1.308,2.094);
  box(glass,T,5.361,2.074,0,.036,.96,1.961);
  box(ivory,T,5.289,2.919,0,.112,.387,2.106);
  casing(tire,T,5.367,2.478,0,.074,.2,.478,.025,.012,1);
  label(k,T,color(K.SIGN,[.148,.019,.007]),'B',[5.409,2.479,0],.447,.171,'step');
  box(blue,T,5.247,.364,0,.369,.26,2.246);
  for(const side of [-1,1]){
    for(let j=0;j<9;j++){
      if(side<0&&(j===4||j===5))continue;
      const x=-3.587+j*.946,s=.797*side;
      casing(tone(upholstery,.66),T,x,1.089,s,.461,.131,.526,.058,.031,1);
      casing(upholstery,T,x+.221,1.431,s,.135,.658,.513,.083,.037,2);
      tube(tire,T(x,.862,s),T(x,1.08,s),.071,.055,6);
      tube(tone(steel,.69),T(x+.201,1.791,s-.208),T(x+.201,1.791,s+.208),.024,.024,6);
      tube(amber,T(x+.303,1.129,.519*side),T(x+.303,3.029,.519*side),.024,.024,5);
      tube(steel,T(x+.21,1.096,.591*side),T(x+.305,1.148,.519*side),.036,.036,5);
      tube(steel,T(x+.305,2.975,.519*side),T(x+.305,3.022,.519*side),.054,.054,6);
    }
    tube(steel,T(-4.058,2.64,.589*side),T(4.397,2.64,.589*side),.026,.026,5);
  }
  box(tone(tire,.491),T,-4.969,1.257,.372,.627,.26,1.309);
  casing(blackBlue(),T,-4.322,1.497,.733,.221,.798,.62,.091,.039,2);
  casing(blackBlue(),T,-4.327,1.969,.733,.133,.192,.34,.078,.044,2);
  const steering=angle=>T(-4.837+.123*sin(angle),1.537+.146*sin(angle),.697+.193*cos(angle));
  const hub=T(-4.837,1.537,.697);
  tube(steel,T(-4.98,1.316,.697),hub,.056,.041,7,true);
  for(let i=0;i<14;i++){
    const angle=i*PI/7;
    tube(tire,steering(angle),steering(angle+PI/7),.019,.019,5);
    if(i%5===0)tube(tire,steering(angle),hub,.023,.031,5);
  }
  box(amber,T,-4.065,1.36,-.355,.184,.254,.251);
  tube(amber,T(-4.065,.713,-.355),T(-4.065,2.963,-.355),.026,.026,5);
}
function blackBlue(){return color(K.TIN,[.035,.063,.088])}
export const BUS_BODY=[75.631,7.177,-.201];
export const vehicles=[
  [deck,48,-5.134,.333,0,1],[deck,55,2.58,-.082,2,0],
  [slip,64.524,-1.646,.272,3,0],[slip,73.113,-4.624,-.378,0,1],[slip,83.734,2.035,-.074,1,0],
  [slip,89.241,-5.43,.496,2,0],[overhang,114.117,3.871,.271,3,0],[overhang,121.611,-3.101,-.121,1,0],
  [overhang,130.885,-6.004,.092,0,1],[deck,143.204,5.221,.106,2,0],
  [deck,151.042,-2.095,PI+.014,2,0],[deck,156.228,-2.381,PI-.17,0,1],
  [deck,174.216,1.978,.076,1,0],[deck,178.587,6.049,-.082,4,1],
  [deck,197.938,-4.947,PI+.071,2,0],[deck,226.477,-5.615,PI+.341,4,0],
  [deck,236.434,1.893,-.05,0,0],[deck,261.538,1.948,.168,0,1],
  [deck,290.651,2.405,.019,3,0],[deck,295.349,4.277,.036,2,0]
];
export function crossingTraffic(k){
  bus(k,mount(slip,...BUS_BODY));
  // The road still bears the traces of traffic in both directions.
  for(const [i,[surface,d,s,angle,index,van]] of vehicles.entries()){
    if(surface===overhang&&d===114.117)k.chunk('Route 712 • east traffic');
    roadVehicle(k,mount(surface,d,s,angle),greys[index],!!van,index===3,d>109&&d<140,i);
  }
  k.chunk('Stalled traffic • west lanes');
}
