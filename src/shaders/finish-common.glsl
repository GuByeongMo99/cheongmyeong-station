precision highp sampler2DArray;
precision highp sampler3D;
in vec3 pos,nGeom;
flat in vec3 clay;
flat in int kind;
centroid in vec2 diffuseUV,solarUV,plateUV,nearUV;
flat in vec4 rect;
out vec4 frag;
uniform sampler2D diffuseAtlas,formAtlas,contactAtlas,solarAtlas,letters;
uniform sampler2D weatherTex,groundTex;
uniform sampler2DArray stoneTex,materialTex,breachMap;
uniform sampler3D shaftTex;
uniform vec3 sun,solarTint,skyTint,layers;
uniform vec4 bounds;
uniform vec3 apertureMin,apertureSize,boreMin,boreSize;
uniform float exposure,seconds,waterY,trackWaterLevel;
uniform bool wet,reflections,clayView,lampOn,showLitter;
uniform int stage,passID;
uniform vec4 rings[16];
const float PI=3.14159265359;
float sat(float x){return clamp(x,0.,1.);}
float gray(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 hash3(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
vec3 toLinear(vec3 c){return pow(max(vec3(.001),c),vec3(2.2));}
vec4 noise4(vec2 uv){return texture(weatherTex,uv);}
float weather(vec2 uv){return dot(noise4(uv),vec4(.42,.31,.19,.08));}
vec3 detail(float layer,vec2 uv){return texture(materialTex,vec3(uv,layer)).rgb;}
vec2 relief(float layer,vec2 uv){return texture(materialTex,vec3(uv,layer+6.)).rg*2.-1.;}
vec4 pigment(float layer,vec2 uv){return texture(stoneTex,vec3(uv,layer));}
vec4 grains(float layer,vec2 uv){return texture(stoneTex,vec3(uv,layer+4.));}
const mat2 spin=mat2(.92138,.38867,-.38867,.92138);
const mat2 tilt=mat2(.7998,-.6003,.6003,.7998);
vec4 debrisAt(vec3 p){
  return texture(breachMap,vec3((vec2(p.x,-p.z)-vec2(-8.,6.))/6.,0.));
}
float ballastShade(vec3 p){
  vec2 st=vec2((p.x-.08)/5.28,(10.-p.z)/15.2);
  int band=clamp(int(floor((10.-p.z)/14.5)),0,3);
  vec2 uv=st+vec2(0.,(.35-14.5*float(band))/15.2);
  return textureGrad(breachMap,vec3(uv,6.),dFdx(st),dFdy(st))[band];
}
vec3 trackContact(vec3 p){
  vec2 uv=(vec2(p.x,-p.z)-vec2(-2.91,46.5))/8.;
  if(uv.y<=.02||uv.y>2.982||uv.x<.002||uv.x>.998||!showLitter)return vec3(1.,1.,0.);
  vec4 v=textureLod(breachMap,vec3(uv.x,fract(uv.y),3.+floor(uv.y)),0.);
  float top=dot(v.rg,vec2(256.,1.))*(255./26112.)-1.36;
  float blend=1.-smoothstep(.019,.106,p.y-top);
  float over=smoothstep(.004,.079,top-p.y);
  float contact=v.b*(1.-over*.64);
  return vec3(mix(1.,contact,blend),mix(1.,v.a*(1.-over*.283),blend),top-p.y);
}
vec3 rimDistance(vec3 p){
  return .18*texture(breachMap,vec3((vec2(-p.z,p.y)-vec2(4.,-.24))/6.,1.)).rgb;
}
vec4 groundAt(vec3 p){
  vec2 uv=(vec2(p.x,-p.z)-bounds.xy)/bounds.zw;
  vec4 value=texture(groundTex,clamp(uv,.0,1.));
  vec2 d=min(uv,1.-uv)*bounds.zw;
  return mix(vec4(0.,1.,0.,.0),value,smoothstep(0.,.32,min(d.x,d.y)));
}
// Height in metres. Solve the two screen derivatives in the surface basis.
vec2 heightSlope(vec2 uv,float h){
  vec2 a=dFdx(uv),b=dFdy(uv);
  float det=a.x*b.y-a.y*b.x;
  return (dFdx(h)*vec2(b.y,-b.x)+dFdy(h)*vec2(-a.y,a.x))*sign(det)/max(2.e-9,abs(det));
}
float aa(float edge,float d,float w){return smoothstep(edge-w,edge+w,d);}
float thin(float d,float w,float pix){
  return 1.-aa(w,abs(d),max(.00022,pix*.6));
}
struct Finish{
  vec3 color;
  vec2 slope;
  float height;
  float rough;
  float metal;
  float occlusion;
  float damp;
  float pool;
  float shine;
};
Finish surface(vec3 color){
  return Finish(color,vec2(0.),0.,.71,0.,1.,0.,0.,1.);
}
vec3 crust(vec2 q){
  vec3 r=detail(1.,q);
  return toLinear(r*vec3(1.13,.87,.66));
}
float greenMask(vec3 c){
  return smoothstep(-.022,.083,c.g-.58*c.r-.42*c.b)*smoothstep(.085,.35,1.-gray(c));
}
