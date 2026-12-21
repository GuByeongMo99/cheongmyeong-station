precision highp sampler3D;
in vec3 P,N,rest;
in vec2 st;
in vec4 dye;
out vec4 frag;
uniform int stage,passID;
uniform bool lampOn,reflections,clayView;
uniform vec3 layers,sun,skyTint,solarTint;
uniform float exposure,intensity;
uniform sampler3D field;
uniform vec3 fieldBase,fieldExtent,trackBase,trackExtent;
uniform vec3 apertureMin,apertureSize,boreMin,boreSize;
uniform sampler3D shaftTex;
uniform mat4 torchVP;
uniform vec3 torchOrigin,torchDir;
uniform sampler2D shadowTex,weatherTex;
uniform vec3 gaze;
uniform float sideOfFace;
uniform vec2 say;
uniform sampler2D faceAlbedo,skinMask,poreNormal,irises,strands;
uniform mat4 shadeVP;
uniform sampler2D shadeDepth;
uniform float shadeAmount;
uniform float dusk,waterY;
uniform vec3 keyDir;
uniform vec2 habitat;
uniform bool eyeView,piloting,studyPortrait;
#ifdef SUIT
flat in int region;
uniform sampler2D insignia;
#endif
#ifdef SKIN
in vec4 strand;
#endif
#ifdef LOCKS
in vec3 fibreDir;
#endif
float unit(float f){return clamp(f,0.,1.);}
float power2(float f){return f*f;}
float shelter(vec3 p,vec3 n){
  if(shadeAmount<.001||passID!=0)return 1.;
  float grazing=1.-abs(dot(n,keyDir));
  vec3 q=(shadeVP*vec4(p+(.00107+.00154*grazing)*n,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(q-.5),vec3(.49))))return 1.;
  float sum=0.;
  vec2 stepUV=vec2(.00365,.0);
  mat2 angle=mat2(-.73737,.67549,-.67549,-.73737);
  for(int i=0;i<9;i++){
    float v=textureLod(shadeDepth,q.xy+stepUV*sqrt(float(i)),0.).r;
    sum+=smoothstep(.00032,.0053,q.z-v);
    stepUV=angle*stepUV;
  }
  return 1.-(sum/9.)*.65*shadeAmount;
}
float sphere(vec3 a,vec3 b,float gloss){return pow(max(0.,dot(a,b)),gloss);}

