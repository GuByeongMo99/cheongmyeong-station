in vec4 pigment;
uniform mat4 markerFrame[4];
uniform bool passHeld;
in vec2 printing;
out vec3 place,metalNormal,metalColor,objectPoint,localNormal;
flat out int paintID;
out vec2 dial;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  place=p.xyz;
  objectPoint=position;localNormal=normal;
  metalNormal=mat3(modelMatrix)*normal;
  paintID=int(pigment.w*255.+.5);
  if(passHeld&&(paintID==PLATE||paintID==MAIL&&position.z< -87.)){
    gl_Position=vec4(-2.,-2.,0.,1.);return;
  }
  if(paintID>=48){
    mat4 anchor=markerFrame[paintID/48-1];
    p=anchor*p;place=p.xyz;metalNormal=mat3(anchor)*metalNormal;
    paintID%=48;
  }
  metalColor=pigment.xyz*pigment.xyz;
  dial=printing;
  gl_Position=projectionMatrix*viewMatrix*p;
}
