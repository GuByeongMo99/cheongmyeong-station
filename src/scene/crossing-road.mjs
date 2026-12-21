import {serviceGallery} from './approach-wall.mjs';
import {seeded} from './kit.mjs';
import {clamp,TAU,PI,cos,sin,hypot,plus,minus,mul,lerp,cross,norm,body,frame,
  K,color,tone,stone,dry,tar,age,steel,amber,slate,char,tire,lamp,red,label} from './crossing-kit.mjs';

const fall=.39;
const slope=(41+.14*76)/195;
const curveStart=57,entry=Math.atan(-.14),radius=20;
const curveEnd=curveStart-radius*(PI/2-entry);
const endingD=curveStart-radius*(1-sin(entry));
// The approach bends back along the station's existing flood wall. Before
// the east pier, d measures arclength, not the horizontal X coordinate.
export const direction=d=>d<curveStart?Math.min(PI/2,entry+(curveStart-d)/radius):
  Math.atan(-.14+(.14+slope)*clamp((d-100)/50));
export function station(d){
  if(d<curveStart)return -18.12+radius*(cos(direction(d))-cos(entry))+Math.min(0,d-curveEnd);
  return -17-.14*(d-49)+(.14+slope)*clamp((d-100)/50)*(d-100-25*clamp((d-100)/50));
}
export function deckHeight(d){
  const t=clamp((curveEnd-d)/94);
  const dip=clamp((-96-d)/124);
  return 14-4.788*t*t*(3-2*t)-9.61*dip*dip*(3-2*dip);
}
export function deck(d,y,s){
  const a=direction(d);
  const away=d>=curveStart?d:endingD+radius*(1-sin(a));
  return [away-sin(a)*s,deckHeight(d)+y,station(d)+cos(a)*s];
}
// Same 4.2% crossfall on the bus and all fragments of the slipping deck.
export const slip=(d,y,s)=>deck(d,y-fall*(d-60)-.042*s,s);
export const overhang=(d,y,s)=>deck(d,y-.17*(135-d)+.002*(d-135)*s,s);
export function mount(surface,d,s,turn=0,lift=0){
  const o=surface(d,lift,s);
  const D=norm(minus(surface(d+.05,lift,s),o));
  const Y=norm(cross(minus(surface(d,lift,s+.05),o),D)),S=cross(D,Y);
  return frame(o,plus(mul(D,cos(turn)),mul(S,sin(turn))),Y,minus(mul(S,cos(turn)),mul(D,sin(turn))));
}
export const SHORE=[-320,14,-24];
const stripe=color(K.MARK,[.686,.642,.536]);
const faded=color(K.MARK,[.63,.314,.039]);
const trough=color(K.TIN,[.155,.237,.217]),zinc=color(K.IRON,[.374,.367,.327]);
const grey=color(K.PAINT,[.193,.19,.177]);
const enamel=color(K.SIGN,[.017,.172,.139]);