float roofLight(vec3 p){
  if(dusk>0.)return 0.;
  if(p.x< -21.)return smoothstep(21.,26.,-p.x)*.42;
  bool bore=p.z< -49.;
  vec3 lo=bore?boreMin:apertureMin,span=bore?boreSize:apertureSize;
  vec3 projected=vec3(p.xz+sun.xz*((lo.z+span.z-p.y)/sun.y),p.y);
  vec3 a=(projected-lo)/span;
  if(any(greaterThan(abs(a-.5),vec3(.5))))return 0.;
  float halfTexel=1./float(textureSize(shaftTex,0).z);
  a.z=.5*(float(bore)+clamp(a.z,halfTexel,1.-halfTexel));
  return textureLod(shaftTex,a,0.).r;
}
vec3 bounce(vec3 p,vec3 n){
  bool track=p.z< -46.;
  vec3 f=clamp((vec3(p.x,-p.z,p.y)-(track?trackBase:fieldBase))/(track?trackExtent:fieldExtent),0.,1.);
  vec3 dim=vec3(textureSize(field,0));
  vec3 coord=(.5+f*(dim*vec3(.5,1.,.5)-1.))/dim;
  if(track)coord.x+=.5;
  vec4 upper=textureLod(field,coord,0.),lower=textureLod(field,coord+vec3(0.,0.,.5),0.);
  vec4 e=mix(lower,upper,.54+.418*n.y);
  vec3 dome=mix(vec3(.247,.246,.198),vec3(.421,.536,.732),.5+.5*n.y);
  return max((e.rgb*layers.z+e.a*skyTint*layers.y)*exposure*.92,dome*(.26*layers.y+.18*layers.z));
}
float torchShade(vec3 p,vec3 n){
  vec4 h=torchVP*vec4(p+.002*n,1.);
  vec3 uv=h.xyz/h.w*.5+.5;
  if(h.w<0.||any(greaterThan(abs(uv-.5),vec3(.5))))return 0.;
  vec2 pixel=1./vec2(textureSize(shadowTex,0));
  float v=0.;
  for(int i=0;i<4;i++){
    vec2 offset=vec2(float(i%2)-.5,float(i/2)-.5);
    v+=.25*step(uv.z-.000074,textureLod(shadowTex,uv.xy+offset*pixel,0.).r);
  }
  return v;
}
#ifdef EYE
vec3 cornea(vec3 base,vec3 n,vec3 v,float lamp){
  vec2 rel=rest.xy/.000216-vec2(139.*sideOfFace,30.);
  float x=rel.x*sideOfFace,y=-rel.y;
  float up=-18.+.0062*x*x-.095*x-1.35*sideOfFace;
  float down=16.2-.0033*x*x-.024*x-1.25*sideOfFace;
  float y0=mix(up,20.-.0018*x*x,gaze.z);
  float coverage=smoothstep(-1.,10.,y-y0);
  float tear=smoothstep(34.,58.,-x);
  float line=exp(-abs(down-y-1.)*.54);
  vec3 refl=reflect(-v,n);
  vec2 h=(mat3(viewMatrix)*refl).xy+vec2(-.003*gaze.x,.003*gaze.y);
  float r0=length((h-vec2(.265,.205))*vec2(.67,1.0));
  float r1=length(h-vec2(.096,.218));
  float r2=length(h-vec2(-.32,.258));
  float mainSpot=.71*(1.-smoothstep(.014,.072,r0))*(.45+.55*smoothstep(.003,.012,abs(h.x-.26)));
  float lightSpot=.29*(1.-smoothstep(.007,.038,r1))+.30*(1.-smoothstep(.022,.059,r2));
  vec3 sky=vec3(.012,.017,.021)*(smoothstep(-.06,.24,h.y)*(1.-smoothstep(.23,.56,h.y)));
  vec3 catchLight=vec3(1.,.94,.87)*(mainSpot+lightSpot)+sky;
  vec2 dial=vec2(rel.x-.8*sideOfFace-gaze.x,y+2.-gaze.y);
  // The two corneas see the same broken clerestory. Resolve its wet
  // highlights in the moving iris frame when the broad reflection would
  // otherwise miss the very shallow eye mesh at normal viewing distances.
  vec2 vf=(mat3(viewMatrix)*n).xy;
  vec2 glint=dial-vec2(-5.7,-6.2)+vf*vec2(8.3,-6.1)+.27*gaze.xy;
  float px=clamp(length(fwidth(dial)),.7,8.);
  float source=1.-smoothstep(1.48-.35*px,2.36+.24*px,length(glint*vec2(.82,1.09)));
  float split=.33+.67*smoothstep(.06,.97,abs(glint.x-.44));
  float satellite=1.-smoothstep(.46,1.49+.13*px,length(glint-vec2(5.1,-.8)));
  catchLight+=(vec3(1.04,1.09,1.15)*source*split+vec3(.41,.373,.315)*satellite)
      *min(1.,3.5/px)*habitat.x;
  float r=length(dial);
  float crypts=.68+.23*sin(86.*atan(dial.y,dial.x)+.14*r)+.09*cos(14.*atan(dial.y,dial.x));
  float bank=smoothstep(10.,16.,r)*(1.-smoothstep(18.,25.,r))*smoothstep(-4.,15.,dial.y);
  catchLight+=vec3(.014,.006,.002)*crypts*bank;
  float lobe=dot(refl,normalize(vec3(.67,.38,-.54)));
  catchLight+=vec3(.21,.208,.192)*smoothstep(.9978,.9998,lobe);
  catchLight+=lamp*vec3(1.,.976,.849)*smoothstep(.9958,.9999,dot(refl,v));
  vec3 water=(.027*line+.012*tear)*vec3(1.,.87,.77);
  float env=unit(.58*(layers.y+layers.z)+lamp)*(1.-smoothstep(.56,.93,gaze.z));
  vec3 bowl=base*mix(1.22,.88,smoothstep(19.,27.,r))+env*(tear*vec3(.026,.006,.002)+water);
  return bowl*(.41+.59*coverage)+catchLight*float(reflections)*env*smoothstep(-1.,4.,y-y0);
}
#endif
void main(){
  if((passID==1&&P.y<waterY)||(passID==4&&P.y<2.))discard;
  vec3 n=normalize(N);
  vec3 V=normalize(cameraPosition-P);
  vec3 albedo=dye.rgb;
  float ao=1.,rough=.74,tissue=0.,cut=1.,opacity=1.;
  vec3 spec=vec3(.009);
#ifdef SKIN
  vec3 T=normalize(strand.xyz-n*dot(n,strand.xyz));
  vec3 B=normalize(cross(n,T))*strand.w;
  vec3 relief=texture(poreNormal,st).rgb*2.-1.;
  relief.xy*=.91;
  n=normalize(mat3(T,B,n)*relief);
  albedo=texture(faceAlbedo,st).rgb;
  vec3 mask=texture(skinMask,st).rgb;
  ao=mix(.14,1.,mask.r)*mix(.56,1.,smoothstep(.16,.99,mask.r));
  tissue=mask.b;rough=mask.g;
  float roots=(1.-smoothstep(.012,.048,albedo.g))*smoothstep(.56,.78,rough);
  // Retain cool occlusion around the eyes and warm transmission on the
  // ears, nose and lips. Separate grease highlights from diffuse pigment.
  float hydrated=1.-smoothstep(.34,.79,rough);
  float cheek=smoothstep(.022,.047,abs(rest.x))*(1.-smoothstep(.028,.061,abs(rest.y+.018)));
  albedo*=vec3(1.026,.976,.969)+cheek*vec3(.021,-.036,-.023);
  spec=vec3(.019+.021*hydrated)*mix(.94,.12,roots)*ao;
  albedo*=1.-.74*roots;
  // Soft occlusion under the jaw and at the edge of the turned-up collar.
  float neck=(1.-smoothstep(-.139,-.071,rest.y))*(1.-smoothstep(.049,.091,rest.z));
  ao*=1.-.71*neck;
  ao*=.59+.41*smoothstep(-.202,-.124,rest.y);
#elif defined(EYE)
  albedo*=texture(irises,st-gaze.xy/vec2(180.,120.)).rgb;
  spec=vec3(0.);
#elif defined(MOUTH)
  // Dimensions in millimetres. The upper incisors have a gently scalloped,
  // irregular edge and fall off rapidly into shadow on either side.
  float mm=1000.*rest.x+.32;
  float x=abs(mm),y=1000.*rest.y+64.88+.0041*mm*mm;
  float u=x<8.34?x/8.34:x<14.82?1.+(x-8.34)/6.48:2.+(x-14.82)/7.;
  float groove=abs(fract(u)-.5)*2.;
  float notch=groove*groove;
  float edge=.14*sin(mm*.62)+.34*smoothstep(8.1,8.7,x)+notch*notch*.52+.052*sign(mm);
  float w=max(.22,fwidth(y)*.62);
  float enamel=smoothstep(edge-w,edge+w,y)*(1.-smoothstep(.46,2.57,y))
    *(1.-smoothstep(6.1,20.2,x))*smoothstep(.31,.84,say.x);
  float shadeTooth=(1.-.38*notch-.29*smoothstep(.84,.995,groove))*(1.-.048*cos(floor(u)*10.+sign(mm)));
  vec3 tongue=vec3(.023,.0024,.0019)+vec3(.034,.005,.006)*(1.-smoothstep(-3.8,-.74,y))*(1.-smoothstep(1.,13.,x));
  albedo=mix(tongue,vec3(.249,.206,.171)*shadeTooth,enamel*.69);spec=vec3(0.);
#elif defined(LOCKS)
  vec4 lock=texture(strands,st);
  if(lock.a<.195)discard;
  cut=smoothstep(.155,.478,lock.a);
  if(dot(n,V)<0.)n=-n;
  albedo*=clamp(.158+lock.g*lock.g*.57,.11,.79);
  spec=vec3(0.);
#elif defined(STUBBLE) || defined(FIBRES)
  if(dot(n,V)<0.)n=-n;
  spec=vec3(0.);opacity=.55;
#elif defined(SUIT)
  if(dot(n,V)<0.)n=-n;
  if(eyeView&&passID==0&&region==2)discard;
  if(piloting&&region==7)discard;
  float code=floor(.5+dye.a);
  if(code==5.)albedo=texture(insignia,vec2(.5-rest.x/.13,.5+(rest.y-1.307)/.06)).rgb;
  vec2 q=vec2(rest.x+.627*rest.z,.16*rest.x+rest.y+.62*rest.z);
  vec4 grit=texture(weatherTex,q*.74);
  vec4 fleck=texture(weatherTex,q*2.51);
  float dust=smoothstep(.19,.91,grit.b)*smoothstep(.19,.86,fleck.g);
  float rubbed=smoothstep(.57,.87,grit.r)*smoothstep(.58,.89,fleck.b);
  float sole=1.-smoothstep(.025,.166,rest.y);
  float leather=1.-step(.5,abs(code-2.));
  float metal=1.-step(.5,abs(code-3.));
  albedo*=.552+.29*grit.x+.47*fleck.y;
  float wear=pow(1.-abs(n.y),2.)*.15+smoothstep(.24,.61,n.y);
  float rub=unit((.42+wear)*(.64+.36*sin(35.*rest.z+17.*rest.x)));
  albedo+=vec3(.13,.091,.059)*dust*(.43*sole+.17*leather)+rubbed*vec3(.092,.075,.04)*(.44+sole);
  albedo+=vec3(.036,.027,.016)*rub*max(0.,grit.b+.91*fleck.a-.86);
  float f=unit(1.-abs(dot(n,V)));
  float lint=.5+.5*cos(3881.*q.y-2949.*q.x+fleck.r*4.);
  float weave=1.-smoothstep(.00033,.00135,length(fwidth(q)));
  albedo*=1.+(lint-.5)*.237*weave*(1.-metal);
  // Rest-space scuffing survives a turn without sliding across the coat.
  float fabric=(1.-metal)*(1.-leather)*float(code!=5.);
  float fuzz=1.-smoothstep(.00052,.0039,length(fwidth(q)));
  n=normalize(n+vec3(fleck.r-.5,grit.g-.5,fleck.b-.5)*(.117+.065*fuzz)*fabric);
  albedo*=1.+fabric*(.16*(grit.z-.5)+.14*(fleck.b-.5));
  albedo+=vec3(.014,.016,.017)*fabric*f*f*(.29+.71*wear);
  ao=smoothstep(.0,.042,albedo.g)*.51+.49;
  albedo+=f*f*f*vec3(.006,.007,.007)*ao;
  rough=.91-.32*leather-.43*metal;
  spec=vec3(.003+.014*leather+.091*metal)*ao;
#endif
  if(clayView){albedo=vec3(.29);spec=vec3(0.);rough=1.;ao=.56+.44*ao;}
  if(passID==2){frag=vec4(albedo,1.);return;}
  if(passID==0&&stage!=0){frag=vec4(stage==1?albedo:n*.5+.5,opacity);return;}
  vec3 sky=bounce(P+.017*n,n);
  vec3 K=keyDir;
  vec3 F=normalize(vec3(.85,.16,.57));
  vec3 R=normalize(vec3(-.36,.67,-.68));
  float side=unit(dot(n,F));
  float back=unit(dot(n,R));
  float rim=power2(1.-unit(dot(V,n)));
  float noL=dot(n,K);
  vec3 key=vec3(unit(noL));
  vec3 diffuse=sky*(.137+.136*side);
  vec3 direct=vec3(1.12,.88,.563)*layers.z+vec3(.318,.335,.411)*layers.y;
  vec3 daylight=vec3(.68,.536,.314)*layers.x;
  if(dusk>0.){
    direct=vec3(1.67,.912,.493)*layers.x+vec3(.094,.139,.211)*layers.y;
    daylight=vec3(.492,.343,.19)*layers.x;
    diffuse=vec3(.171,.181,.204)*(.83+.45*n.y)*layers.y;
  }
  direct*=habitat.x;daylight*=habitat.x;diffuse*=habitat.y;
  #ifdef SKIN
    vec3 wrap=(.52+tissue)*vec3(.36,.155,.085);
    key=mix(key,max(vec3(0.),(noL+wrap)/(1.+wrap)),vec3(.61,.48,.41));
    float trans=power2(unit(dot(-R,V)))*smoothstep(.30,.80,tissue);
    diffuse+=vec3(.34,.052,.018)*trans*layers.x*habitat.x;
    float warm=unit(tissue)*(.174+.826*rim);
    diffuse+=vec3(.18,.034,.011)*warm*max(0.,-noL)*layers.z*habitat.x;
    diffuse+=sky*vec3(.034,.061,.092)*habitat.y;
    diffuse+=vec3(.053,.056,.076)*unit(dot(n,vec3(-.4,.48,.78)))*habitat.y*layers.y;
    diffuse+=daylight*back*rim*.83;
  #endif
  // In the inspection spot a clear pane above the concourse is the
  // dominant source. Daylight through the far wall catches the short hair.
  if(studyPortrait){
    diffuse*=vec3(.69,.77,.86);
    direct*=vec3(1.21,1.27,1.33);
    daylight*=1.06;
    vec3 window=normalize(vec3(-.61,.54,.59));
    float edge=unit(dot(n,window))*smoothstep(.014,.73,rim+.087);
    diffuse+=vec3(.29,.319,.347)*edge*layers.y;
  }
  float shade=shelter(P,n);
  diffuse+=direct*(key*.458*shade)+daylight*(.197+rim*.48)*back;
  // Cool, wide fill from the platform opening and the river behind the
  // worker. Keep canvas and weathered leather readable in backlight.
  float bounceUp=.78+.32*n.y;
  vec3 fill=mix(vec3(.168,.184,.202),vec3(.024,.043,.068),smoothstep(4.1,8.8,P.y));
  float opposite=unit(dot(n,normalize(vec3(-.57,.67,.59))));
  float lightPool=habitat.x*(.55+.45*opposite);
  #ifdef SUIT
    diffuse+=fill*lightPool*bounceUp*(layers.z+.21*layers.y)*(1.-.71*dusk);
    diffuse+=vec3(.026,.031,.039)*layers.y*habitat.y;
  #else
    diffuse+=fill*.19*lightPool*bounceUp*layers.z;
  #endif
  float highlight=sphere(reflect(-V,n),K,4.+44.*(1.-rough));
  vec3 shine=spec*(direct*highlight+daylight*rim*back*2.26);
  #ifdef SKIN
    float micro=sphere(reflect(-V,n),K,78.+132.*hydrated);
    float wet=unit(.85*hydrated+.7*rim);
    shine+=spec*direct*micro*(1.18+2.8*wet);
    float top=sphere(reflect(-V,n),normalize(vec3(-.29,.786,.44)),13.+22.*hydrated);
    shine+=spec*vec3(.57,.746,.92)*top*(.39+wet)*habitat.y*layers.y;
  #endif
  #ifdef LOCKS
    vec3 t=normalize(fibreDir),mid=normalize(K+V);
    float along=dot(t,mid);
    float off=along+.12*dot(n,mid)+(lock.g-.36)*.175;
    float sharp=exp(-off*off*78.);
    float broad=exp(-power2(along-.20+(lock.g-.36)*.106)*25.);
    float spread=.26+.74*smoothstep(-.34,.98,noL);
    shine+=direct*(sharp*.0175+broad*.0058)*spread*(.11+1.18*lock.g);
    shine+=daylight*back*rim*.018;
  #endif
  if(studyPortrait){
    float edge=unit(dot(n,normalize(vec3(-.61,.54,.59))));
    shine+=vec3(.042,.049,.058)*rim*edge*layers.y;
  }
  shine*=shade;
  float shaft=roofLight(P)*layers.x;
  diffuse+=solarTint*shaft*max(0.,dot(n,sun))*1.59;
  shine+=spec*solarTint*shaft*sphere(reflect(-V,n),sun,42.)*1.42;
  float lamp=0.;
  if(lampOn&&passID!=3&&dusk==0.){
    vec3 d=torchOrigin-P;
    float dist=length(d);
    vec3 L=d/dist;
    float cone=smoothstep(.899,.992,dot(-L,torchDir));
    if(cone>.001&&dist<32.){
      lamp=cone*intensity*.053*torchShade(P,n)/(1.22+pow(dist,1.785));
      diffuse+=vec3(1.,.948,.829)*lamp*unit(dot(n,L));
      shine+=spec*lamp*sphere(reflect(-V,n),L,34.)*.87;
    }
  }
  vec3 radiance=albedo*diffuse*ao+shine*float(reflections);
  #ifdef SKIN
    if(!clayView)radiance*=mix(vec3(.91,.932,.959),vec3(1.092,1.078,1.061),smoothstep(.018,.17,radiance.g));
  #endif
  #ifdef SUIT
    if(lampOn&&code==6.&&!clayView)radiance+=vec3(5.,4.43,3.7);
  #endif
  #ifdef EYE
    if(!clayView)radiance=cornea(radiance,n,V,lamp);
  #endif
  if(gridPower>0.&&dusk==0.)radiance+=reserve(P,albedo,n,V,0.,rough)*ao;
  if(storyStep==0)radiance+=markerBounce(P,n,albedo);
  #if defined(STUBBLE)||defined(FIBRES)
    frag=vec4(radiance,opacity);
  #elif defined(LOCKS)
    frag=vec4(radiance,cut);
  #else
    frag=vec4(radiance,length(cameraPosition-P));
  #endif
}
