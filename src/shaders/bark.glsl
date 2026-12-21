// One world-space colour field across the flared tree base and the
// separate lightmapped limbs. Blend two vertical planes and the end grain.
// The trunk keeps a little extra winding grain in its own coordinates.
vec3 oldBark(sampler2D weatherMap,highp sampler2DArray surface,vec3 world,vec3 normal,out vec2 slope){
  vec3 weight=normal*normal;
  weight*=weight;weight/=dot(weight,vec3(1.));
  vec4 scaleTone=texture(weatherMap,world.xz*1.467+world.y*vec2(.745,.471));
  vec2 warp=.063*(scaleTone.rg-.5);
  vec2 x=world.zy*vec2(2.331,.583)+warp,z=world.xy*vec2(2.18,.592)+warp;
  vec4 fold=texture(weatherMap,x)*weight.x+texture(weatherMap,z)*weight.z+
            texture(weatherMap,world.xz*2.165+warp)*weight.y;
  vec2 st=vec2(world.x+world.z,world.y*.424)+.037*fold.rb+.008*scaleTone.gr;
  vec3 plate=texture(surface,vec3(st*1.93,5.)).rgb;
  vec4 chips=texture(weatherMap,st*vec2(10.283,9.591));
  float raised=smoothstep(.315,.598,.374*fold.r+.257*fold.b+.212*scaleTone.b+.157*chips.g);
  float lichen=smoothstep(.529,.724,.519*scaleTone.b+.219*fold.a+.262*chips.b);
  vec3 bark=mix(vec3(.163,.112,.063),plate*plate,.214)*(.44+.698*raised+.476*(chips.r-.5));
  slope=texture(surface,vec3(st*2.14,11.)).rg-.5+
    vec2(fold.r-fold.g,fold.g-fold.a)*.47+(chips.ga-.5)*.384;
  return mix(bark,vec3(.074,.088,.032),.69*lichen);
}