function platform(k,T,start,end,r,near=false){
  const {quad,box,tube}=k;
  const onLand=T===deck&&end<=22;
  const outside=d=>d>60&&d<92;
  const segments=Math.ceil((end-start)/(near?(start<41?1.74:2.8):5.6));
  const points=Array.from({length:segments+1},(_,i)=>start+(end-start)*i/segments);
  function stretch(m,a,b,f,g){
    quad(m,T(a,...f),T(b,...f),T(b,...g),T(a,...g));
  }
  function profile(m,a,b,corners,close=true){
    for(let f=close?0:1;f<corners.length;f++)stretch(m,a,b,corners[(f+corners.length-1)%corners.length],corners[f]);
  }
  function transverse(d,mat,seq){
    for(let i=2;i<seq.length;i++)k.triangle(mat,T(d,...seq[0]),T(d,...seq[i-1]),T(d,...seq[i]));
  }
  const side=[[-.48,-8.1],[-.052,-8.1],[-.052,8.1],[-.48,8.1]];
  const lane=[[-.054,-7.715],[0,-7.715],[0,7.715],[-.054,7.715]];
  const girders=[-4.98,0,4.98].map(s=>[[-.479,s-1.72],[-1.78,s-1.31],[-1.9,s-1.29],[-1.9,s+1.29],[-1.78,s+1.31],[-.479,s+1.72]]);
  for(const d of [start,end]){
    transverse(d,stone,side);transverse(d,tar,lane);
    if(!onLand)for(const g of girders)transverse(d,tone(trough,.61),g);
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],mid=(a+b)*.5;
    profile(stone,a,b,side);
    profile(tar,a,b,lane,false);
    // At the eastern end of the highway the fill runs directly beneath
    // the road. No box girders, bearings or bracing are buried in it.
    if(!onLand)for(const g of girders)profile(trough,a,b,g,false);
    const hand=near||r()>.12;
    if(!near&&!onLand){
      for(const s of [-4.98,0,4.98])for(const sign of [-1,1]){
        const z=s+1.279*sign;
        stretch(tone(steel,.418),a,b,[-1.861,z+.098*sign],[-1.941,z+.096*sign]);
        stretch(tone(steel,.531),a,b,[-1.941,z+.096*sign],[-1.936,z-.107*sign]);
      }
      for(const z of [7.013,7.259])tube(z>7.1?age:zinc,T(a,-.731,z),T(b,-.731,z),.092,.092,5);
    }
    if(near&&mid>28){
      // Continuous lower flanges and a pair of high drain lines. Segments
      // follow the same bend, so a hanger actually meets the tube it carries.
      for(const s of [0,4.98]){
        for(const side of [-1,1]){
          const w=s+1.288*side;
          profile(tone(steel,.448),a,b,[[-1.872,w-.092],[-1.872,w+.092],[-1.942,w+.092],[-1.942,w-.092]]);
          stretch(tone(age,.53),a,b,[-.491,s+1.81*side],[-.491,s+1.441*side]);
        }
      }
      for(const z of [7.013,7.212]){
        const t=z>7.1?age:tone(trough,.622);
        tube(t,T(a,-.703,z),T(b,-.703,z),.082,.082,6);
      }
    }
    for(const sign of [-1,1]){
      for(const [s,m,w] of [[.678,faded,.16],[7.501,stripe,.138]]){
        stretch(m,a,b,[.009,s*sign-w*.5],[.009,s*sign+w*.5]);
      }
      const skip=(T===slip&&sign===1&&mid>63)||(T===overhang&&mid<114+sign*4);
      if(skip)continue;
      const dw=j=>[j[0],j[1]*sign];
      const rail=[[-.048,7.682],[.212,7.682],[.406,7.847],[.683,7.847],[.701,7.882],[.701,8.1],[-.049,8.1]].map(dw);
      profile(i%3===0?stone:dry,a,b,rail,false);
      // A continuous cast curb only has two caps. Adjacent segments
      // share a cross-section, including on the curve.
      if(i===1||T===overhang&&a<114+sign*4)transverse(a,stone,rail);
      if(i===segments||T===slip&&sign===1&&b>63)transverse(b,stone,rail);
      if(!hand||outside(mid)&&mid>84)continue;
      for(const h of [.79,1.019]){
        const m=h>.9?zinc:slate;
        const w=h>.9?.069:.046;
        profile(m,a,b,[[h-w,7.938],[h+w,7.938],[h+w,8.041],[h-w,8.041]].map(dw));
      }
    }
    if(T!==slip||mid<85){
      profile(tone(dry,.78),a,b,[[-.015,-.243],[.18,-.243],[.46,-.117],[.846,-.094],[.846,.094],[.46,.117],[.18,.243],[-.015,.243]],false);
    }
    for(const sign of [-1,1]){
      if(sign<0&&!near)continue;
      if(T===slip&&mid>76&&sign>0)continue;
      tube(age,T(a,-.376,8.167*sign),T(b,-.376,8.167*sign),.083,.083,5);
    }
  }
  for(let j=0;j<segments;j++){
    const a=points[j],b=points[j+1],d=a+(b-a)*.36;
    if(d>88&&d<112)continue;
    for(const sign of [-1,1]){
      const side=sign*8.016;
      if(T===slip&&sign>0&&d>63||T===overhang&&d<114+sign*4)continue;
      box(zinc,T,d,.863,side,.112,.379,.113);
      box(steel,T,d,.128,8.118*sign,.089,1.074,.056);
      if(sign>0||near){
        box(amber,T,d,.18,8.163*sign,.12,.083,.048);
        if(onLand)continue;
        const x=6.323*sign;
        box(tone(trough,.728),T,d,-1.098,x,.167,1.228,.238);
        k.beam(steel,T(d,-.48,7.69*sign),T(d,-1.793,6.196*sign),.117,.101);
        box(tone(steel,.76),T,d,-1.89,x,.282,.082,.269);
        if(near&&d>28&&sign>0){
          box(tone(age,.613),T,d,-.701,6.966,.083,.061,.761);
          box(tone(zinc,.666),T,d,-.671,7.327,.068,.375,.055);
          box(tone(age,.61),T,d,-.546,7.671,.218,.115,.401);
          const rib=tone(trough,.59+.17*(j%3));
          k.beam(rib,T(d,-.488,6.701),T(d,-1.845,6.297),.109,.126);
          k.triangle(steel,T(d,-.492,7.831),T(d,-.492,7.61),T(d,-.738,7.415));
          box(rib,T,d,-1.936,4.98,.042,.079,2.412);
          if(j%5===1){
            box(tone(age,.527),T,d,-1.976,4.98,.656,.08,.891);
            box(tone(steel,.721),T,d,-2.021,4.98,.529,.032,.729);
            for(const u of [-.2,0,.2])for(const v of [-.29,.29])tube(
              age,T(d+u,-2.023,4.98+v),T(d+u,-2.063,4.98+v),.037,.037,5,true);
          }
        }
      }
    }
    if(!onLand&&j%2===1)box(tone(trough,.667),T,d,-1.067,0,.233,.926,14.47);
  }
  for(let m=start+.4;m<end-3;m+=7.5)for(const sign of [-1,1]){
    if(T===slip&&r()<.39)continue;
    stretch(stripe,m,m+2.87,[.009,(4.13-.069)*sign],[.009,(4.13+.069)*sign]);
  }
  for(let d=start+2;d<end;d+=14.3){
    box(tire,T,d,.007,0,.066,.015,15.4);
    if(onLand)continue;
    box(tone(grey,.57),T,d+.012,-.61,0,.15,.271,15.76);
    for(const side of [-1,1]){
      const cur=d+side*.38;
      tube(age,T(cur,.58,8.115*side),T(cur,-.891,8.115*side),.103,.103,6);
      tube(age,T(cur,-.88,8.11*side),T(cur,-1.09,7.85*side),.098,.103,6);
    }
  }
}

