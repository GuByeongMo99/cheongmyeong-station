// The two enamel plates are drawn in the local UV of the stamped face only.
// Distances keep the old paint legible at arm's length and soften at grazing angles.
float utilityStroke(vec2 p,vec2 a,vec2 b){
  vec2 e=b-a;
  return length(p-a-e*sat(dot(p-a,e)/dot(e,e)));
}
float utilitySide(vec2 p,vec2 a,vec2 b){
  vec2 t=normalize(b-a);
  return dot(p-a,vec2(-t.y,t.x));
}
float utilityHangul(vec2 uv){
  // 고압
  vec2 p=(uv-vec2(.208,.088))/vec2(.27,.173);
  float g=utilityStroke(p,vec2(.16,.89),vec2(.84,.89));
  g=min(g,utilityStroke(p,vec2(.84,.89),vec2(.84,.41)));
  g=min(g,utilityStroke(p,vec2(.47,.5),vec2(.47,.13)));
  g=min(g,utilityStroke(p,vec2(.066,.128),vec2(.934,.128)));
  p.x-=1.113;
  float a=abs(length(p-vec2(.31,.749))-.183);
  a=min(a,utilityStroke(p,vec2(.706,.946),vec2(.706,.516)));
  a=min(a,utilityStroke(p,vec2(.706,.75),vec2(.9,.75)));
  p.x=abs(p.x-.44);
  a=min(a,utilityStroke(p,vec2(.27,.401),vec2(.27,.062)));
  a=min(a,utilityStroke(p,vec2(.0,.253),vec2(.27,.253)));
  a=min(a,utilityStroke(p,vec2(.0,.062),vec2(.27,.062)));
  return min(g-.067,a-.053);
}
float utilityWarning(vec2 p){
  float w=max(.001,.68*max(fwidth(p.x),fwidth(p.y)));
  // The edge of the triangle has a constant thickness in physical space.
  float t=min(p.y-.32,(.942-p.y-1.484*abs(p.x-.5))*.59);
  float border=1.-aa(.024,abs(t-.024),w);
  float bolt=utilityStroke(p,vec2(.531,.718),vec2(.418,.548));
  bolt=min(bolt,utilityStroke(p,vec2(.418,.548),vec2(.574,.581)));
  bolt=min(bolt,utilityStroke(p,vec2(.574,.581),vec2(.489,.465))-.001);
  vec2 a=vec2(.456,.402),b=vec2(.561,.461),c=vec2(.451,.519);
  float tip=min(utilitySide(p,a,b),min(utilitySide(p,b,c),utilitySide(p,c,a)));
  float flash=1.-aa(0.,min(bolt-.025,-tip),w);
  float textMask=1.-aa(0.,utilityHangul(p),w*4.97);
  return sat(border+flash+textMask);
}
float utilityNumber(vec2 uv){
  // B-17, with a raised keyline round the enamel.
  vec2 p=(uv-vec2(.174,.202))*vec2(4.55,1.675);
  float b=utilityStroke(p,vec2(.082,.07),vec2(.082,.93));
  vec2 c=vec2(max(0.,p.x-.411),abs(p.y-.5)-.215);
  b=min(b,abs(length(c)-.215)+max(0.,.083-p.x));
  b=min(b,utilityStroke(p,vec2(.875,.5),vec2(1.141,.5)));
  b=min(b,utilityStroke(p,vec2(1.44,.731),vec2(1.68,.93)));
  b=min(b,utilityStroke(p,vec2(1.68,.93),vec2(1.68,.07)));
  b=min(b,utilityStroke(p,vec2(1.443,.07),vec2(1.915,.07)));
  b=min(b,utilityStroke(p,vec2(2.243,.93),vec2(2.849,.93)));
  b=min(b,utilityStroke(p,vec2(2.849,.93),vec2(2.431,.07)));
  vec2 d=min(uv,1.-uv)*vec2(4.55,1.675);
  float edge=abs(min(d.x,d.y)-.125)-.029;
  float w=max(.001,.58*max(fwidth(p.x),fwidth(p.y)));
  return 1.-aa(0.,min(edge,b-.083),w);
}

float utilityDiagram(vec2 p){
  // The top half of a folded maintenance card projects above the door pocket.
  vec2 d=min(p,1.-p);
  float boxLine=abs(min(d.x,d.y)-.054);
  float rail=utilityStroke(p,vec2(.14,.851),vec2(.86,.851));
  rail=min(rail,utilityStroke(p,vec2(.14,.531),vec2(.86,.531)));
  float bus=abs(mod(p.x-.02,.192)-.096);
  float terminal=abs(length(vec2(bus,p.y-.851))-.021);
  float trace=utilityStroke(vec2(bus,p.y),vec2(0.,.531),vec2(0.,.826));
  float fuse=abs(max(bus-.038,abs(p.y-.703)-.058));
  float cuts=min(terminal,min(trace,fuse));
  if(p.x<.21||p.x>.788)cuts=1.;
  float mark=min(min(rail,boxLine),cuts);
  return 1.-aa(.005,mark,max(.001,.65*max(fwidth(p.x),fwidth(p.y))));
}

