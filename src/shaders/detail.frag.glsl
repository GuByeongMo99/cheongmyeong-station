flat in vec4 facet;
uniform highp sampler3D field;
uniform vec3 fieldBase,fieldExtent,trackBase,trackExtent;
vec4 irradiance(vec3 p,vec3 normal){
  bool track=p.z< -46.;
  vec3 base=track?trackBase:fieldBase,span=track?trackExtent:fieldExtent;
  vec3 uv=clamp((vec3(p.x,-p.z,p.y)-base)/span,0.,1.);
  vec3 dims=vec3(textureSize(field,0));
  vec3 coord=(.5+uv*(dims*vec3(.5,1.,.5)-1.))/dims;
  if(track)coord.x+=.5;
  vec4 up=textureLod(field,coord,0.);
  vec4 down=textureLod(field,coord+vec3(0.,0.,.5),0.);
  return mix(down,up,.5+.44*normal.y);
}
float sunlightAt(vec3 p){
  float visibility=0.;
  if(p.z< -50.&&p.y> -1.15){
    vec3 projected=vec3(p.xz+sun.xz*((boreMin.z+boreSize.z-p.y)/sun.y),p.y);
    vec3 uvw=(projected-boreMin)/boreSize;
    if(all(lessThan(abs(uvw-.5),vec3(.50)))){
      uvw.z=.5+.5*max(uvw.z,1./float(textureSize(shaftTex,0).z));
      visibility=textureLod(shaftTex,uvw,0.).r;
    }
  }else if(p.y<=.09)visibility=sat(solar()/sun.y);
  else{
    vec3 origin=vec3(p.xz+sun.xz*((apertureSize.z-p.y)/sun.y),p.y);
    vec3 uvw=(origin-apertureMin)/apertureSize;
    if(uvw.z>=1.)visibility=.83;
    else if(all(lessThanEqual(abs(uvw.xy-.5),vec2(.5))))visibility=textureLod(shaftTex,vec3(uvw.xy,min(.5*uvw.z,.5-.5/float(textureSize(shaftTex,0).z))),0.).r;
  }
  return visibility;
}
void main(){
  if(passID==1&&pos.y<=waterY+.00015)discard;
  if(clayView)discard;
  if(passID==2&&kind!=DRY&&kind!=PETAL&&texelFetch(shadowTex,ivec2(gl_FragCoord.xy)/8,0).r==0.){
    frag=vec4(0.,0.,0.,1.);return;
  }
  vec3 V=normalize(cameraPosition-pos);
  vec3 N=normalize(facet.w<0.?facet.xyz:nGeom);
  if(dot(N,V)<0.)N=-N;
  vec3 N0=N;
  bool green=kind==FERN||kind==IVY||kind==BLADE;
  bool leaf=green||kind==DRY||kind==PETAL;
  bool hardware=kind==PAD||kind==SCREW||kind==IRON||kind==RUST;
  bool metal=hardware||kind==STUD;
  Finish m=surface(clay);
  vec2 st=pos.xz+pos.y*vec2(.227,.726);
  vec4 fleck=noise4(st*3.77);
  float spot=dot(fleck,vec4(.18,.34,.28,.2));
  if(leaf){
    float mid=abs(plateUV.x);
    float t=plateUV.y;
    float edge=smoothstep(.45,.98,mid);
    float side=fract(t*(kind==FERN?12.:7.)+1.-mid*(kind==FERN?.39:1.1));
    float vein=thin(side-.41,.035,.61*fwidth(side))*(1.-smoothstep(.13,.65,fwidth(t)*7.));
    float strand=1.-smoothstep(.006,.092+fwidth(mid),mid);
    float rib=vein*.44+.83*strand;
    float grain=gray(detail(3.,st*2.33));
    if(!green){
      float holes=.41*fleck.g+.38*fleck.b+.28*fleck.a+.23*edge+.137*mid;
      if((edge>.26&&grain<.108)||holes>.984)discard;
      vec3 dryScan=detail(3.,st*1.14+vec2(.017,.36));
      float mottling=smoothstep(.237,.632,gray(dryScan)*.73+fleck.r*.31+.29*fleck.b);
      m.color*=mix(vec3(.52,.47,.62),vec3(1.14,1.073,1.21),mottling);
      m.color=mix(m.color,toLinear(dryScan)*vec3(.794,.516,.311),.42);
      m.color*=.78+.32*t;
      if(kind==PETAL)m.color*=vec3(.918,.823,.942);
    }
    m.color*=clamp((.48+.64*spot+.53*grain)*(.92+.14*t)+.11*fleck.a,.47,1.43);
    m.color=mix(m.color,m.color*vec3(1.41,1.25,.95)+vec3(.03,.034,.005),rib*.63);
    float discolor=smoothstep(.51,.75,.44*fleck.y+.27*fleck.x+.18*fleck.z+.26*mid);
    vec3 edgeColor=green?vec3(1.42,.83,.42):vec3(1.31,.76,.57);
    m.color*=mix(vec3(1.),edgeColor,discolor*.71);
    m.color*=1.-.27*edge;
    if(green){
      m.color*=vec3(.94,.755,.68)*mix(.47,1.36,t);
      if(kind==BLADE)m.color*=vec3(.54,.32,.33)*(.69+.53*t);
    }
    N=normalize(N+vec3(.062*(fleck.r-.5),.061*(fleck.g-.5),.093*vein));
    m.rough=green?.474:.618;
    m.shine=green?.47:.62;
  }else if(metal){
    vec2 markUV=(abs(N.y)>.66?pos.xz:abs(N.x)>.68?pos.zy:pos.xy);
    vec3 rust=crust(markUV*1.37);
    float ox=smoothstep(.49,.83,spot+.07*(1.-rust.g));
    m.color=mix(clay,rust,ox*(hardware?.73:.23))*(.76+.44*fleck.r);
    m.metal=hardware?.84-.49*ox:0.;
    m.rough=(hardware?.22:.36)+.22*ox;
    if(kind==PAD){
      float edge=smoothstep(.038,.078,pos.y+1.22);
      float dirt=smoothstep(.397,.73,.52*spot+.38*fleck.b+.24*(1.-rust.g)-.09*edge);
      m.color=mix(clay*plateUV.x,rust*vec3(.631,.478,.338),dirt);
      m.color*=.731+.164*edge+.25*fleck.g;
      m.metal=.72-.47*dirt;m.rough=.38+.31*dirt;
      m.occlusion=.544+.32*edge+.117*N.y;
    }
    if(kind==STUD){m.color*=vec3(.96,.745,.623);m.rough=.315;}
  }else if(kind==TWIG||kind==STALK){
    m.color*=.56+.78*spot;m.rough=.512;
  }else{
    vec2 q=abs(N.y)>.614?pos.xz:abs(N.x)>.628?pos.zy:pos.xy;
    vec2 uv=q*(kind==BALLAST?1.64:2.79)+pos.y*.166;
    vec4 pigmentA=pigment(3.,uv);
    vec4 bumps=grains(3.,uv);
    m.color*=clamp(.025+1.61*gray(pigmentA.rgb)+.82*(spot-.53),.192,1.456);
    if(kind!=CHIP)m.color=mix(m.color,toLinear(pigmentA.rgb)*vec3(.322,.286,.237),.196);
    if(kind==BALLAST)m.color*=vec3(1.17,1.24,1.32);
    if(kind==GRAVEL){
      vec3 binder=toLinear(pigmentA.rgb)*vec3(.348,.304,.261);
      m.color=mix(m.color*vec3(.782,.743,.67),binder,.481);
      m.color*=.538+.517*spot;
    }
    if(kind==CHIP&&N.y<.58)m.color=vec3(.142,.106,.072)*(.34+.84*spot);
    if(kind==GRIT&&pos.x< -6.396&&pos.y>.69)m.color*=vec3(.51,.46,.43);
    m.rough=kind==CHIP?.43:.74;
    N=normalize(N+vec3(bumps.x-.5,.0,bumps.y-.5)*.92);
    m.occlusion=bumps.a*(.446+.554*sat(N.y+.181));
    if(kind==BALLAST||kind==GRAVEL){
      // Dust lodged low in the joints, distinct grains and discontinuous
      // veins of paler material crossing the split and the original face.
      vec3 P=pos*vec3(5.19,5.87,5.31);
      vec2 seam=vec2(dot(P,vec3(.72,.28,.63)),dot(P,vec3(-.51,.84,.24)));
      vec4 mineral=noise4(seam*3.47);
      float width=min(.27,fwidth(seam.x));
      float vein=(1.-smoothstep(.013,.089+width,abs(.57*fleck.r+.3*mineral.g+.13*spot-.537)))*(.089/(.089+width));
      float crystal=smoothstep(.48,.72,.34*mineral.g+.46*mineral.b+.20*mineral.a);
      float dust=smoothstep(.16,.62,plateUV.x+.16*(spot-.47));
      m.occlusion*=.664+.336*dust;
      m.color*=mix(vec3(.862,.825,.792),vec3(1.044),dust)*(.763+.386*mineral.g+.206*crystal);
      m.color+=clay*(.33*vein*(.32+.81*crystal));
      m.rough+=.105*(.41-crystal);
      N=normalize(N+vec3(mineral.rg-.5,mineral.b-.5)*.334);
    }
    m.shine=.189;
  }
  if(wet){
    float damp=green?.392:kind==BALLAST?.28:groundAt(pos).w*(1.-smoothstep(.1,.81,pos.y));
    if(pos.z< -54.)damp=max(damp,smoothstep(54.,56.5,-pos.z)*(1.-smoothstep(63.42,65.,-pos.z))*.83);
    m.color*=1.-damp*.37;
    m.rough*=1.-damp*.39;
  }
  if((kind==CHIP||kind==GRIT||kind==PLASTER)&&pos.y>.026&&pos.y<1.6&&pos.z< -6.&&pos.z> -12.&&pos.x< -2.){
    vec4 soil=debrisAt(pos);
    float reach=1.-smoothstep(.044,.19,pos.y-soil.g*1.65);
    m.occlusion*=mix(1.,.18+.82*soil.b,reach);
    m.shine*=.26;
  }
  if(passID==2){frag=vec4(m.color,1.);return;}
  if(stage==1&&passID==0){frag=vec4(m.color,1.);return;}
  if(stage==2&&passID==0){frag=vec4(N*.5+.5,1.);return;}
  vec4 light=textureLod(diffuseAtlas,diffuseUV/vec2(textureSize(diffuseAtlas,0)),0.);
  if(pos.z< -49.55&&pos.y> -1.235){
    vec4 local=irradiance(pos+vec3(0.,.062,0.),N);
    light=mix(light,local,smoothstep(-1.235,-1.105,pos.y));
  }else if(pos.y>.096&&pos.z> -48.){
    vec4 local=irradiance(pos,N);
    light=mix(light,local,smoothstep(.096,.32,pos.y));
  }else{
    light*=.72+.32*sat(N.y+.02);
  }
  vec3 diffuse=(light.rgb*layers.z+skyTint*light.w*layers.y);
  float visibility=sunlightAt(pos);
  if(pos.z< -46.5&&!leaf){
    vec3 grains=trackContact(pos);
    m.occlusion*=grains.x;
    visibility*=grains.y;
    if(kind==MOSS)m.color*=vec3(.58,.965,.42);
  }
  if(kind==BALLAST&&pos.z>=-46.75){
    float fill=ballastShade(pos);
    float low=1.-smoothstep(-1.337,-1.184,pos.y);
    m.occlusion*=1.-.43*low*(1.-fill);
  }
  if(green)visibility=smoothstep(.135,.853,visibility);
  float direct=visibility*layers.x;
  vec3 outgoing=brdf(m,V,sun,N)*direct*solarTint*mix(.45,1.,m.occlusion);
  vec3 indirect=diffuse*m.color*m.occlusion*(1.-.84*m.metal);
  if(leaf){
    // Thin leaves transmit some sunlight when viewed from the shaded side.
    float back=max(0.,dot(-N,sun));
    vec3 warm=green?vec3(1.45,1.37,.67):vec3(1.217,.88,.55);
    float transmitted=.085+.69*back;
    if(kind==BLADE)transmitted*=.49;
    outgoing+=transmitted*m.color*warm*direct*solarTint;
    if(green)outgoing*=kind==BLADE?.46:.86;
    indirect*=green?.926:1.196;
  }
  vec3 result=(outgoing+indirect)*exposure;
  if(useProbes&&reflections&&passID!=3&&(metal||green)){
    vec3 env=offSurface(pos,reflect(-V,N),m.rough);
    vec3 f=fresnel(mix(vec3(.033),m.color,m.metal),max(.01,dot(N,V)));
    result+=probeWeight*env/(1.+env*.69)*f*(green?.32:.85);
  }
  if(lampOn&&passID!=3)result+=lantern(pos,N0,N,V,m)*(pos.z< -46.5?m.occlusion:1.);
  if(gridPower>0.)result+=reserve(pos,m.color,N,V,m.metal,m.rough)*m.occlusion;
  if(passID==0&&N0.y>.14)result*=footfallShade(pos);
  frag=vec4(max(result,vec3(0.)),length(cameraPosition-pos));
}