function pier(k,d,collapsed=false,pylon=false){
  const {box,tube}=k;
  const base=body(deck(d,-14,0),direction(d));
  const stem=(m,s,w,halfDepth,bottom,top,flare=0)=>{
    const ring=[[-.77,-1],[.77,-1],[1,-.707],[1,.707],[.77,1],[-.77,1],[-1,.707],[-1,-.707]];
    const fan=(y,g)=>ring.map(([i,j])=>base(i*(halfDepth+g),y,s+j*(w+g)));
    const low=fan(bottom,0),high=fan(top,flare);
    k.strip(m,low,high,true);
    for(let j=2;j<low.length;j++){
      k.triangle(m,low[0],low[j-1],low[j]);
      k.triangle(m,high[0],high[j],high[j-1]);
    }
  };
  stem(tone(stone,.626),0,pylon?11.71:8.519,pylon?5.15:3.66,-.09,2.57);
  stem(tone(stone,.728),0,pylon?11.639:8.473,pylon?5.123:3.596,2.57,2.83,-.198);
  for(const side of [-1,1]){
    const s=side*(pylon?8.93:4.85);
    const w=pylon?1.914:1.116,top=collapsed?(side<0?7.95:5.83):9.123;
    const depth=pylon?2.65:1.43;
    if(!collapsed)stem(stone,s,w,depth,2.824,top);
    if(collapsed){
      // Continue the pier itself into a fractured shell. The concrete skin
      // tears away before the core. No intact cap is left across the break.
      const r=seeded(76908+side),edge=[],cut=[],breccia=[],inside=[];
      const n=22;
      for(let j=0;j<n;j++){
        const a=j*TAU/n,dx=cos(a),dz=sin(a);
        const k=1/Math.max(Math.abs(dx),Math.abs(dz),.759*(Math.abs(dx)+Math.abs(dz)));
        const x=dx*k*depth,z=dz*k*w,fracture=.32*sin(a*3+side)+.211*cos(5*a)+.38*(r()-.5);
        edge.push(base(x,2.821,s+z));
        cut.push(base(x,top-.683+fracture,s+z));
        breccia.push(base(x*(.723+.281*r()),top-.229+.931*fracture+.332*r(),s+z*(.714+.31*r())));
        inside.push(base(x*.494,top+.184+.456*fracture+.342*r(),s+.421*z));
      }
      const p=base(-.082,top+.069,s+.149);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        k.quad(stone,edge[i],edge[j],cut[j],cut[i]);
        k.triangle(tone(dry,.65+.41*r()),cut[i],breccia[i],cut[j]);
        k.triangle(tone(stone,.53+.59*r()),breccia[i],breccia[j],cut[j]);
        k.triangle(tone(dry,.59+.438*r()),breccia[i],inside[i],breccia[j]);
        k.triangle(tone(stone,.494+.49*r()),breccia[j],inside[i],inside[j]);
        k.triangle(tone(dry,.416+.391*r()),inside[i],inside[j],p);
      }
      for(let i=0;i<26;i++){
        const t=TAU*i/26+r()*.109,dx=1.083*cos(t),z=.817*sin(t)+s,l=.37+1.39*r();
        const a=base(dx,top-1.24,z),b=base(dx,top+.21*r(),z);
        const c=base(dx+.236*sin(6*t),top+.491*l,z-.173*r());
        const q=base(dx+(r()-.44)*1.267,top+l,z+.931*(r()-.51));
        k.string(tone(age,.367+.429*r()),[a,b,c,q],.013+r()*.016,4);
      }
      for(let i=0;i<11;i++){
        const o=base((r()-.5)*1.91,top+.09,(r()-.5)*1.43+s);
        const K=body(o,r()*TAU,(r()-.5)*1.3,(r()-.5)*.91);
        spall(k,K,tone(stone,.53+.36*r()),.321+r()*.361,.45+r()*.542,.341+r()*.34);
      }
    }else stem(dry,s,w+.005,depth+.005,top,10.537,pylon?.1:.793);
  }
  if(collapsed)return;
  box(stone,base,0,10.992,0,pylon?5.78:4.36,.93,pylon?21:14.8);
  box(dry,base,0,11.549,0,pylon?5.814:4.441,.195,pylon?21.1:14.94);
  for(const w of [-4.98,0,4.98])for(const i of [-1,1]){
    box(steel,base,i*1.29,11.72,w,1.04,.171,1.828);
    box(tire,base,i*1.29,11.886,w,.88,.198,1.652);
    box(tone(age,.6),base,i*1.29,12.033,w,1.16,.152,1.989);
  }
  // Corroded access ladder on the downstream face.
  if(d<260){
    const s=(pylon?8.93:4.85)+(pylon?1.914:1.116);
    for(const dx of [-.343,.343]){
      tube(age,base(dx,2.339,s+.16),base(dx,9.12,s+.16),.039,.039,6);
      for(const y of [3.4,5.9,8.33])tube(steel,base(dx,y,s-.05),base(dx,y,s+.188),.047,.047,5);
    }
    for(let i=0;i<18;i++)tube(zinc,base(-.35,2.68+i*.362,s+.16),base(.35,2.68+i*.362,s+.16),.026,.026,4);
  }
}

