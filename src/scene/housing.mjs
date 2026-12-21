// Korean apartment blocks seen from the pier and the river. The structure,
// not the wallpaper of a solid box, defines the openings. Only one surface
// occupies the thickness of the glass. Everything thinner than that (blinds,
// gaskets, broken glazing) is filtered *inside that window's own array layer*.
import {seeded} from './kit.mjs';
import {body,K,PI,stone,steel,age,char,color,tone} from './crossing-kit.mjs';
export const FACADE={CASEMENT:25,CONDENSER:26,STAIRLIGHT:27};
export const windowLayers=48;
export const split=36;
const byLayer=(type,layer,gain,shade)=>color(type,[(layer/255)**2,gain,shade]);
const riser=3.046;
export function apartments(k,r,mural,aerial,wall,coats,shades){
  const {quad,tube}=k;
  const coping=color(K.CEMENT,[.31,.29,.254]),enamel=color(K.TIN,[.141,.175,.16]);
  const rubber=color(K.RUBBER,[.038,.036,.034]);
  const out=(P,m,x,y,z,w,h,uv=[0,0,1,1])=>quad(m,
    P(x,y+h/2,z+w/2),P(x,y+h/2,z-w/2),P(x,y-h/2,z-w/2),P(x,y-h/2,z+w/2),uv);
  // Front, top, bottom and two returns. The recessed condenser fan and
  // vent occupy the whole outer surface; no decal plane or doubled back.
  function condenser(T,x,y,z,rnd){
    const front=x+.52,back=x-.014,l=z-.443,b=z+.443;
    const a=y-.28,t=y+.28,casePaint=tone(steel,.824+rnd()*.36);
    out(T,byLayer(FACADE.CONDENSER,rnd()>.5?1:0,.65+.23*rnd(),rnd()),front,y,z,.886,.56);
    for(const [j,c] of [[a,.38],[t,.97]])quad(tone(casePaint,c),T(back,j,b),T(front,j,b),T(front,j,l),T(back,j,l));
    for(const s of [l,b])quad(casePaint,T(back,t,s),T(front,t,s),T(front,a,s),T(back,a,s));
  }
  // The lift core and its aerial sit on the roof itself. Tanks and
  // screened exhaust risers occupy the second service bay, never a decal.
  function equipment(T,y,width,yaw,index,low,rng){
    const core=-6.543;
    const block=(m,...a)=>k.box(m,T,...a);
    const p=body(T(core+1.371,0,0),yaw);
    const dir=index%2?1:-1;
    if(index%2)aerial(p,y+3.544,0,1.262);
    if(index%3===1||rng()<.286){
      const x=core-.633,z=-dir*width*.302;
      const h=1.623+.967*rng(),r=1.131+.371*rng();
      const v=y+.844;
      const fill=index%2?tone(enamel,1.131):tone(steel,.654);
      block(tone(coping,.717),x,y+.52,z,3.397,.746,3.341);
      tube(fill,T(x,v,z),T(x,v+h,z),r,r,low?9:13,true);
      tube(fill,T(x,v+h,z),T(x,v+h+.394,z),r+.036,.384,low?9:13,true);
      tube(steel,T(x,v+h+.366,z),T(x,v+h+.569,z),.444,.429,8,true);
      if(!low){
        for(const c of [.16,.742])tube(steel,T(x,v+h*c,z),T(x,v+h*c+.081,z),r+.071,r+.071,12);
        k.string(enamel,[T(x+r,y+.394,z+.852),T(x+r+.34,y+1.52,z+.393),T(x+r+.373,y+h+1.19,z),T(x+.325,y+h+1.252,z)],.081,5);
      }
    }else if(index%4===2){
      const s=-dir*width*.306;
      block(tone(coping,.74),-4.632,y+1.264,s,3.668,2.033,width*.191);
      block(tone(enamel,.731),-4.632,y+2.392,s,4.026,.261,width*.218);
      out(T,rubber,-2.597,y+1.373,s,width*.123,1.01);
    }
    if(!low||index%3===2){
      const gap=width*.134;
      for(const a of [-1,1]){
        tube(enamel,T(-3.418,y+3.479,gap*a),T(-3.418,y+4.319,gap*a),.064,.062,5);
        tube(enamel,T(-9.446,y+3.47,gap*a),T(-9.446,y+4.29,gap*a),.062,.062,5);
        tube(enamel,T(-9.446,y+4.258,gap*a),T(-3.42,y+4.258,gap*a),.053,.053,5);
      }
      tube(enamel,T(-3.418,y+4.258,-gap),T(-3.418,y+4.258,gap),.061,.061,5);
      const spout=width*.5-.411;
      k.string(tone(steel,.59),[T(-1.301,y+.419,spout),T(.186,y+1.771,spout),T(.764,y+1.774,spout),
        T(2.021,y+.311,spout),T(2.02,y*.166,spout),T(2.412,.344,spout)],.097,6);
    }
  }
  return function tower(d,s,width,floors,yaw,index,plinth=8.84,low=false){
    const T=body([d,plinth,s],yaw),W=width/2,dt=13.086,h=riser*floors+1.313;
    const lime=color(wall,coats[index%8]),accent=shades[index%6];
    const rnd=seeded(12+Math.abs(Math.round(d*701+s*5279)));
    const block=(m,...a)=>k.box(m,T,...a);
    const n=Math.min(9,Math.floor(width/3.624)),pitch=(width-1.35)/n;
    const half=pitch*n*.5,foot=low?.357:.996;
    // A dark interior, > 1 m behind the casements. The end walls are
    // assembled around two open strips for stair and landing windows.
    const inner=-1.926;
    block(tone(lime,.316),(-dt+inner)/2,h*.5,0,dt+inner,h,width-2.04);
    for(const j of [-1,1]){
      const S=body(T(-dt/2,0,j*W),yaw+j*PI/2);
      // Lateral axis runs along -D on the +S face.
      const x0=Math.min(-j*(dt/2+foot),j*dt/2),x1=Math.max(-j*(dt/2+foot),j*dt/2);
      const strip=(x,z,depth,m=lime)=>k.box(m,S,(depth-1.05)*.5,h*.5,(x+z)*.5,depth+1.05,h,z-x);
      strip(x0,-4.079,.052);
      strip(-2.73,3.68,-.262);
      strip(5.355,x1,.069);
      k.box(tone(accent,.791),S,.083,h*.5,j>0?x0+.341:x1-.341,.177,h,.496);
      const labelY=h*.788;
      k.box(tone(lime,.858),S,-.092,labelY,.47,.71,2.06,6.42);
      mural(S,tone(accent,.789),.318,labelY,.47,6.108,1.697,14+index%10);
      for(let f=0;f<floors;f++){
        const y=(f+.5)*riser;
        out(S,byLayer(FACADE.STAIRLIGHT,f&1,.419+r()*.436,.04),-.244,y,-3.4045,1.349,riser);
        out(S,byLayer(FACADE.STAIRLIGHT,2+(f&1),.458+rnd()*.293,.42),.071,y,4.5175,1.675,riser);
      }
      for(const z of [-3.4045,4.5175])k.box(tone(lime,.8),S,-.441,h-.655,z,1.19,1.31,z>0?1.675:1.349);
    }
    const core=Math.floor(n/2);
    const overhang=low?.962:1.632;
    // Each bay has jambs, cast floor edges, a sill and a darker soffit.
    // Keep large offsets to withstand even the lowest 24-bit depth modes.
    for(let j=0;j<=n;j++){
      const z=(j-n*.5)*pitch;
      const main=j===core,edge=j===0||j===n;
      const front=main?foot+.566:edge?foot+.49:foot-.098;
      const depth=front-inner+.04;
      block(main?tone(accent,.729):tone(lime,edge?.82:.95),front-depth*.5,h*.5,z,depth,h,main?.478:edge?.482:.323);
    }
    // Projecting and recessed stacks, interrupted by converted balconies.
    const row=Array.from({length:n},()=>rnd());
    for(let f=0;f<floors;f++){
      const y=1.778+riser*f;
      const face=low?.593:1.217;
      block(tone(lime,.844+.043*rnd()),(face+inner)*.5,y-1.402,0,face-inner,.762,width-1.128);
      // A rounded steel sill casts a continuous dark line between stories.
      // Ends terminate inside the masonry piers.
      if(!low)tube(tone(steel,.484),T(face+.102,y-.412,-half),T(face+.102,y-.412,half),.044,.044,5);
      else out(T,tone(enamel,.722),face+.134,y-.66,0,width-1.31,.104);
      for(let j=0;j<n;j++){
        const z=(j-(n-1)*.5)*pitch;
        const intact=r()>.194;
        const inset=low?row[j]>.687:r()<=.386;
        const advance=low?(inset?.054:-.598):inset?.619:-.138;
        const gain=intact?.212+.781*r()**2:.119;
        const layer=intact?Math.floor(rnd()*split):split+Math.floor(rnd()*(windowLayers-split));
        const faceColor=byLayer(FACADE.CASEMENT,layer,gain,rnd());
        out(T,faceColor,advance,y+.118,z,pitch-.193,2.431);
        if(!low&&!intact&&r()>.733){
          const a=T(1.243,y-.345,z+.372*pitch),b=T(1.51,y-.683,z-.31*pitch);
          k.beam(age,a,b,.068,.041);
        }
        if(rnd()>(low?.841:.72)){
          const off=z+(rnd()-.5)*pitch*.475;
          condenser(T,face+.007,y-.912,off,rnd);
          if(!low)tube(char,T(face+.322,y-.635,off+.32),T(advance+.013,y-.185,off+.594),.031,.031,4);
        }
      }
    }
    block(tone(lime,.81),-.626,.107,0,2.28,.254,width-1.19);
    block(tone(lime,.858),-.533,h-.641,0,2*(.533+foot),1.282,width-1.19);
    block(tone(coping,.754),(-dt+overhang)*.5,h+.125,0,dt+overhang+.532,.25,width+.563);
    // Recessed flat roof, concrete coping, lift overruns and vent housings.
    for(const sign of [-1,1]){
      block(lime,sign>0?overhang:-dt,h+.621,0,.269,.794,width+.17);
      block(tone(lime,.889),(-dt+overhang)*.5,h+.615,sign*(W-.029),dt+overhang,.788,.226);
    }
    const top=-dt*.5;
    block(tone(lime,.797),top,h+1.789,0,6.34,3.082,width*.316);
    block(tone(accent,.721),top,h+3.418,0,6.681,.25,width*.338);
    out(T,tone(rubber,.891),top+3.448,h+2.048,width*.063,1.197,2.141);
    const direction=index%2?1:-1;
    for(let vent=0;vent<2;vent++){
      const z=direction*(.248*width+vent*1.426);
      const d=top+.421*vent;
      block(tone(coping,.748),d,h+.895,z,1.596,1.29,1.024);
      block(tone(enamel,.51),d,h+1.764,z,1.135,.448,.69);
      block(tone(coping,.909),d,h+2.052,z,1.411,.139,.926);
    }
    equipment(T,h,width,yaw,index,low,rnd);
    // Balcony alterations from repairs and long neglect. Work within each
    // open bay to preserve unambiguous depth through a telephoto lens.
    const c=index%2?1:n-2;
    for(let f=0;f<floors;f++){
      const y=1.778+riser*f;
      if((f+index)%4!==1){
        const z=(c-(n-1)*.5)*pitch,front=low?.772:1.465;
        const tint=tone(accent,.567+.238*rnd());
        if((f+index)%6===2){
          const w=pitch*.432;
          quad(tint,T(front-.204,y+.93,z+w),T(front-.204,y+.93,z-w),
            T(front+1.063,y+.541,z-w),T(front+1.173,y+.447,z+w));
          quad(tone(tint,.847),T(front+1.173,y+.447,z+w),T(front+1.063,y+.541,z-w),
            T(front+1.089,y+.362,z-w),T(front+1.174,y+.284,z+w));
          for(const j of [-1,1])k.beam(enamel,T(front-.283,y-.038,z+w*j),T(front+1.091,y+.477,z+w*j),.071);
        }else if(!low||(f%3===0)){
          const z0=z-pitch*.464,z1=z+pitch*.464;
          const y0=y-.786;
          const m=tone(lime,.526+rnd()*.36);
          quad(m,T(front,y0,z0),T(front,y0,z1),T(front,y0+.341,z1),T(front,y0+.341,z0));
          for(const j of [z0,z1])k.beam(enamel,T(front,y-1.194,j),T(front,y-.173,j),.068);
          k.beam(tint,T(front,y-.173,z0),T(front,y-.173,z1),.069);
        }
      }
    }
  };
}
