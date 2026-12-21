in vec3 baseColor;
in float surfaceID;
in vec2 ambientCoord,sunCoord,typeCoord,nearCoord;
in vec4 sunRect;
out vec3 pos,nGeom;
flat out vec3 clay;
flat out int kind;
centroid out vec2 diffuseUV,solarUV,plateUV,nearUV;
flat out vec4 rect;
uniform int passID;
uniform highp sampler2D diffuseAtlas,formAtlas;
centroid out vec4 lampDiffuse,lampForm;
void main(){
  pos=position;nGeom=normal;kind=int(surfaceID+.5);clay=baseColor;
  diffuseUV=ambientCoord;solarUV=sunCoord;rect=sunRect;
  plateUV=typeCoord;nearUV=nearCoord;
  lampDiffuse=vec4(0.);
  lampForm=vec4(0.);
  // An address with negative U points to an independent one-pixel sample.
  // The illuminating energy, not the address, interpolates along the curve.
  if(passID!=2&&ambientCoord.x<0.){
    ivec2 texel=ivec2(abs(ambientCoord));
    lampDiffuse=texelFetch(diffuseAtlas,texel,0);
    lampForm=texelFetch(formAtlas,texel,0);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
