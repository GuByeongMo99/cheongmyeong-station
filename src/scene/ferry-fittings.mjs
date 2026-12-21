// Solseom No. 3. All fittings use the rigid frame of the heeled hull.
// The painted marks, sheet metal and glass belong to the body. This layer
// carries moving mechanisms in their parked state and smaller fasteners.
import {stock} from './stock.mjs';
import {ferryTransform as T} from './crossing-ferry.mjs';
import {K,plus,minus,lerp,norm,color,steel,tone,ivory,age,tire,dark,char,amber,lamp,glass,PI,TAU,sin,cos} from './crossing-kit.mjs';
const zinc=tone(steel,1.16),dull=tone(steel,.561);
const brass=color(K.IRON,[.537,.317,.097]),oxide=tone(age,.691);
const trim=color(K.COMPOSITE,[.042,.051,.052]),pale=color(K.COMPOSITE,[.629,.626,.574]);
const signal=color(K.BODYWORK,[.581,.138,.038]),deck=color(K.DECKING,[.166,.208,.201]);
const jade=color(K.BODYWORK,[.06,.165,.143]),cable=color(K.CABLE,[.363,.251,.132]);
const slate=color(K.COMPOSITE,[.12,.168,.156]);
const D=(x,y,z)=>norm(minus(T(x,y,z),T(0,0,0))),up=D(0,1,0),aft=D(1,0,0),fore=D(-1,0,0),side=D(0,0,1);
const F=(x,y,z)=>T(-x,y,-z),roof=(x,y,z)=>T(-y,x,z);

function windlass(k,small){
  const {lathe,casing,pipe,bolt}=stock(k,small),{tube,beam,box}=k;

  // Deck rests on sloping frames at the bow. The two warping heads are
  // joined mechanically through a common bevel gearbox and locking pawl.
  casing(dull,roof,1.776,8.854,0,.134,1.158,1.672,.086,.031,2);
  for(const s of [-1,1]){
    lathe(oxide,T(-8.854,1.787,s*.512),up,[[0,.293],[.061,.285],[.072,.216],[.142,.213]],14,'front');
    lathe(zinc,T(-8.854,2.073,s*.512),up,[[0,.243],[.041,.236],[.052,.177],[.088,.108],[.103,.101]],16,'front');
    bolt(oxide,T(-8.854,2.174,s*.512),up,.046);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      bolt(oxide,T(-8.854+.194*cos(a),2.116,s*.512+.194*sin(a)),up,.021);
    }
    for(const x of [-9.293,-8.47])bolt(oxide,T(x,1.841,.713*s),up,.033);
    // Sailcloth-lined flank fairleads and two bitts. The hawsers pass around
    // the heads, then over the return, without cutting through the flange.
    for(const x of [-8.042,-7.54,6.651,7.153]){
      const y=x<0?1.554:1.455;
      lathe(dull,T(x,y,2.574*s),up,[[.053,.174],[.089,.166],[.093,.128],[.151,.098]],10,false);
      lathe(zinc,T(x,y,2.574*s),up,[[.307,.154],[.342,.149],[.349,.118]],12,'front');
    }
    if(s>0){
      const point=t=>{
        const a=TAU*1.46*t-.307;
        return T(-8.854+.214*cos(a),1.928+.087*t,.512+.214*sin(a));
      };
      const coil=Array.from({length:24},(_,i)=>point(i/23));
      pipe(cable,[T(-8.162,1.645,2.547),T(-8.451,1.602,1.273),T(-8.516,1.838,.604),
        ...coil,T(-9.495,1.861,.681),T(-11.954,1.982,.138)],.028,.071,6);
    }
    // Layered circular throat at the anchor cable.
    lathe(oxide,T(-10.11,.816,2.222*s),D(-.23,0,s),[[-.04,.218],[.031,.227],[.062,.213],[.062,.174],[.021,.151]],14,false);
    // Accommodate the raised head of the forecastle's guardrail.
    for(const x of [-9.681,-10.796,-11.53]){
      const y=x< -11?1.813:x< -10?1.675:1.577,w=x< -11?.728:x< -10?1.513:2.246;
      lathe(dull,T(x,y,w*s),up,[[-.014,.079],[.027,.073],[.061,.044]],8,'front');
    }
  }
  casing(jade,T,-8.873,1.991,0,.541,.342,.411,.078,.023);
  lathe(steel,T(-8.614,1.993,0),aft,[[0,.123],[.053,.141],[.267,.134],[.323,.097]],14,'front');
  for(let j=0;j<5;j++)lathe(dull,T(-8.581+j*.039,1.993,0),aft,[[0,.134],[.013,.152],[.022,.136]],11,false);
  tube(steel,T(-8.959,2.112,0),T(-8.831,2.482,0),.024,.023,6);
  tube(trim,T(-8.831,2.45,0),T(-8.786,2.592,0),.042,.032,9,true);
  for(const x of [-7.609,-10.217]){
    const y=x< -9?1.64:1.471,z=x< -9?.013:-.037;
    const a=x< -9?.549:.828;
    casing(trim,roof,y+.014,-x,z,.147,a,1.231,.093,.017,2);
    casing(jade,roof,y+.103,-x,z,.127,a-.021,1.191,.081,.019,2);
    casing(deck,roof,y+.171,-x,z,.043,a-.093,1.081,.067,.017,2);
    for(const s of [-1,1]){
      pipe(steel,[T(x-.103,y+.175,z+.392*s),T(x-.103,y+.278,z+.392*s),
        T(x+.113,y+.278,z+.392*s),T(x+.113,y+.178,z+.392*s)],.019,.051,6);
      for(const d of [-1,1]){
        const X=x+d*a*.43,Z=z+s*.484;
        box(oxide,T,X,y+.153,Z,.157,.089,.077);
        tube(steel,T(X,y+.182,Z-.065),T(X,y+.182,Z+.069),.029,.029,6);
        bolt(brass,T(X,y+.201,Z),up,.019);
      }
    }
  }
  // Anchor roller and rope guide; the cable exits over the stem.
  for(const z of [-.093,.361]){
    beam(steel,T(-11.521,1.83,z),T(-12.059,2.037,z),.062,.212);
    tube(oxide,T(-11.94,1.971,z),T(-11.94,1.971,z+.063),.052,.051,6,true);
  }
  tube(dull,T(-11.936,1.941,-.082),T(-11.936,1.941,.391),.08,.08,8);
  for(let j=0;j<13;j++){
    const t=(j+.5)/13,p=lerp(T(-12.163,1.27,.211),T(-12.681,-2.091,.358),t*.4);
    // Alternating wear on the links where the chain bears on the roller.
    const v=norm(minus(T(-12.681,-2.091,.358),T(-12.163,1.27,.211)));
    lathe(j%2?oxide:dull,p,v,[[-.035,.047],[.016,.061],[.039,.052]],6,false);
  }
}

