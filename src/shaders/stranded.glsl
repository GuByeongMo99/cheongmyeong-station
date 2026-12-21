// The environment maps are outside the car. In the cab, trace the
// reflected direction to the two windscreen and two side window bays.
// The roof and rear partition occlude those exterior reflections.
#define HAS_CAB 1
float cabReflectionAccess(vec3 world,vec3 R,float rough){
  vec3 p=carLocal(world);
  if(p.z>-.10||p.z< -1.968||abs(p.x)>1.292||p.y<1.063||p.y>3.296)return 1.;
  vec3 d=mat3(carInverse)*R;
  float tf=(-.026-p.z)/max(.0001,d.z);
  vec2 front=p.xy+d.xy*tf;
  float edge=.018+.194*rough;
  vec2 delta=abs(vec2(abs(front.x)-.601,front.y-2.354))-vec2(.523,.512);
  float f=(1.-smoothstep(-edge,edge,max(delta.x,delta.y)))*step(.0,d.z);
  float tx=(1.327-sign(d.x)*p.x)/max(.0001,abs(d.x));
  vec2 side=vec2(-p.z,p.y)+vec2(-d.z,d.y)*tx;
  vec2 observation=abs(side-vec2(.671,2.346))-vec2(.286,.524);
  vec2 door=abs(side-vec2(1.542,2.324))-vec2(.272,.461);
  float gap=min(max(observation.x,observation.y),max(door.x,door.y));
  float window=1.-smoothstep(-edge,edge,gap);
  float depth=smoothstep(.10,.33,-p.z)*(1.-smoothstep(1.197,1.292,abs(p.x)));
  float access=.018+max(.51*f,.193*window);
  return mix(1.,access,depth);
}

// The enamel band and deposits stay on the local body after the derailment.
// Fresh water, on the other hand, still runs down under world gravity.
float carCrack(vec2 p,vec2 a,vec2 b,vec2 c){
  vec2 u=b-a,v=c-b;
  return min(length((p-a)-u*sat(dot(p-a,u)/dot(u,u))),
             length((p-b)-v*sat(dot(p-b,v)/dot(v,v))));
}

