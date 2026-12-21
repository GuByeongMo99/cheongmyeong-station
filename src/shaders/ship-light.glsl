uniform highp sampler3D hullField;
uniform vec4 hullGrid;
uniform mat4 hullInverse;
float boatClamp(float n){return clamp(n,0.,1.);}
float rangeAt(vec3 p){
  vec3 extent=hullGrid.w*vec3(textureSize(hullField,0));
  vec3 uv=(p-hullGrid.xyz)/extent;
  if(any(greaterThan(abs(uv-.5),vec3(.5))))return .5;
  return .5*textureLod(hullField,uv,0.).r;
}
float portShadow(vec3 p,vec3 N,vec3 L){
  float cosine=dot(N,L);
  if(cosine<=.0)return 1.;
  vec3 a=p+N*.023;
  float h=.043,light=1.;
  for(int j=0;j<11;j++){
    float r=rangeAt(a+L*h);
    light=min(light,15.*(r-.003)/h);
    if(r<.008||h>1.831)break;
    h+=max(.018,r*.894);
  }
  return mix(.197,1.,smoothstep(.041,.993,light));
}
float cabinSpace(vec3 p,vec3 dir){
  // Probe the clearance at three physical scales in the camera-facing
  // hemisphere. This leaves broad open surfaces untouched, while a bolt
  // flange or an overhanging fascia really shades the panel behind it.
  vec3 n=normalize(dir);
  float a=boatClamp((rangeAt(p+.045*n)+.009)/.045);
  float b=boatClamp((rangeAt(p+.137*n)+.010)/.137);
  float c=boatClamp((rangeAt(p+.361*n)+.010)/.361);
  return .175+.341*a+.287*b+.197*c;
}