function wheelhouse(k,small){
  const {tube,box,beam}=k,{casing,lathe,pipe,bolt}=stock(k,small);
  // Five raked windows with their own cam arms, gaskets and a curved
  // rain lip that follows the rake on the two ends.
  for(let i=0;i<5;i++){
    const z=-1.988+i*.796;
    const glassAt=(u,v,e=.021)=>T(-6.64-.372*v-e,5.017+1.379*v,z+u);
    for(const h of [.047,.921]){
      tube(trim,glassAt(.046,h),glassAt(.751,h),.022,.022,5);
      tube(zinc,glassAt(.011,h+.016),glassAt(.788,h+.016),.011,.011,5);
    }
    for(const v of [.048,.748])tube(trim,glassAt(v,.047),glassAt(v,.924),.021,.021,5);
    const pivot=T(-7.089,6.347,z+.351),arm=T(-6.894,5.602,z+.168);
    tube(dull,T(-6.996,6.369,z+.351),pivot,.066,.062,8,true);
    if(i!==2){
      const A=glassAt(.109,.161,.047),B=glassAt(.213,.712,.056);
      tube(trim,A,B,.021,.021,6);
      tube(steel,arm,lerp(A,B,.547),.019,.022,6);
      tube(steel,glassAt(.128,.249,.081),glassAt(.199,.562,.088),.017,.014,6);
    }else{
      pipe(char,[pivot,plus(pivot,[-.074,-.199,.036]),plus(pivot,[.008,-.264,.153])],.013,.043,5,true);
    }
  }
  for(const s of [-1,1]){
    for(const y of [5.115,6.248])tube(trim,T(-6.602,y,2.029*s),T(-2.472,y,2.029*s),.027,.027,5);
    for(const x of [-5.53,-4.183,-2.936]){
      tube(steel,T(x,5.132,2.041*s),T(x,6.212,2.041*s),.022,.022,5);
      tube(steel,T(x-.057,5.289,2.044*s),T(x+.059,5.289,2.044*s),.034,.034,6);
    }
    // Overslung rail lighting, cable feed and guarded position lens.
    const o=T(-6.109,6.571,1.669*s);
    lathe(trim,o,up,[[0,.168],[.052,.166],[.068,.133]],11,false);
    lathe(steel,o,up,[[.319,.114],[.345,.153],[.384,.155],[.396,.123]],12,false);
    lathe(trim,o,up,[[.486,.114],[.509,.131],[.551,.093]],13,'front');
    for(const v of [-1,1])tube(dull,T(-6.109+.109*v,6.926,1.669*s),T(-6.109+.109*v,7.089,1.669*s),.013,.013,5);
    pipe(char,[T(-6.109,6.61,1.664*s),T(-6.178,6.611,1.237*s),T(-4.092,6.611,1.243*s),
      T(-4.092,6.612,.166*s)],.024,.218,6);
    // Rope opening through the guard and ladder mounting flange.
    for(const y of [4.316,5.704,6.516]){
      tube(dull,T(-2.512,y,.284*s),T(-2.315,y,.284*s),.041,.041,6);
      bolt(oxide,T(-2.285,y,.284*s),aft,.036);
    }
    pipe(zinc,[T(-2.32,6.639,.283*s),T(-2.32,6.961,.283*s),T(-2.674,6.958,.302*s),
      T(-2.714,6.561,.302*s)],.041,.129,7);
    // Pair of compressed air horns.
    const z=1.153*s,y=6.903;
    tube(steel,T(-5.31,6.577,z),T(-5.31,y,z),.054,.054,7);
    const horn=T(-5.136,y,z);
    lathe(zinc,horn,fore,[[0,.087],[.086,.09],[.14,.056],[.441,.064],[.723,.156],
      [.746,.174],[.774,.171],[.77,.146],[.642,.082]],14,'back');
    lathe(trim,horn,fore,[[.494,.045],[.661,.084]],13,'front');
  }
  for(const y of [4.434,5.012,5.851]){
    lathe(oxide,T(-2.232,y,-1.667),up,[[-.083,.039],[.072,.04],[.097,.031]],8);
    box(dull,T,-2.228,y,-1.643,.049,.082,.142);
    tube(oxide,T(-1.802,y-.186,1.908),T(-1.802,y-.043,1.908),.029,.03,7,true);
  }
  for(const [x,y,z] of [[-2.262,5.173,-.988],[-1.843,4.655,.923]]){
    pipe(steel,[T(x,y-.112,z),T(x+.112,y-.112,z),T(x+.112,y+.112,z),T(x,y+.112,z)],.022,.056,6);
    tube(brass,T(x,y-.148,z),T(x+.044,y-.148,z),.041,.041,7,true);
  }
  // Searchlight trunnion, optics and handle. A spun reflector extends
  // beyond the front face but leaves the whole glass lens exposed.
  const at=T(-6.107,6.943,-.41),axis=D(-1,.104,0);
  lathe(dull,at,axis,[[-.164,.084],[-.118,.13],[-.048,.164],[.161,.17]],14,'back');
  lathe(steel,at,axis,[[.328,.204],[.383,.216],[.451,.202],[.456,.177],[.397,.169]],16,false);
  for(const z of [-.204,.204]){
    tube(steel,T(-6.155,6.936,-.41),T(-6.155,6.936,z-.41),.062,.062,7,true);
    beam(steel,T(-6.155,6.936,z-.41),T(-6.15,6.649,-.41),.057,.041);
  }
  for(let i=-2;i<=2;i++){
    const t=i*.061,h=Math.sqrt(.183*.183-t*t);
    tube(dull,T(-6.57,6.996+t,-.41-h),T(-6.57,6.996+t,-.41+h),.009,.009,4);
  }
  // Marine radar cabinet and folded emergency raft on a strapped cradle.
  lathe(pale,T(-5.869,6.539,.391),up,[[.219,.324],[.283,.336],[.33,.317],[.39,.278],[.418,.181],[.423,.112]],15,'front');
  lathe(jade,T(-5.869,6.539,.391),up,[[.231,.331],[.246,.337],[.263,.331]],16,false);
  const raft=T(-3.669,7.063,-.301);
  lathe(pale,raft,side,[[-.842,.116],[-.813,.207],[-.739,.311],[-.556,.367],[.551,.367],
    [.734,.322],[.818,.22],[.844,.073]],18);
  for(const h of [-.39,.391]){
    lathe(trim,raft,side,[[h-.056,.369],[h-.043,.376],[h+.037,.375],[h+.055,.363]],18,false);
    casing(jade,T,-3.68,6.687,h-.301,.864,.199,.133,.039,.011);
    box(steel,T,-3.257,6.868,h-.301,.073,.292,.106);
    bolt(brass,T(-3.21,6.831,h-.301),aft,.028);
  }
  for(const x of [-4.864,-4.193]){
    lathe(steel,T(x,6.543,0),up,[[.006,.161],[.086,.153],[.123,.08]],9,'front');
  }
  for(const s of [-1,1]){
    const z=.16+1.35*s;
    lathe(trim,T(-4.549,8.598,z),up,[[-.026,.061],[.031,.081],[.074,.056]],9,'front');
    lathe(lamp,T(-4.549,8.598,z),up,[[.07,.055],[.162,.059],[.206,.026]],10,'front');
    tube(age,T(-4.549,8.598,z),T(-4.539,8.146,.213),.026,.016,6);
  }
}

