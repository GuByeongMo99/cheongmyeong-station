void main(){
#ifndef DIRECT_SOLID
  if(passID==1&&pos.y<=waterY+.00013)discard;
#endif
#if defined(FAMILY_WATER)
  if(kind==FLOOD){
    if(passID!=0||!wet||clayView)discard;
    vec2 dt=boreCoords(pos);
    float bank=min(dt.x-55.96-.21*dt.y-.33*cos(3.6*dt.y),64.04-.3*sin(4.*dt.y)-dt.x);
    if(min(bank,2.1-abs(dt.y))<.105*(weather(pos.xz*1.72)-.48))discard;
  }
#endif
#if defined(FAMILY_MASONRY) && !defined(DIRECT_SOLID)
  if(!clayView&&(kind==JOINT||kind==WETMARK))discard;
#endif
#if defined(FAMILY_PLATFORM) && !defined(DIRECT_SOLID)
  if(!clayView&&kind==TACTILE&&pos.y>.0177&&pos.z<1.90&&pos.z> -4.4)discard;
#endif
  // Solid silhouettes need only depth outside the bounce sampler footprints.
  if(passID==2&&texelFetch(shadowTex,ivec2(gl_FragCoord.xy)/8,0).r==0.){
    frag=vec4(0.,0.,0.,1.);return;
  }
  vec3 N0=normalize(nGeom);
  vec3 V=normalize(cameraPosition-pos);
  vec3 an=abs(N0);
  bool horizontal=an.y>max(an.x,an.z);
#ifdef FAMILY_PLATFORM
  bool path=(kind==PLATFORM&&N0.y>.998&&abs(pos.y)<.018)||kind==TACTILE;
#else
  const bool path=false;
#endif
  vec3 U=horizontal||an.z>an.x?vec3(1.,0.,0.):vec3(0.,0.,-1.);
  vec3 B=horizontal?vec3(0.,0.,-1.):vec3(0.,1.,0.);
  vec2 q=vec2(dot(pos,U),dot(pos,B));
  float plane=horizontal?pos.y:an.z>an.x?pos.z:pos.x;
  vec2 st=q+vec2(.641,.213)*plane;
  float pix=max(.000071,.78*max(length(dFdx(q)),length(dFdy(q))));
  Finish m=surface(clay);
  if(clayView){
#if defined(FAMILY_PLATFORM)
    if(kind==SIGN&&all(greaterThanEqual(plateUV,vec2(0.)))&&all(lessThanEqual(plateUV,vec2(1.))))
      m.color=mix(m.color,vec3(.028),texture(letters,plateUV).a);
#endif
    m.shine=0.;
  }else{
#if defined(FAMILY_CAMP)
    outpostFinish(m,q,st,N0,pix);
#elif defined(FAMILY_BANK)
    quayFinish(m,q,st,N0,pix);
#elif defined(FAMILY_TRAIN)
    strandedFinish(m,q,st,N0,pix);
#elif defined(FAMILY_TUNNEL)
    if(kind>=BORECABLE&&kind<=BOREINSULATOR)utilityFinish(m,q,st,N0,pix);
    else boreFinish(m,q,st,N0,pix);
#elif defined(FAMILY_WATER)
    boreFinish(m,q,st,N0,pix);
#elif defined(FAMILY_PLATFORM)
    if(kind==COLUMN)ceramics(m,q,st,N0,pix);
    else if(kind==SIGN||kind==BOLT)plate(m,st,N0,pix);
    else if(path||kind==STEPS)pavement(m,q,st,pix,path);
    else mineral(m,q,st,pix);
#elif defined(FAMILY_IRONWORK)
    if(kind==WIRE||kind==SOCKET||kind==ENAMEL||kind==TRIM||kind==OPAL||kind==REFLECTOR)
      lightingHardware(m,N0,pix);
    else if(kind==GRATE||kind==REBAR||kind==TIE)exposedIron(m,st,pix);
    else if(kind==LEAF||kind==BRANCH)shoot(m,st);
    else iron(m,q,st,N0,pix);
#else
    if(kind==WALL&&abs(pos.x)<6.83&&!horizontal&&pos.y<5.325)ceramics(m,q,st,N0,pix);
    else mineral(m,q,st,pix);
#endif
  }
#if defined(FAMILY_IRONWORK) || defined(FAMILY_TUNNEL) || defined(FAMILY_MASONRY)
  if(!clayView&&pos.z< -46.5&&pos.y<.99&&(kind==SLEEPER||kind==RAIL||kind==TRACKBED||kind==BOREBED||kind==BORESCAR||kind==BOREMUD||kind==BORERIB)){
    vec3 fill=trackContact(pos);
    m.occlusion*=mix(.258,1.,fill.x);
    if(kind==BOREBED||kind==TRACKBED)m.occlusion*=.73;
  }
#endif
  if(!wet)m.damp=m.pool=0.;
  m.damp=sat(m.damp);
  vec2 grad=clamp(heightSlope(q,m.height),vec2(-.81),vec2(.81));
#ifdef FAMILY_MASONRY
  bool fractured=kind==SPALL||kind==TILESHARD||kind==AGGREGATE||kind==RUBBLE||kind==MORTAR;
#else
  const bool fractured=false;
#endif
  // A fracture already has measured grain normals. Avoid counting the same
  // micro-relief twice, particularly on sloping, edge-on faces.
  vec2 s=fractured?m.slope*.78-grad*.214:m.slope-grad;
  s*=mix(1.,.38,smoothstep(.006,.073,pix));
  s=clamp(s,vec2(-.793),vec2(.793))*(1.-.86*m.pool);
#if defined(FAMILY_IRONWORK)
  if(kind==REBAR||kind==TIE)s*=.65;
#endif
  vec3 tangent=U*s.x+B*s.y;
  if(fractured){
    tangent-=N0*dot(N0,tangent);
    tangent*=inversesqrt(1.+2.18*dot(tangent,tangent));
  }
  vec3 normal=normalize(N0+tangent);
  if(!clayView){
    float darken=path?mix(.422,.819,m.pool):.284;
    m.color*=1.-darken*m.damp*(1.-.57*m.metal);
    m.rough=clamp(mix(m.rough,max(.096,m.rough*.41),m.damp),.077,.995);
    m.rough=mix(m.rough,.049,m.pool);
    if(path)m.shine=mix(1.,.59,m.pool);
    float variance=dot(dFdx(normal),dFdx(normal))+dot(dFdy(normal),dFdy(normal));
    m.rough=clamp(sqrt(m.rough*m.rough+min(.163,variance*.38)*(1.-m.pool)),.073,.99);
  }
  if(passID==2){frag=vec4(m.color*(1.-.75*m.metal),1.);return;}
  if(stage==1&&passID==0){frag=vec4(m.color,1.);return;}
  if(stage==2&&passID==0){frag=vec4(normal*.5+.5,1.);return;}
  vec3 radiance=daylight(m,N0,normal,V,path||kind==FLOOD);
  if(lampOn&&passID!=3)radiance+=lantern(pos,N0,normal,V,m)*min(1.,m.occlusion);
  if(!clayView){
    if(gridPower>0.){
      radiance+=reserve(pos,m.color,normal,V,m.metal,m.rough)*m.occlusion;
#if defined(FAMILY_IRONWORK)
      if(kind==OPAL){
        float id=floor((-pos.z-ROW_FIRST)/ROW_PITCH+.5);
        vec3 lp=(lampBasis[clamp(int(id)+1,0,9)]*vec4(pos,1.)).xyz;
        float endWear=1.-smoothstep(.442,.578,abs(lp.z));
        float filament=circuitLamp(id)*(.153+.847*endWear)*(lp.x>.0?1.:.017);
        radiance+=reserveColor(id)*filament*(vec3(1.237)+5.7*m.color);
      }
#endif
#if defined(FAMILY_CAMP)
      if(kind==OUTGLASS&&abs(pos.x+.484)<.176&&abs(pos.y-2.371)<.147&&abs(pos.z+49.534)<.084)
        radiance+=vec3(.059,1.58,.643)*gridPower;
#endif
    }
    if(storyStep==0||storyStep==2)radiance+=markerBounce(pos,normal,m.color);
    if(pos.x< -12.77&&pos.x> -15.781)radiance*=1.-.44*(1.-gateTravel)*smoothstep(12.82,15.704,-pos.x);
  }
  if(pos.x< -12.4)radiance=quayAdapt(radiance,normal,V,m);
  // Ground the four rubber mounts and the accumulator on the radio
  // desk. The precomputed field covers the room, not millimetre gaps.
  if(abs(pos.y-9.79)<.0023&&abs(pos.x+31.95)<.4&&abs(pos.z+16.73)<.96&&stage==0){
    vec2 local=vec2(-pos.z-16.54,pos.x+31.977);
    float caseGap=length(max(vec2(0.),abs(local)-vec2(.331,.224)));
    float powerGap=length(max(vec2(0.),abs(local-vec2(.668,-.042))-vec2(.195,.177)));
    float footGap=length(max(vec2(0.),abs(abs(local)-vec2(.314,.188))-vec2(.041,.029)));
    float coverage=max(.686*(1.-smoothstep(.0,.117,caseGap)),.851*(1.-smoothstep(.0,.097,powerGap)));
    radiance*=1.-max(coverage,.92*(1.-smoothstep(.0,.032,footGap)));
  }
  if(passID==0&&N0.y>.13)radiance*=footfallShade(pos);
  float alpha=length(cameraPosition-pos);
#if defined(FAMILY_WATER)
  if(kind==FLOOD){
    float bank=smoothstep(1.2,2.06,abs(boreCoords(pos).y));
    alpha=1.-(.39+.27*bank)*smoothstep(.036,.95,V.y);
  }
#endif
  frag=vec4(max(vec3(0.),radiance),alpha);
}
