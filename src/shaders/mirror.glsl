// A reflected camera at the currently visible water level. Uses the pool
// projection and depth-aware footprints, with the station's box projections.
uniform sampler2D mirrorMap;
uniform mat4 mirrorVP;
uniform samplerCube frontProbe,shaftProbe,farProbe;
uniform vec3 frontCenter,shaftCenter,farCenter;
uniform bool useProbes;
uniform float probeWeight;
vec3 boxHit(vec3 p,vec3 d,vec3 lo,vec3 hi){
  vec3 origin=clamp(p,lo+.008,hi-.008);
  vec3 wall=mix(lo,hi,step(vec3(0.),d));
  vec3 hit=(wall-origin)/(d+vec3(1.e-8));
  return origin+d*max(0.,min(hit.x,min(hit.y,hit.z)));
}
vec3 offSurface(vec3 p,vec3 R,float rough){
  // The two blend intervals do not overlap. In the large plateaus sample
  // just the contributing cube, including the exact end of each blend.
  float d=-p.z;
  vec3 result=vec3(0.);
  if(frontCenter.z< -38.&&d>44.8&&d<69.3){
    float lod=clamp(8.42*pow(rough,.68)+.36,.18,7.98);
    vec3 env=vec3(0.);
    if(d<60.24){
      vec3 h=boxHit(p,R,vec3(-.05,-1.31,-58.57),vec3(4.72,3.56,-48.7));
      env=textureLod(frontProbe,h-frontCenter,lod).rgb;
    }
    if(d>55.58&&d<63.27){
      vec3 h=boxHit(p,R,vec3(-1.21,-1.31,-64.54),vec3(3.59,3.56,-56.61));
      env=mix(env,textureLod(shaftProbe,h-shaftCenter,lod).rgb,smoothstep(55.58,60.24,d));
    }
    if(d>60.67){
      vec3 h=boxHit(p,R,vec3(-1.79,-1.31,-64.98),vec3(2.89,3.56,-59.61));
      env=mix(env,textureLod(farProbe,h-farCenter,lod).rgb,smoothstep(60.67,63.27,d));
    }
    result=env*smoothstep(44.8,51.85,d)*(1.-smoothstep(64.2,69.3,d));
  }else if(frontCenter.z>=-38.&&d<30.&&p.x> -10.6){
    vec3 h=boxHit(p,R,vec3(-6.36,-.16,-25.),vec3(4.92,5.29,6.5));
    if(p.y<-.08)h=boxHit(p,R,vec3(.67,-1.34,-25.),vec3(4.92,5.29,6.5));
    float lod=clamp(8.7*pow(rough,.68)+.24,.14,7.92);
    vec3 color=vec3(0.);
    if(d<7.58)color=textureLod(frontProbe,h-frontCenter,lod).rgb;
    if(d>2.31&&d<16.21)color=mix(color,textureLod(shaftProbe,h-shaftCenter,lod).rgb,smoothstep(2.31,7.58,d));
    if(d>9.33)color=mix(color,textureLod(farProbe,h-farCenter,lod).rgb,smoothstep(9.33,16.21,d));
    result=color*(1.-smoothstep(17.,30.,-p.z))*(smoothstep(-10.6,-5.,p.x));
  }
  return result;
}
vec2 mirrorProject(vec3 p){
  vec4 h=mirrorVP*vec4(p,1.);
  return h.xy/max(.001,h.w)*.5+.5;
}
float fresnelWater(float cosI){
  float c=clamp(cosI,.001,1.);
  float t=sqrt(1.-.56277*(1.-c*c));
  float s=(c-1.333*t)/(c+1.333*t);
  float p=(1.333*c-t)/(1.333*c+t);
  return .5*(s*s+p*p);
}
vec3 deckReflection(vec3 p,vec3 V,vec3 N,float rough){
  // Traverse to the actual plane along the camera ray, also on worn slabs.
  p+=V*((waterY-p.y)/max(.03,V.y));
  vec2 at=mirrorProject(p);
  vec3 R=reflect(-V,N);
  float eyeDist=distance(p,cameraPosition);
  float path=max(.012,textureLod(mirrorMap,at,0.).a-eyeDist);
  vec2 rayUV=mirrorProject(p+R*path);
  float second=max(.012,textureLod(mirrorMap,rayUV,0.).a-eyeDist);
  float tolerance=.13+.21*min(path,second);
  float agree=1.-smoothstep(tolerance,tolerance*3.51,abs(second-path));
  float lengthToHit=mix(min(path,second),second,agree);
  rayUV=mirrorProject(p+R*lengthToHit);
  vec2 ext=abs(rayUV-.5);
  rayUV=mix(rayUV,at,smoothstep(.462,.502,max(ext.x,ext.y)));
  float size=float(textureSize(mirrorMap,0).y);
  float blur=size*.394*rough*rough*lengthToHit/max(.035,lengthToHit+eyeDist);
  float lod=clamp(log2(max(max(1.,blur),rough*rough*46.)),0.,7.41);
  vec3 color=textureLod(mirrorMap,rayUV,lod).rgb;
  if(lod>.93){
    vec2 along=normalize(vec2(R.z,-R.x)+vec2(.00001));
    vec2 delta=mirrorProject(p+lengthToHit*(R+vec3(along.x,0.,along.y)*(.118*rough*rough)))-rayUV;
    delta=clamp(delta,vec2(-.036),vec2(.036));
    color=color*.46+.27*(textureLod(mirrorMap,rayUV+delta,lod-.43).rgb+textureLod(mirrorMap,rayUV-delta,lod-.43).rgb);
  }
  return color;
}
vec2 undulation(vec3 p){
  vec2 ripple=vec2(0.);
  for(int i=0;i<16;i++){
    vec4 impact=rings[i];
    float age=impact.z;
    if(age<0.||age>2.25||impact.w<=.0)continue;
    vec2 d=p.xz-impact.xy;
    // Even at the oldest active age the envelope is below 1e-14 by 2.5 m.
    if(dot(d,d)>6.25)continue;
    float dist=length(d);
    float front=age*.486-dist;
    float env=exp(-sq((front-.057)/(.111+.042*age))-age*1.44);
    float radius=47.*front+69.*front*front;
    float hit=cos(radius)*env+cos(radius*1.73+.44)*env*.23;
    // A short-lived steeper crest catches the sky. The trailing ring
    // travels farther but is much shallower than the initial impact.
    float crest=exp(-sq((front-.021)/.053)-age*2.96)*cos(87.*front);
    ripple+=d/max(.015,dist)*(impact.w*(.063*hit+.131*crest));
  }
  return ripple;
}
