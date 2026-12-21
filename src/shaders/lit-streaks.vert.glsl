in vec3 fromWorld,toWorld;
in vec4 source,flight;
uniform float seconds,gridPower,answerAge,dusk,homeSignal;
uniform int buoyStep;
uniform mat4 markerFrame[4];
uniform int passID,stage,storyStep;
uniform bool clayView;
out vec2 uv0;
out float heightAbove;
flat out vec4 profile;
flat out vec4 light;
float pair(float t){
  t=mod(t,3.176);
  return 1.-smoothstep(.06,.167,min(abs(t-.35),abs(t-.899)));
}
void main(){
  heightAbove=0.;
  vec3 p=fromWorld,b=toWorld;
  float size=source.x,watts=source.y;
  int mode=int(source.z+.5);
  float index=source.w;
  vec3 tint=vec3(1.,.438,.108);
  if(stage!=0||clayView||passID==2||passID==3)watts=0.;
  if(mode==0){
    float t=gridPower*4.1-(8.-index)*.337;
    float on=smoothstep(.0,.067,t)*(1.-.84*smoothstep(.068,.1,t)*(1.-smoothstep(.162,.197,t)));
    watts*=on*(index==5.?.354:index==3.?.774:index<.5?.642:1.);
    tint=index==4.||index==7.?vec3(.738,.829,.86):vec3(1.,.573,.314);
  }
  if(mode==1)watts*=storyStep==0?.019+pair(seconds):0.;
  if(mode==2)watts*=storyStep==2?.129+pair(seconds):0.;
  if(mode==3){watts*=gridPower;tint=vec3(.092,.869,.555);}
  if(mode==4){
    watts*=.084+1.47*pair(seconds)+(answerAge>=.0&&answerAge<19.?2.21:0.);
    tint=answerAge>=0.?vec3(1.,.737,.294):vec3(1.,.134,.021);
  }
  if(mode==8){
    int buoy=int(index+.5);
    p=(markerFrame[buoy]*vec4(p,1.)).xyz;b=p;
    bool current=buoyStep==buoy;
    tint=current?vec3(.097,1.,.726):vec3(1.,.47,.076);
    watts*=dusk*(current?.491+pair(seconds):index<float(buoyStep)?.3:.0);
  }
  if(mode==9){
    float call=homeSignal<0.?0.:1.-smoothstep(.14,.31,min(abs(homeSignal-1.),abs(homeSignal-1.94)));
    watts*=dusk*(buoyStep>=4?(index==7.?.769+2.86*call:.719):0.);
    tint=vec3(1.,.622,.247);
  }
  if(mode>=5&&mode<=7){
    float age=answerAge-flight.x,delay=flight.w;
    float t=max(.0,age-delay);
    float rise=min(3.481,t);
    float fall=max(t-3.481,0.);
    if(age<delay||age>11.1)watts=.0;
    watts*=smoothstep(.0,.342,t)*(1.-smoothstep(5.32,9.22,t));
    p.y+=flight.z*rise-6.94*rise*rise-2.48*fall-.12*fall*fall;
    p.x+=t*2.53-.6*flight.y*rise;
    p.z+=rise*flight.y*9.-1.183*fall*fall-.494*rise;
    tint=index<2.?vec3(1.,.277,.041):index==2.||index==6.?vec3(.298,.801,.733):vec3(1.,.587,.119);
    if(mode==5){
      watts*=.931+.064*cos(22.514*age+index);
      size*=.421+.59*smoothstep(.0,.682,age);
    }else if(mode==6){
      p.x+=delay*1.538+sin(4.16*t+index)*delay*.498;
      p.z-=delay*4.01+delay*sin(1.734*t+index);
      p.y+=delay*.672*cos(3.71*t+.39*index)+1.42*delay;
      size*=1.+.29*fall;
      watts*=.309+.459*(1.-smoothstep(.04,.586,delay));
      tint=mix(vec3(.363,.392,.431),tint,exp(-delay*3.62));
    }else{
      p.y-=delay*delay*7.74;
      p.z+=delay*sin(delay*417.79+index)*2.73;
      watts*=.774+.221*sin(t*87.+delay);
    }
    b=p;
  }
  vec3 v0=(viewMatrix*vec4(p,1.)).xyz,v1=(viewMatrix*vec4(b,1.)).xyz;
  if(watts<.0001||max(v0.z,v1.z)>-.04){
    gl_Position=vec4(-3.,-3.,0.,1.);uv0=vec2(0.);profile=light=vec4(0.);return;
  }
  vec2 delta=(v1.xy/v1.z-v0.xy/v0.z)*(.5*(v0.z+v1.z));
  float len=length(delta);
  vec2 along=len<.0001?vec2(1.,0.):delta/len;
  vec2 side=vec2(-along.y,along.x);
  vec3 at=mix(v0,v1,position.x);
  at.xy+=size*(position.y*side+(position.x*2.-1.)*along);
  // Offset the glow towards the viewer by a fraction of the visible
  // radius. The lamp itself, railings and other occluders keep true depth.
  float reach=mode==9&&index>6.5?.293:.068;
  if(mode==9&&index<6.5){
    // Keep the projected centre on the glass. A plain Z offset makes
    // the bloom slide sideways near the edge of a wide camera.
    at*=1.-min(.196,-.207/at.z);
    heightAbove=(transpose(mat3(viewMatrix))*at).y+cameraPosition.y;
  }else at.z+=min(.052+size*reach,-.117*at.z);
  gl_Position=projectionMatrix*vec4(at,1.);
  float D=len/size;
  uv0=vec2(position.x*(D+2.)-1.,position.y);
  profile=vec4(D,source.z,flight.w,index);
  light=vec4(tint,watts);
}
