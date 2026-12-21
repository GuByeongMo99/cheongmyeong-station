import * as T from 'three'
import {parse,texture,geo} from './read.mjs'
// Project the registered cameras once into the real, unwrapped, seam-split mesh.
// The runtime never receives a camera image. All colours and pores travel with the skin.
const vs=/*glsl*/`
attribute vec4 orbit;
attribute vec2 details;
attribute vec3 blink;
varying vec3 vP,vN,vShut;
varying vec4 vEye;
varying vec2 vA;
void main(){
 vP=position;
 vN=normal;
 vA=details;
 vEye=orbit;
 vShut=position+blink;
 gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);
}
`
const fs=/*glsl*/`
uniform sampler2D closed,front,side;
uniform int layer;
varying vec3 vP,vN,vShut;
varying vec4 vEye;
varying vec2 vA;
float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float sq(float a){return a*a;}
float gauss(float x,float y,vec4 t){return exp(-sq((x-t.x)/t.z)-sq((y-t.y)/t.w));}
vec3 ref(sampler2D data,vec2 loc){
 return textureLod(data,loc/vec2(1122.,1402.),0.).rgb;
}
void main(){
 float X=vP.x,x=abs(X),y=vP.y,z=vP.z;
 vec3 n=normalize(vN);
 float ear=smoothstep(.01,.96,vA.y);
 float neck=S(1080.,1130.,y)*S(245.,345.,z)+S(980.,1150.,y)*S(350.,540.,z);
 neck=clamp(neck,0.,1.);
 float edge=S(215.,315.,x);
 float jaw= S(797.,993.,y)*S(476.,255.,z);
 float central=1.-S(30.,130.,x);
 float orbital=S(392.,471.,y)*S(669.,608.,y)*S(261.,211.,x)*S(27.,75.,x);
 float upper=step(0.,vEye.x);
 float aper=S(.0,.8,vEye.y);
 // Sample intact eyelid skin around the lash line. Lid edges and eye wetness are geometric.
 float r=abs(X)-141.;
 float line=584.+6.*exp(-sq(r/37.))-3.*S(36.,76.,r);
 float sourceY=y;
 float closedY=mix(y,vShut.y,S(0.,.065,vEye.y));
 closedY=mix(closedY,mix(max(closedY,line+12.),min(line-6.,closedY),upper),S(.06,.75,vEye.y));
 float alignX=(X<0.?567.:566.)+X;
 float nostril=S(700.,755.,y)*S(793.,776.,y)*S(92.,64.,x);
 float brow=S(625.,414.,y);
 float chin=S(1034.,1111.,y);
 float neckFrontY=y-.30*max(y-1170.,0.);
 float neckBand=smoothstep(1126.,1174.,y);
 neckFrontY=min(1326.,neckFrontY);
 float fx=alignX+(X<0.?2.:-2.)*S(250.,310.,x);
 fx=clamp(fx,260.+28.*neck,865.-26.*neck);
 float fy=mix(sourceY,min(1088.,sourceY),chin*(1.-neck)*S(345.,200.,z));
 fy=mix(fy,neckFrontY,neck);
 fy+=nostril*3.6;
 vec3 mainColor=ref(front,vec2(fx,fy));
 mainColor=mix(mainColor,ref(front,vec2(566.+X*.83,neckFrontY)),neckBand);
 vec3 lidColor=ref(closed,vec2(fx,closedY));
 vec3 clean=ref(closed,vec2(fx,y));
 float forehead=max(S(600.,505.,y),S(188.,248.,x)*S(718.,600.,y));
 float zone=max(orbital,forehead);
 vec3 a=mix(mainColor,clean*vec3(.985,.987,.992),zone);
 a=mix(a,lidColor*vec3(.981,.971,.966),S(.0,.047,vEye.y));
 // Keep the natural colour of the lower eyelids without re-projecting an iris.
 float below=max(S(592.,599.,y),S(-.38,-.89,vEye.x)*S(552.,577.,y))*S(674.,631.,y)*orbital;
 vec3 low=ref(front,vec2(fx,max(595.0-.085*max(x-172.,0.),y+4.*S(619.,588.,y))));
 a=mix(a,low,below);
 float bagY=611.-.0036*sq(x-137.);
 float foldW=exp(-sq((y-bagY)/3.))*S(62.,121.,x)*S(230.,184.,x)*orbital;
 a*=1.-.073*foldW;
 if(vEye.x>0.&&vEye.y>.0001)a*=1.-.11*exp(-sq((vEye.y-.158)/.052));
 // A little thin tissue and warm blood at the lid margin.
 float margin=S(.47,.97,vEye.y);
 a=mix(a,mix(vec3(.60,.315,.242),a*vec3(.93,.70,.64),.36+upper*.64),margin);
 a*=1.-.31*margin*upper;
 // Profile registration varies across the ear, temple, cheek, underside of the jaw and rear of neck.
 float sy=y-mix(5.,19.,S(557.,825.,y));
 sy=mix(sy,y-22.,ear);
 float sz=z;
 sz+=13.*S(215.,300.,x)*S(800.,580.,y);
 sz=mix(sz,z,ear);
 float cut=S(773.,955.,y)*S(198.,360.,z);
 sy=mix(sy,min(sy,1058.),S(910.,1090.,y)*(1.-neck)*S(560.,320.,z));
 vec3 b=ref(side,vec2(clamp(sz,59.,1044.),clamp(sy,34.,1282.)));
 // Avoid fragments of the opposite temple and studio backdrop along the nape.
 float neckZ=clamp(z,405.,755.);
 float nu=clamp(y-17.,921.,1218.);
 vec3 neckColor=ref(side,vec2(neckZ,nu));
 b=mix(b,neckColor,neck*S(911.,1108.,y));
 float sideW=S(228.,317.,x)*S(180.,280.,z);
 sideW=max(sideW,S(258.,399.,z)*S(132.,245.,x));
 sideW=max(sideW, S(400.,525.,z));
 sideW=max(sideW, S(190.,266.,x)*jaw*.83);
 sideW=mix(sideW,S(117.,239.,x),neck*S(730.,436.,z));
 sideW=max(sideW,ear);
 sideW=mix(sideW,S(100.,231.,x),S(1131.,1253.,y)*S(704.,478.,z));
 // Project the cheek from a little farther back on the profile to avoid its eye and fringe.
 float temple=S(300.,393.,y)*S(742.,620.,y)*S(215.,285.,x)*S(525.,382.,z);
 vec3 cheek=ref(side,vec2(clamp(281.+(z-302.)*.67,268.,382.),clamp(sy+122.,610.,801.)));
 b=mix(b,cheek,temple*(1.-ear)*S(436.,365.,z));
 vec3 skin=mix(a,b,sideW);
 float under=S(1020.,1094.,y)*S(400.,256.,z);
 vec3 jawShade=ref(side,vec2(178.+(z-160.)*.84+.20*x,1025.+.13*(z-135.)+.045*abs(X)));
 skin=mix(skin,jawShade,under*S(.12,.66,n.y)*S(360.,310.,z));
 float hind=S(668.,920.,z)*S(1103.,956.,y);
 float hairline=S(288.,207.,y)+S(344.,449.,z)*S(650.,421.,y);
 float root=clamp(max(hairline,hind),0.,1.);
 // Hair on the scalp, directly beneath the separate swept locks.
 skin=mix(skin,skin*vec3(.33,.345,.37),root*.48);
 float templeHair=S(587.,512.,y)*S(321.,419.,z);
 skin=mix(skin,vec3(.079,.067,.063),templeHair*.62);
 float skinLit=.62+.38*S(.025,.27,dot(skin,vec3(.25,.65,.10)));
 float nape=S(793.,923.,z)*S(1135.,1035.,y);
 skin=mix(skin,vec3(.107,.084,.071),nape);
 // Redundant highlights and very dark shadows in the source are attenuated
 // in favour of actual runtime key lighting and local visibility.
 float tip=gauss(x,y,vec4(8.,714.,37.,62.));
 float bags=gauss(x,y,vec4(135.,614.,65.,20.));
 float lip=gauss(x,y,vec4(16.,891.,83.,34.));
 float voids=S(741.,766.,y)*S(786.,776.,y)*S(22.,37.,x)*S(69.,54.,x)*S(73.,105.,z);
 float mouth=S(879.,889.,y)*S(903.,894.,y)*S(127.,91.,x);
 float seam=gauss(x,y,vec4(1.,891.,78.,4.));
 float fold=S(82.,115.,z)*mouth;
 skin*=1.-.08*tip+.05*bags;
 skin*=1.-.25*voids-.11*seam;
 skin=mix(skin,skin*vec3(.70,.56,.54),fold*S(.82,.45,vA.x));
 skin=mix(skin,skin*vec3(.68,.61,.585),under*.55);
 skin=mix(skin,vec3(.063,.042,.034),S(1393.,1490.,y)*.7);
 float lum=dot(skin,vec3(.245,.66,.095));
 skin=mix(vec3(lum),skin,.891);
 skin=skin*vec3(.967,.974,.979);
 if(layer==0){
   gl_FragColor=vec4(clamp(skin,.004,1.),1.);
 }else{
   float rough=.538+.06*S(.55,.19,lum)+.125*neck+.11*chin+.077*ear;
   rough+=.047*mouth+.21*root+.19*templeHair;
   rough=clamp(rough,0.,1.);
   rough-=.128*tip+.046*lip+.066*margin+.053*gauss(x,y,vec4(20.,427.,170.,108.));
   float trans=clamp(.23+.58*ear+.28*nostril+.23*lip+.22*orbital-.21*root-.09*neck,.03,1.);
   gl_FragColor=vec4(vA.x*mix(1.,skinLit,root),rough,trans,1.);
 }
}
`
const screen=/*glsl*/`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const bleed=/*glsl*/`
varying vec2 v;
uniform sampler2D src;
uniform float px;
uniform int mode;
void main(){
 vec4 c=texture2D(src,v);
 if(mode==0){ gl_FragColor=c;return; }
 if(c.a>.5){gl_FragColor=c;return;}
 vec4 acc=vec4(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)acc+=texture2D(src,v+vec2(float(i),float(j))*px);
 gl_FragColor=acc/max(.001,acc.a);
}
`
const norm=/*glsl*/`
varying vec2 v;
uniform sampler2D src;
uniform float px;
float heightAt(float x,float y){
 vec3 c=texture2D(src,v+vec2(x,y)*px).rgb;
 return log(.15+dot(c,vec3(.23,.66,.11)));
}
void main(){
 float dx=heightAt(1.,0.)-heightAt(-1.,0.);
 float dy=heightAt(0.,1.)-heightAt(0.,-1.);
 dx-=.25*(heightAt(4.,0.)-heightAt(-4.,0.));
 dy-=.25*(heightAt(0.,4.)-heightAt(0.,-4.));
 vec3 normal=normalize(vec3(clamp(vec2(-dx,dy)*.52,-.19,.19),1.));
 gl_FragColor=vec4(normal*.5+.5,1.);
}
`
window.atlas=async (streams,photos,size)=>{
 const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true})
 r.setSize(size,size)
 const cam=new T.Camera(),s=new T.Scene()
 const a=parse(streams)
 const geo0=geo(a,{position:'loc',normal:'normal',uv:'tex',orbit:'orbit',blink:'blink',details:'details'})
 const [front,side,closed]=await Promise.all(photos.map(url=>texture(url)))
 const uniforms={front:{value:front},side:{value:side},closed:{value:closed},layer:{value:0}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vs,fragmentShader:fs,uniforms,depthWrite:false,depthTest:false})
 const h=new T.Mesh(geo0,mat);h.frustumCulled=false;s.add(h)
 let a0=new T.WebGLRenderTarget(size,size,{minFilter:T.LinearFilter,depthBuffer:false}),b=a0.clone()
 const sc=new T.Scene()
 const screenU={src:{value:null},px:{value:1/size},mode:{value:1}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:screen,fragmentShader:bleed,uniforms:screenU}))
 const nMat=new T.ShaderMaterial({vertexShader:screen,fragmentShader:norm,uniforms:screenU})
 const dilate=quad.material
 quad.frustumCulled=false
 sc.add(quad)
 const results={}
 for(let i=0;i<2;i++){
  uniforms.layer.value=i
  r.setRenderTarget(a0);r.render(s,cam)
  screenU.mode.value=1;quad.material=dilate
  for(let j=0;j<14;j++){
   screenU.src.value=a0.texture;r.setRenderTarget(b);r.render(sc,cam)
   ;[a0,b]=[b,a0]
  }
  screenU.mode.value=0;screenU.src.value=a0.texture
  r.setRenderTarget(null);r.render(sc,cam)
  results[i?'masks':'skin']=r.domElement.toDataURL('image/jpeg',i?.963:.982)
  if(!i){
   quad.material=nMat;r.render(sc,cam)
   results.pores=r.domElement.toDataURL('image/jpeg',.945)
  }
 }
 if(r.getContext().getError())throw Error('atlas GL error')
 r.dispose()
 return results
}
