precision highp sampler2DArray;
precision highp usampler2D;
uniform sampler2DArray stoneTex,materialTex;
uniform sampler2D weatherTex,crossingInk,crossingSky,cloudField;
uniform usampler2D crossingSun;
uniform vec3 layers,sun;
uniform bool clayView,reflections,wet;
uniform int stage,passID;
in vec3 place;
in vec3 exteriorNormal;
in vec3 exteriorColor;
flat in int finishID;
in vec2 inkUV;
out vec4 frag;

float clamp01(float a){return clamp(a,0.,1.);}
vec3 linearColor(vec3 rgb){return rgb*rgb;}
float gray(vec3 c){return dot(c,vec3(.26,.64,.1));}
vec4 wear(vec2 uv){return texture(weatherTex,uv);}
float skylightAccess(vec3 P,vec3 N){
  vec2 uv=(-P.xz-.243*N.xz-vec2(20.,-56.))/vec2(256.,128.);
  vec2 w=min(uv,1.-uv);
  float weight=smoothstep(.001,.029,min(w.x,w.y));
  if(weight==0.||P.y>32.)return 1.;
  vec2 x=vec2(.00161,0.),y=vec2(0.,.00321);
  vec4 heights=vec4(textureLod(crossingSky,uv+x,0.).r,textureLod(crossingSky,uv-x,0.).r,
    textureLod(crossingSky,uv+y,0.).r,textureLod(crossingSky,uv-y,0.).r)*(255./8.);
  vec4 h=heights-(P.y+.116*N.y);
  vec4 shade=smoothstep(vec4(.131),vec4(.577),h)/(1.+.143*max(vec4(.0),h-2.31));
  return 1.-.705*dot(shade,vec4(.25))*weight;
}
float sunsetShade(vec3 P,vec3 N,float facing){
  if(facing<=0.)return 0.;
  const vec3 right=vec3(-.268599165,0.,.963252038);
  const vec3 up=vec3(.205011086,.977088757,.057166561);
  vec2 q=vec2(dot(right,P),dot(up,P)),pixel;
  float scale;
  if(q.x>25.58&&q.x<70.389&&q.y> -16.18&&q.y<9.61){
    scale=37.;
    pixel=(q-vec2(25.5,-16.25))*scale+vec2(896.,0.);
  }else if(q.x> -43.86&&q.x< -4.71&&q.y> -29.885&&q.y< -9.56){
    scale=28.;
    pixel=(q-vec2(-44.,-30.))*scale+vec2(896.,960.);
  }else if(q.x>20.2&&q.x<77.57&&q.y> -63.787&&q.y<34.89){
    scale=15.5;
    pixel=(q-vec2(20.,-64.))*scale;
  }else return 1.;
  // Four bilinear visibility taps, each corrected to the receiver plane.
  // Keep bias in world units so a change of atlas scale cannot move a
  // contact line from under a wheel or away from an upright handrail.
  vec2 plane=vec2(dot(right,N),dot(up,N));
  pixel+=.428*plane-.5;
  ivec2 at=ivec2(pixel);
  vec2 frac=fract(pixel);
  vec2 dz=-plane*(168./scale)/max(.216,facing);
  float depth=(64.+dot(vec3(-.941182736,.212832237,-.262445225),P))*168.;
  depth+=.811+168.*(.19+.428*facing)/scale;
  vec4 ref=depth-dot(frac,dz)+vec4(0.,dz,dz.x+dz.y);
  vec4 z=vec4(texelFetch(crossingSun,at,0).r,
    texelFetchOffset(crossingSun,at,0,ivec2(1,0)).r,
    texelFetchOffset(crossingSun,at,0,ivec2(0,1)).r,
    texelFetchOffset(crossingSun,at,0,ivec2(1,1)).r);
  vec4 v=1.-smoothstep(ref-1.45,ref+3.12,z);
  return mix(mix(v.x,v.y,frac.x),mix(v.z,v.w,frac.x),frac.y);
}
float directShade(vec3 P,vec3 N,float facing){
  if(facing<=0.)return 0.;
  float scale=10.;
  vec2 q=-P.xz-P.y*vec2(.63,.25);
  vec2 p;
  if(q.x<123.49&&q.y>-50.7&&q.y<5.55&&q.x>10.23){
    scale=9.;
    p=(q-vec2(10.,-51.))*9.;
  }else if(q.x>60.21&&q.x<162.&&q.y>18.22&&q.y<68.94){
    p=(q-vec2(60.,18.))*10.+vec2(1024.,0.);
  }else if(q.x>122.33&&q.y>-67.697&&q.y<59.6){
    p=(q-vec2(122.,-68.))*8.+vec2(0.,512.);
    scale=8.;
  }else return 1.;
  // Move the receiver in the surface normal before consulting the four
  // neighbouring depth samples. This prevents self-shadowing at a grazing sun.
  p-=(N.xz+vec2(.63,.25)*N.y)*1.007+.5;
  float threshold=(P.y+(.091+N.y*1.007)/scale)*1024.;
  ivec2 at=ivec2(p);
  vec4 z=vec4(texelFetch(crossingSun,at,0).r,
    texelFetchOffset(crossingSun,at,0,ivec2(1,0)).r,
    texelFetchOffset(crossingSun,at,0,ivec2(0,1)).r,
    texelFetchOffset(crossingSun,at,0,ivec2(1,1)).r);
  vec4 visible=1.-smoothstep(vec4(threshold-31.),vec4(threshold+67.),z);
  vec2 blend=fract(p);
  return mix(mix(visible.x,visible.y,blend.x),mix(visible.z,visible.w,blend.x),blend.y);
}
vec3 specular(vec3 base,vec3 L,vec3 V,vec3 N,float rough,float metal,float facing){
  vec3 H=normalize(V+L);
  float nu=clamp01(dot(N,H)),look=clamp01(dot(N,V));
  vec3 F0=mix(vec3(.034),base,metal);
  vec3 F=F0+(1.-F0)*pow(1.-clamp01(dot(H,V)),5.);
  float a=rough*rough,k=.125*(1.+rough)*(1.+rough),q=nu*nu*(a*a-1.)+1.;
  float geo=.25/max(.001,(k+(1.-k)*look)*(k+(1.-k)*facing));
  return F*min(8.,a*a/max(.00005,q*q)*geo);
}
void main(){
  if(passID==4&&place.y<1.999)discard;
  vec3 V=normalize(cameraPosition-place);
  vec3 initial=normalize(exteriorNormal);
  vec3 N=dot(initial,V)<0.?-initial:initial;
  const vec3 key=vec3(1.45,1.22,.94),dome=vec3(.4,.49,.6);
  if(passID==2){frag=vec4(exteriorColor,1.);return;}
  vec3 absN=abs(N);
  bool cap=absN.y>max(absN.x,absN.z);
  vec3 scanU=absN.z>absN.x||cap?vec3(1.,0.,0.):vec3(0.,0.,-1.);
  vec3 scanV=cap?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec2 q=vec2(dot(scanU,place),dot(scanV,place));
  float plane=dot(cross(scanU,scanV),place);
  vec2 st=q+plane*vec2(.351,.631);
  float pix=max(length(dFdx(q)),length(dFdy(q)));
  float clarity=1.-smoothstep(.05,.381,pix);
  vec3 albedo=exteriorColor;
  vec3 surfaceNormal=N;
  float rough=.617,metal=0.,ambient=1.,damp=0.;
  bool cover=finishID==FOLIAGE||finishID==PLANT;
  bool sign=finishID==SIGN||finishID==INSTRUMENT;
  bool carPane=finishID==SIDE_GLASS||finishID==SCREEN_GLASS||finishID==BACK_GLASS;
  bool freight=finishID==CARGO_SHEET;
  float edgeWet=1.-smoothstep(2.,3.244,place.y);
  float gloss=1.;
  vec2 slope=vec2(0.);
  vec4 area=wear(st*.056+vec2(.041,.019));
  vec4 fine=wear(st*.861+area.xy*.011);
  vec4 rain=wear(q*vec2(.167,.0094)+.014*area.xy);
  float streak=.34*rain.r+.36*rain.g+.22*rain.b+.08*rain.a;
  float water=wet?(1.-smoothstep(1.94,2.44+.416*area.g,place.y)):0.;
  if(clayView){
    albedo=vec3(.437,.428,.407);rough=.851;
  }else if(finishID==CEMENT||finishID==ASPHALT||finishID==QUARRY){
    bool road=finishID==ASPHALT,stone=finishID==QUARRY;
    float index=stone?3.:road?2.:0.;
    vec2 uvA=st*(stone?.434:road?.19:.238);
    vec2 uvB=mat2(.7525,.6585,-.6585,.7525)*st*vec2(.128,.139);
    vec4 color=texture(stoneTex,vec3(uvA,index));
    vec4 detail=texture(stoneTex,vec3(uvA,index+4.));
    vec3 stain=texture(stoneTex,vec3(uvB,1.)).rgb;
    float crack=smoothstep(.11,.476,gray(color.rgb));
    float broad=.23*area.r+.39*area.g+.223*area.b+.157*fine.r;
    float leaks=smoothstep(.531,.785,streak+.052*(fine.g-.5));
    float corrosion=smoothstep(.538,.713,streak+.093*area.b+.042*fine.g);
    float lichen=smoothstep(.697,.918,.43*broad+.224*fine.r+.473*area.r+.291*edgeWet);
    vec3 base=linearColor(color.rgb);
    vec3 modulated=mix(vec3(1.),base*(stone?3.14:road?2.68:2.187),.697);
    albedo*=modulated*mix(.573,1.285,broad)*(.784+.374*gray(stain));
    albedo*=mix(.57,1.,crack)*mix(.77,1.,detail.a);
    if(!road&&!stone){
      float course=abs(fract((place.y+.08)/2.141)-.5);
      float seam=(1.-smoothstep(.005,.012+.024*pix,course))*(1.-abs(N.y))*clarity;
      albedo*=1.-.36*seam;
      albedo=mix(albedo,albedo*vec3(.616,.449,.347),corrosion*.917*(1.-abs(N.y)));
    }
    albedo=mix(albedo,vec3(.064,.079,.032)*(.468+.768*fine.r),lichen*.86);
    albedo*=1.-.42*leaks*(1.-abs(N.y));
    slope=(detail.xy*2.-1.)*(stone?.774:road?.48:.441);
    rough=.73+.179*color.a;
    ambient=.599+.391*detail.a;
    damp=water*.908+.172*leaks;
  }else if(carPane){
    // Dark safety glass. The deposits build up against the gasket and
    // at the bottom of both wiper arcs. Filter them as the lens recedes.
    vec2 a=inkUV;
    vec2 rim=min(a,1.-a);
    float px=max(length(dFdx(a)),length(dFdy(a)));
    float edge=min(1.42*rim.x,rim.y);
    float satin=1.-smoothstep(.009,.038+px,edge);
    vec4 grit=wear(st*3.916+.035*area.rb);
    float film=.323*fine.r+.21*area.b+.169*grit.a+.298*streak;
    float dust=smoothstep(.347,.741,film+.19*pow(1.-a.y,3.));
    float haze=1.-smoothstep(.029,.152+px,edge);
    if(finishID==SCREEN_GLASS){
      vec2 d0=(a-vec2(.182,.006))*vec2(1.948,1.);
      vec2 d1=(a-vec2(.628,.011))*vec2(1.948,1.);
      vec2 r=vec2(length(d0),length(d1))+.0037*(grit.rb-.5);
      vec2 w=smoothstep(vec2(.218-px),vec2(.24+px),r)*(1.-smoothstep(vec2(.828-px),vec2(.851+px),r));
      w*=smoothstep(vec2(-.118-px),vec2(-.096+px),vec2(d0.x,d1.x)+.224*a.y);
      float swept=max(w.x,w.y)*smoothstep(.033,.168,a.y);
      dust*=.97-.737*swept;
      dust+=.19*(1.-swept);
      slope.x+=.114*(a.x-.5);
    }else if(finishID==BACK_GLASS){
      // Screen-printed heater filaments embedded in the glass.
      float wire=(1.-smoothstep(.0,.044+6.*px,abs(fract(a.y*13.)-.5)))*(1.-smoothstep(.003,.012,px));
      albedo+=wire*vec3(.081,.028,.008);
      dust*=.61+.65*pow(1.-a.y,3.);
      slope.y=.126*(a.y-.5);
    }else{
      slope.y=.153*(a.y-.5);
    }
    vec4 wash=wear(vec2(a.x*7.31+.058*fine.r,a.y*1.29));
    float streaks=smoothstep(.507,.729,.433*wash.g+.389*grit.b+.178*fine.g);
    dust+=streaks*.327;
    vec3 frost=vec3(.154,.132,.106)*(.46+.877*grit.r+.238*streaks);
    albedo=mix(albedo*(.387+.724*a.y),frost,clamp01(.76*dust+.583*haze));
    albedo=mix(albedo,vec3(.011,.014,.012),satin*.899);
    slope+=(area.rg-.5)*.048+(grit.rg-.5)*(.027+.063*dust);
    rough=.114+.467*dust+.298*haze;
    gloss=2.18-.827*dust-.93*satin;
    ambient=.775+.225*a.y;
  }else if(finishID==OPTIC_GLASS){
    // Prisms pressed in the front cover. Fade the ridges first, then
    // the dark reflector lip. No bright subpixel stripes in reflections.
    vec2 a=inkUV*2.-1.;
    vec2 fw=max(fwidth(a),vec2(.0001));
    float radius=length(a*vec2(.734,.959));
    float reflector=1.-smoothstep(.751,1.031+fw.y,radius);
    float grooves=cos(a.x*51.14)*(1.-smoothstep(.024,.128,fw.x));
    float bands=cos(a.y*29.56)*(1.-smoothstep(.042,.155,fw.y));
    albedo*=.37+.43*reflector+.117*grooves+.063*bands+.154*fine.b;
    albedo+=.324*exteriorColor*pow(max(0.,1.-radius),2.);
    rough=.203+.226*area.g;
    gloss=1.66;
    slope=.214*a+vec2(.136*grooves,.071*bands);
  }else if(finishID==GLASS){
    float film=clamp01(.582*streak+.265*fine.r+.114*area.r);
    float crust=smoothstep(.61,.765,film);
    if(inkUV.x+inkUV.y>0.){
      // Only the surviving laminated windscreen carries local coordinates.
      // A worn arc in the dust follows the pivot of the parked wiper.
      vec2 at=(inkUV-vec2(.55,-.044))*vec2(1.055,1.488);
      float radius=length(at)+.0026*(fine.b-.5);
      float edge=min(min(inkUV.x,1.-inkUV.x),min(inkUV.y,1.-inkUV.y));
      float swept=smoothstep(.248,.271,radius)*(1.-smoothstep(.992,1.027,radius));
      swept*=smoothstep(.09,.18,at.y+.194*at.x);
      crust=clamp01(crust+.347*(1.-swept)+.472*(1.-smoothstep(.0,.14,edge))+.24*(rain.g-.48));
      film=clamp01(film+.25*crust-.137*swept);
    }
    albedo=mix(albedo*vec3(.47,.54,.56)*(.56+.63*area.g),vec3(.134,.118,.098)*fine.r,crust);
    rough=.102+.251*film+.319*crust;
    gloss=1.27-.64*crust;
    slope=.022*(fine.xy-.5)+.039*(area.rg-.5);
  }else if(finishID==LENS||finishID==RUBBER||finishID==CABLE||finishID==MARK){
    float age=.34*area.r+.254*fine.b+.256*fine.r+.15*rain.r;
    albedo*=.632+.593*age;
    rough=finishID==LENS?.248+.214*age:.561+.26*age;
    if(finishID==MARK)albedo*=.627+.33*smoothstep(.493,.734,age);
    if(finishID==LENS)gloss=1.52;
    if(finishID==RUBBER)gloss=.587;
    damp=.78*water;
  }else if(finishID==FOLIAGE){
    vec3 w=N*N;w*=w;w/=dot(w,vec3(1.));
    float dist=length(cameraPosition-place);
    float lod=clamp(log2(max(.1,dist)*.019),0.,3.);
    vec3 p=place*.276;
    vec4 mass=w.x*textureLod(weatherTex,p.zy,lod)+w.y*textureLod(weatherTex,p.xz+.34,lod)
      +w.z*textureLod(weatherTex,p.xy+.67,lod);
    canopySurface(place,N,dot(initial,V),dist,mass,albedo,N);
    ambient=.647+.252*smoothstep(-.57,.86,N.y)+.101*mass.g;
    rough=.772;gloss=.438;
  }else if(finishID==BARK){
    albedo*=barkGrain(weatherTex,place,edgeWet,N);rough=.876;gloss=.28;
  }else if(cover){
    float lightness=clamp01(.432*fine.g+.248*fine.r+.32*area.b);
    albedo*=.478+lightness*lightness*1.552;
    albedo=mix(albedo,albedo*vec3(1.55,1.,.76),.738*smoothstep(.501,.773,lightness));
    rough=.678+.209*fine.r;
    gloss=.47;
    slope=(fine.gb-.5)*.468;
    ambient=.76+.238*area.r;
  }else if(finishID==CLOTH||finishID==SEAT||finishID==COMPOSITE){
    // Waxed canvas, upholstery and moulded phenolic parts cannot rust.
    // Use a filtered weave only where threads are resolvable.
    bool fabric=finishID!=COMPOSITE;
    float abrasion=smoothstep(.51,.79,.377*fine.r+.267*fine.g+.418*area.r+.18*edgeWet);
    vec2 thread=sin(st*809.);
    float weave=(.53*thread.x+.31*thread.y)*float(fabric)*(1.-smoothstep(.002,.007,pix));
    albedo=mix(albedo,vec3(.122,.108,.089),.49*abrasion);
    albedo*=.668+.512*fine.a+.143*weave;
    slope=(fine.ba-.5)*.184+.028*weave;
    rough=fabric?.811:.412;
    gloss=fabric?.382:.931;
  }else if(finishID==DECKING){
    vec2 q=(place.xz+vec2(112.,53.));
    vec2 pitch=mat2(-.078,.997,.997,.078)*q;
    vec2 diamonds=vec2(pitch.x-pitch.y,pitch.x+pitch.y)*9.63;
    vec2 tile=abs(fract(diamonds)-.5);
    float rib=1.-smoothstep(.028,.132,abs(tile.x*.7-tile.y*.34));
    float tread=rib*(1.-smoothstep(.016,.064,pix));
    float dirt=smoothstep(.521,.691,.438*area.r+.365*fine.g+.231*fine.r+.169*edgeWet);
    albedo=mix(albedo,vec3(.116,.051,.027),dirt*.84);
    albedo*=.876+.111*tread+.222*fine.g;
    slope=.156*(fine.xy-.5)+.168*tread;
    rough=.594+.129*dirt;metal=.236;
    damp=.849*water;
  }else if(finishID==WOOD||finishID==SLATTED){
    vec2 uv=vec2(.368,.174)*q;
    vec3 box=texture(materialTex,vec3(uv,5.)).rgb;
    albedo*=mix(vec3(1.),linearColor(box.rgb)*3.487,.781);
    slope=(texture(materialTex,vec3(uv,11.)).rg*2.-1.)*.431;
    rough=.864;
    if(finishID==SLATTED){
      vec2 along=vec2(-.078,.997);
      float p=dot(place.xz,along);
      float a=cap?p:place.y;
      float groove=abs(fract(a*10.61)-.5);
      float fw=max(.018,min(.441,5.305*pix));
      float line=(1.-smoothstep(.0,.033+fw,groove))*(1.-smoothstep(.019,.08,pix));
      albedo*=1.-.813*line;
      slope+=.267*line;
    }
    damp=.712*water;
  }else if(finishID==FOAM){
    albedo*=.81+.33*fine.r;
    rough=.73;
  }else{
    bool bare=finishID==IRON,old=finishID==RUST;
    vec2 uv=st*.584;
    vec3 rust=texture(materialTex,vec3(uv,1.)).rgb;
    vec3 paint=texture(stoneTex,vec3(st*.443,1.)).rgb;
    float iron=smoothstep(.019,.147,rust.r-rust.g);
    float pooling=clamp01(.12*area.r+.195*area.b+.296*fine.g+.204*streak+.185*iron);
    float chip=.356*fine.g+.237*fine.r+.305*area.a+.102*fine.a;
    float damage=pooling+.265*(chip-.5)+.159*(.53-gray(paint))+.127*edgeWet+.093*N.y;
    if(old)damage+=.244;
    if(bare)damage+=.02;
    if(finishID==TIN)damage+=.068;
    bool finish=finishID==BODYWORK||freight;
    if(finish)damage-=.061+.032*abs(N.y);
    float crease=0.,gutter=0.;
    if(freight){
      vec2 at=inkUV;
      vec4 run=wear(at*vec2(4.43,.581));
      vec2 rim=min(at,1.-at)*vec2(.855,1.463);
      float lip=min(rim.x,rim.y);
      float rail=abs(at.x-.661);
      float weld=abs(at.x-.091);
      float y=at.y+.028*(fine.b-.5);
      float drip=1.-smoothstep(.007,.073,abs(fract((.913-y)/.424+.5)-.5)*.211);
      float path=(1.-smoothstep(.018,.076,rail))+(1.-smoothstep(.036,.121,weld));
      gutter=path*(.591*run.r+.409*fine.a);
      crease=1.-smoothstep(.0,.041,lip);
      damage+=.138*crease+.263*gutter*drip+.104*(1.-smoothstep(.0,.27,at.y));
      albedo*=1.-.316*crease-.19*gutter-.204*(1.-smoothstep(.004,.042,rail));
    }
    if(sign)damage-=.082;
    float spot=smoothstep(.545,.724,damage),flaked=smoothstep(.62,.679,damage),oxidized=smoothstep(.684,.754,damage);
    vec3 base=albedo*(.743+.361*area.g+.113*fine.g);
    if(sign){
      float ink=texture(crossingInk,inkUV).r;
      base=mix(base,finishID==SIGN?vec3(.84,.812,.694):vec3(.012,.018,.016),ink*.967);
    }
    vec3 raw=vec3(.214,.211,.194)*(.483+.594*fine.r);
    vec3 patina=mix(vec3(.123,.048,.019),linearColor(rust*vec3(.881,.578,.426)),.76);
    albedo=mix(base,base*vec3(.716,.526,.42),.639*spot);
    albedo=mix(albedo,raw,flaked*.84);
    albedo=mix(albedo,patina,oxidized);
    albedo*=1.-.41*smoothstep(.609,.822,streak+.168*(area.r-.5))*(1.-abs(N.y));
    if(finishID==TIN)albedo*=.49+.58*streak;
    metal=(bare?.636:.114+.64*flaked)*(1.-.851*oxidized);
    slope=(texture(materialTex,vec3(uv,7.)).xy*2.-1.)*(.065+.299*oxidized);
    rough=mix(sign?.396:bare?.353:.485,.854,oxidized)+.149*chip;
    if(finish){
      float wax=smoothstep(.093,.66,fine.g)*(.653+.347*area.b);
      rough=mix(.369-.107*wax,rough*.78,.244+.685*spot);
      gloss=1.31-.57*spot;
      slope*=.348+.572*spot;
      vec4 corrosion=wear(st*3.914+.021*fine.xy);
      vec4 fleck=wear(st*16.31+.025*area.zw);
      albedo*=.734+.201*area.r+.198*fine.g+.123*(fleck.b-.517);
      float worn=smoothstep(.645,.783,.47*corrosion.r+.31*fleck.g+.22*fine.b+.079*spot+.076*gutter);
      float bloom=smoothstep(.502,.659,.527*corrosion.b+.376*fine.r+.097*area.b);
      albedo=mix(albedo,patina,.283*bloom+.58*worn);
      slope+=.163*(fleck.rg-.5)*(.25+worn+bloom);
    }
    ambient=1.-.209*spot;
    damp=.8*water;
  }
  if(!clayView){
    vec3 tangent=scanU*slope.x+scanV*slope.y;
    surfaceNormal=normalize(N+(tangent-dot(tangent,N)*N)*mix(.361,.972,clarity));
    if(!wet)damp=0.;
    albedo*=1.-.458*damp;
    rough=clamp(rough*(1.-.57*damp),.105,.981);
    if(!cover)albedo*=1.-.338*edgeWet*(.724+.276*fine.r);
  }
  if(passID==0&&stage>0){
    frag=vec4(stage==1?albedo:surfaceNormal*.5+.5,1.);
    return;
  }
  float mu=clamp01(dot(surfaceNormal,sun)),dn=dot(N,sun);
  float visible=dusk>0.?sunsetShade(place,N,dot(N,west)):directShade(place,N,dn);
  float upward=clamp01(.5+.5*surfaceNormal.y);
  float access=clamp01(ambient)*(.793+.207*upward)*skylightAccess(place,N);
  vec3 diffuse=dome*mix(.084,1.,upward)*layers.y;
  diffuse+=vec3(.063,.056,.042)*(1.-.718*upward)*layers.z;
  vec3 hdr=albedo*(1.-.739*metal)*(diffuse*access+key*(mu*layers.x*visible));
  if(cover&&!clayView)hdr+=albedo*vec3(.48,.441,.263)*clamp01(-dn)*layers.x*(.38+.62*access);
  if(reflections&&!clayView){
    vec3 reflected=reflect(-V,surfaceNormal);
    float fresnel=pow(1.-clamp01(dot(surfaceNormal,V)),5.);
    vec3 environment=mix(vec3(.071,.095,.098),estuaryHorizon(reflected),smoothstep(-.29,.28,reflected.y));
    vec3 f0=mix(vec3(.036*gloss),albedo,metal);
    vec3 f=f0+(max(vec3(1.-rough),f0)-f0)*fresnel;
    hdr+=environment*f*access*(1.-.94*rough)*layers.y;
    if(visible>0.&&mu>0.)hdr+=specular(albedo,sun,V,surfaceNormal,rough,metal,mu)*key*mu*layers.x*visible;
  }
  if(dusk>0.){
    vec3 late=albedo*eveningLight(surfaceNormal,visible,access)*layers.y;
    late+=hdr*vec3(.091,.063,.061);
    if(reflections&&!clayView&&(carPane||freight||finishID==GLASS||finishID==OPTIC_GLASS||finishID==BODYWORK||finishID==LENS||finishID==IRON)){
      vec3 R=reflect(-V,surfaceNormal);
      float glancing=pow(1.-clamp01(dot(surfaceNormal,V)),4.);
      float bright=((carPane?.091:.042)+.233*glancing)*(1.-rough);
      vec3 horizon=mix(vec3(.091,.093,.092),estuaryHorizon(R),smoothstep(-.113,.392,R.y));
      if(carPane){
        // Reflect the same cloud field as the dome. Keep the sun disk
        // analytic and bounded so a dirty pane cannot flare to white.
        float elevation=max(0.,R.y);
        vec2 cloudUV=vec2(atan(R.z,-R.x)*.159154943+.5,asin(min(1.,elevation))*.636619772);
        vec2 cloud=textureLod(cloudField,cloudUV,0.).rg;
        float sky=smoothstep(.014,.19,elevation);
        vec3 veil=mix(vec3(.051,.086,.166),vec3(.689,.367,.236),exp(-5.88*elevation));
        vec3 mirrored=mix(veil,vec3(.088,.079,.101),.841*cloud.x)+cloud.y*vec3(1.764,.827,.415);
        horizon=mix(horizon,mirrored,sky*.846);
        bright*=1.67;
      }
      late+=horizon*bright*access;
      if(visible>.11)late+=vec3(1.09,.59,.17)*bright*pow(max(0.,dot(R,west)),139.)*visible;
    }
    hdr=mix(hdr,late,dusk);
  }
  if(layers.y>.0)hdr=estuaryAir(hdr,place);
  frag=vec4(max(hdr,vec3(0.)),length(cameraPosition-place));
}