function light(k,T,d,sign,tilt=0,lift=0){
  const {tube}=k;
  const o=T(d,.534,7.941*sign);
  const axes=body(o,direction(d),tilt,lift);
  const steel=tone(zinc,.669),cord=tone(age,.816);
  tube(cord,axes(0,-.23,0),axes(0,.658,0),.155,.137,7);
  tube(steel,axes(0,.647,0),axes(0,6.341,0),.109,.062,7);
  for(const a of [.033,.351,.597])tube(zinc,axes(0,a,0),axes(0,a+.044,0),.173,.177,7);
  const arm=[[0,6.329,0],[0,6.76,-.078],[0,7.045,-.307],[0,7.121,-.571],[0,7.267,-1.794]];
  k.string(steel,arm.map(([x,y,z])=>axes(x,y,z*sign)),.053);
  // A die-cast lamp has a shallower crown and a narrower rolled lens.
  const rim=(y,w,l)=>Array.from({length:6},(_,j)=>axes(w*cos(j*TAU/6),y,(-2.034+l*sin(j*TAU/6))*sign));
  const a=rim(7.36,.074,.341),b=rim(7.221,.164,.519);
  const c=rim(7.172,.148,.424),e=rim(7.122,.089,.318);
  k.strip(steel,a,b,true);k.strip(char,b,c,true);k.strip(lamp,c,e,true);
  k.face(steel,a,norm(minus(axes(0,1,0),o)));
  k.face(lamp,e,norm(minus(o,axes(0,1,0))));
  tube(steel,axes(0,5.684,0),axes(0,7.18,-1.26*sign),.031,.031,4);
}

