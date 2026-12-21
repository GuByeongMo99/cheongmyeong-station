precision highp sampler2DArray;
precision highp usampler2D;
uniform sampler2DArray materialTex,stoneTex,casements;
uniform sampler2D topHorizon,shopText,weatherTex;
uniform usampler2D heightShadow;
uniform vec3 sun,layers;
uniform bool clayView,wet,reflections;
uniform int stage,passID;
in vec3 place,exteriorNormal,exteriorColor;
in vec2 inkUV;
flat in int finishID;
out vec4 frag;
float unit(float x){return clamp(x,0.,1.);}
float occlusion(vec3 n){
  vec2 p=(-place.xz+vec2(32.,109.)-.224*n.xz)/vec2(128.,256.);
  if(any(greaterThan(abs(p-.5),vec2(.493)))||place.y>31.)return .913;
  vec2 s=vec2(.00187,.000934);
  vec4 h=vec4(textureLod(topHorizon,p+s,0.).r,textureLod(topHorizon,p-s,0.).r,
    textureLod(topHorizon,p+vec2(s.x,-s.y),0.).r,textureLod(topHorizon,p+vec2(-s.x,s.y),0.).r)*31.875;
  h=max(h-(place.y+.11*n.y),vec4(0.));
  return 1.-.659*dot(smoothstep(.113,.646,h)/(1.+.173*max(h-3.,vec4(0.))),vec4(.25));
}
float sunny(vec3 n){
  vec2 slope=vec2(.63,.25);
  vec2 p=(-place.xz-slope*place.y+vec2(32.,109.))*8.-(n.xz+slope*n.y)*1.052-.5;
  if(p.x<0.||p.x>1022.||p.y<0.||p.y>2046.)return .922;
  ivec2 at=ivec2(p);
  vec4 z=vec4(texelFetch(heightShadow,at,0).r,texelFetchOffset(heightShadow,at,0,ivec2(1,0)).r,
    texelFetchOffset(heightShadow,at,0,ivec2(0,1)).r,texelFetchOffset(heightShadow,at,0,ivec2(1,1)).r);
  float threshold=(place.y+.025+.131*n.y)*1024.;
  vec4 lit=1.-smoothstep(vec4(threshold-31.),vec4(threshold+45.),z);
  vec2 f=fract(p);
  return mix(mix(lit.r,lit.g,f.x),mix(lit.b,lit.a,f.x),f.y);
}
void main(){
  if(passID==4&&place.y<1.999)discard;
  vec3 v=normalize(cameraPosition-place);
  vec3 n=normalize(exteriorNormal);
  if(dot(n,v)<0.)n=-n;
  vec3 base=exteriorColor;
  bool horiz=abs(n.y)>max(abs(n.x),abs(n.z));
  vec3 u=abs(n.z)>abs(n.x)||horiz?vec3(1.,0.,0.):vec3(0.,0.,-1.);
  vec3 b=horiz?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec2 q=vec2(dot(u,place),dot(b,place));
  vec2 st=q+dot(cross(u,b),place)*vec2(.512,.326);
  float pixel=max(length(dFdx(q)),length(dFdy(q)));
  vec4 grain=texture(weatherTex,.563*st);
  vec4 broad=texture(weatherTex,st*.037);
  vec4 flow=texture(weatherTex,q*vec2(.273,.0146)+.025*broad.gr);
  float vertical=.43*flow.g+.39*flow.b+.18*grain.a;
  float streak=smoothstep(.526,.784,vertical+.041*broad.g);
  float spot=.319*broad.r+.357*grain.g+.324*grain.a;
  float flood=1.-smoothstep(2.23,4.6,place.y+.31*grain.b);
  float shine=.0037,metal=0.;
  vec2 relief=vec2(0.);
  float detail=1.-smoothstep(.059,.324,pixel);
  bool cover=finishID==FOLIAGE;
  if(clayView)base=vec3(.41,.401,.399);
  else if(finishID==CEMENT||finishID==BRICK||finishID==WALL){
    vec2 uv=st*(finishID==BRICK?.414:.231);
    vec4 wall=texture(stoneTex,vec3(uv,0.));
    vec4 scar=texture(stoneTex,vec3(uv,4.));
    relief=(scar.xy-.5)*.72;
    base*=.374+.927*wall.rgb+.19*spot;
    float stain=smoothstep(.569,.766,.334*grain.b+.46*broad.r+.283*vertical+.312*flood);
    base=mix(base,base*vec3(.581,.68,.361),stain);
    if(finishID==BRICK){
      vec2 d=q/vec2(.231,.081);d.x+=.5*mod(floor(d.y),2.);
      vec2 g=(.5-abs(fract(d)-.5))*vec2(.231,.081);
      float lip=1.-smoothstep(.002-pixel*.3,.005+pixel*.4,min(g.x,g.y));
      float id=fract(31.752*fract(dot(floor(d),vec2(.0272,.263))));
      base*=.77+.36*id;
      base=mix(base,vec3(.137,.115,.102),lip*(1.-smoothstep(.014,.081,pixel)));
    }
    if(finishID==WALL){
      float edge=abs(fract((place.y-8.84)/3.046)-.5);
      base*=1.-.17*smoothstep(.334,.502,edge);
    }
    base*=.976-.462*streak-.152*(1.-broad.a);
    if(finishID==WALL)base*=.864-.237*streak-.162*smoothstep(.431,.631,spot+.19*broad.b);
  }else if(finishID==CASEMENT||finishID==CONDENSER||finishID==STAIRLIGHT){
    float id=floor(255.*sqrt(exteriorColor.r)+.5);
    float layer=id+(finishID==CASEMENT?0.:float(CASE_COUNT)+(finishID==STAIRLIGHT?2.:0.));
    vec3 paint=texture(casements,vec3(inkUV,layer)).rgb;
    float stain=smoothstep(.497,.798,vertical*.76+.271*broad.r);
    float salt=smoothstep(.54,.83,grain.b*.46+grain.a*.54);
    if(finishID==CASEMENT){
      base=paint*paint*(.237+1.12*exteriorColor.g);
      base*=.848+.274*spot-.321*stain;
      base=mix(base,vec3(.116,.108,.079),.118*salt);
      float clear=unit((paint.b-paint.r)*17.+.28);
      shine=(.006+.049*clear)*(.747+.44*exteriorColor.b)*(1.-.669*stain);
    }else{
      base=paint*paint*(.719+.322*exteriorColor.g)*(.93-.324*stain+.175*grain.a);
      shine=.011;metal=finishID==CONDENSER?.148:0.;
    }
  }else if(finishID==GLASS||finishID==PANE){
    base*=.366+.587*spot;
    base=mix(base,vec3(.142,.141,.126),smoothstep(.657,.836,vertical)*.81);
    shine=.026+.095*unit(exteriorColor.r*10.5+.44*broad.g-.12);relief=.021*(grain.xy-.5);
    if(finishID==PANE){
      float crack=abs(fract(q.x*.463-q.y*.026+grain.b*.061)-.5);
      base*=1.-detail*.47*(1.-smoothstep(.002,.024,crack));
    }
  }else if(cover){
    // Project against all three planes. One oblique projection collapses
    // into long coloured bands on grazing crowns and their reflections.
    vec3 w=n*n;
    w*=w;
    w/=w.x+w.y+w.z;
    float level=clamp(log2(max(.01,length(cameraPosition-place))*.0121),0.,3.4);
    vec3 p=place*.282;
    vec4 mass=w.x*textureLod(weatherTex,p.zy,level)
      +w.y*textureLod(weatherTex,p.xz+.34,level)
      +w.z*textureLod(weatherTex,p.xy+.67,level);
    canopySurface(place,n,dot(v,normalize(exteriorNormal)),length(cameraPosition-place),mass,base,n);
    shine=.005;
  }else if(finishID==ASPHALT||finishID==QUARRY){
    base*=.43+1.154*grain.g+.381*broad.r;
    relief=(grain.gb-.5)*.776;
  }else if(finishID==BARK){
    base*=barkGrain(weatherTex,place,flood,n);shine=.0026;
  }else if(finishID==SPROUT){
    // Vein and curled edge use the leaf's own coordinates.
    vec2 t=2.*inkUV-1.;
    float vein=1.-smoothstep(.015,.084+min(.5,pixel),abs(t.x));
    base*=.593+.421*grain.r+.291*grain.a+.218*vein-.14*t.y;
    n=normalize(n+.32*(grain.bgr-.5));
    shine=.0063;
  }else{
    bool iron=finishID==IRON||finishID==RUST;
    vec4 oxide=texture(materialTex,vec3(st*.794,1.));
    float chipped=smoothstep(.61,.742,spot*.62+.22*vertical+.15*oxide.r+.12*grain.r
      +(finishID==RUST?.302:iron?.013:-.089));
    if(finishID==LETTER)base=mix(base,vec3(.839,.797,.671),texture(shopText,inkUV).r);
    if(finishID==BLINDS){
      float rib=1.-smoothstep(.081,.44,abs(fract(q.y/.083)-.5));
      base*=1.-rib*.496*detail;
      relief.y+=rib*.47;
    }
    if(finishID==SHEET){
      float z=6.31*q.x;
      float rib=sin(z*6.283185);
      base*=.837+.234*rib*detail-.49*streak;
      relief.x+=.472*cos(z*6.283185);
    }
    if(finishID==WOOD)base*=.36+texture(materialTex,vec3(st*vec2(.699,.072),5.)).rgb;
    else if(finishID==CABLE||finishID==RUBBER)base*=.61+.52*spot;
    else{
      metal=(iron?.532:.078)*(1.-chipped);
      base=mix(base,oxide.rgb*oxide.rgb*vec3(.76,.539,.314),chipped);
      base*=.725-.221*streak+.319*grain.g;
      shine=.011+.057*metal;
    }
  }
  if(wet)base*=1.-.477*flood;
  vec3 N=normalize(n+(u*relief.x+b*relief.y)*detail);
  if(stage>0&&passID==0){frag=vec4(stage==1?base:N*.5+.5,1.);return;}
  float direct=dot(n,sun)>-.04?sunny(n):0.;
  float hemi=unit(.5+.5*N.y);
  float ao=occlusion(n);
  vec3 ambient=vec3(.394,.488,.581)*(.067+.933*hemi)*layers.y;
  ambient+=vec3(.083,.069,.048)*(1.-hemi*.721)*layers.z;
  vec3 key=vec3(1.47,1.214,.897)*direct*layers.x;
  vec3 irradiance=ambient*ao+key*max(dot(sun,N),0.);
  if(cover||finishID==SPROUT)irradiance+=vec3(.391,.341,.174)*unit(-dot(sun,N))*layers.x;
  vec3 hdr=base*irradiance*(1.-metal*.67);
  if(reflections&&!clayView){
    vec3 R=reflect(-v,N);
    vec3 sky=mix(vec3(.023,.062,.074),estuaryHorizon(R),smoothstep(-.193,.594,R.y));
    float fresnel=pow(1.-unit(dot(v,N)),5.);
    hdr+=sky*ao*shine*(.631+1.374*fresnel)*layers.y;
    hdr+=key*shine*pow(max(.0,dot(R,sun)),49.)*2.19;
  }
  if(dusk>0.)hdr=mix(hdr,base*eveningLight(N,direct,ao)+.081*hdr,dusk);
  if(layers.y>0.)hdr=estuaryAir(hdr,place);
  frag=vec4(hdr,length(cameraPosition-place));
}
