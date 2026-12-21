// Match the finish to the individual fitting, including its pitch and roll.
// All dimensions in this routine are metres in the tube's own local frame.
uniform mat4 lampBasis[10];
void lightingHardware(inout Finish m,vec3 N,float pix){
  float id=floor((-pos.z-ROW_FIRST)/ROW_PITCH+.5);
  mat4 frame=lampBasis[clamp(int(id)+1,0,9)];
  vec3 p=(frame*vec4(pos,1.)).xyz;
  vec3 n=mat3(frame)*N;
  float x=p.x,y=p.y,z=-p.z;
  vec2 uv=vec2(x+.67*y,z-.41*y)+id*vec2(.418,.713);
  vec4 stain=noise4(uv*1.78);
  vec4 fine=noise4(uv*11.44);
  float dust=smoothstep(.303,.693,.27*fine.r+.22*stain.g+.21*stain.b+.11*fine.b+.19*stain.r);
  if(kind==WIRE||kind==SOCKET){
    if(kind==SOCKET&&clay.r>.24){
      // Warm glazed ceramic with grime at the edge of the contact recess.
      float radius=length(vec2(abs(x)-.069,y));
      float contact=max(exp(-abs(radius-.021)*280.)*step(abs(z),.617),.53*smoothstep(.03,.054,y));
      m.color=mix(vec3(.526,.468,.358),vec3(.254,.207,.158),dust);
      m.color*=1.-.6*contact;
      m.occlusion*=.965-.29*contact;
      m.rough=.204+.24*dust;m.shine=.96;
      m.height=.000049*(fine.b-.5);
    }else{
      bool cable=kind==WIRE;
      m.color=mix(vec3(.014,.011,.009),vec3(.047,.041,.034),dust);
      m.color*=cable?.659:1.41;
      m.rough=cable?.39:.31;
      m.height=.00016*(fine.g-.5);
      m.damp=.16;m.shine=.73;
    }
    return;
  }
  if(kind==OPAL){
    // Phosphor-coated glass. The cathodes have left different amounts of
    // dark deposit at each end. There is no emission from the tube.
    float along=.570-abs(z);
    float wear=.5+.5*sin(16.7*id+sign(z)*4.28+sign(x)*2.771);
    float fromEnd=max(0.,along+.012*(stain.g-.5)+.003*(fine.b-.5));
    float carbon=exp(-fromEnd*mix(32.,10.4,wear));
    float ring=exp(-sq((fromEnd-(.031+.034*wear))/(.009+.012*wear)));
    float tip=exp(-sq((fromEnd-.008)/.021));
    float black=sat((.63+.48*wear)*carbon*(.86+.39*dust)+.302*wear*ring+.18*tip);
    float crown=smoothstep(-.6,.63,n.y);
    float drip=exp(-abs(z+.474+.003*stain.g)*151.)+.61*exp(-abs(z-.452)*112.);
    float grime=sat(.29*dust+.46*crown+.22*drip*(.54+fine.r));
    vec3 glass=mix(vec3(.742,.775,.76),vec3(.35,.334,.256),grime);
    glass*=.90+.123*stain.g+.066*fine.b;
    glass*=mix(vec3(.348,.41,.471),vec3(1.),smoothstep(-.02,.968,-n.y));
    m.color=mix(glass,vec3(.029,.028,.031),black)*(x>0.?.641:.541);
    // Ink follows the circumference. Tubes turn independently when inserted.
    float spinAngle=sin(2.77*id+sign(x)*1.19)*.56;
    float turn=atan(n.x,-n.y)+spinAngle;
    float endDir=x<0.?-1.:1.;
    vec2 stamp=.5+endDir*vec2((z-.454*endDir)/.079,turn*.01925/.0296);
    float ink=texture(letters,clamp(stamp,vec2(0.),vec2(1.))).r;
    ink*=step(max(abs(stamp.x-.5),abs(stamp.y-.5)),.5);
    m.color*=mix(1.,.031,ink*(.776+.213*fine.b));
    m.rough=.091+.12*grime+.09*black;
    m.shine=(1.063-.331*grime)*(1.-.38*ink);
    float seal=exp(-max(.0,along)*148.);m.color*=1.-.396*seal;
    m.occlusion=(.931-.317*crown)*(1.-.39*exp(-fromEnd*36.));
    m.height=.000035*(fine.b-.5);
    m.slope=.004*(fine.rg-.5);m.damp=.052;
    return;
  }
  bool trim=kind==TRIM;
  bool bright=trim&&clay.r>.37;
  bool mirror=kind==REFLECTOR;
  float rim=mirror?exp(-max(0.,min(plateUV.x,plateUV.y))*104.):0.;
  float upper=smoothstep(.74,.96,n.y);
  float bolt=exp(-33.*length(vec2(x,abs(z)-.414)));
  float runoff=exp(-abs(abs(z)-.514-.018*(stain.g-.5))*50.)*smoothstep(.038,.11,abs(x));
  vec2 source=uv*2.43;
  vec3 iron=detail(1.,source);
  float oxide=smoothstep(.007,.14,iron.r-iron.g+.037*(fine.g-.571));
  float chips=.25*oxide+.253*stain.g+.275*fine.g+.171*fine.a;
  chips+=.17*rim+.12*upper+.131*runoff+.11*bolt;
  if(trim)chips+=bright?-.113:.098;
  if(mirror)chips-=.108-.042*stain.r-.072*rim;
  float patina=smoothstep(.497,.718,chips);
  float chip=smoothstep(.663,.745,chips);
  float steel=smoothstep(.598,.681,chips)-chip;
  vec3 paint=mix(vec3(.547,.535,.484),vec3(.281,.251,.194),.738*dust);
  if(trim)paint=mix(vec3(.089,.078,.063),vec3(.492,.49,.451),bright?1.:.105);
  vec3 metal=mix(vec3(.074,.065,.054),vec3(.179,.163,.137),stain.g);
  paint*=mix(vec3(1.),vec3(.613,.349,.153),patina*.88);
  vec3 rust=toLinear(iron*vec3(1.103,.75,.489));
  vec3 deep=mix(vec3(.066,.017,.004),rust*.29,.714)*(.328+.935*fine.g);
  m.color=mix(mix(paint,metal,steel),deep,chip);
  m.rough=mix(mirror?.336:.414,.796,chip)+.084*stain.b;
  m.metal=mix(trim?.677:mirror?.136:.083,.074,chip)+steel*.162;
  m.shine=trim?.829:1.013;
  if(bright)m.rough-=.18;
  m.slope=relief(1.,source)*(.017+.185*chip);
  m.height=-.00018*chip+.000035*fine.b;
  if(trim&&abs(n.y)>.917){
    // Oxidised screw heads catch a broad reflection, even under the torch.
    m.rough=max(.37,m.rough);
    m.shine*=.62;
  }
  m.damp=.17+.172*upper;
  if(mirror){
    // plateUV measures the distance to the cut edge on the actual bent
    // sheet. The dark trough follows the glass, even on the broken one.
    bool pair=id!=2.&&id!=5.&&id!=8.;
    float a=(pair?abs(x):x)-.069;
    float underTube=exp(-sq(a/.039));
    float hem=exp(-abs(plateUV.x-.006+.0017*stain.r)*121.);
    float dirt=smoothstep(.311,.788,.56*stain.g+.34*stain.b+.26*fine.g);
    float shadow=(1.-upper)*underTube;
    m.color*=mix(vec3(.562,.581,.587),vec3(.381,.358,.302),dirt);
    float streaks=noise4(vec2(uv.x*1.31,uv.y*8.7)).g;
    m.color*=.739+.348*streaks;
    m.color*=1.-hem*(.061+.262*stain.b)-.102*rim-.174*bolt;
    m.occlusion*=(.896-.235*rim-.254*bolt)*(1.-.558*shadow);
    m.shine=.638;
    m.metal*=.66;
    m.rough+=.079;
  }
}
void exposedIron(inout Finish m,vec2 q,float pix){
  bool wire=kind==TIE;
  bool bar=kind==REBAR;
  vec2 uv=bar||wire?vec2(plateUV.x,.109*plateUV.y)+clay.r*14.7:q;
  vec4 scab=noise4(uv*4.212);
  vec4 fine=noise4(uv*17.431);
  vec3 source=detail(1.,uv*2.75);
  vec3 oxide=toLinear(source*vec3(1.14,.781,.567));
  float ferrous=smoothstep(.003,.093,source.r-source.g+.047*(scab.g-.562));
  float broken=smoothstep(.39,.696,.38*ferrous+.29*scab.g+.22*fine.g+.18*scab.b);
  vec3 rust=mix(vec3(.058,.015,.005),oxide*.648,.58)*(.628+.71*scab.b);
  vec3 iron=mix(vec3(.041,.032,.022),vec3(.154,.112,.069),fine.r);
  float flank=.0,raised=.0;
  if(bar&&plateUV.y>=0.){
    // Raked ribs either side of a longitudinal seam. Resolve to their
    // mean coverage when the pitch drops below a pair of screen pixels.
    bool rolled=plateUV.y>=1.9;
    float a=2.*PI*plateUV.y;
    float pitch=rolled?.022:.0177;
    float winding=plateUV.x/pitch+(rolled?.5-.387*cos(a):.467*cos(a));
    float coverage=1.-smoothstep(.178,.47,fwidth(winding));
    float thread=smoothstep(.371,.94,cos(winding*2.*PI));
    flank=smoothstep(.947,.999,abs(cos(a)));
    raised=max(flank,thread*coverage+.183*(1.-coverage));
    m.height+=(rolled?.00017:.00106)*raised*coverage;
    m.color=mix(iron*.683,rust*.829,.25+.694*broken);
    m.color*=.439+.378*fine.b+.652*raised;
    float scale=smoothstep(.327,.714,.378*scab.b+.335*scab.g+.373*fine.b);
    vec3 slag=mix(vec3(.015,.012,.009),vec3(.041,.026,.015),fine.g);
    m.color=mix(m.color,slag,.406*(1.-scale));
    m.occlusion*=.671+.197*scale+.129*raised;
  }else if(bar){
    m.color=vec3(.042,.025,.013)*(.39+scab.r);
  }else if(wire){
    m.color=mix(iron*.56,rust,.27+.35*ferrous);
  }else{
    // Remnants of grey galvanizing, dark edges and red-brown corrosion.
    vec3 zinc=mix(vec3(.083,.084,.072),vec3(.235,.216,.178),scab.b);
    m.color=mix(zinc*.76,rust*.771,broken);
    m.color*=.362+1.29*clay.r+.237*fine.r;
    m.occlusion*=.747+.253*scab.r;
  }
  m.slope=relief(1.,uv*2.75)*(.062+.14*broken);
  m.height+=.00037*(fine.g-.5);
  m.rough=.556+.251*broken-.069*raised;
  m.metal=.285-.22*broken+.065*raised;
  m.damp=wire?.202:.147;
  m.shine=wire?.22:bar?.278:.432;
  if(bar||wire)m.color*=vec3(.795,.624,.461);
}