const LAST_SLAB=109.554;
function tower(k,d,tall,r){
  const pos=body([d,0,station(d)],direction(d));
  const {box,tube}=k;
  const throat=y=>9.238-.062*(y-11.4);
  const n=tall?10:8;
  for(const side of [-1,1]){
    const height=tall?58.16:53.31;
    const axis=(y,offset=0,dx=0)=>pos(dx,y,side*(throat(y)+offset));
    const ring=(y,expand=0)=>{
      const t=clamp((y-11.11)/46.5);
      const w=1.276-.419*t+expand,l=2.202-.711*t+expand;
      return [[-l,-w+.27],[-l+.308,-w],[l-.308,-w],[l,-w+.27],[l,w-.27],[l-.308,w],[-l+.308,w],[-l,w-.27]].map(([x,s])=>axis(y,s,x));
    };
    for(const [start,end,m] of [[11.53,16.61,stone],[16.61,17.21,tone(steel,.511)],[17.21,34.148,dry],[34.148,35.225,stone],[35.225,height-.872,dry],[height-.872,height,stone]]){
      const a=ring(start),b=ring(end);
      k.strip(m,a,b,true);
      if(end===height)for(let j=2;j<8;j++)k.triangle(m,b[0],b[j-1],b[j]);
    }
    for(const y of [17.158,34.069,height-.916])k.strip(steel,ring(y,.039),ring(y+.112,.039),true);
    for(const x of [-1,1]){
      tube(age,axis(17.17,.804,x*2.078),axis(height,.598,x*1.487),.051,.045,5);
      for(const y of [21,27,32,37,42,48])tube(steel,axis(y,.776,x*(2.19-.016*(y-14))),axis(y-.16,.776,x*(2.19-.016*(y-14))),.092,.11,5);
    }
    for(const i of [0,1]){
      const x=i===0?-1.16:1.16;
      tube(steel,axis(height-.334,0,x),axis(height+.61,0,x),.145,.132,6);
      tube(red,axis(height+.602,0,x),axis(height+.834,0,x),.157,.138,7,true);
    }
    const point=axis(height,0,-.37);
    tube(age,point,plus(point,[0,1.82,0]),.067,.031,5);
    for(const sign of [-1,1])for(let j=0;j<n;j++){
      const dist=8.25+j*(tall?4.136:5.288),reach=d+sign*dist;
      const top=height-14.8+1.376*j,foot=reach<135?overhang:deck;
      const B=foot(reach,.598,side*7.914),A=axis(top,.231,sign*(1.78-.023*j));
      // The outermost two anchor blocks on either edge went down with
      // the missing slab. Only the innermost snapped stay has a foot left.
      const footLost=reach<LAST_SLAB;
      const broken=footLost||tall&&sign<0&&j===7&&side===1;
      const length=hypot(...minus(B,A));
      const radius=tall?.084:.088;
      if(!broken){
        const slack=reach<135?.213+.11*r():.044+.107*r();
        const mid=lerp(A,B,.5);mid[1]-=slack;
        k.string(tone(zinc,.917+.133*r()),[A,mid,B],radius,5);
        tube(steel,A,lerp(A,B,1.3/length),.186,.131,6);
        tube(tone(zinc,.787),lerp(B,A,.006),lerp(B,A,2.232/length),.182,.102,6);
        tube(amber,lerp(B,A,1.437/length),lerp(B,A,1.866/length),.127,.115,6);
      }else{
        const tail=side*(1.7+.31*j),drift=j-7.87;
        const hanging=[A];
        for(let i=1;i<=7;i++){
          const t=i/7,h=14.521+r()*.04+j*2.23+side*drift*2.19;
          hanging.push(plus(A,[-(4.2+3.47*drift)*(1-(1-t)**4)-.95*t,-h*t,tail*(1-(1-t)**2)]));
        }
        k.string(tone(steel,.764),hanging,radius,5);
        const end=hanging.at(-1);
        for(const i of [-1,0,1]){
          const loose=plus(end,[.233*i,-1.192-.371*i,.213*i]);
          k.string(age,[end,loose,plus(loose,[.167*i,-.669,.091*i])],.021,3);
        }
        if(!footLost)k.string(age,[B,plus(B,[.82,.58,.28]),plus(B,[1.07,.926,.811]),plus(B,[1.337,.669,2.158]),plus(B,[1.215,-3.1,2.383])],.086,5);
      }
      if(!footLost)box(tone(steel,.622),foot,reach,.531,side*7.96,.87,1.097,.331);
    }
  }
  for(const y of [20.638,34.221]){
    const h=y<21?1.158:1.47;
    box(stone,pos,0,y,0,2.89,h,throat(y)*2-.96);
    box(tone(dry,.936),pos,0,y+h*.413,0,3.072,.263,throat(y)*2-1.38);
  }
  // The low connecting chord sits above the vehicle clearance envelope.
  // The open legs carry an access gallery high above the roadway.
  box(slate,pos,0,33.355,0,4.086,.218,throat(34)*2-.48);
  for(const side of [-1,1]){
    for(const y of [33.28,34.27])tube(steel,pos(2.063*side,y,-6.882),pos(2.063*side,y,6.882),.039,.039,5);
    for(let j=-6;j<=6;j++)tube(steel,pos(2.063*side,33.28,j),pos(2.063*side,34.28,j),.029,.029,4);
  }
  box(tone(steel,.689),pos,-1.58,34.42,0,.13,1.511,8.399);
  label(k,pos,enamel,'F',[-1.654,34.42,0],8.287,1.456,'bridge');
  for(const sign of [-1,1]){
    const y=21.912;
    box(tone(steel,.867),pos,-2.112,y,sign*throat(y),.097,1.257,1.884);
    label(k,pos,enamel,'F',[-2.179,y,sign*throat(y)],1.784,1.146,tall?'id':'address');
  }
}

function gantry(k,T,d,damage){
  const {tube,box}=k;
  const A=mount(T,d,0);
  const tilt=damage?-.131:0;
  const o=body(A(0,0,0),direction(d),tilt,damage?-.092:0);
  const frame=damage?tone(zinc,.716):zinc;
  for(const sign of [-1,1]){
    const s=sign*7.54;
    for(const i of [-.376,.376]){
      tube(frame,o(i,-1.246,s),o(i,6.783,s),.121,.12,7);
      box(tone(frame,.6),T,d+i,.078,s,.47,.172,.381);
    }
    for(let j=0;j<5;j++)tube(frame,o(-.376,j+1,s),o(.376,j+1,s),.061,.061,5);
  }
  for(const i of [-.376,.376])for(const y of [5.995,6.793]){
    tube(frame,o(i,y,-7.61),o(i,y,7.61),.103,.103,6);
    for(let j=0;j<15;j++){
      if(y>6)tube(tone(frame,.8),o(i,5.995+(j%2)*.798,j-7.5),o(i,6.793-(j%2)*.798,j-6.5),.039,.039,4);
      if(i>0)tube(frame,o(-i,y,j-7.5),o(i,y,j-7.5),.058,.058,4);
    }
  }
  for(const [s,w,h,key] of [[2.826,7.745,2.273,'river'],[-3.981,5.073,2.47,'riverBack']]){
    const E=damage&&s>0?body(o(-.964,6.164,s),direction(d),.121,-.212):body(o(-.506,6.306,s),direction(d),tilt,damage?-.092:0);
    box(tone(zinc,.742),E,.039,0,0,.077,h+.123,w+.123);
    label(k,E,enamel,'F',[-.019,0,0],w,h,key);
    for(const y of [-h*.38,0,h*.38])box(tone(steel,.861),E,.11,y,0,.092,.051,w);
    for(const j of [-1,1]){
      const z=w*.352*j;
      box(steel,E,.157,0,z,.14,h+.081,.08);
      tube(age,E(.157,h*.381,z),o(.381,6.745,s+z),.051,.043,5);
      tube(grey,E(-.018,h*.51,z),E(-.646,h*.511,z),.03,.03,5);
      box(steel,E,-.599,h*.564,z,.243,.159,.451);
      box(lamp,E,-.599,h*.524,z,.241,.124,.372);
    }
  }
}

