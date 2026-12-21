// Contact under the two soles, including heel lift, plus the broader body shadow.
uniform vec4 actorGround,soles[2];
uniform vec2 stance,soleHeight;
float footfallShade(vec3 point){
  vec3 delta=point-actorGround.xyz;
  if(actorGround.w==0.||abs(delta.y)>.43||dot(delta.xz,delta.xz)>1.83)return 1.;
  float base=1.-smoothstep(.0,.46,abs(delta.y));
  float shade=1.;
  for(int i=0;i<2;i++){
    vec2 v=soles[i].zw-soles[i].xy;
    vec2 p=point.xz-soles[i].xy;
    vec2 distanceToFoot=p-v*clamp(dot(p,v)/max(.00001,dot(v,v)),0.,1.);
    float gap=length(distanceToFoot);
    float dy=abs(soleHeight[i]-point.y);
    float press=(1.-smoothstep(.036,.106,gap))*(1.-smoothstep(.013,.098,dy));
    float halo=(1.-smoothstep(.046,.271,gap))*(1.-smoothstep(.057,.255,dy));
    shade*=(1.-.83*press*stance[i])*(1.-.5*halo*(.53+.47*stance[i]));
  }
  float body=length((delta.xz+vec2(.112,-.094)*actorGround.w)*vec2(1.,.91));
  float wide=.468*(1.-smoothstep(.02,.721,body));
  return mix(1.,shade*(1.-wide),base);
}
