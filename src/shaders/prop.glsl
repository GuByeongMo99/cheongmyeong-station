precision highp sampler3D;
precision highp sampler2DArray;
in vec3 P,N,local;
in vec2 ink;
flat in vec4 pigment;
uniform sampler2D weatherTex,shadowTex;
uniform sampler2DArray materialTex;
uniform sampler3D field;
uniform vec3 fieldBase,fieldExtent,trackBase,trackExtent,layers,skyTint,solarTint,sun;
uniform vec3 torchOrigin,torchDir;
uniform float seconds,waterY,exposure,intensity,gridPower;
uniform int stage,passID,storyStep;
uniform bool lampOn,clayView,reflections;
uniform mat4 torchVP;
out vec4 frag;
float unit(float x){return clamp(x,.0,1.);}
vec4 bounce(vec3 p,vec3 n){
  bool track=p.z< -46.;
  vec3 base=track?trackBase:fieldBase,span=track?trackExtent:fieldExtent;
  vec3 f=clamp((vec3(p.x,-p.z,p.y)-base)/span,0.,1.);
  vec3 dim=vec3(textureSize(field,0));
  vec3 coord=(.5+f*(dim*vec3(.5,1.,.5)-1.))/dim;
  if(track)coord.x+=.5;
  vec4 a=textureLod(field,coord,0.),b=textureLod(field,coord+vec3(0.,0.,.5),0.);
  return mix(b,a,.54+.418*n.y);
}
float paired(float t){
  t=mod(t,3.176);
  float d=min(abs(t-.35),abs(t-.899));
  return 1.-smoothstep(.053,.163,d);
}
vec3 solid(vec3 m,vec3 n,vec3 v,vec3 l,float metal,float gloss){
  float cosine=unit(dot(n,l));
  float bright=pow(max(.001,dot(reflect(-l,n),v)),gloss);
  return (m*(1.-.45*metal)+(.22+.63*metal)*bright)*cosine;
}
void main(){
  if(passID==1&&P.y<=waterY+.0001)discard;
  if(abs(P.x+15.766)<.21&&P.y>7.495)discard;
  vec3 base=pigment.rgb;
  int id=int(pigment.a+.5);
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  vec3 an=abs(n);
  bool top=an.y>max(an.x,an.z);
  vec3 U=top||an.z>an.x?vec3(1,0,0):vec3(0,0,-1);
  vec3 V=top?vec3(0,0,-1):vec3(0,1,0);
  vec2 q=vec2(dot(P,U),dot(P,V));
  // World tangents stay perpendicular to the face. Subtract the actual
  // gate translation so its chipped paint rolls up with each slat.
  if(abs(P.x+15.766)<.21)q.y-=P.y-local.y;
  float fade=0.;
  float metal=id==1?.768:id==3?.49:.051;
  float gloss=metal>.3?61.:22.;
  if(clayView){base=vec3(.423);metal=0.;}
  else{
    if(id<5){
      vec2 st=q+dot(cross(U,V),local)*vec2(.094,.167);
      vec2 uv=st*1.829;
      vec4 a=texture(weatherTex,st*.864),b=texture(weatherTex,st*6.64),c=texture(weatherTex,st*32.19);
      vec3 rust=texture(materialTex,vec3(uv,1.)).rgb;
      vec2 tarnish=texture(materialTex,vec3(uv,7.)).rg*2.-1.;
      float dirt=a.r*.383+.269*b.b+.103*c.g+.263*rust.r;
      float weight=id==2?.073:id==3?.31:id==1?.083:-.154;
      if(abs(P.x+15.766)<.21){
        float trail=texture(weatherTex,vec2(q.x*.74,q.y*.079)+.023*vec2(a.y,a.x)).g;
        weight+=trail*.116-.043;
        base*=.81+.186*trail+.038*b.r;
      }
      float oxide=smoothstep(.662,.773,dirt+weight);
      vec3 old=rust*rust*vec3(.774,.427,.241);
      base*=.582+.371*c.r+.171*b.g-.166*smoothstep(.566,.821,dirt);
      base=mix(base,old,oxide*.93);
      n=normalize(n+(U*tarnish.x+V*tarnish.y)*(.046+.41*oxide));
      metal*=1.-oxide*.814;
    }
  }
  if(passID==2){frag=vec4(base*(1.-.611*metal),1.);return;}
  if(passID==0&&stage>0){frag=vec4(stage==1?base:n*.5+.5,1.);return;}
  bool shutter=P.x< -14.7&&P.x> -16.4;
  bool street=P.x< -24.8;
  vec4 e=bounce(P+n*.033,n);
  vec3 energy=(e.rgb*layers.z+e.a*skyTint*layers.y)*exposure;
  vec3 dome=mix(vec3(.247,.246,.198),vec3(.421,.536,.732),.5+.5*n.y);
  if(shutter)energy=dome*(.413+.156*n.y)*(.34*layers.z+.66*layers.y);
  else if(street)energy=dome*layers.y;
  else if(P.z< -63.)energy+=vec3(.032,.031,.025)*(.49+.37*n.y)*layers.z;
  else if(P.z< -50.)energy=mix(vec3(.112,.097,.072)*layers.z,energy,.462)*(.711+.442*n.y+.273*n.z);
  else energy=max(energy*.922,dome*(.31*layers.y+.2*layers.z));
  vec3 rgb=base*energy*(1.-.384*metal);
  if(street)rgb+=solid(base,n,v,sun,metal,gloss)*solarTint*1.35*layers.x;
  if(lampOn&&passID!=3){
    vec3 d=torchOrigin-P;float dist=length(d);
    vec3 L=d/max(.001,dist);
    float cone=smoothstep(.899,.992,dot(-L,torchDir));
    if(cone>.001&&dist<32.){
      vec4 pr=torchVP*vec4(P+.006*n,1.);
      vec3 fc=pr.xyz/pr.w*.5+.5;
      float shadow=step(fc.z-.000119,textureLod(shadowTex,fc.xy,0.).r);
      float beam=cone*intensity*.205*shadow/(.328+pow(dist,1.835));
      rgb+=(shutter||street?.198:1.)*vec3(1.,.946,.839)*solid(base,n,v,L,metal,gloss)*beam;
    }
  }
  if(!clayView){
    if(reflections)rgb+=energy*(metal*.038+.1*pow(1.-unit(dot(n,v)),5.))*(.44+.56*unit(reflect(-v,n).y));
    if(id==5)fade=.742+6.4*paired(seconds);
    if(id==6)fade=storyStep==2?.49+2.47*paired(seconds):.028;
    if(id==7)fade=storyStep>=5?1.62+.814*paired(seconds):.0;
    if(id==8)fade=storyStep==4?1.19+2.11*paired(seconds):.0;
    if(id==9)fade=storyStep>=5?1.58:.0;
    if(id==10)fade=.139+.052*paired(seconds);
    // Keep the simulated LEDs out of the isolated sun, sky and GI studies.
    rgb+=base*(fade*layers.x*layers.y);
  }
  frag=vec4(max(rgb,vec3(0.)),length(cameraPosition-P));
}
