// Linear radiance, tailored to the same film curve as the station.
// The cool river mist thins above the floodplain. A longer, warmer
// scattering path faces the sun. Both the view and its reflection use it.
uniform float dusk,homeSignal;
const vec3 west=vec3(-.941164,.212828,-.26244);
vec3 eveningLight(vec3 n,float visibility,float ao){
  float key=max(dot(n,west),0.)*visibility;
  float up=clamp(.5+.5*n.y,0.,1.);
  vec3 diffuse=mix(vec3(.033,.022,.019),vec3(.121,.142,.205),up);
  return ao*diffuse+vec3(1.325,.599,.211)*key;
}
vec3 estuaryHorizon(vec3 ray){
  float aureole=pow(max(0.,dot(ray,vec3(-.5215,.8278,-.2069))),4.);
  vec3 day=vec3(.887,1.115,1.324)+vec3(.94,.71,.41)*aureole;
  if(dusk<=0.)return day;
  float toward=pow(max(0.,dot(ray,west)),11.);
  vec3 gold=vec3(.589,.346,.264)+vec3(1.736,.612,.181)*toward;
  return mix(day,gold,dusk);
}
vec3 estuaryAir(vec3 hdr,vec3 worldPosition){
  vec3 path=worldPosition-cameraPosition;
  float dist=max(.001,length(path));
  vec3 ray=path/dist;
  float low=exp2(-.012*max(worldPosition.y-3.,0.));
  float clarity=mix(.33,1.,smoothstep(52.,355.,dist));
  float depth=max(dist-12.,0.)*(clarity*(.000153+.000068*low)+.00041*smoothstep(420.,2250.,dist));
  vec3 transmit=exp2(-depth*mix(vec3(1.03,1.23,1.43),vec3(1.511,1.266,1.216),dusk));
  vec3 haze=estuaryHorizon(ray);
  return hdr*transmit+haze*(1.-transmit);
}

#ifdef PIER_LIT
in vec2 occluders;
#endif
uniform highp sampler3D pierField;
uniform highp sampler2D deckLight;
float stockShadow(vec2 p,vec2 span){
  float dist=length(max(abs(p)-span,vec2(0.)));
  return .734*(1.-smoothstep(.0,.039,dist))+.224*(1.-smoothstep(.016,.166,dist));
}
float benchOcclusion(vec3 q){
  float light=1.;
  if(q.z>.11&&q.z<.954&&abs(q.y-4.794)<.022){
    float dx=min(abs(q.x-.113),min(abs(q.x+5.12),abs(q.x-7.34)));
    float bag=stockShadow(vec2(dx,q.z-.558),vec2(.247,.118));
    vec2 p=q.xz-vec2(1.375,.598);
    float box=stockShadow(p,vec2(.145,.052));
    float leg=length(max(abs(abs(p)-vec2(.127,.042))-vec2(.018,.009),vec2(.0)));
    float flask=length(q.xz-vec2(1.865,.598));
    float cup=min(length(q.xz-vec2(1.696,.598)),length(q.xz-vec2(1.968,.598)));
    float cups=max(1.-smoothstep(.034,.079,cup),1.-smoothstep(.048,.113,flask));
    float tickets=stockShadow(q.xz-vec2(1.04,.709),vec2(.154,.061));
    float fall=max(max(.93*bag,.846*cups),max(.39*tickets,max(.82*box,.946*(1.-smoothstep(0.,.019,leg)))));
    light=1.-fall;
  }
  else if(abs(q.y-4.28)<.025&&abs(q.z-3.05)<.55&&abs(q.x+5.93)<1.934){
    float a=clamp(floor((q.x+7.212)/.846+.5),.0,3.);
    light=1.-.875*stockShadow(q.xz-vec2(-7.209+.846*a,3.057),vec2(.328,.187));
  }
  return light;
}

