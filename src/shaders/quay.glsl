// The same scanned albedo and normal layers as the station. Surface coordinates
// are in metres so chips, plank seams, and mortar all survive close inspection.
void quayFinish(inout Finish m,vec2 q,vec2 st,vec3 n,float pix){
  vec4 a=noise4(st*.512);
  vec4 b=noise4(st*3.782);
  vec4 f=noise4(st*21.84);
  bool bank=kind==QUAYPAVER;
  float up=smoothstep(.39,.94,n.y);
  float y=pos.y;
  float groundY=mix(4.42,8.84,sat((-pos.x-17.05)/7.8));
  float edge=1.-smoothstep(.008,.42,y-groundY);
  vec2 run=vec2(q.x*1.72+q.y*.0086,q.y*.119)+.02*a.xy;
  vec4 flow=noise4(run);
  float streak=smoothstep(.51,.783,.53*flow.r+.26*flow.g+.17*b.b+.18*a.g);
  float damp=sat(.63*streak+.35*a.b+.21*b.g+.31*edge);
  float seed=.51*a.g+.32*b.r+.17*f.a;
  if(kind<=QUAYBARK){
    vec2 uv=spin*(q*.358+st*.056);
    if(kind==QUAYBARK){
      m.color=oldBark(weatherTex,materialTex,pos,n,m.slope);
      m.rough=.884;
      m.height=.004*(f.r-.5);
      return;
    }
    vec4 tex=pigment(bank?2.:kind==QUAYSTUCCO?1.:0.,uv);
    vec4 normalA=grains(bank?2.:kind==QUAYSTUCCO?1.:0.,uv);
    vec2 rust=tilt*q*.711;
    vec4 chips=pigment(3.,rust);
    vec4 cuts=grains(3.,rust);
    float pit=sat(.51*(1.-cuts.b)+.57*(1.-normalA.b)+.29*a.a+.31*b.r);
    float damage=smoothstep(.67,.928,pit);
    vec3 salts=detail(0.,st*.468);
    float intensity=clamp(.49+.83*gray(tex.rgb)+.283*gray(salts)+.18*(b.g-.5),.38,1.222);
    vec3 aged=clay*(.305+.91*toLinear(tex.rgb)+.29*intensity);
    m.color=mix(aged,.53*toLinear(chips.rgb),damage);
    m.rough=mix(.49,.917,tex.a);
    m.height=.00216*normalA.b+.0014*cuts.b-damage*.0023;
    m.slope=spin*(normalA.xy*2.-1.)*.421+tilt*(cuts.xy*2.-1.)*(.08+damage*.41);
    m.occlusion=(.39+.61*normalA.a)*(1.-.51*damage*(1.-cuts.a));
    if(bank||kind==QUAYBRICK){
      bool tread=bank&&pos.x> -24.86;
      vec2 unit=bank?(tread?vec2(.30,.731):vec2(.563,.276)):vec2(.246,.0836);
      vec2 at=q+vec2(.25,.182);
      if(tread)at.x=q.x+17.05;
      vec2 pt=at/unit;
      if(!tread)pt.x+=mod(floor(pt.y),2.)*.5;
      vec2 id=floor(pt);
      vec3 tile=hash3(id);
      vec2 d=(.5-abs(fract(pt)-.5))*unit;
      float delta=min(d.x,d.y)-.0033*damage-.001*flow.r;
      float joint=1.-aa(bank?.0028:.0039,delta,max(.001,pix*.57));
      float lip=smoothstep(-.001,.009,delta);
      m.color*=mix(bank?.771:.48,1.062,tile.x)*vec3(.94+tile.b*.127,1.,1.04-tile.r*.23);
      if(!bank){
        m.color*=vec3(.77,.69+tile.g*.57,.67+tile.g*.57);
        float spalling=smoothstep(.53,.86,damage*.39+a.a*.36+streak*.32+b.b*.31);
        m.color=mix(m.color,vec3(.265,.214,.172)*intensity,spalling*.81);
      }
      m.color=mix(m.color,bank?vec3(.048,.042,.034):vec3(.161,.143,.109),joint*(.66+.254*seed));
      m.height+=.00338*lip+.00079*tile.x-.0027*joint;
      m.occlusion*=1.-joint*.349;
      if(bank){
        float track=1.-smoothstep(.055,.067,abs(pos.x+32.794));
        float border=smoothstep(12.21,18.62,abs(pos.z+13.));
        float paint=smoothstep(.32,.641,.51*b.g+.39*f.b+.36*normalA.b);
        m.color=mix(m.color,vec3(.612,.348,.048),.73*track*paint*(1.-joint));
        damp=sat(.205+.5*a.g-.35*b.b+.14*damage+.114*border);
        float trace=1.-smoothstep(.654,.942,abs(pos.z+13.022)+.24*a.r);
        float deposits=smoothstep(.55,.829,b.r*.394+flow.r*.222+a.a*.383+damage*.454);
        damp=sat(damp+.17*deposits-.145*trace);
        m.damp=.686*smoothstep(.39,.68,damp)*up;
      }
    }
    float alive=smoothstep(.619,.824,.41*damp+.44*a.r+.19*f.g+.21*b.b+.06*edge);
    vec3 moss=toLinear(detail(0.,st*.907))*vec3(.39,.466,.149);
    m.color*=1.-.193*streak*(1.-up)-.127*edge-.10*a.a;
    m.color=mix(m.color,moss,alive*(bank?.335:.511));
    m.color*=.84+.231*f.a;
    m.damp+=.19*damp;
    m.shine=.59;
    return;
  }
  if(kind==QUAYGLASS){
    float print=smoothstep(.48,.87,damp)*.54+.16*seed;
    m.color=mix(clay*vec3(.286,.31,.296),vec3(.237,.254,.232),print);
    float sky=smoothstep(8.6,10.,pos.y);
    m.color*=.75+.35*sky;
    m.rough=.104+.3*print;
    m.shine=1.18;
    m.slope=.016*(f.xy-.5);
    return;
  }
  if(kind==QUAYTIMBER){
    vec2 uv=vec2(q.y*.78,q.x*2.1);
    vec3 wood=toLinear(detail(5.,uv));
    m.color=wood*mix(vec3(.984,.851,.743),vec3(.542,.378,.191),seed)*(.79+.33*a.r);
    m.color*=.88+.157*b.g-.17*streak;
    m.rough=.57+.32*b.r;
    m.slope=relief(5.,uv)*.57;
    return;
  }
  if(kind==QUAYRUBBER){
    m.color*=.449+.561*seed;
    m.rough=.47+.196*a.a;
    m.height=.000176*(b.r+f.a);
    return;
  }
  // Enamel chips collect along fasteners and flooded bases. Oxide on the
  // handrail is a narrow, flaking seam under a rubbed-smooth crown.
  bool iron=kind==QUAYRUST,steel=kind==QUAYSTEEL;
  bool plate=kind==QUAYPLATE||kind==QUAYLETTER;
  bool receiver=pos.y>9.784&&abs(pos.x+31.946)<.557&&abs(pos.z+16.73)<1.;
  float crown=smoothstep(.62,.95,n.y);
  vec2 uv=spin*st*(receiver?2.384:1.142)+.021*(flow.xy-.5);
  vec3 scale=detail(1.,uv);
  vec3 red=toLinear(scale*vec3(1.077,.809,.661));
  vec3 pock=detail(4.,uv*1.713);
  float bite=sat(.553+scale.r-scale.g-gray(pock)*.64);
  float flank=smoothstep(.15,.63,flow.r*.63+a.g*.4-.137*up);
  float breakUp=.24*a.b+.23*b.r+.209*f.a+.24*bite+.166*flank+.113*streak+.051*edge;
  float weathering=iron?.184:steel?-.068:plate?-.205:kind==QUAYGREEN?-.058:-.105;
  weathering-=receiver?.14:steel?.071*crown:0.;
  float oxide=smoothstep(.662,.771,breakUp+weathering);
  float wear=smoothstep(.533,.74,breakUp+weathering);
  float wash=smoothstep(.478,.755,.533*flow.r+.334*flow.g+.172*seed+.079*edge);
  vec3 paint=clay*(1.-.248*wash)*(iron?.725:1.);
  if(steel)paint=mix(vec3(.236,.237,.214),paint,.418);
  if(receiver&&steel)paint*=vec3(.52,.58,.61);
  if(plate){
    float ink=texture(letters,plateUV).g;
    paint=mix(paint,kind==QUAYLETTER?vec3(.81,.79,.668):vec3(.052,.036,.021),ink);
  }
  paint*=.616+.319*a.a+.175*f.b-.132*streak;
  vec3 exposed=vec3(.173,.109,.062)*(.39+.833*b.b);
  m.color=mix(mix(paint,exposed,.668*wear),red,oxide);
  m.metal=(steel?.644:.078)+.228*wear-.464*oxide;
  m.metal=max(.04,m.metal);
  m.rough=mix(.329+.241*seed-(steel?.09*crown:0.),.82,oxide);
  m.slope=relief(1.,uv)*(.085+.413*oxide);
  m.height=.00017*f.b+.00051*wear-.00114*oxide;
  m.damp=damp*.224;
}
// Control exposure over the climb. The shape of the light still comes from
// the offline tracer. Do not chase a bright pixel when the player turns.
uniform float dusk;
vec3 quayAdapt(vec3 c,vec3 n,vec3 v,Finish m){
  float open=smoothstep(14.,24.,-pos.x);
  float visitor=smoothstep(14.,24.8,-cameraPosition.x);
  float outer=max(visitor,.93*open);
  vec3 tint=mix(vec3(1.),vec3(1.04,1.07,1.166),open);
  c*=mix(1.,.0314,pow(outer,.48))*tint;
  if(!clayView&&reflections&&kind>=QUAYSTEEL&&kind<=QUAYLETTER){
    vec3 r=reflect(-v,n);
    float strength=mix(.011,.079,m.metal)+.13*pow(1.-clamp(dot(n,v),.0,1.),5.);
    if(kind==QUAYGLASS)strength*=1.804;
    float rim=smoothstep(-.42,.45,r.y);
    c+=strength*(1.-m.rough)*mix(vec3(.14,.12,.10),vec3(.611,.842,1.12),rim)*open*layers.y;
  }
  return mix(c,c*vec3(.362,.289,.264)+vec3(.016,.013,.01),dusk);
}