function spall(k,T,material,l,h,w){
  // A chipped wedge with an offset crest. Scale it with the piece torn
  // from the slab rather than leaving intact cubes on the fractured edge.
  const q=(x,y,z)=>T(x*l,y*h,z*w);
  const foot=[q(-.49,-.61,-.28),q(.371,-.59,-.473),q(.448,-.523,.069),
    q(.147,-.499,.51),q(-.377,-.493,.238)];
  const face=[q(-.352,.191,-.209),q(.233,.293,-.319),q(.361,.283,.043),
    q(.143,.147,.348),q(-.368,.371,.223)];
  k.strip(material,foot,face,true);
  for(let i=0;i<5;i++)k.triangle(material,face[i],face[(i+1)%5],q(-.131,.579,.024));
  for(let i=2;i<5;i++)k.triangle(material,foot[0],foot[i-1],foot[i]);
}
function breakEnd(k,T,d,sign,r){
  const {box,triangle,tube}=k;
  // Cast-in-place sections spall differently from the steel webs. Keep
  // a matching jagged edge on the asphalt, concrete and bottom of the slab.
  const parts=32;
  const edges=Array.from({length:parts+1},(_,i)=>{
    const s=-8.093+i*16.186/parts;
    const ext=.158+.562*r()+.413*Math.cos(.963*s)+.224*Math.sin(s*6.81);
    return [d+sign*Math.max(.04,ext),s];
  });
  for(let i=1;i<=parts;i++){
    const [a,w]=edges[i-1],[b,v]=edges[i];
    const A=T(a,-.017,w),B=T(b,-.017,v),C=T(b-.09*sign,-.47,v),D=T(a-.09*sign,-.47,w);
    const core=T((a+b)*.5+sign*(r()-.2)*.231,-.214,(w+v)*.5);
    const m=tone(stone,.583+r()*.421);
    k.quad(tone(tar,.941),T(d-sign*.034,-.051,w),A,B,T(d-sign*.034,-.051,v));
    triangle(m,A,B,core);triangle(tone(m,.82),B,C,core);triangle(m,C,D,core);triangle(tone(m,.613),D,A,core);
    k.quad(tone(stone,.517),T(d-sign*.23,-.453,w),D,C,T(d-sign*.23,-.453,v));
    for(let j=0;j<2;j++){
      const u=w+(v-w)*r(),y=-.073-.216*j;
      const path=[T(d-.014*sign,y,u),T(a+.23*sign,y,u+.056*r()),T(a+(r()*.81+.26)*sign,y+(r()-.75)*.679,u+.29*(r()-.5))];
      k.string(age,path,.018+r()*.018,4);
    }
    for(let j=0;j<3;j++){
      const w0=w+r()*.49;
      const A=body(T(d-sign*(.02+2.32*r()**2),.029,w0),r()*PI,r()*.5,r()*.42);
      spall(k,A,tone(stone,.29+.67*r()),.09+.47*r(),.101+.13*r(),.122+.138*r());
    }
  }
  for(const s of [-4.98,0,4.98]){
    const end=d+sign*(1.52+.96*r());
    box(tone(steel,.351),T,d+.193*sign,-1.16,s,.395,.54,1.941);
    for(const a of [-1,1]){
      const z=s+1.314*a;
      const q=T(end,-.814-.491*r(),z+.475*r()*a);
      k.quad(tone(age,.763),T(d,-.612,z),T(d,-1.759,z),q,T(end-.51*sign,-.579,z+.43*r()*a));
      tube(age,T(d,-1.67,z),q,.047,.047,4);
      const bent=T(end+3.1*sign,-4.114,z+1.211*a);
      if(a>0)k.string(char,[T(d,-1.2,z),q,T(end+1.045*sign,-1.522,z+.79),bent],.051,5);
    }
  }
}
function tangles(k,r){
  // Bent guardrails bend around the missing edge then disappear below
  // water. The hanging conduit threads through the railing.
  for(const [T,d,m,sg] of [[slip,62.74,1,1],[overhang,119.84,-1,1],[overhang,112.01,-1,-1]]){
    const last=[T(d,1.022,8.012*sg),T(d+m*1.604,.913,8.261*sg),T(d+m*2.812,.116,8.721*sg),T(d+m*3.22,-2.111,9.531*sg),T(d+m*4.498,-4.83,9.99*sg)];
    for(const y of [0,-.239])k.string(zinc,last.map(p=>plus(p,[0,y,0])),.053,5);
    for(let i=1;i<last.length;i++)k.beam(steel,last[i],plus(last[i],[.013,-.512,(r()-.23)*.25*sg]),.092,.063);
    const path=[T(d,-.386,8.116*sg),T(d+m*2.684,-.619,8.292*sg),T(d+m*4.688,-2.921,8.915*sg),T(d+m*5.317,-7.264,8.797*sg)];
    k.string(age,path,.095,6);
  }
  for(let i=0;i<4;i++){
    const z=8.22+i*.073,segments=[];
    for(let j=0;j<=16;j++){
      const p=j/16;
      const q=lerp(slip(84,-.56,z),overhang(119.5,-.48,z),p);
      q[1]-=(8.3+r()*.124+i*.83)*4*p*(1-p);
      q[2]-=1.486*4*p*(1-p);
      segments.push(q);
    }
    k.string(char,segments,.039+i*.008,4);
  }
}