function passengers(k,small){
  const {box,tube,beam}=k,{lathe,casing,pipe,bolt}=stock(k,small);
  for(const s of [-1,1]){
    // Lower saloon. Vertical poles share a join with the bent grab rail
    // above the end of each slatted seat, and a foot on the deck.
    pipe(steel,[T(-6.568,3.239,.614*s),T(-6.28,3.179,.629*s),T(7.132,3.179,.629*s),T(7.538,3.225,.618*s)],.031,.253,6);
    for(let i=0;i<10;i++){
      if(i===2||i===8)continue;
      const x=-5.891+i*1.362;
      pipe(zinc,[T(x+.242,2.342,.631*s),T(x+.242,2.543,.631*s),
        T(x+.242,2.543,2.213*s),T(x+.242,2.386,2.213*s)],.023,.067,6);
      if(!small){
        box(dull,T,x,1.856,1.424*s,.086,.097,1.627);
        tube(trim,T(x+.249,3.415,.624*s),T(x+.249,3.478,.624*s),.069,.069,6);
      }
      for(const z of [.821,2.119])lathe(dull,T(x,1.476,z*s),up,[[0,.103],[.032,.109],[.063,.052]],7,'front');
    }
    for(let i=0;i<8;i++){
      const x=-5.456+1.739*i;
      casing(slate,roof,3.416,-x,1.544*s,.097,1.414,.241,.041,.015,1,null,false);
      casing(pale,roof,3.359,-x,1.544*s,.056,1.291,.171,.043,.018,1);
      for(const z of [1.094,1.911])tube(steel,T(x+.749,3.361,z*s),T(x+.749,3.458,z*s),.038,.041,6);
    }
    // Top seat steel armrests, feet and polished fasteners.
    for(let i=0;i<4;i++){
      const x=.571+i*1.46;
      for(const z of [.974,1.946]){
        const Z=s*z;
        lathe(oxide,T(x,4.091,Z),up,[[0,.134],[.041,.123],[.07,.089],[.123,.063]],8,'front');
        pipe(dull,[T(x-.164,4.279,Z),T(x-.164,4.61,Z),T(x+.234,4.611,Z)],.022,.08,6);
        if(!small){
          casing(trim,T,x+.024,4.625,Z,.342,.058,.079,.021,.018,1);
          for(let j=0;j<4;j++)bolt(brass,T(x+.209+j*.015,4.449+j*.106,Z),aft,.012);
        }
      }
    }
    for(let j=0;j<13;j++){
      const x=-6.37+j*1.153;
      tube(trim,T(x,4.094,2.695*s),T(x,4.144,2.695*s),.067,.054,7,true);
    }
    // Wide weather deck lockers and exhaust cowls have ribs and rolled
    // collars. A missing cap reveals the dark liner on one side.
    const funnel=T(6.356,4.085,s*1.365);
    lathe(dull,funnel,up,[[0,.489],[.062,.475],[.088,.398],[.151,.361],[.271,.341]],15,false);
    for(const y of [5.383,5.971]){
      lathe(oxide,T(6.356,y,s*1.365),up,[[-.044,.348],[.01,.36],[.042,.345],[.042,.292],[-.031,.291]],16,false);
    }
    if(s===-1){
      for(const d of [-.241,.241])tube(dull,T(6.356+d,5.97,s*1.365),T(6.356+d,6.176,s*1.365),.032,.031,6);
      lathe(trim,T(6.356,6.159,s*1.365),up,[[0,.439],[.047,.43],[.139,.197],[.158,.073]],13);
    }
    for(const [x,y,r] of [[-2.109,2.137,.321],[4.096,2.051,.315]]){
      const w=s*(x>0?2.743:2.756);
      const knots=[];
      for(let i=0;i<=24;i++){
        const t=i*TAU/24,rad=r*(i%6===0?1.083:1.337);
        knots.push(T(x+rad*cos(t),y+rad*sin(t)-.025,w+s*.033));
      }
      pipe(cable,knots,.017,.021,5);
      for(const d of [-1,1])pipe(dull,[T(x+.212*d,y-.187,2.563*s),T(x+.212*d,y-.308,w+.064*s),
        T(x+.212*d,y-.194,w+.092*s)],.019,.048,6);
    }
    for(const x of [-3.349,5.66]){
      const Z=2.581*s;
      for(const v of [-.656,.038,.873]){
        const at=T(x-.532,2.48+v,Z+.112*s);
        lathe(oxide,at,up,[[-.093,.039],[.072,.037],[.098,.024]],7);
      }
      pipe(steel,[T(x+.454,2.464,Z+.152*s),T(x+.454,2.461,Z+.232*s),
        T(x+.454,2.217,Z+.232*s),T(x+.454,2.198,Z+.112*s)],.022,.067,6);
      box(trim,T,x,1.49,Z+.137*s,1.036,.087,.369);
      box(amber,T,x,1.523,Z+.297*s,1.038,.03,.046);
    }
    for(let j=0;j<11;j++){
      if(j===2||j===9)continue;
      const x=-6.576+1.287*j;
      const z=2.594*s;
      for(const d of [.114,1.173])tube(trim,T(x+d,2.411,z),T(x+d,3.47,z),.029,.029,5);
      for(const y of [2.467,3.423])tube(trim,T(x+.104,y,z),T(x+1.187,y,z),.033,.031,5);
      tube(zinc,T(x+.134,2.391,z+.07*s),T(x+1.153,2.391,z+.07*s),.019,.019,5);
    }
    // Crooked stanchions, casings and ribs take the loads from the
    // exterior stair down to the rear deck.
    for(let i=0;i<11;i++){
      const X=7.873+i*.22,Y=4.103-.204*i;
      const edge=T(X,Y,s*.988);
      bolt(steel,edge,D(0,0,s),.031);
      if(i>0){
        if(s>0)tube(dull,T(X-.091,Y+.046,-.872),T(X-.091,Y+.046,.872),.015,.015,5);
        beam(dull,T(X-.103,Y-.084,.849*s),T(X+.112,Y-.053,.849*s),.047,.077);
      }
    }
    for(const x of [-.836,4.756]){
      tube(zinc,T(x,6.155,2.314*s),T(x,6.326,1.723*s),.022,.022,6);
      tube(oxide,T(x,4.073,2.314*s),T(x,4.237,2.314*s),.116,.084,7,true);
    }
  }
  for(const s of [-1,1]){
    for(const [x,y] of [[-6.619,2.319],[7.541,2.318]]){
      const h=x<0?-1:1;
      tube(dull,T(x+.129*h,y,s*2.515),T(x+.129*h,y,0),.042,.042,6);
      for(let j=0;j<4;j++){
        const z=(.128+j*.768)*s;
        tube(steel,T(x,y,z),T(x+.129*h,y,z),.026,.026,6);
      }
    }
  }
  box(slate,T,.465,1.492,0,13.809,.034,1.035);
  for(const x of [-4.101,-1.556,1.229,4.622]){
    casing(steel,T,x,3.413,0,.218,.138,5.014,.061,.027,1);
    for(let i=-3;i<=3;i++)box(trim,T,x,3.347,i*.206,.11,.027,.127);
  }
}
export function ferryFittings(k,small,chunk){
  windlass(k,small);
  wheelhouse(k,small);
  chunk('솔섬 3호 • 윈치와 조타실',.058);
  passengers(k,small);
  chunk('솔섬 3호 • 객실과 상갑판',.047);
}
