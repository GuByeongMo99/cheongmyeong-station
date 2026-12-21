// GGX lobe in the same radiance convention as the CPU diffuse solver.
vec3 fresnel(vec3 f0,float c){return f0+(1.-f0)*pow(1.-sat(c),5.);}
vec3 brdf(Finish m,vec3 V,vec3 L,vec3 N){
  float cosine=dot(N,L);
  if(cosine<=0.)return vec3(0.);
  float nv=max(.014,dot(N,V));
  vec3 H=normalize(V+L);
  float nh=max(.0,dot(N,H));
  float a2=sq(sq(m.rough));
  float d=nh*nh*(a2-1.)+1.;
  float D=a2/max(.0000002,d*d);
  float k=sq(1.+m.rough)*.125;
  float G=.25/max(.001,(cosine*(1.-k)+k)*(nv*(1.-k)+k));
  vec3 F=fresnel(mix(vec3(.037*m.shine),m.color,m.metal),dot(H,V));
  vec3 spec=F*min(179.,D*G);
  return ((1.-F)*(1.-m.metal*.957)*m.color+spec*float(reflections))*cosine;
}
float solar(){
  if(any(lessThan(solarUV,vec2(0.)))||any(greaterThan(solarUV,vec2(1.))))return 0.;
  return textureLod(solarAtlas,(rect.xy+solarUV*rect.zw)/vec2(textureSize(solarAtlas,0)),0.).r;
}
float shade(float average){
  float local=textureLod(contactAtlas,nearUV/vec2(textureSize(contactAtlas,0)),0.).r;
  if(local>=.9999)return 1.;
  return pow(clamp((1.-.99*local*local)/max(.16,1.-.83*average*average),.10,1.12),1.48);
}
#ifdef LAMP_SAMPLES
centroid in vec4 lampDiffuse,lampForm;
#endif
vec3 daylight(Finish m,vec3 N0,vec3 N,vec3 V,bool deck){
  vec2 uv=diffuseUV/vec2(textureSize(diffuseAtlas,0));
  vec4 e,form;
#ifdef LAMP_SAMPLES
  if(diffuseUV.x<0.){
    e=lampDiffuse;
    form=lampForm;
  }else
#endif
  {
    e=textureLod(diffuseAtlas,uv,0.);
    form=textureLod(formAtlas,uv,0.);
  }
  float visibility=shade(form.a);
  float mu0=dot(N0,sun);
  float leaf=kind==LEAF?1.:0.;
  float s=solar();
  vec3 diffuse=e.rgb*layers.z+e.a*skyTint*layers.y;
  vec3 plain=solarTint*s*layers.x*(mu0<0.&&leaf>0.?.18:1.);
  if(clayView)return (plain+diffuse*visibility)*m.color*exposure;
  vec3 solarBRDF=brdf(m,V,sun,N);
  float lit=sat(s/max(.02,abs(mu0)));
  vec3 direct=solarBRDF*(lit*layers.x)*solarTint;
  if(leaf>0.)direct+=plain*m.color*vec3(1.05,1.09,.69)*max(0.,-mu0)*1.43;
  float reliefLight=clamp(dot((form.xyz-.5)*4.,N-N0)+dot(N,N0),.22,1.88);
  vec3 indirect=m.color*diffuse*visibility*reliefLight*(1.-.81*m.metal);
  vec3 outLight=(indirect*m.occlusion+direct*mix(1.,m.occlusion,deck?.893:.63))*exposure;
  if(!reflections||!useProbes||passID==3)return outLight;
  float nv=sat(dot(V,N));
  float rawNV=sat(dot(V,N0));
  float amount=mix(1.-m.rough*.92,1.-m.rough*.66,m.metal);
  vec3 F0=mix(vec3(.037*m.shine),m.color,m.metal);
  vec3 f=F0+(max(F0,vec3(1.-m.rough))-F0)*pow(1.-nv,5.);
  vec3 h=reflect(-V,N);
  vec3 env=offSurface(pos,h,m.rough);
  float specAO=sqrt(sat(visibility*m.occlusion));
  vec3 reflection=env*f*(amount*specAO)*mix(.69*m.shine,.91,m.metal);
// station.frag is compiled separately for each finish family. The
// shared detail shader has no LAMP_SAMPLES and can draw any family.
#if defined(FAMILY_IRONWORK) || !defined(LAMP_SAMPLES)
  if(kind==REBAR||kind==TIE||kind==GRATE){
    reflection*=vec3(.552,.373,.239)*smoothstep(.016,.48,dot(N0,h));
  }
  if(kind==TRIM||kind==ENAMEL||kind==REFLECTOR||kind==SOCKET||kind==WIRE){
    float grime=smoothstep(.138,.57,m.rough);
    reflection*=mix(.787,.307,grime)*smoothstep(.03,.42,dot(N0,h));
  }
#endif
#if defined(FAMILY_TUNNEL) || !defined(LAMP_SAMPLES)
  if(kind==BORECABLE||kind==BOREPIPE||kind==BOREBOX||kind==BOREMETAL||kind==BOREINSULATOR){
    reflection*=smoothstep(.018,.42,dot(N0,h))*(kind==BORECABLE?.289:.584);
  }
#endif
#if defined(FAMILY_TRAIN) || !defined(LAMP_SAMPLES)
  if(kind>=CARBODY&&kind<=CARDARK){
    reflection*=smoothstep(-.014,.327,dot(N0,h))*(kind==CARGLASS?.783:.492);
  }
#endif
#if defined(FAMILY_TUNNEL) || !defined(LAMP_SAMPLES)
  if(kind==BORELINER||kind==BORERIB||kind==BORESCAR||kind==BOREMUD){
    reflection*=smoothstep(.016,.399,dot(N0,h))*.736;
  }
#endif
#if defined(FAMILY_IRONWORK) || !defined(LAMP_SAMPLES)
  // A narrow moving reflection along the outside of a dusty tube. The
  // glass sees the actual shaft and its reflection is blocked by its tray.
  if(kind==OPAL){
    float ownShade=1.-smoothstep(.05,.89,h.y);
    reflection*=(.34+1.21*ownShade)*smoothstep(.03,.49,dot(N0,h));
  }
  if(kind==BENCH||kind==BANISTER){
    float glint=smoothstep(.78,1.,1.-nv);
    reflection*=.638+1.27*glint;
  }
#endif
  // A coarse, damp concrete surface cannot reflect the sky from the
  // hidden side of the geometric plane, especially at grazing angles.
#if defined(FAMILY_MASONRY) || !defined(LAMP_SAMPLES)
  if(kind==SPALL||kind==CEILING||kind==BEAM||kind==AGGREGATE||kind==BACKFILL){
    reflection*=smoothstep(-.02,.42,dot(N0,h))*mix(.98,.28,smoothstep(.317,.74,m.rough));
  }
#endif
  reflection/=1.+reflection*(.17+.81*m.rough);
  #if defined(HAS_CAB) && defined(FAMILY_TRAIN)
  if(kind>=CARBODY&&kind<=CARDARK)reflection*=cabReflectionAccess(pos,h,m.rough);
  #endif
#if defined(FAMILY_PLATFORM) || defined(FAMILY_WATER) || !defined(LAMP_SAMPLES)
  if(deck&&passID==0&&N0.y>.997&&rawNV>0.&&abs(pos.y-waterY)<.038){
    float wetPart=sat(.49*m.damp*m.damp+m.pool);
    if(wetPart>.006){
      vec2 rip=undulation(pos);
      if(kind==FLOOD){
        vec2 q=pos.xz*vec2(.78,.99);
        rip+=.0096*(noise4(q+vec2(.021,.057)*seconds).gb-.5);
        rip+=.0042*(noise4(tilt*q*2.3-vec2(.043,.023)*seconds).ba-.5);
      }
      vec3 fluidN=normalize(vec3(rip.x,1.,rip.y)+(N-vec3(0.,1.,0.))*mix(.191,.009,m.pool));
      vec3 planeN=normalize(mix(N,fluidN,sat(.472+wetPart*1.06)));
      float blur=mix(max(.389,m.rough),kind==FLOOD?.057:.03,m.pool);
      float eye=max(.0,dot(planeN,V));
      float liquid=fresnelWater(eye);
      vec3 mirror=deckReflection(pos,V,planeN,blur);
      float film=mix(.52,1.,m.pool)*wetPart;
      float glass=mix(.41,1.,smoothstep(.0,.92,m.pool));
      vec3 interfaceR=mix(f,vec3(liquid),film)*(.96-.32*blur)*glass;
      reflection=mix(reflection,mirror*interfaceR*specAO,sat(1.33*wetPart));
      outLight*=1.-liquid*film*probeWeight;
    }
  }
#endif
  return outLight+reflection*probeWeight;
}
