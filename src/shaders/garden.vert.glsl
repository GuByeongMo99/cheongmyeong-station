in vec3 pigment;
out vec2 address;
flat out vec3 params;
out vec3 pos,geom;
uniform float seconds;
void main(){
  params=pigment;address=uv;
  pos=position;geom=normal;
  float id=pigment.z,t=seconds;
  float gust=sin(dot(pos.xz,vec2(.82,.45))+t*1.42);
  float breeze=sin(.536*pos.y+1.851*t+pos.z*1.394);
  float flutter=sin(4.32*t+pigment.y*6.28+dot(position,vec3(1.8,2.6,1.52)));
  float sway=id<.5?smoothstep(9.,16.,pos.y)*.481:id<1.5?.109:id<3.5?.99:0.;
  float move=sway*(.048*gust+.033*breeze+.026*flutter)*uv.y;
  pos+=vec3(move,move*.161,move*.497);
  geom.x+=move*1.61;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