void strandedFinish(inout Finish m,vec2 q,vec2 st,vec3 N0,float pix){
  vec3 p=carLocal(pos);
  float x=p.x,y=p.y,s=-p.z;
  float side=abs(x),face=1.-smoothstep(.123,.28,s);
  float u=x+sign(x)*max(0.,s)*smoothstep(1.142,1.205,side);
  vec2 uv=vec2(u,y);
  vec2 along=abs(N0.y)>.73?st:uv;
  vec4 fine=noise4(st*5.83);
  vec4 film=noise4((q+vec2(.405,.237))*vec2(1.943,.12));
  vec4 wash=noise4(q*vec2(.713,.052)+vec2(.29+film.r*.007,.42));
  float water=.29*wash.r+.32*wash.g+.17*film.r+.13*film.g+.09*film.b;
  float streak=smoothstep(.521,.733,water+.048*(fine.b-.5));
  float dust=smoothstep(.35,.74,.31*fine.r+.26*fine.g+.27*film.g+.16*wash.r);

  if(kind==CARGLASS){
    // Remaining lamination only. The missing area is a cut in the mesh,
    // with sharp light-catching edges several millimetres thick.
    float cut=.0;
    if(x<-.081&&s<.037&&y>1.83){
      vec2 a=p.xy+.008*(fine.rg-.5)+.013*(film.gb-.5);
      float d=carCrack(a,vec2(-.71,2.492),vec2(-.838,2.474),vec2(-.964,2.514));
      d=min(d,carCrack(a,vec2(-.96,2.514),vec2(-1.01,2.581),vec2(-1.11,2.613)));
      d=min(d,carCrack(a,vec2(-.864,2.483),vec2(-.966,2.379),vec2(-1.109,2.36)));
      d=min(d,carCrack(a,vec2(-.603,2.189),vec2(-.711,1.997),vec2(-.869,1.905)));
      d=min(d,carCrack(a,vec2(-.436,2.233),vec2(-.46,2.031),vec2(-.396,1.838)));
      d=min(d,carCrack(a,vec2(-.521,2.657),vec2(-.456,2.761),vec2(-.494,2.88)));
      d=min(d,carCrack(a,vec2(-.311,2.478),vec2(-.219,2.559),vec2(-.088,2.561)));
      d=min(d,carCrack(a,vec2(-.719,2.463),vec2(-.799,2.392),vec2(-.831,2.262)));
      d=min(d,carCrack(a,vec2(-.667,2.344),vec2(-.71,2.294),vec2(-.878,2.259)));
      d=min(d,carCrack(a,vec2(-.414,2.535),vec2(-.364,2.68),vec2(-.246,2.712)));
      d=min(d,carCrack(a,vec2(-.36,2.687),vec2(-.301,2.801),vec2(-.299,2.862)));
      d=min(d,carCrack(a,vec2(-.452,2.231),vec2(-.347,2.132),vec2(-.263,2.111)));
      d=min(d,carCrack(a,vec2(-.592,2.566),vec2(-.666,2.623),vec2(-.684,2.693)));
      d=min(d,carCrack(a,vec2(-.669,2.624),vec2(-.792,2.685),vec2(-.874,2.651)));
      d=min(d,carCrack(a,vec2(-.316,2.445),vec2(-.239,2.342),vec2(-.199,2.319)));
      cut=thin(d,.0014,pix)*(1.-smoothstep(.0028,.009,pix));
    }
    float edge=mix(1.-abs(N0.x),1.-abs(N0.z),face);
    edge=smoothstep(.04,.291,edge);
    float scale=smoothstep(.538,.776,.46*water+.31*fine.g+.23*film.r);
    float muck=sat(.21*dust+.58*scale+.27*streak);
    vec4 opacity=noise4(st*vec2(1.623,.287)+.066*film.gb+.027*wash.aa);
    float fog=.294*film.r+.281*fine.r+.181*fine.g+.244*opacity.r;
    m.color=clay*(.288+.469*fog);
    m.color=mix(m.color,vec3(.093,.101,.087),muck*.415);
    m.color=mix(m.color,vec3(.321,.393,.364),max(cut*.84,edge*.632));
    m.rough=.119+.26*muck+.062*cut;
    m.metal=.096;
    m.slope=.018*(film.rg-.5)+.027*(fine.gb-.5)*scale;
    m.height=.000066*film.b+.00012*streak-.00046*cut;
    m.damp=.142+.46*streak;
    m.shine=.82-.37*muck;
    return;
  }
  if(kind==CARLAMP){
    // Concentric and linear prisms in the surviving headlight and two
    // dormant red marker lenses. All brightness comes from scene lighting.
    bool red=side<.85;
    float radius=red?.052:.097;
    vec2 v=vec2(side-(red?.765:.974),y-1.423);
    float r=length(v)/radius;
    float t=(red?length(v):v.x)/(red?.006:.0082);
    float contrast=1.-smoothstep(.0014,.0057,pix);
    float rib=cos(2.*PI*t)*contrast;
    float rim=smoothstep(.66,1.,r);
    vec3 backing=red?vec3(.304,.016,.008):clay*.696;
    m.color=backing*(.888-.41*rim+.116*rib+.194*fine.g);
    m.color=mix(m.color,vec3(.229,.184,.118),.29*dust+.23*streak);
    m.rough=.166+.11*dust+.073*rim;
    m.metal=red?.061:.228;
    m.slope=v*(red?.81:1.14)+.013*(fine.rb-.5);
    m.height=.00029*rib+.000073*fine.b;
    m.shine=.89;
    m.damp=.19;
    return;
  }
  if(kind==CARRUBBER||kind==CARSEAT){
    // A broad rubber gasket reads differently from the worn fabric pile.
    bool fabric=kind==CARSEAT;
    vec2 weave=st*vec2(13.26,7.48);
    vec4 detailN=noise4(weave);
    float wear=.38*fine.g+.29*film.g+.33*detailN.g;
    float chalk=smoothstep(.51,.762,wear);
    m.color=clay*(.667+.61*wear+.252*detailN.b);
    m.color=mix(m.color,vec3(.167,.144,.093),chalk*(fabric?.431:.23));
    m.slope=(detailN.gb-.5)*(fabric?.127:.051);
    m.rough=(fabric?.792:.492)+.107*dust;
    m.shine=fabric?.213:.528;
    m.damp=fabric?.073:.219;
    m.height=.00021*detailN.g;
    return;
  }

  bool enamel=kind==CARBODY,signage=kind==CARMARK;
  bool bare=kind==CARSTEEL||kind==CARFRAME;
  bool iron=kind==CARRUST;
  vec4 field=noise4(along*.627+vec2(.082,.714));
  vec2 samplePoint=spin*along*.634+.108*field.rg;
  vec3 scale=detail(1.,samplePoint);
  vec2 pitting=relief(1.,samplePoint);
  float ferrous=smoothstep(.009,.101,scale.r-scale.g+.038*(fine.g-.5));
  vec3 oxide=mix(vec3(.158,.046,.014),toLinear(scale*vec3(1.124,.758,.516)),.67);
  oxide*=.583+.819*fine.g;
  float low=1.-smoothstep(.92,1.814,y);
  // The visor sheds water near its ends. A second set of runs begins at
  // windowsills, light buckets and the vertical jambs of the sliding doors.
  float fall=mix(1.783,1.71,face)-y;
  float lower=exp(-max(.0,fall)*2.17)*smoothstep(-.021,.011,fall);
  float gutter=exp(-max(0.,3.196-y)*1.71)*smoothstep(2.82,3.114,y);
  float fromLamp=face*exp(-22.*abs(side-.921))*exp(-max(0.,1.31-y)*4.2)
    *(1.-smoothstep(1.274,1.489,y));
  float door=min(abs(abs(s-2.82)-.711),min(abs(abs(s-7.32)-.711),abs(abs(s-11.38)-.711)));
  float jamb=(1.-face)*exp(-door*23.);
  float seal=face*exp(-abs(side-1.166)*23.)*smoothstep(1.51,1.85,y);
  float joint=sat(lower+gutter+.93*fromLamp+seal+.83*jamb);
  float smear=smoothstep(.348,.674,water+.179*joint-.072);
  float run=sat(.541*smear*joint+.781*streak*(.42+.59*joint)+.33*fromLamp);
  // A long graze folds around the exposed shoulder. Finer scuffs run in
  // the direction of travel and break up into individual short scratches.
  vec4 scrape=noise4(along*vec2(.254,3.362));
  float grazing=smoothstep(.91,1.173,x)*(1.-smoothstep(.687,2.216,s));
  float bend=atan(max(.0,x-1.17),.0001+max(.0,.255-s));
  float scar=mix(1.235+.093*bend+.014*sin(8.*bend),1.38+.042*(s-.255),smoothstep(.21,.32,s));
  float gouge=abs(y-scar+.048*(field.g-.5)+.018*(scrape.g-.5));
  grazing*=1.-smoothstep(.009,.152,gouge);
  float nick=smoothstep(.663,.804,.53*scrape.g+.28*scrape.b+.19*fine.g);
  float damage=.243*ferrous+.264*field.g+.139*fine.g+.113*fine.b+
    .171*field.r+.075*low+.135*joint+.12*run+.236*grazing+.241*nick;
  if(signage)damage-=.197;
  // The thin vehicle ID is a removable enamel plate. It retains colour
  // between the four fixing holes long after the sill behind it rusts.
  if(face>.999&&side<.438&&abs(y-1.43)<.149&&s<-.003)damage-=.118;
  if(enamel)damage+=.037*low+.008*(1.-face)-.071*face-.027*(1.-joint);
  if(bare)damage-=.048;
  if(iron)damage+=.284;
  if(kind==CARDARK)damage-=.026;
  if(face>.999&&abs(y-3.204)<.166&&side<.495&&s<-.079)damage-=.186;
  float broken=smoothstep(.667,.749,damage);
  float chips=smoothstep(.574,.661,damage)*(1.-broken);
  float stain=smoothstep(.47,.704,damage);
  float exposed=bare?.862:iron?.521:kind==CARDARK?.356:.043;
  vec3 painted=clay;
  if(enamel){
    float a=max(.00071,.78*pix);
    float belt=aa(1.238,y,a)*(1.-aa(1.649,y,a));
    float pin=thin(y-1.678,.013,pix);
    float skirt=1.-aa(1.233,y,a);
    // Lightly faded two-colour paint, with a narrow ochre keyline.
    vec3 teal=mix(vec3(.027,.181,.154),vec3(.128,.293,.254),field.r);
    painted=mix(painted,teal*(clay.r/.62),belt);
    painted=mix(painted,vec3(.621,.31,.076)*(clay.r/.62),pin);
    painted=mix(painted,vec3(.296,.291,.253)*(clay.r/.62),skirt);
    exposed+=.493*skirt;
    m.height+=.000144*(belt+pin);
  }
  vec3 brush=vec3(.277,.272,.247)*(.63+.71*scrape.g);
  painted*=.801+.23*field.r+.132*fine.g;
  painted=mix(painted,painted*vec3(.591,.324,.168),.36*stain+.44*run);
  painted=mix(painted,brush,.72*chips);
  painted=mix(painted,oxide,broken*.915);
  painted*=1.-.176*smear-.121*run;
  m.color=painted;
  m.slope=pitting*(.018+.259*broken+.063*chips)+.018*(fine.rg-.5);
  m.height+=.000113*scrape.b+.00011*streak-.000552*broken-.000269*chips;
  m.metal=mix(mix(exposed,.727,chips),.148,broken);
  m.rough=mix(bare?.258:.389,.76,broken)+.093*dust+.069*run;
  m.occlusion*=1.-.187*broken-.22*joint*smear;
  m.shine=.734-.288*broken;
  m.damp=.126+.159*low+.343*streak+.099*smear;
}