void utilityFinish(inout Finish m,vec2 q,vec2 st,vec3 N0,float pix){
  vec4 grain=noise4(st*12.53+.27);
  vec4 stain=noise4(st*1.689);
  float crown=smoothstep(.53,.93,N0.y);
  float dust=smoothstep(.35,.753,dot(vec4(stain.rg,grain.gb),vec4(.29,.37,.21,.13))+.105*crown);
  float low=1.-smoothstep(-1.183,-.638,pos.y);
  if(kind==BORECABLE||kind==BOREINSULATOR){
    // Raised mould line along the outer jacket. The arc UVs follow slack
    // sections and do not slide through the skin as a bend turns downwards.
    bool cable=kind==BORECABLE;
    float seam=thin(plateUV.y-.52,.014,min(.19,13.*pix));
    float scuff=smoothstep(.709,.852,.58*grain.g+.42*stain.g);
    m.color=clay*(.43+.44*dust+.16*grain.b);
    m.color+=vec3(.056,.044,.028)*(.67*scuff+.088*seam+.24*low);
    m.height=.000132*seam+.000087*(grain.b-.5)-.00014*scuff;
    m.rough=(cable?.392:.273)+.19*dust+.063*scuff;
    m.damp=.093+.677*low;
    m.shine=cable?.861:.946;
    return;
  }
  if(kind==BORECERAMIC){
    bool lamp=pos.y>1.33;
    float soot=smoothstep(.426,.749,.68*stain.b+.32*grain.r+.084*crown);
    vec3 glaze=lamp?vec3(.632,.682,.635):vec3(.909,.901,.864);
    m.color=clay*mix(glaze,vec3(.364,.326,.242),.527*dust+.422*soot);
    m.rough=(lamp?.131:.207)+.13*dust+.078*soot;
    m.height=.000042*(grain.g-.5);
    m.slope=.009*(grain.bg-.5);
    m.shine=1.05;
    m.damp=.053;
    return;
  }

  bool plaque=kind==BOREHAZARD||kind==BORELABEL;
  if(kind==BORELABEL&&clay.r<.52){
    float ink=plateUV.x>=0.?utilityDiagram(plateUV):0.;
    float fold=exp(-abs(plateUV.x-.5)*73.);
    m.color=clay*vec3(.914,.801,.591)*(.92-.41*dust-.13*fold);
    m.color=mix(m.color,vec3(.026,.034,.032),.862*ink);
    m.rough=.822;
    m.shine=.3;
    m.height=-.00114*fold+.000182*(grain.b-.5);
    return;
  }
  bool pipe=kind==BOREPIPE;
  bool box=kind==BOREBOX;
  bool handwheel=kind==BOREYELLOW&&pos.y>.898;
  // Oblique distance across the bore, independent of the current triangle.
  // Runoff tracks remain vertical around the flange and on the return elbow.
  vec2 run=vec2(-pos.z+.487*pos.x,pos.y);
  vec4 streak=noise4(run*vec2(6.94,.382)+.031*stain.bg);
  vec2 ironUV=spin*(st+.31*q)*1.419;
  vec3 oxide=detail(1.,ironUV);
  vec2 bite=relief(1.,ironUV);
  float red=smoothstep(.01,.144,oxide.r-oxide.g+.051*(grain.a-.57));
  float seep=smoothstep(.583,.779,.56*streak.g+.29*streak.r+.15*grain.g);
  float edge=0.;
  if(box||plaque){
    vec2 e=min(plateUV,1.-plateUV);
    edge=1.-smoothstep(.002,.042,min(e.x,e.y));
  }
  float leak=pipe?1.-smoothstep(.632,1.14,pos.y):0.;
  float freckle=.291*stain.r+.245*grain.g+.108*grain.a+.203*red+.153*streak.g;
  float attack=freckle+.141*edge+.095*seep+.049*crown+.106*leak;
  if(pipe)attack+=.074;
  if(kind==BOREMETAL)attack+=.012-.473*max(0.,clay.r-.27);
  if(plaque)attack-=.107;
  if(handwheel)attack+=.029;
  float halo=smoothstep(.476,.657,attack);
  float worn=smoothstep(.578,.655,attack);
  float rust=smoothstep(.631,.713,attack);
  float scale=smoothstep(.674,.805,attack+.044*grain.g);
  float pits=smoothstep(.672,.881,.66*grain.r+.34*stain.g+.114*rust);
  vec3 paint=clay*(.764+.09*grain.b-.213*dust);
  if(pipe)paint*=vec3(.628,.861,.796);
  if(handwheel)paint*=vec3(.741,.228,.35);
  if(kind==BOREMETAL)paint*=vec3(.819,.866,.894);
  if(plaque&&plateUV.x>=0.){
    float ink=kind==BOREHAZARD?utilityWarning(plateUV):utilityNumber(plateUV);
    ink*=1.-.81*smoothstep(.721,.863,grain.r+.14*stain.g);
    paint=mix(paint,vec3(.018,.019,.015),ink);
    m.height+=ink*.000112;
  }
  vec3 patina=mix(vec3(.201,.074,.018),vec3(.084,.025,.006),grain.b);
  vec3 ferric=mix(patina,toLinear(oxide*vec3(1.14,.814,.528)),.71);
  ferric*=.75+.52*grain.g-.334*scale;
  vec3 raw=vec3(.192,.168,.138)*(.831+.45*stain.b);
  m.color=mix(paint,patina,.473*halo);
  m.color=mix(mix(m.color,raw,worn),ferric,rust);
  m.color*=1.-.27*pits-.16*seep;
  m.rough=mix(kind==BOREMETAL?.437:.392,.82,rust)+.14*dust-.064*(worn-rust);
  m.metal=mix(kind==BOREMETAL?.482:.096,.721,worn)*(1.-.93*rust);
  m.slope+=bite*(.053+.463*rust+.13*scale);
  m.height+=.000118*(grain.b-.5)-.00072*worn+.000531*rust+.000861*scale-.00054*pits;
  m.occlusion*=1.-.232*pits;
  m.damp=sat(.076+.189*seep+.682*leak+.277*low);
  m.shine=.903;
}