function waterline(k){
  const {tube,beam,box}=k;
  const wood=color(K.WOOD,[.269,.151,.057]),bark=color(K.WOOD,[.109,.078,.045]);
  const r=seeded(825071);
  // The sheared rail has buckled outwards. The last intact stanchion
  // holds it against the submerged slab and catches debris in the current.
  const bent=[slip(87.2,.091,8.071),[88.502,3.278,-14.068],[89.18,2.781,-13.879],
    [90.422,2.371,-12.796],[91.57,2.613,-12.656],[92.037,1.659,-12.293]];
  for(let i=1;i<bent.length;i++){
    const p=bent[i-1],q=bent[i],dy=[0,-.231,0];
    beam(zinc,p,q,.108,.135);
    beam(tone(steel,.862),plus(p,dy),plus(q,dy),.084,.108);
    if(i<5){
      const base=i===1?slip(87.23,-.246,8.161):plus(q,[.413,-.786,.173]);
      beam(age,q,base,.094,.108);
      const bolt=plus(q,[0,0,.085]);
      tube(age,q,bolt,.052,.053,6,true);
    }
  }
  const t0=[84.955,2.027,-12.475],t1=[88.324,2.119,-12.648],t2=[91.322,2.106,-13.141];
  tube(wood,t0,t1,.103,.194,9,true);
  tube(bark,t1,t2,.198,.236,9,true);
  for(const j of [0,1,2,3,4,5]){
    const u=lerp(t1,t0,j*.144);
    const p=plus(u,[.187,.193+.221*r(),.247+r()*.319]);
    const top=plus(p,[r()-.654,.213+r()*.191,.769*r()-.414]);
    tube(bark,u,p,.057,.033,5);tube(bark,p,top,.035,.011,4);
    tube(bark,lerp(u,p,.53),plus(p,[.069,.249,-.139]),.021,.009,4);
  }
  for(let i=0;i<19;i++){
    const angle=TAU*r(),length=.137+.847*r();
    const p=[85.142+r()*6.61,1.998,-12.758+r()*2.47];
    const T=body(p,angle,(r()-.511)*.092,.071+r()*.517);
    box(tone(i%4===0?trough:wood,.53+.581*r()),T,0,0,0,length,.065+r()*.08,.128+.261*r());
  }
  // Riprap and pieces of the broken haunch are wedged in the outside web.
  for(let i=0;i<31;i++){
    const u=85.814+r()*4.817;
    const p=slip(u,-.156-r()*.329,7.882+.478*r());
    const T=body(p,TAU*r(),r()-.33,r()-.418);
    spall(k,T,tone(stone,.513+.314*r()),.252+.717*r(),.113+.465*r(),.224+.363*r());
    if(i%4===0)k.string(age,[p,plus(p,[.022,.21,.31]),plus(p,[.374,.246,.514])],.023,4);
  }
}

