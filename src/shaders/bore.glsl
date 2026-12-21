uniform mat4 carInverse;
vec3 carLocal(vec3 p){return (carInverse*vec4(p,1.)).xyz;}
// Invert the circular arc and its exit tangent. UVs stay continuous around
// the curve, even where the dominant world-space normal switches axis.
vec2 boreCoords(vec3 p){
  vec2 v=vec2(p.x+43.45,-p.z-50.);
  float a=clamp(atan(v.y,v.x),0.,16./46.);
  vec2 n=vec2(cos(a),sin(a));
  return vec2(50.+46.*a+dot(v,vec2(-n.y,n.x)),dot(v,n)-46.);
}
void boreFinish(inout Finish m,vec2 q,vec2 st,vec3 N,float pix){
  vec2 du=boreCoords(pos);
  float d=du.x,u=du.y,z=pos.y;
  float spring=z-1.33;
  float theta=atan(u,max(.00001,spring));
  float t=theta*2.37-sign(u)*min(.0,spring);
  vec2 stoneUV=vec2(d,t);
  vec4 fleck=noise4(st*2.16);
  if(kind==FLOOD){
    // Fine sediment and rust bloom on shallow, calm water. Reflected
    // sleepers and the actual sky are computed later from the mirror view.
    vec2 a=vec2(d,u);
    vec4 grains0=noise4(a*.251);
    float organic=smoothstep(.53,.82,weather(tilt*a*.97)+.21*grains0.r);
    float shoal=smoothstep(1.16,2.27,abs(u)+.34*grains0.g);
    vec3 clayBottom=mix(vec3(.0061,.0101,.0079),vec3(.022,.016,.009),organic*.78);
    float salt=smoothstep(.65,.86,.44*fleck.g+.16*fleck.b+.14*fleck.a+.26*grains0.r);
    m.color=clayBottom*(.66+.42*grains0.g+.84*shoal)+vec3(.017,.013,.008)*salt;
    m.pool=1.-.21*shoal-.19*salt;
    m.rough=.166;m.damp=1.;m.shine=.69;
    return;
  }
  if(kind==WAYMARK){
    float type=texture(letters,vec2(0.,.71875)+clamp(plateUV,.0,1.)*vec2(.375,.28125)).g;
    vec2 pad=min(plateUV,1.-plateUV)*vec2(.864,.268);
    float edge=min(pad.x,pad.y);
    float line=thin(edge-.012,.0027,pix);
    vec4 patina=noise4(st*3.71+.13);
    float stain=.276*patina.r+.168*patina.b+.369*fleck.g+.196*fleck.a;
    float loss=smoothstep(.718,.82,stain+(1.-smoothstep(.0,.033,edge))*.208);
    float scorch=smoothstep(.614,.803,stain+.11*(1.-smoothstep(.009,.086,edge)));
    m.color=mix(vec3(.018,.126,.092),vec3(.674,.665,.562),sat(type+line)*step(.0,edge));
    m.color=mix(m.color,vec3(.274,.123,.047),scorch*.726);
    m.color=mix(m.color,crust(tilt*q),loss);
    m.metal=.093+.476*loss;m.rough=.394+.23*scorch;
    m.slope=relief(1.,tilt*q)*(.093+.43*loss);m.height=.000166*type-.00063*loss;
    m.damp=.226;m.shine=.53;
    return;
  }
  if(kind==BOREPLATE){
    vec2 uv=st*1.79;
    vec3 patina=crust(uv);
    float oxide=smoothstep(.23,.67,.41*fleck.g+.32*fleck.a+.35*(1.-gray(detail(1.,uv))));
    m.color=mix(clay*vec3(.47,.548,.64),patina*vec3(.653,.605,.494),oxide);
    m.metal=.78-.52*oxide;m.rough=.35+.37*oxide;
    m.damp=.43+.2*fleck.r;m.slope=relief(1.,uv)*.57;
    m.shine=.52;
    return;
  }
  if(kind==BOREBED||kind==BORESCAR||kind==BOREMUD){
    bool floor=kind==BOREBED;
    vec2 uv=floor?vec2(d,u):q+vec2(.49,.63)*dot(pos,vec3(.29,.51,.397));
    float turn=floor?1.18:.847;
    vec4 rock=pigment(3.,tilt*uv*turn);
    vec4 grit=grains(3.,tilt*uv*turn);
    vec4 lime=pigment(0.,spin*uv*.913);
    vec3 base=toLinear(rock.rgb)*vec3(.56,.53,.51);
    float moisture=1.-smoothstep(-1.26,-.72,z);
    float crusting=smoothstep(.20,.71,.69*gray(lime.rgb)+.21*fleck.g+.18*grit.b);
    if(floor){
      float rail=1.-smoothstep(.09,.222,abs(abs(u)-.7175));
      float binder=.14+.27*weather(vec2(d*.263,u*.495));
      m.color=mix(base,clay*.36,binder)*(.54+.52*fleck.r)*vec3(.73,.81,.94);
      m.color*=mix(vec3(1.),vec3(.76,.55,.417),rail);
      m.damp=.31+.51*smoothstep(54.,56.,d)*(1.-smoothstep(63.,66.,d));
    }else{
      m.color=mix(base,clay*(.54+.52*gray(lime.rgb)),crusting*.79)*(.73+.39*fleck.r);
      if(kind==BOREMUD)m.color*=vec3(.258,.212,.151);
      m.damp=.21+.44*moisture+.17*fleck.g;
    }
    m.occlusion=clamp(grit.a*(.73+.42*grit.b),.12,1.);
    m.slope=tilt*(grit.xy*2.-1.)*.96+relief(4.,spin*uv*.613)*.44;
    m.height=.00327*(grit.b-.5)+.00163*(fleck.g-.5);
    m.shine=floor?.13:.297;m.rough=.69+.24*rock.a;
    return;
  }
  bool rib=kind==BORERIB;
  vec2 uv=stoneUV;
  if(rib&&(abs(N.z)>.8||z<.974))uv=q+.118*stoneUV;
  if(z>3.89)uv=st;
  vec2 crackUV=uv*.368+vec2(.281,-.219);
  vec4 paint=pigment(0.,crackUV),grain=grains(0.,crackUV);
  vec4 decay=pigment(1.,tilt*uv*.571),flaking=grains(1.,tilt*uv*.571);
  vec4 rough0=noise4(uv*.153+vec2(.782,.035));
  vec4 grit=noise4(uv*1.17);
  float composite=.5+.51*(gray(paint.rgb)-.412)+.47*(gray(decay.rgb)-.42)+.29*grit.g+.221*rough0.r;
  // Segment seams stagger every other ring. Coarse aggregate is revealed at
  // their chipped shoulders and at the spring line, below failing waterproofing.
  float joint=abs(mod(d-50.+.7,1.4)-.7);
  float course=abs(mod(t+.583+.38*mod(floor((d-50.)/1.4),2.),1.166)-.583);
  float seam=min(joint,course);
  float edge=rib?0.:thin(seam,.0051,pix);
  float rim=rib?0.:1.-smoothstep(.003,.022+.015*grit.b,seam);
  float fault=sat((.826-gray(paint.rgb))*.84+.39*(1.-flaking.a)+.126*grit.g+.139*rough0.g+.21*rim);
  float spall=smoothstep(.616,.757,fault);
  vec4 core=pigment(3.,spin*uv*.952);
  vec3 plaster=vec3(.324,.302,.263)*composite;
  vec3 worn=toLinear(core.rgb)*vec3(.47,.451,.438);
  vec3 concrete=mix(plaster,worn,spall*.82);
  // Trace the direction of drainage out of the construction joints. Thick
  // chalky efflorescence borders fine dark channels and old tide marks.
  float a=abs(t)+.14*rough0.g;
  float jitter=.017*(rough0.b-.5)+.006*(grit.g-.5);
  vec2 washAt=vec2(d+jitter+.013*sin(2.63*a+d*1.013),a*.062+sign(t)*.32);
  vec4 streak=noise4(washAt*vec2(.56,1.272));
  vec4 threads=noise4(washAt*vec2(1.73,.674)+.133);
  float wetBand=.594*streak.r+.41*streak.g+.22*threads.g+.14*rough0.r;
  float falloff=.24*smoothstep(2.56,6.47,a)+.099*rough0.g;
  float source=1.-smoothstep(.071,.458,joint);
  float flow=wetBand*.72+source*.16+falloff+.071*threads.r+.062*grit.b;
  float running=smoothstep(.724,.912,flow);
  float lime=(1.-smoothstep(.037,.105,abs(flow-.777)))*(.71*threads.r+.38*grit.a);
  float stain=smoothstep(.826,1.025,flow+.058*streak.a);
  vec3 copper=detail(0.,uv*.416);
  float colony=smoothstep(.41,.91,.29*running+.21*rough0.r+.45*greenMask(copper)+.19*grit.g);
  float floodLine=z+.534+.067*(rough0.g-.5)+.025*(grit.g-.5)+.021*(fleck.b-.5);
  float soaked=1.-smoothstep(-.065,.045,floodLine);
  float shore=1.-smoothstep(.003,.031,abs(floodLine));
  float stripe=thin(z+.197,.049,pix)*smoothstep(.36,.77,rough0.g*.41+flaking.a*.36+.31*grit.r);
  if(abs(u)>2.215&&!rib)concrete=mix(concrete,vec3(.455,.313,.116)*composite,stripe*.797);
  concrete*=mix(vec3(1.),vec3(.56,.538,.48),running);
  concrete=mix(concrete,vec3(.496,.457,.367)*composite,lime*.64);
  concrete*=mix(vec3(1.),vec3(.43,.41,.329),stain*.88);
  concrete=mix(concrete,toLinear(copper)*vec3(.35,.437,.278),colony*.81);
  concrete*=mix(vec3(1.),vec3(.41,.416,.339),soaked);
  concrete=mix(concrete,vec3(.241,.203,.132),shore*.57);
  if(rib)concrete*=vec3(.763,.787,.82)*(.79+.48*clay.r);
  m.color=concrete*vec3(.73,.821,.81)*(1.-.684*edge-.109*rim);
  m.slope=grain.xy*1.76-.88+tilt*(flaking.xy*2.-1.)*.47+relief(0.,uv*.416)*.448;
  m.height=.00236*(grain.b-.5)-.00295*spall+.00111*lime-.002*edge-.00144*rim;
  m.occlusion=clamp(grain.a*(.46+.54*flaking.a)*(1.-.37*edge),.14,1.);
  m.rough=.58+.296*paint.a-.15*running;
  m.damp=sat(.14+.19*rough0.g+.42*running+.243*stain+.39*soaked);
  m.shine=.141+.273*running;
}
