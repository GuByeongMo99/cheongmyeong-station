in vec3 world;
uniform highp sampler2D weatherTex,waterReflection;
uniform mat4 tideVP;
uniform vec3 sun,layers;
uniform int passID,stage;
uniform float seconds;
uniform bool clayView,reflections,wet,hasReflection;
uniform vec3 floatRings[4];
uniform vec4 wakeSites[SITES],vessel,wash,trail[12];
// Evaluate the travelling bow wave and the old propeller wash in world
// space. The 11 short segments cost nothing outside the wake's bounds.
float froth(vec2 p,inout vec2 und,inout float shade,vec4 scale,vec4 detail,vec4 lines){
  vec2 a=p-vessel.xy;
  float rr=dot(a,a);
  if(rr>1521.)return 0.;
  vec2 astern=vessel.zw,side=vec2(-astern.y,astern.x);
  float x=dot(a,astern),z=dot(a,side),q=abs(z);
  float boatD=length(vec2(x*.422,z))-.869;
  shade*=.294+.706*smoothstep(-.198,.704,boatD);
  float g=wash.z;
  float noise=.311*detail.z+.39*lines.r+.299*scale.b;
  float power=1.-smoothstep(.0,1.472,max(boatD,0.));
  float wavefront=.811+.131*x+noise*.256;
  float stroke=abs(q-wavefront);
  float flank=smoothstep(-2.8,-.547,x)*(1.-smoothstep(2.3,6.64,x));
  float blade=(1.-smoothstep(.017,.623,stroke))*flank;
  und+=side*sign(z)*(g*blade*.36+power*.064*(noise-.25));
  float froth0=blade*g*(.41+.59*smoothstep(.328,.636,noise));
  if(dusk<.01||x< -2.2&&rr<18.)return froth0;
  float closest=10000.,age=0.,speed=0.;
  vec2 tangent=astern;
  vec2 error=a;
  for(int i=0;i<11;i++){
    vec4 A=trail[i],B=trail[i+1];
    vec2 path=B.xy-A.xy;
    float l2=dot(path,path);
    if(l2<.00001)continue;
    float t=clamp(dot(p-A.xy,path)/l2,0.,1.);
    vec2 rel=p-(A.xy+path*t);
    float d=dot(rel,rel);
    if(d>=closest)continue;
    closest=d;error=rel;
    tangent=path*inversesqrt(l2);
    age=max(.0,seconds-mix(A.z,B.z,t));speed=mix(A.w,B.w,t);
  }
  float Y=dot(error,vec2(-tangent.y,tangent.x));
  float base=sqrt(closest);
  float travel=age*speed;
  float cut=smoothstep(.639,4.368,speed)*(1.-smoothstep(2.38,4.92,age));
  float f=dot(error,tangent);
  cut*=(1.-smoothstep(.23,1.461,max(0.,f)))*smoothstep(-1.328,-.081,f+.174);
  float delta=base-1.067-.29*travel-.177*age+.401*(detail.g-.5);
  float crest=1.-smoothstep(.113,.476+travel*.087,abs(delta));
  float rim=sin(8.7*delta-.53*age+1.741*scale.b);
  float inner=1.-smoothstep(.06,1.322+age*.817,base);
  float ribbon=crest*(.524+.421*rim);
  float rough=ribbon+.916*inner;
  und+=cut*(.174*rough*(detail.ba+lines.rg-1.)
      +.147*crest*vec2(-tangent.y,tangent.x)*sign(Y)*rim);
  float bubbles=smoothstep(.167,.711,.281*scale.a+.373*lines.g+.59*detail.b-.119);
  float frothy=cut*(inner*(.537+.463*bubbles)+1.25*ribbon*bubbles);
  float strength=max(froth0,frothy);
  if(strength<.008)return 0.;
  vec4 vortices=textureLod(weatherTex,.317*p+detail.xy*.077-.211*tangent*age,0.);
  vec4 air=textureLod(weatherTex,2.69*p+vortices.ba*.336+.511*tangent*age,0.);
  float pores=.37*vortices.r+.216*vortices.b+.173*air.g+.241*air.r;
  float fray=smoothstep(.249,.613,pores+.219*strength-.163);
  und+=.147*strength*(vortices.rg+air.rb-1.);
  return min(1.,strength*(.169+1.035*fray));
}
out vec4 frag;
vec2 projectWater(vec3 p){
  vec4 clip=tideVP*vec4(p,1.);
  return clip.xy/max(.0001,clip.w)*.5+.5;
}
float weightEdge(vec2 uv){
  vec2 edge=abs(uv-.5);
  return 1.-smoothstep(.46,.50,max(edge.x,edge.y));
}
vec2 wave(vec2 p,vec2 dir,float k,float rate,float t){
  float at=k*dot(p,dir)+rate*t;
  return dir*cos(at);
}
void main(){
  vec3 path=cameraPosition-world;
  float dist=length(path);
  vec3 v=path/dist;
  vec2 p=world.xz;
  float t=seconds;
  vec2 s=vec2(.754,.657);
  mat2 orient=mat2(.892,-.452,.452,.892);
  float wide=1.-smoothstep(53.,420.,dist);
  float tint=texture(weatherTex,p*.00178).g;
  vec2 swift=vec2(.18,.38)*t;
  vec4 scale=texture(weatherTex,(p+swift)*.018);
  vec4 detail=texture(weatherTex,orient*(p-vec2(.249,-.102)*t)*vec2(.032,.113)+.012*scale.xy);
  vec4 lines=texture(weatherTex,(p+vec2(-.179,.168)*t)*vec2(.113,.343)+.026*scale.xy);
  vec2 und=.0087*wave(p,vec2(.992,.125),1.14,2.84,t)+.011*wave(p,vec2(.974,-.227),1.724,3.71,t)
    +.0061*wave(p,vec2(-.751,.66),2.76,4.59,t);
  und+=.017*(scale.rg-.5)+.021*(scale.ba-.5)+.043*(detail.rg-.5)+.028*(lines.br-.5);
  und*=.33+.67*wide;
  float foam=0.,attenuation=1.;
  for(int i=0;i<SITES;i++){
    vec4 site=wakeSites[i];
    vec2 rel=p-site.xy;
    if(abs(rel.x)>site.z+8.||abs(rel.y)>site.w+9.)continue;
    vec2 uv=rel/site.zw;
    float d=(length(uv)-1.)*min(site.z,site.w);
    attenuation=min(attenuation,.247+.753*smoothstep(.0,3.22,d));
    float choppy=exp(-max(d,0.)*1.1);
    und+=normalize(rel+vec2(.001))*.043*(sin(d*10.86-3.21*t)+detail.y-.5)*choppy;
    foam=max(foam,choppy*smoothstep(.51,.812,detail.r*.49+lines.a*.41+scale.g*.22));
  }
  // Only one buoy is ever near a fragment. Use the heaving object's
  // actual waterline. A short train of capillary ripples and a submerged
  // contact patch keep the float seated when looking steeply down.
  if(dist<69.&&p.x< -65.&&p.x> -236.){
    vec3 circle=floatRings[p.x> -94.?0:p.x> -148.?1:p.x> -205.?2:3];
    vec2 rel=p-circle.xy;
    float r2=dot(rel,rel);
    if(r2<10.5){
      float r=sqrt(r2),d=max(0.,r-circle.z);
      float ring=sin(15.1*d-4.41*t+detail.r*1.07);
      float fade=(1.-smoothstep(39.,69.,dist))*(1.-smoothstep(.0,2.49,d));
      und+=rel/max(.1,r)*(.073*ring*fade*fade);
      float edge=(1.-smoothstep(.007,.142,d+.069*(detail.b-.45)))*fade;
      attenuation*=1.-.68*fade*(1.-smoothstep(-.04,.67,d));
      if(edge>.008){
        vec4 flecks=textureLod(weatherTex,p*1.124+detail.xy*.071+.087*swift,1.);
        float pores=smoothstep(.48,.664,dot(flecks,vec4(.42,.36,.19,.03))+.11*(lines.b-.39));
        foam=max(foam,edge*(.035+.45*pores));
      }
    }
  }
  if(p.x< -270.&&p.x> -294.&&abs(p.y+88.)<21.){
    vec3 q=landingPoint(world);
    vec2 bank=max(abs(q.xz-vec2(.0,.831))-vec2(16.43,4.044),vec2(.0));
    float edge=length(bank);
    // Distance from the hinge to the point where the ramp enters water.
    vec2 side=abs(q.xz-vec2(6.38,13.105));
    float ramp=length(max(side-vec2(1.396,.181),vec2(.0)));
    float d=min(ramp,edge);
    attenuation*=.227+.773*smoothstep(.0,2.961,d);
    if(d<1.21){
      float waterline=wharfClearance(q);
      attenuation*=.337+.663*smoothstep(.0,.95,waterline);
      foam=max(foam,(1.-smoothstep(.019,.287,waterline))*smoothstep(.322,.758,lines.r*.66+detail.b*.34));
    }
  }
  float littoral=exp(-max(0.,-p.x-33.6)*.686)*(1.-smoothstep(10.83,11.36,abs(p.y+13.03)));
  float shade=1.-.729*littoral;
  float along=-p.x;
  float approach=22.5-46.1*smoothstep(98.,308.,along);
  float line=abs(p.y-approach);
  float deck=smoothstep(32.,63.,along)*(1.-smoothstep(281.,315.,along));
  float span=(1.-smoothstep(9.,18.,line))*deck;
  span*=1.-smoothstep(82.,98.,along)*(1.-smoothstep(111.,122.,along));
  shade*=1.-.661*span;
  float wake=0.;
  if(dusk>0.||dot(p-vessel.xy,p-vessel.xy)<17.)wake=froth(p,und,shade,scale,detail,lines);
  vec3 N=normalize(vec3(und.x,1.,und.y));
  if(stage>0){
    frag=vec4(stage==1?vec3(.032,.092,.093):N*.5+.5,1.);return;
  }
  float nv=clamp(dot(N,v),.01,1.);
  vec3 R=reflect(-v,N);
  float F=.022+.978*pow(1.-nv,5.);
  vec3 body=mix(vec3(.013,.049,.058),vec3(.064,.113,.098),tint);
  body*=(.88+.294*scale.b)*attenuation*shade;
  body*=mix(vec3(1.),vec3(.651,.702,.856),dusk);
  vec3 scatter=body*(.467*layers.y+.33*layers.z+.203*layers.x);
  vec3 sky=mix(estuaryHorizon(R),vec3(.221,.442,.659),smoothstep(.012,.58,R.y));
  sky=mix(sky,mix(estuaryHorizon(R),vec3(.07,.128,.238),smoothstep(.085,.47,R.y)),dusk);
  vec3 light=sky*layers.y;
  if(hasReflection&&reflections){
    vec2 center=projectWater(world);
    vec4 sample0=textureLod(waterReflection,center,.7);
    float travel=clamp(sample0.a-dist,1.31,1300.);
    vec2 reflected=projectWater(world+R*travel);
    vec2 sampleUV=mix(center,reflected,weightEdge(reflected));
    float lod=clamp(.18+log2(max(.81,.0041*dist+travel*.0052)),.15,3.);
    // A crest can cover many reflected windows in one screen pixel,
    // especially along grazing rays. Integrate in reflection texels and
    // keep quieter water sharp, including the deck and the boat's wake.
    vec2 texel=sampleUV*vec2(textureSize(waterReflection,0));
    vec2 dx=dFdx(texel),dy=dFdy(texel);
    float footprint=max(dot(dx,dx),dot(dy,dy));
    lod=max(lod,clamp(.376*log2(max(1.,footprint))-.19,0.,3.82));
    vec4 ra=textureLod(waterReflection,sampleUV,lod);
    float delta=min(1.,abs(ra.a-sample0.a)/(1.08+.34*dist));
    float closePath=clamp(min(ra.a,sample0.a)-dist,1.1,150.);
    vec2 nearSample=projectWater(world+R*closePath);
    vec3 rb=textureLod(waterReflection,mix(center,nearSample,weightEdge(nearSample)),lod).rgb;
    light=mix(ra.rgb,rb,.7*delta)*.91;
  }
  float fresnel=reflections?min(.91,F*.931+.045):.0;
  vec3 color=mix(scatter,light,fresnel);
  float glint=pow(max(.0,dot(sun,R)),145.)*5.8;
  float ripple=pow(max(.0,dot(sun,normalize(vec3(und.x*6.,1.,und.y*6.)+v*-.17))),72.);
  color+=vec3(1.,.919,.741)*layers.x*(glint*.5+ripple*.36)*shade;
  if(dusk>.01){
    vec3 sunScatter=vec3(1.,.518,.164);
    float star=pow(max(.0,dot(west,R)),1172.);
    float glow=pow(max(.0,dot(west,R)),132.);
    color+=sunScatter*(star*2.19+glow*.162)*dusk*layers.x*shade;
  }
  color=mix(color,vec3(.432,.507,.463)*layers.y,foam*.569);
  vec3 spume=mix(vec3(.236,.289,.341),vec3(.738,.644,.513),smoothstep(.29,.71,detail.g));
  color=mix(color,spume*layers.y*mix(.52,1.,shade),min(1.,wake));
  if(clayView||!wet)color=mix(vec3(.16,.185,.201),scatter,.24);
  if(layers.y>0.)color=mix(color,estuaryAir(color,world),smoothstep(48.,361.,dist)*.44);
  frag=vec4(max(color,vec3(.0)),dist);
}
