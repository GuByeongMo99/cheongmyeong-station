in vec4 pigment;
in vec2 printing;
out vec3 place;
out vec3 exteriorNormal;
flat out int finishID;
out vec3 exteriorColor;
out vec2 inkUV;
void main(){
  place=position;
  exteriorNormal=normal;
  finishID=int(floor(pigment.w*255.+.5));
  exteriorColor=pigment.xyz*pigment.xyz;
  inkUV=printing;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
