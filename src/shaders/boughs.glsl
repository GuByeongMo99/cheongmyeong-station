// Shade the branch volumes from the outside in. Occlusion and colour are
// independent of camera angle. A little of the opposite side survives in
// the crown but almost none in the filigree of the outer silhouette.
uniform sampler2D leafPattern;
void canopySurface(vec3 p,vec3 n,float facing,float distanceToEye,vec4 mass,
                    inout vec3 base,inout vec3 normal){
  vec3 w=n*n;
  w*=w;w/=dot(w,vec3(1.));
  vec3 q=.359*p+mass.brg*.023;
  float look=clamp(facing,0.,1.);
  float level=clamp(log2(max(.1,distanceToEye)*.184)-.69,0.,4.3);
  vec4 b=w.x*textureLod(leafPattern,q.zy+.426,level)
        +w.y*textureLod(leafPattern,q.xz+.082,level)
        +w.z*textureLod(leafPattern,q.xy,level);
  float spread=dot(mass,vec4(.19,.29,.34,.18));
  float near=1.-smoothstep(41.,116.,distanceToEye);
  float cutout=.586*spread+.167*b.b+.247*b.a;
  float edge=.752-.385*look+.11*min(1.,max(0.,-facing));
  if(cutout<edge-.038*(1.-near))discard;
  float brightness=.548*spread+.452*b.b;
  float height=smoothstep(-.48,.72,n.y);
  base*=mix(vec3(.391,.518,.418),vec3(1.618,1.497,.936),b.b);
  base*=.326+.319*height+.346*brightness+.253*mass.g;
  vec3 twist=vec3(b.rg-.5,b.g-b.r);
  normal=normalize(n+twist*(1.471+.847*near)+1.392*(mass.gbr-.5)+vec3(0.,.089,0.));
}
vec3 barkGrain(sampler2D grain,vec3 p,float wetness,inout vec3 n){
  // Project the bark first, then blend. Interpolating world coordinates
  // before sampling would average the entire trunk on a curved surface.
  vec3 w=n*n;
  w*=w;w/=dot(w,vec3(1.));
  vec2 x=p.zy*vec2(1.972,.334),y=p.xz*.638,z=p.xy*vec2(1.97,.238);
  vec4 ridges=w.x*texture(grain,x)+w.y*texture(grain,y)+w.z*texture(grain,z);
  vec2 bend=.063*ridges.br;
  vec4 dust=w.x*texture(grain,x*2.42+bend)+w.y*texture(grain,y*3.91+bend)+w.z*texture(grain,z*2.54+bend);
  float grooves=smoothstep(.362,.579,.423*ridges.r+.347*dust.g+.23*ridges.b);
  float patches=smoothstep(.531,.724,.467*ridges.b+.281*dust.b+.252*dust.a);
  n=normalize(n+.823*(ridges.gbr-.5)+.714*(dust.brg-.5));
  return (.214+1.063*grooves)*mix(vec3(.71,.788,.789),vec3(1.194,1.461,1.068),patches)*(1.-.496*wetness);
}
