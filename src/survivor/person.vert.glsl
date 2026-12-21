// Packed local geometry. The face and suit share the collar pivot,
// so a moving jaw cannot pull the bottom of the neck out of the shirt.
uniform mat3 turn;
uniform vec3 emotion;
uniform vec2 say;
uniform vec3 cloth;
uniform vec3 socket;
uniform mat4 joints[16];
#ifdef SUIT
in vec4 weights;
flat out int region;
uniform bool eyeView,piloting;
uniform int passID;
#endif
out vec3 P,N,rest;
out vec2 st;
out vec4 dye;
#ifdef SKIN
in vec4 tan4;
in vec3 bend0,bend1,bend2;
out vec4 strand;
#endif
#if defined(SKIN) || defined(STUBBLE)
in vec3 move0,move1,move2;
#endif
#ifdef LOCKS
in vec3 flow;
out vec3 fibreDir;
#endif
#if defined(SUIT)||defined(EYE)||defined(STUBBLE)||defined(LOCKS)||defined(FIBRES)
in vec4 tint;
#endif

void main(){
  st=uv;
  vec3 n=normal;
  dye=vec4(1.);
#if defined(SUIT)||defined(EYE)||defined(STUBBLE)||defined(LOCKS)||defined(FIBRES)
  dye=vec4(tint.rgb*tint.rgb,tint.a*255.);
#endif
#ifdef SUIT
  rest=position/16000.;
  region=int(weights.w*255.+.5);
  ivec2 pair=ivec2(weights.xy*255.+.5);
  mat4 pose=joints[pair.x]*(1.-weights.z)+joints[pair.y]*weights.z;
  vec3 p=(pose*vec4(rest,1.)).xyz;
  n=mat3(pose)*n;
  // Linear skinning pinches a padded elbow or knee when the two bone
  // frames oppose one another. Restore some volume only on soft fabric.
  if(region==3||region==5){
    float compression=clamp(1.-dot(n,n),0.,.87);
    float elbow=region==5?1.081:.515;
    float joint=1.-smoothstep(.016,.124,abs(rest.y-elbow));
    float gather=sin(166.*(rest.y-elbow)+17.*rest.x+13.*rest.z+cloth.z);
    p+=n*(joint*compression*(.018+.0048*gather));
  }
  if(region==1){
    // A little motion in the fabric below the collarbone. Buckles and
    // straps share this rest-space envelope and stay against the shell.
    float chest=smoothstep(1.025,1.3,rest.y)*(1.-smoothstep(1.36,1.48,rest.y));
    p.z+=.0033*cloth.x*chest*smoothstep(.0,.107,rest.z);
    p.y+=.004*cloth.x*chest;
  }
  // The original stabilised helm camera sits higher and farther aft than
  // the leaning pilot. Keep the inside of the collar behind that lens.
  // The hands stay on the rim and the other cameras keep the full pose.
  if(piloting&&eyeView&&passID==0&&(region==1||region==5))
    p.z-=.46*smoothstep(.896,1.547,rest.y);
#else
  vec3 p=position/144000.;
  rest=p;
  #if defined(SKIN) || defined(STUBBLE)
    p+=(move0*emotion.x+move1*emotion.y+move2*emotion.z)/2500000.;
    // Local lip separation uses the two authored UV loops. The mandible
    // opens about the ear. The upper lip and the cheeks move more subtly.
    vec3 j=rest/.000216;
    float x=abs(j.x),y=600.-j.y;
    float front=smoothstep(237.,401.,j.z);
    float opening=smoothstep(888.,903.,y);
    #ifdef SKIN
      opening=smoothstep(.50028,.5072,st.y);
    #endif
    float lip=(1.-smoothstep(30.,125.,x))*(1.-smoothstep(15.,116.,abs(y-891.)))*front;
    float chin=smoothstep(890.,997.,y)*(1.-smoothstep(1110.,1217.,y))*(1.-smoothstep(122.,309.,x))*front;
    p.y+=say.x*(lip*mix(.00078,-.00525,opening)-.00436*chin);
    p.z+=lip*(.00194*say.y-.00062*say.x*opening)-.00145*say.x*chin;
    p.x-=lip*.215*say.y*p.x;
    #ifdef SKIN
      n=normalize(n+2.*bend0*emotion.x+.15*bend1*emotion.y+.25*bend2*emotion.z);
      strand=vec4(mat3(modelMatrix)*turn*tan4.xyz,tan4.w);
    #endif
  #endif
  #ifdef LOCKS
    // Only the hanging tips can lag the head. Keep roots fixed at the scalp.
    float fringe=smoothstep(.044,.085,rest.z)*(1.-smoothstep(.014,.071,rest.y));
    p.x-=.0042*fringe*cloth.y;
    p.y+=.0011*fringe*cloth.z;
    fibreDir=mat3(modelMatrix)*turn*flow;
  #endif
  const vec3 pivot=vec3(0.,-.048,-.008);
  float joint=smoothstep(-.169,-.057,rest.y+.49*max(0.,rest.z-.014));
  vec3 bent=turn*(p-pivot)+socket;
  vec3 shirt=(joints[1]*vec4(p+vec3(0.,1.627,.014),1.)).xyz;
  p=mix(shirt,bent,joint);
  n=mix(mat3(joints[1])*n,turn*n,joint);
#endif
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