function retainingWall(k){
  const {box,tube,quad}=k;
  const row=29.684;
  const T=mount(deck,row,0);
  // On the eastern flood wall the lanes descend past a series of granite
  // wing walls. Their terminal is underneath the river, never a cut plane.
  const offsets=[row,27,24,22,18,13,8,3,-2,-7,-12,-17,-22];
  for(let d=-28;d>=-220;d-=6)offsets.push(d);
  for(let i=1;i<offsets.length;i++){
    const a=offsets[i-1],b=offsets[i];
    for(const sign of [-1,1]){
      const z=sign*8.085;
      quad(tone(stone,.77+.028*(i%5)),deck(a,-.473,z),deck(b,-.473,z),deck(b,-15,z),deck(a,-15,z));
      if(i%2===0)box(stone,deck,a,-6.248,z,.356,11.497,.49);
      if(i<14){
        box(tone(dry,.73),deck,a,-1.366,z,.567,1.773,.52);
        box(age,deck,a,-4.167,z+.277*sign,.138,6.56,.114);
      }
    }
  }
  box(tone(stone,.78),T,-1.254,-8.414,0,2.688,12.991,16.094);
  box(dry,T,.248,-2.364,0,.827,.881,16.301);
  for(const s of [-6.126,-2.061,2.061,6.126]){
    box(tone(steel,.637),T,.316,-1.338,s,.492,1.08,.416);
  }
  for(const s of [-7.433,-3.849,0,3.849,7.433]){
    box(stone,T,.452,-7.876,s,.718,10.33,.896);
    box(dry,T,.441,-3.084,s,.938,.648,1.059);
    box(tone(stone,.68),T,.498,-11.419,s,1.123,1.311,1.431);
  }
  for(const s of [-5.641,-1.906,1.906,5.641]){
    const t=tone(grey,.512);
    box(t,T,.134,-7.407,s,.083,5.369,2.421);
    for(let j=0;j<12;j++){
      box(tone(steel,.51),T,.241,j*.369-9.458,s,.166,.143,2.379);
    }
    for(const z of [-1.141,1.141])box(age,T,.305,-7.39,s+z,.108,5.329,.091);
  }
  box(tone(stone,.781),T,.97,-10.624,0,2.01,.43,16.111);
  for(const s of [-7,-5,-3,-1,1,3,5,7])tube(age,T(1.831,-10.432,s),T(1.831,-9.416,s),.039,.039,5);
  for(const h of [-9.42,-9.907])tube(steel,T(1.831,h,-7),T(1.831,h,7),.043,.043,6);
  box(tone(zinc,.619),T,1.893,-9.678,0,.064,.384,1.847);
  label(k,T,color(K.SIGN,[.431,.044,.009]),'B',[1.939,-9.678,0],1.761,.333,'warning');
  for(const s of [-6,-2,2,6])for(const dx of [1.061,1.442]){
    tube(tone(age,.697),T(dx,-10.542,s),T(dx,-10.147,s),.093,.093,7);
    tube(steel,T(dx,-10.217,s),T(dx,-10.114,s),.156,.156,7,true);
  }
  // Unequal catenaries between the front wall and the service ducts.
  for(let j=0;j<3;j++){
    let prev=deck(29,-4.287+j*.036,7.43+.118*j);
    for(let i=1;i<=13;i++){
      const u=i/13;
      const next=deck(29+14*u,-4.287+3.327*u-(1.514+.427*j)*4*u*(1-u),7.43+.118*j);
      tube(tone(char,.66),prev,next,.047,.047,4);prev=next;
    }
  }
  for(const d of [31.423,36.362,41.141,45.912]){
    const X=mount(deck,d,7.956);
    box(steel,X,0,1.258,0,.059,1.244,.059);
    box(tone(steel,.48),X,0,1.719,0,.94,.671,.091);
    box(amber,X,0,1.719,-.057,.902,.632,.036);
    for(const x of [-.254,.127])for(const h of [-1,1]){
      const a=X(x,1.719+h*.29,-.08),b=X(x+.16,1.719+h*.29,-.08);
      quad(char,a,b,X(x+.39,1.719,-.08),X(x+.23,1.719,-.08));
    }
    box(tone(zinc,.429),X,0,1.737,.071,.824,.081,.052);
    for(const x of [-.246,.246])tube(age,X(x,1.737,.071),X(x,1.737,.122),.041,.041,6,true);
  }
}
export function crossingRoad(k){
  const r=seeded(9713);
  platform(k,deck,-220,-19.04,r);
  platform(k,deck,-19,22,r);
  for(let d=-205;d<20;d+=21)light(k,deck,d,-1,.01*d*.013);
  retainingWall(k);serviceGallery(k,deck);
  k.chunk('Embankment • approach');
  platform(k,deck,22.02,59.736,r,true);
  pier(k,43);
  light(k,deck,32,-1,.063);
  light(k,deck,39,1,.047);
  light(k,deck,52,1,.048);
  k.chunk('Abutment • riverside bend');
  platform(k,slip,60,91.831,r,true);
  pier(k,58.85);
  pier(k,98,true);
  light(k,slip,67,-1,.051,-.24);
  light(k,slip,83,-1,-.324,.831);
  breakEnd(k,slip,91.831,1,r);
  tangles(k,r);
  waterline(k);
  k.chunk('East span • lost bearing');
  platform(k,overhang,LAST_SLAB,134.972,r,true);
  breakEnd(k,overhang,LAST_SLAB,-1,r);
  platform(k,deck,135,193.896,r);
  pier(k,147,false,true);
  tower(k,147,true,r);
  gantry(k,overhang,118.326,true);
  light(k,overhang,129,1,.031,.131);
  for(const d of [141,163,185])for(const sign of [-1,1])light(k,deck,d,sign);
  k.chunk('Main pylon • broken stays');
  platform(k,deck,193.95,320,r);
  pier(k,244,false,true);
  pier(k,301);
  tower(k,244,false,r);
  gantry(k,deck,275.714,false);
  for(const d of [207,229,251,273,295,317])for(const sign of [-1,1])if(r()>.151)light(k,deck,d,sign);
  k.chunk('West span • approach to city');
}
