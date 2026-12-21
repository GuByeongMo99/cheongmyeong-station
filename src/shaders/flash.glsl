// The flashlight has its own depth test. In addition to this direct term,
// the GPU gathers a single diffuse bounce from the visible illuminated patch.
uniform vec3 torchOrigin,torchDir;
uniform float intensity;
uniform mat4 torchVP;
uniform sampler2D shadowTex,virtualLights;
float lampVisibility(vec3 p,vec3 normal){
  vec4 h=torchVP*vec4(p+normal*.009,1.);
  if(h.w<.041)return 0.;
  vec3 q=h.xyz/h.w*.5+.5;
  if(any(greaterThan(abs(q-.5),vec3(.5))))return 0.;
  vec2 texel=1./vec2(textureSize(shadowTex,0));
  float sum=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    float d=textureLod(shadowTex,q.xy+vec2(float(i),float(j))*texel,0.).r;
    sum+=step(q.z-.000042,d);
  }
  return sum/9.;
}
vec3 lantern(vec3 p,vec3 N0,vec3 N,vec3 V,Finish m){
  vec3 d=torchOrigin-p;
  float r=length(d);
  if(r>32.)return vec3(0.);
  vec3 L=d/max(.001,r);
  float axis=dot(-L,torchDir);
  float cone=smoothstep(.899,.992,axis);
  float beam=cone*(.76+.29*smoothstep(.966,.999,axis));
  vec3 tint=vec3(1.,.948,.829);
  vec3 result=vec3(0.);
  if(beam>0.&&dot(L,N0)>-.015&&dot(L,N)>0.){
    float vis=lampVisibility(p,N0);
    result=brdf(m,V,L,N)*tint*(vis*beam*intensity*.3183)/(.084+pow(r,1.835));
  }
  vec3 indirect=vec3(0.);
  if(layers.z<=0.||r>31.0)return result;
  // A light more than sqrt(23) metres away contributes exactly zero.
  // Test their shared world bounds first. collect.glsl expands each edge
  // outwards before half-float quantisation, including near the train.
  vec3 low=texelFetch(virtualLights,ivec2(16,0),0).xyz;
  vec3 high=texelFetch(virtualLights,ivec2(16,1),0).xyz;
  vec3 outside=max(max(low-p,p-high),vec3(0.));
  if(dot(outside,outside)>23.)return result;
  // collect.glsl still bounds all 16 samples. The outermost one's
  // maximum energy, .039*(1-smoothstep(.065,1,15.4/16)), is < .00019.
  // The .001 test always drops it. Fold angular/radius tests into weight.
  for(int i=0;i<15;i++){
    vec4 emitter=texelFetch(virtualLights,ivec2(i,0),0);
    if(emitter.w<=.001)continue;
    vec3 link=emitter.xyz-p;
    float dist2=dot(link,link);
    float toward=max(0.,dot(link,N));
    vec3 n=texelFetch(virtualLights,ivec2(i,1),0).rgb;
    float f=toward*max(0.,dot(n,-link))/max(.00001,dist2);
    vec3 albedo=texelFetch(virtualLights,ivec2(i,2),0).rgb;
    float weight=f*emitter.w*(1.-smoothstep(8.,23.,dist2))/(dist2+.24+.027*r);
    indirect+=albedo*weight;
  }
  return result+indirect*m.color*(1.-m.metal)*tint*(intensity*.10132);
}
