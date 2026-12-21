// Each set shares shape and material. Only the transform and tint are instanced.
in float itemType;
out vec3 pos,nGeom;
flat out vec4 facet;
flat out vec3 clay;
flat out int kind;
centroid out vec2 diffuseUV,solarUV,plateUV,nearUV;
flat out vec4 rect;
uniform vec4 slabOrigin[3],slabChart[3],sunOrigin[3],sunChart[3];
uniform int passID;
uniform vec3 sun;
void main(){
  kind=int(abs(itemType)+.1);
  bool stone=kind==BALLAST||kind==GRAVEL;
  vec3 local=position;
  if(stone&&uv.x>4.){
    vec3 target=vec3(vec2(floor(uv.x/4096.),mod(uv.x,4096.))/2048.-1.,uv.y);
    vec3 center=instanceMatrix[3].xyz;
    float mag=max(1.,projectionMatrix[1][1]*.461);
    float close=1.-smoothstep(1.31,2.76,distance(center,cameraPosition)/mag);
    local=mix(local,target,close*(.47+.53*fract(dot(center,vec3(13.1,24.3,54.7)))));
  }
  pos=(instanceMatrix*vec4(local,1.)).xyz;
  mat3 A=mat3(instanceMatrix);
  nGeom=normalize(A*(normal/vec3(dot(A[0],A[0]),dot(A[1],A[1]),dot(A[2],A[2]))));
  facet=vec4(nGeom,itemType);
  clay=instanceColor;
  plateUV=stone?vec2(local.y+.5,0.):uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  if(passID==2){
    diffuseUV=solarUV=nearUV=vec2(0.);rect=vec4(0.);
    return;
  }
  int idx=pos.z< -50.?2:(kind==BALLAST||kind==PAD||pos.z< -22.7&&pos.y<-.61)?1:0;
  vec4 origin=slabOrigin[idx],t=slabChart[idx],so=sunOrigin[idx];
  vec2 f=clamp((pos.zx-origin.xy)/origin.zw,0.,1.);
  diffuseUV=t.xy+f*t.zw;nearUV=vec2(.5);
  rect=sunChart[idx];
  vec2 sunPos=pos.zx-sun.zx*((pos.y+(idx!=0?1.335:0.))/sun.y);
  solarUV=(sunPos-so.xy)/so.zw;
}
