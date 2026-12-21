in float bend;
in vec3 feather;
in vec4 drift;
uniform float seconds,answerAge,flightAge;
uniform vec3 sun;
out vec3 world,coat;
vec3 path(float time){
  float i=drift.x,seed=drift.y,offset=drift.w;
  vec3 position0=vec3(0.);
  if(i>7.5){
    bool startled=flightAge>=0.;
    float delay=startled?.22+.056*(i-8.):1.83+.157*(i-8.);
    float t=max(.0,time-seconds+(startled?flightAge:answerAge)-delay);
    // The emergency flares send a flock up from the derelict ferry.
    float n=i-16.;
    float up=1.-exp(-.768*t);
    if(startled){
      // Scatter from the high rail opposite the wheelhouse, then bank
      // upstream. Height rises before crossing the helm's sailing line.
      position0=vec3(-111.54+offset*9.33+.49*n-up*2.72-t*(6.74+3.643*offset),
        8.61+up*(6.35+5.556*offset)+t*(.77+.31*sin(seed))+.446*sin(t*2.04+seed),
        -51.49+offset*2.153+t*(7.62+.156*n)+up*n*.55+2.72*sin(.42*t));
    }else position0=vec3(-115.+7.7*offset+2.73*cos(seed)-t*(2.779+2.617*offset),
      7.32+up*(8.14+7.53*offset)+t*(1.364+offset)+.596*sin(t*2.38+seed),
      -54.+n*.37+t*(9.68+2.692*offset)+up*n*.913);
  }else{
    float arc=time*(i<4.?.094:.053)+seed;
    float radius=38.+i*2.765;
    position0=vec3(-111.+radius*cos(arc),8.+i*1.713+3.42*offset+3.731*sin(.304*time+seed),
                   -41.+117.*sin(arc));
  }
  return position0;
}
void main(){
  vec3 at=path(seconds);
  vec3 next=path(seconds+.023),dir=next-at;
  if(dot(dir,dir)<1.e-10||(drift.x>7.5&&(flightAge<0.?answerAge>53.:flightAge>31.))){
    gl_Position=vec4(-3.,-3.,0.,1.);world=coat=vec3(0.);return;
  }
  vec3 forward=normalize(dir);
  vec3 right=normalize(cross(vec3(.0,1.,.0),forward)),up=cross(forward,right);
  float phase=seconds*(18.+drift.w*2.41)+drift.y;
  float glide=drift.x>7.5?1.:.08+.91*smoothstep(.16,.64,sin(.94*seconds+drift.y));
  float bank=.221*cos(seconds*1.082+drift.y);
  mat3 frame=mat3(right*cos(bank)+up*sin(bank),up*cos(bank)-right*sin(bank),forward);
  vec3 v=position;
  float side=sign(v.x),w=abs(v.x);
  float angle=.137+glide*.71*sin(phase);
  float tip=angle-.09+glide*.583*sin(phase-1.021);
  if(bend>.5){
    float t=max(.0,w-.362),u=w-t;
    v.x=side*(u*cos(angle)+t*cos(tip));
    v.y+=u*sin(angle)+t*sin(tip);
    v.z+=.0331*sin(phase)*glide*w;
  }
  world=at+frame*v*drift.z;
  vec3 n=normalize(frame*vec3(-sin(angle)*side*bend,1.,normal.z));
  coat=feather*(.318+1.079*max(dot(n,sun),.0));
  coat*=mix(.408,1.,smoothstep(-.081,1.,dot(n,normalize(cameraPosition-world))));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
