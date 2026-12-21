in vec2 address;
flat in vec3 params;
in vec3 pos,geom;
uniform int passID,stage;
uniform vec3 sun,layers;
uniform sampler2D weatherTex;
out vec4 frag;
void main(){
  if(passID==2){frag=vec4(.046,.134,.026,1.);return;}
  float id=params.z,t=address.y,seed=params.y;
  float mid=abs(address.x);
  float d=1.-smoothstep(.01,.038+min(fwidth(mid),.125),mid);
  vec3 n=normalize(geom+(address.x*.227)*vec3(.84,.34,-.45));
  if(dot(n,cameraPosition-pos)<0.)n=-n;
  vec4 noise=texture(weatherTex,pos.xz*1.83+pos.y*.717);
  float mark=.34*noise.b+.35*noise.g+.31*noise.a;
  float vein=1.-smoothstep(.02,.103,abs(fract(t*8.-.41*mid)-.5));
  vec3 color=mix(vec3(.029,.073,.016),vec3(.158,.23,.054),seed);
  if(id>.5&&id<1.5)color*=vec3(.58,.68,.77);
  if(id>1.5)color=mix(vec3(.069,.119,.037),vec3(.29,.294,.07),seed);
  if(id>2.5)color=id<3.5?mix(vec3(.41,.31,.153),vec3(.748,.666,.451),t):mix(vec3(.074,.039,.013),vec3(.271,.149,.029),seed);
  if(id>4.5)color=vec3(.073,.052,.027);
  color*=.487+.541*mark+.257*d+.094*vein+.293*t;
  color*=1.-.31*smoothstep(.68,.774,mark+.054*seed+.13*mid);
  if(stage==1){frag=vec4(color,1.);return;}
  if(stage==2){frag=vec4(n*.5+.5,1.);return;}
  float solar=dot(n,sun);
  float leaf=id<3.5?1.:.26;
  float height=mix(.314,1.,smoothstep(8.82,9.103,pos.y));
  if(id>3.5||id<1.5)height=1.;
  float trans=leaf*(.44+.51*max(0.,-solar))*(.81+.28*t);
  float strength=height*params.x;
  float shade=smoothstep(.2,.9,.48*seed+.29*noise.g+.35*noise.r);
  if(pos.x> -25.3&&pos.y<10.5)shade*=.35;
  vec3 irradiance=vec3(.215,.298,.339)*(.45+.65*n.y)*layers.y+vec3(.13,.103,.052)*layers.z;
  irradiance+=vec3(1.48,1.26,.91)*max(0.,solar)*layers.x*shade;
  irradiance+=vec3(1.47,1.28,.43)*trans*shade*layers.x;
  float distanceTo=length(cameraPosition-pos);
  vec3 outLight=color*max(irradiance,vec3(.0))*strength;
  frag=vec4(outLight,distanceTo);
}