bool onFloor(vec3 q,vec3 n){
  return abs(q.y-4.282)<.018&&n.y>.72&&q.z> -3.397&&q.z<4.986&&abs(q.x)<16.79;
}
vec2 floorLight(vec3 q){
  return texture(deckLight,(q.xz+vec2(16.8,3.4))/vec2(33.6,8.4)).rg;
}
uniform vec4 pierGrid;
vec3 landingVector(vec3 p){
  return vec3(dot(p.xz,vec2(.107790,-.994174)),p.y,dot(p.xz,vec2(.994174,.107790)));
}
vec3 landingPoint(vec3 p){
  return landingVector(p+vec3(287.62,0.,88.));
}
float wharfClearance(vec3 p){
  vec3 size=vec3(textureSize(pierField,0))*pierGrid.w;
  vec3 q=(p-pierGrid.xyz)/size;
  if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.25;
  return 1.25*textureLod(pierField,q,0.).r;
}
float wharfAmbient(vec3 p,vec3 n){
  // Three radii differentiate contact, recesses and the canopy overhead.
  vec3 q=landingPoint(p),normal=landingVector(n);
  float ambient=1.;
  if(onFloor(q,n))ambient=.744*floorLight(q).r;
  else{
    float nearWall=min(1.,wharfClearance(q+.096*normal)*10.41);
    float recess=min(1.,wharfClearance(q+.278*normal)*3.68);
    float surround=min(1.,wharfClearance(q+.667*normal)*1.52);
    float sky=1.-.317*smoothstep(.4,3.26,5.72-q.z)*(1.-smoothstep(7.6,7.721,q.y));
    ambient=sky*pow(.164+.369*nearWall+.293*recess+.174*surround,1.62);
  }
  return ambient;
}
float lampVisibility(vec3 q,vec3 N,vec3 delta){
  float z=length(delta);
  vec3 L=delta/max(z,.001);
  vec3 origin=q+N*.073;
  float cone=1.;
  float t=.107;
  // The grate, suspended wiring and luggage need to interrupt the spill.
  for(int i=0;i<10;i++){
    if(t>z-.332)break;
    float a=wharfClearance(origin+L*t);
    float vis=smoothstep(.013,.063+t*.087,a);
    cone=min(cone,mix(1.,vis,smoothstep(.332,.784,z-t)));
    if(cone<.004)break;
    t+=max(.044,a*.861);
  }
  return .24+.76*clamp(cone,0.,1.);
}

// Light pools follow the actual 6.19° skew of the pier. Use the nearest
// two pendants and the shaded bell above the station name. Sharing their
// positions also puts the light on the fallen ramp and in the reflection.
vec3 harbourSpill(vec3 p,vec3 n){
  vec3 q=landingPoint(p);
  if(abs(q.x)>18.5||q.y>11.81||q.z< -4.12||q.z>10.84)return vec3(0.);
  if(onFloor(q,n))return vec3(1.,.571,.263)*floorLight(q).g;
  vec3 normal=landingVector(n);
  bool close=distance(cameraPosition,p)<53.;
  vec3 to=vec3(-5.112,10.112,6.984)-q;
  float d2=dot(to,to);
  float signal=homeSignal<0.?0.:1.-smoothstep(.14,.31,min(abs(homeSignal-1.),abs(homeSignal-1.94)));
  float cone=smoothstep(.1,.73,dot(normalize(to),vec3(.0,.928,.373)));
  float eye=(2.05+5.61*signal)*cone*max(.01,dot(normal,normalize(to)))/(.826+d2);
  if(q.y<7.606&&q.z<5.54)eye*=.083;
  if(q.y<7.83){
    float left=floor(q.x/4.13);
    for(int i=0;i<2;i++){
      float id=left+float(i);
      if(abs(id)>3.1)continue;
      vec3 r=vec3(id*4.13,7.381,3.32)-q;
      float angle=.12+.88*max(0.,dot(normal,normalize(r)));
      float cutoff=1.-smoothstep(5.4,5.96,q.z);
      #ifdef PIER_LIT
        float occ=(int(id)&1)==0?occluders.x:occluders.y;
      #else
        float occ=close?lampVisibility(q,normal,r):1.;
      #endif
      eye+=cutoff*angle*occ*4.643*(1.-smoothstep(3.32,4.13,abs(r.x)))/(.689+dot(r,r));
    }
  }
  if(close){
    vec3 r=vec3(1.418,5.084,.613)-q;
    eye+=.027*max(.0,dot(normal,normalize(r)))/(.023+dot(r,r));
  }
  return vec3(1.,.561,.249)*eye;
}
