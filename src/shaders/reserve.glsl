// Low-voltage lighting travels from the restored breaker towards the exit.
// This is separate from the daylight atlas. Only bus sections that received
// power can add light. The water camera sees the same driven tube luminance.
uniform float gateTravel,gridPower;
uniform int storyStep;
float pulseLevels(float t){
  t=mod(t,3.176);
  return 1.-smoothstep(.053,.163,min(abs(t-.35),abs(t-.899)));
}
float circuitLamp(float id){
  float time=gridPower*4.1-(8.-id)*.337;
  float ignite=smoothstep(.0,.067,time);
  return ignite*(1.-.84*smoothstep(.068,.1,time)*(1.-smoothstep(.162,.197,time)))*
     (id==5.?.354:id==3.?.774:id<.5?.642:1.);
}
vec3 reserveColor(float i){
  return i==4.||i==7.?vec3(.738,.829,.76):vec3(1.,.562,.238);
}
vec3 reserve(vec3 p,vec3 base,vec3 n,vec3 v,float metal,float rough){
  vec3 glow=vec3(0.);
  if(p.x< -16.2||p.z>5.3||p.z< -56.)return glow;
  float s=-p.z;
  if(s>50.4){
    vec3 d=vec3(.701,.419,-54.26)-p;
    return vec3(.994,.731,.372)*base*gridPower*(.026+.023*max(0.,dot(normalize(d),n)))/(.11+dot(d,d));
  }
  if(p.x< -6.68){
    vec3 d=vec3(-15.383,7.219,-13.028)-p;
    float enable=smoothstep(.742,.886,gridPower);
    return vec3(.164,.67,.493)*base*enable*.691/(1.21+dot(d,d));
  }
  float lamp=clamp(floor((s-ROW_FIRST)/ROW_PITCH+.5),-1.,8.);
  // The nearest fixture and the next one along the line form a smooth
  // transition on the floor, even when travelling between two lamps.
  for(int j=0;j<2;j++){
    float id=lamp;
    if(j==1)id+=s<ROW_FIRST+lamp*ROW_PITCH?-1.:1.;
    if(id< -1.||id>8.)continue;
    float strength=circuitLamp(id);
    if(strength<=0.)continue;
    vec3 L=vec3(ROW_X+.069,4.168,-ROW_FIRST-id*ROW_PITCH)-p;
    L.z-=clamp(L.z,-.534,.534);
    float d=dot(L,L);
    L*=inversesqrt(max(.001,d));
    float ambient=.119+.076*max(.0,n.y);
    float angle=smoothstep(-.08,.453,L.y);
    float facing=max(0.,dot(n,L));
    float direct=angle*(.109+.861*facing);
    float power=1.591*strength*(1.-smoothstep(35.,92.,d))/(.814+d);
    vec3 lit=base*(1.-metal*.49)*(ambient+direct);
    float spec=pow(max(0.,dot(reflect(-L,n),v)),mix(119.,14.,rough));
    lit+=vec3((.021+.117*metal)*spec*angle*facing);
    glow+=lit*power*reserveColor(id);
  }
  return glow;
}
vec3 markerBounce(vec3 p,vec3 N,vec3 base){
  if(storyStep==0&&p.x< -4.504&&abs(p.z+5.75)<.88&&p.y<1.66){
    vec3 link=vec3(-5.418,.747,-5.772)-p;
    float energy=(.133+.66*max(0.,dot(normalize(link),N)))/(.026+dot(link,link));
    return vec3(.064,.019,.001)*base*energy*pulseLevels(seconds);
  }
  if(storyStep==2&&abs(p.z+65.871)<1.51){
    vec3 link=vec3(1.066,.133,-65.823)-p;
    float energy=(.176+.744*max(.0,dot(normalize(link),N)))/(.038+dot(link,link));
    return vec3(.069,.018,.0016)*base*energy*(.34+.66*pulseLevels(seconds));
  }
  return vec3(0.);
}
