in vec2 uv0;
in float heightAbove;
flat in vec4 profile;
flat in vec4 light;
uniform sampler2D weatherTex;
uniform float seconds;
out vec4 frag;
void main(){
  vec2 dist=vec2(uv0.x-clamp(uv0.x,0.,profile.x),uv0.y);
  float r2=dot(dist,dist);
  if(r2>=1.)discard;
  float r=sqrt(r2);
  float wide=exp(-5.6*r)*(1.-smoothstep(.44,1.,r));
  float bloom=.279*wide+.743*exp(-r*21.);
  int mode=int(profile.y+.5);
  float opacity=0.;
  vec3 glow=light.rgb;
  if(mode==4||mode==5||mode>=8){
    float shift=exp(-69.*abs(dist.y)-8.*abs(dist.x));
    bloom=.35*wide+.338*shift+8.46*exp(-2041.*r2);
    glow+=vec3(.67,.48,.13)*exp(-339.*r2);
  }
  // Feather the dome before it meets the underside of the canopy.
  // Depth clipping a full-strength billboard left a hard horizontal edge.
  if(mode==9&&profile.w<6.5)bloom*=1.-smoothstep(7.257,7.609,heightAbove);
  if(mode==6){
    vec2 p=uv0*.309+vec2(profile.w*.409+seconds*.031,profile.z*.152);
    vec4 noise=texture(weatherTex,p);
    float d=.24*noise.x+.541*noise.y+.211*noise.z;
    float puff=(1.-smoothstep(.12,.971,r))*smoothstep(.297,.777,d);
    opacity=light.w*puff;
    bloom=puff*(.698+.68*exp(-profile.z*3.74));
  }
  if(mode==7)bloom=2.48*exp(-4.91*r2);
  frag=vec4(glow*bloom*light.a,opacity);
}
