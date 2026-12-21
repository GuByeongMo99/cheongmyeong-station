uniform highp sampler2D colorTex,depthTex;
uniform mat4 invTorch;
uniform vec3 origin;
out vec4 result;
vec3 worldAt(vec2 uv){
  float z=textureLod(depthTex,uv,0.).x;
  vec4 p=invTorch*vec4(uv*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}
vec4 hit(float index,out vec2 uv,out vec3 normal){
  float t=(index+.4)*.0625;
  float theta=2.39996323*index;
  uv=.5+vec2(cos(theta),sin(theta))*sqrt(t)*.468;
  vec2 du=vec2(1./vec2(textureSize(depthTex,0)));
  vec3 p=worldAt(uv);
  vec3 dx=worldAt(uv+vec2(du.x,0.))-worldAt(uv-vec2(du.x,0.));
  vec3 dy=worldAt(uv+vec2(0.,du.y))-worldAt(uv-vec2(0.,du.y));
  normal=normalize(cross(dx,dy)+vec3(.0000000001));
  if(dot(normal,origin-p)<0.)normal=-normal;
  float energy=.039*(1.-smoothstep(.065,1.,t))*step(length(p-origin),26.);
  if(max(length(dx),length(dy))>.18)energy=0.;
  return vec4(p+normal*.006,energy);
}
void main(){
  // The last column has a conservative range for all sixteen unoccluded
  // lights. Produce it here while the depth samples are hot. This adds no
  // readback, texture binding or extra render pass.
  int index=int(gl_FragCoord.x),layer=int(gl_FragCoord.y);
  vec2 uv;vec3 n;
  if(index==16){
    vec3 low=vec3(512.),high=-low;
    for(int i=0;i<16;i++){
      vec4 a=hit(float(i),uv,n);
      if(a.w>.00098){low=min(low,a.xyz);high=max(high,a.xyz);}
    }
    result=vec4(layer==0?low-.10:high+.10,0.);
    return;
  }
  vec4 value=hit(float(index),uv,n);
  if(layer==0)result=value;
  else if(layer==1)result=vec4(n,1.);
  else result=vec4(textureLod(colorTex,uv,0.).rgb,1.);
}
