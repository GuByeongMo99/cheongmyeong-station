void pavement(inout Finish m,vec2 p,vec2 st,float pix,bool paving){
  bool strip=kind==TACTILE;
  bool stair=kind==STEPS;
  vec2 unit=stair?vec2(.3,.74):vec2(.58);
  vec2 q=(p+vec2(.224,.12))/unit;
  if(strip)q=(p-vec2(.189,.35))/vec2(.486,.45);
  vec2 id=floor(q);
  vec3 seed=hash3(id+1.41);
  vec2 mid=(.5-abs(fract(q)-.5))*unit;
  float edge=min(mid.x,mid.y);
  vec4 noise=noise4(st*.72);
  vec4 a=noise4(spin*st*1.91);
  vec4 marks=groundAt(pos);
  vec2 uv=spin*st*.351+vec2(.05,.64);
  vec2 ru=tilt*st*.559+vec2(.45,.02);
  // Stagger individual saw-cut slabs without disturbing the long wash
  // patterns. Explicit gradients keep texture LOD continuous at the joints.
  vec2 cu=st*.57+seed.gb*.527;
  vec2 dx=dFdx(st)*.57,dy=dFdy(st)*.57;
  vec3 fine=textureGrad(materialTex,vec3(cu,2.),dx,dy).rgb;
  vec2 fineN=textureGrad(materialTex,vec3(cu,8.),dx,dy).rg*2.-1.;
  vec4 worn=pigment(2.,uv);
  vec4 wn=grains(2.,uv);
  vec4 rubble=pigment(3.,ru);
  vec4 rn=grains(3.,ru);
  vec3 salts=detail(0.,ru*.96);
  float damage=sat(.46*(1.-wn.a)+.34*(1.-wn.b)+.23*(1.-a.b)+.36*noise.r+.34*marks.b);
  float craze=smoothstep(.42,.73,damage);
  float joint=1.-aa(.0027+.00074*noise.b,edge,max(.00038,.64*pix));
  float bevel=aa(.0057,edge,max(.0032,.84*pix));
  float pitField=.21*a.b+.23*a.g+.34*(1.-rn.a)+.24*noise.b+.32*craze;
  float hole=aa(.77,pitField+.25*exp(-max(0.,edge)*130.)+.095*(1.-wn.b),.071);
  float lifted=smoothstep(.87,.997,seed.x)*smoothstep(.68,1.,damage);
  hole=sat(hole+lifted);
  float fleck=gray(fine);
  float grain=gray(worn.rgb);
  float quartz=gray(rubble.rgb);
  float dust=.44*grain+.36*fleck+.20*quartz;
  float value=clamp(.94+.92*(dust-.35)+.32*(quartz-.58)+.51*(fleck-.27),.31,1.41);
  vec3 granite=mix(vec3(.304,.313,.312),vec3(.446,.434,.397),seed.r);
  granite*=value*mix(.84,1.13,seed.b);
  granite*=mix(vec3(1.),vec3(.79,.74,.62),smoothstep(.38,.7,marks.b+noise.g*.36));
  granite*=mix(.77,1.12,smoothstep(.14,.83,gray(salts)));
  // A few old repairs and an irregular band of loose aggregate.
  vec3 earth=vec3(.123,.096,.056)*(.32+1.35*quartz);
  vec3 asphalt=toLinear(rubble.rgb)*vec3(.61,.63,.66);
  m.color=mix(granite,asphalt,hole);
  m.color=mix(m.color,mix(earth,vec3(.043,.04,.039),noise.g),joint*.83);
  m.slope=fineN*.33+spin*(wn.xy*2.-1.)*(.36+hole*.33)+tilt*(rn.xy*2.-1.)*(.17+hole*.64)+.030*(seed.xy-.5);
  m.height=.00165*bevel+.0005*(seed.g-.5)-.0017*hole+.00045*wn.b-.00085*joint;
  m.occlusion=mix(1.,wn.a,.58)*mix(1.,rn.a,hole)*(1.-.19*joint);
  m.rough=clamp(.29+.41*worn.a+.072*seed.g+.17*hole+.16*joint,.41,.84);
  if(stair){
    m.color*=vec3(.395,.428,.472);
    float lip=1.-smoothstep(.008,.092,abs(mod(-pos.x-4.98+.15,.3)-.15));
    m.color*=1.-.24*lip;
    m.rough+=.04;m.shine=.49;
    m.damp=.09;
    return;
  }
  if(strip){
    float lane=step(.178,pos.x);
    float wornYellow=smoothstep(.52,.84,damage*.66+.3*a.g+.16*noise.g+.19*hole+.16*joint);
    vec3 yellow=mix(vec3(.79,.287,.022),vec3(.719,.382,.061),seed.b);
    yellow*=mix(.59,1.17,value*.79)*(.87+.21*noise.g);
    if(pos.y>.019)yellow*=1.136;
    m.color=mix(yellow,granite,wornYellow);
    m.color=mix(m.color,granite,lane);
    m.color*=1.-joint*.29;
    m.rough=mix(.44+.14*noise.g,m.rough,lane);
    m.slope*=.72;
  }
  if(!paving)return;
  float loose=marks.b*(.51+.56*noise.g+.55*noise.b);
  float compost=smoothstep(.49,.945,loose+.19*pitField)*.87;
  vec3 stain=toLinear(detail(3.,st*.73));
  m.color=mix(m.color,(stain*.46+.012)*vec3(.89,.89,.76),compost*.82);
  m.slope+=relief(3.,st*.73)*.27*compost;
  if(showLitter)m.occlusion*=mix(.13,1.,marks.g*marks.g);
  float heightVariance=.055*(wn.b-.49)+.067*(noise.g-.5)+.091*(seed.r-.5)+.028*(a.b-.5);
  float film=marks.r-heightVariance+.058*joint+.011*hole;
  float edgeWidth=clamp(.89*fwidth(film),.005,.043);
  float deep=aa(.518,film,edgeWidth+.009);
  float spread=sat(.12+1.20*marks.a+.45*marks.r+.10*noise.r-.47+.22*grain+.22*joint);
  float shallow=smoothstep(.196,.514,film+noise.b*.027);
  if(strip){
    deep=0.;
    spread=spread*.57;
    shallow=shallow*.33;
  }
  m.damp=sat(.74*spread+.29*shallow+.42*deep);
  m.pool=deep;
  // Dark silt and a narrow mineral rim follow the local water depth.
  float border=exp(-abs(film-.469)*66.)*float(wet);
  float lip=exp(-abs(film-.506)*213.)*float(wet);
  float wetBank=exp(-abs(film-.512)*18.)*float(wet);
  m.color*=1.-border*.49-.27*wetBank;
  if(wet)m.color=mix(m.color,m.color*vec3(.896,.66,.463),m.pool*.61);
  m.color+=vec3(.093,.084,.061)*lip*(.32+noise.g);
  m.height+=.00114*lip;
  m.rough=clamp(m.rough-.089*spread*float(wet)+.073*compost,.19,.92);
}
