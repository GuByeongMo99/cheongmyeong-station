in vec3 skyDirection;
uniform highp sampler2D cloudField,weatherTex;
uniform vec3 sun,layers;
uniform int passID,stage;
uniform bool clayView,skyUnder;
uniform float seconds;
out vec4 frag;
void main(){
  vec3 d=normalize(skyDirection);
  if(passID==2||skyUnder&&d.y<.009)discard;
  if(passID==0&&stage>0){frag=vec4(0.,0.,0.,1.);return;}
  float h=max(.0,d.y);
  vec3 horizon=estuaryHorizon(d);
  float mu=max(0.,dot(d,sun));
  float fall=exp(-5.52*pow(h,.736));
  vec3 blue=mix(vec3(.069,.195,.389),vec3(.227,.434,.727),.62*mu*mu+.33*fall);
  vec3 sky=mix(blue,horizon,fall);
  vec2 place=vec2(atan(d.z,-d.x)*.159154943+.5,asin(h)*.636619772);
  // A tiny drift of the high veil over the frozen low cloud scatter field.
  vec2 cloud=textureLod(cloudField,place,0.).rg;
  vec2 high=(d.xz+vec2(.00061*seconds,.006))/max(.035,h+.027);
  vec4 cirrus=texture(weatherTex,high*vec2(.061,.173));
  float veil=smoothstep(.562,.839,dot(cirrus,vec4(.51,.28,.14,.07)))*smoothstep(.04,.21,h);
  float aureole=.141*pow(mu,8.)+.762*pow(mu,43.)+4.06*pow(mu,813.);
  sky+=vec3(1.,.843,.681)*aureole;
  sky=mix(sky,vec3(1.37,1.46,1.58),.257*veil);
  vec3 shadow=mix(vec3(.176,.26,.392),horizon*.752,fall);
  vec3 key=vec3(1.58,1.428,1.233)+vec3(1.82,1.62,1.41)*pow(mu,5.);
  vec3 vapor=sky*(1.-cloud.x)+shadow*cloud.x+key*cloud.y;
  float disk=1.-smoothstep(.0043,.0052,distance(d,sun));
  sky=vapor*layers.y+vec3(42.,36.,29.)*disk*(1.-.972*cloud.x)*layers.x;
  if(dusk>0.){
    float cosine=min(1.,max(0.,dot(d,west)));
    float dist=length(d-west);
    float forward=pow(cosine,9.);
    float line=exp(-6.26*pow(h,.891));
    vec3 cobalt=mix(vec3(.022,.063,.164),vec3(.098,.201,.334),exp(-2.69*h));
    vec3 duskHorizon=vec3(.571,.314,.208)+vec3(1.934,.627,.184)*forward;
    vec3 deep=mix(cobalt,duskHorizon,line);
    deep+=vec3(.73,.263,.062)*pow(cosine,23.)+vec3(1.769,.618,.138)*pow(cosine,190.);
    vec3 shade=mix(vec3(.07,.067,.104),duskHorizon*.678,line);
    vec3 sides=mix(vec3(.51,.211,.117),vec3(3.721,1.168,.227),pow(cosine,6.));
    float rim=(1.-cloud.x)*cloud.x*3.72;
    vec3 evening=deep*(1.-.92*cloud.x)+shade*cloud.x+(cloud.y+.138*rim)*sides;
    evening+=vec3(1.,.409,.062)*(.098+forward*.371)*veil;
    float disk=1.-smoothstep(.0093,.0116,dist);
    evening+=vec3(32.,17.2,5.7)*(disk+.161*exp(-dist*46.))*(1.-.963*cloud.x);
    sky=mix(sky,evening*layers.y,dusk);
  }
  if(clayView)sky=vec3(.931,.991,1.172)*layers.y;
  if(skyUnder)sky*=min(41.,1.+34.*smoothstep(-23.,-8.,cameraPosition.x));
  frag=vec4(sky,4096.);
}
