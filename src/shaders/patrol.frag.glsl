precision highp sampler2DArray;
uniform sampler2D weatherTex,shipArt,terminalArt;
uniform sampler2DArray materialTex;
uniform vec3 sun,layers;
uniform int passID,stage,buoyStep;
uniform bool wet,clayView,reflections;
uniform float seconds;
in vec3 place,metalNormal,metalColor,objectPoint,localNormal;
flat in int paintID;
in vec2 dial;
out vec4 frag;
float satN(float t){return clamp(t,0.,1.);}
void main(){
  if(passID==4&&place.y<2.)discard;
  vec3 V=normalize(cameraPosition-place);
  vec3 N=normalize(metalNormal);
  if(dot(N,V)<0.)N=-N;
  vec3 base=metalColor;
  int kind=paintID;
  vec3 axis=abs(localNormal);
  vec2 uv=axis.y>.68?objectPoint.xz:axis.x>axis.z?objectPoint.zy:objectPoint.xy;
  uv+=.063*objectPoint.yz;
  float pixel=max(length(dFdx(uv)),length(dFdy(uv)));
  vec4 grain=texture(weatherTex,uv*2.541);
  vec4 fine=texture(weatherTex,uv*6.425);
  vec4 stain=texture(weatherTex,uv*.371);
  float dirt=grain.r*.32+stain.g*.41+fine.g*.27;
  float abrasion=smoothstep(.604,.751,dirt+.061*fine.a);
  float occlusion=.37+.683*smoothstep(1.94,2.873,place.y);
  vec3 q=(hullInverse*vec4(place,1.)).xyz;
  bool onBoat=abs(q.x)<3.03&&abs(q.z)<1.34&&q.y<2.39&&q.y>-.22;
  vec3 surfaceN=mat3(hullInverse)*N;
  if(onBoat)occlusion*=cabinSpace(q,surfaceN);
  bool onDock=place.x< -277.&&abs(place.z+88.)<21.&&place.y<11.81;
  if(onDock&&distance(cameraPosition,place)<55.)occlusion*=wharfAmbient(place,N);
  float inland=length(objectPoint.xz);
  vec3 emission=vec3(0.);
  float metal=kind==IRON||kind==BRASS||kind==RUST?.704:.043;
  float shine=mix(.0167,.387,metal);
  vec3 detail=grain.abr-.5;
  if(kind==STAMP||kind==MAIL){
    vec3 art=texture(terminalArt,dial).rgb;
    float fade=kind==MAIL?.042:.315;
    base=art*art*(.98-fade*smoothstep(.46,.69,dirt));
    shine=.005;detail*=.157;
    if(kind==MAIL)emission=base*vec3(.183,.115,.053);
  }else if(kind==BOARD){
    vec3 p=landingPoint(place);
    vec2 board=dial*vec2(5.,.24);
    float rng=fract(sin(floor((p.z-2.44)/.18862)*1.348)*231.76);
    vec2 lay=vec2(.211*p.x+1.378*rng,.843*p.z+.362*rng);
    vec3 fibres=texture(materialTex,vec3(lay,5.)).rgb;
    vec2 normalWood=texture(materialTex,vec3(lay,11.)).rg*2.-1.;
    float rings=sin(273.*p.z+7.*stain.g+.618*grain.r+2.36*sin(p.x*4.1));
    float near=1.-smoothstep(.003,.036,pixel);
    float worn=smoothstep(.483,.824,stain.g*.47+grain.b*.379+fibres.r*.41+.1*rng);
    float grime=smoothstep(.416,.683,stain.r*.708+grain.g*.266+.167*smoothstep(4.13,4.94,p.z));
    float edge=min(board.y,.1742-board.y);
    base*=.36+1.634*fibres.r+.092*near*rings;
    base=mix(base,vec3(.297,.226,.161),.331*worn);
    base*=1.-.37*grime-.32*(1.-smoothstep(0.,.014,edge));
    if(p.x>9.85){
      float slit=1.-smoothstep(.004,.074,edge+.016*(grain.g-.5));
      float wetMud=smoothstep(.423,.72,.523*stain.g+.254*grain.b+.183*slit+.124*fine.r);
      float deposited=wetMud*smoothstep(10.07,10.86,p.x)*(1.-smoothstep(14.32,15.18,p.x));
      base=mix(base,vec3(.049,.038,.013)*(.34+.91*fine.g),deposited*(.507+.42*slit));
    }
    detail=vec3(.69*normalWood.x,.076*(grain.r-.5),.69*normalWood.y);
    // Sub-centimetre fasteners fade into the roughness mip. Contact
    // rings have a soaked edge and a raised, slotted steel centre.
    float iron=length(vec2(board.x-.039,abs(board.y-.0871)-.052));
    float visible=1.-smoothstep(.004,.019,pixel);
    base*=1.-.411*visible*(1.-smoothstep(.009,.021,iron));
    float nail=visible*(1.-smoothstep(.005,.008,iron));
    base=mix(base,vec3(.036,.028,.017),nail);
    metal=.41*nail;
    shine=.008+.016*grime+.134*nail;
  }else if(kind==BULB){
    float t=mod(seconds,3.176);
    emission=vec3(1.,.583,.142)*(1.+4.12*(1.-smoothstep(.054,.145,min(abs(t-.35),abs(t-.899)))));
  }else if(kind==DIAL||kind==SIDE){
    vec4 ink=texture(shipArt,dial);
    if(ink.a<.359)discard;
    if(kind==DIAL){
      base=pow(max(vec3(0.),ink.rgb),vec3(2.2));
      emission=base*vec3(.683,.527,.193)*(.48+.52*dusk);
      shine=.047;detail*=.059;
    }else{
      base*=.864+.32*grain.g-.377*abrasion;
      if(base.g>.6&&inland<3.1&&N.y>.61)base*=.169;
    }
  }else if(kind==ROPE||kind==GRIP||kind==OAK||kind==VINYL||kind==CABLE||kind==RUBBER){
    vec4 fibers=texture(materialTex,vec3(uv*vec2(2.38,.791),5.));
    float twist=sin(dot(uv,vec2(384.,448.)))*.5+.5;
    float weave=1.-smoothstep(.002,.013,pixel);
    base*=.586+.683*dirt;
    if(kind==OAK){
      vec3 p=landingPoint(place);
      vec2 lay=axis.y>.57?p.xz:p.xy;
      float ring=sin(292.*lay.y+7.1*grain.g+12.43*stain.b+sin(lay.x*7.37)*1.41);
      float pores=grain.a*.321+fibers.r*1.184+.11*ring*weave;
      base*=.484+pores;
      detail+=.164*weave*ring;
    }
    if(kind==ROPE||kind==GRIP)base*=1.-.344*twist*weave;
    if(kind==VINYL)base*=1.13-.29*abrasion;
    shine=kind==ROPE?.0027:.0093;
    detail*=kind==ROPE?.886:.352;
  }else if(kind==NONSLIP){
    vec2 t=fract(mat2(.724,.689,-.689,.724)*uv*42.);
    float rib=1.-smoothstep(.14,.419,abs(t.x-.5)+abs(t.y-.5)*.419);
    base*=.61+.53*dirt+.21*rib;
    detail+=.392*rib;
  }else if(kind==WHITE||kind==PORT||kind==STARBOARD||kind==BEAM||kind==REDLAMP||kind>=BUOY){
    float pair=mod(seconds,2.437);
    float flash=1.-smoothstep(.11,.296,min(abs(pair-.348),abs(pair-.91)));
    bool lit=buoyStep>=4;
    vec3 color=kind==PORT||kind==REDLAMP?vec3(1.,.046,.009):kind==STARBOARD?vec3(.016,1.,.33):vec3(1.,.652,.259);
    float power=kind==BEAM?(lit?6.24:.02):kind==REDLAMP?.031:1.069;
    if(kind>=BUOY){
      int number=kind-BUOY;
      power=number==buoyStep?1.78+9.37*flash:number<buoyStep?1.871:.042;
      color=number==buoyStep?vec3(.047,.981,.599):vec3(1.,.461,.068);
    }
    emission=color*power*dusk;
  }else{
    vec4 iron=texture(materialTex,vec3(uv*1.37,1.));
    float loss=smoothstep(.543,.721,dirt*.52+.198*stain.b+.162*grain.b+.188*iron.r
      +(kind==RUST?.211:kind==IRON?.019:kind==BRASS?-.05:-.017));
    base=mix(base,iron.rgb*iron.rgb*vec3(.61,.41,.297),loss);
    base*=.591+.499*grain.a+.218*fine.g-.162*abrasion;
    shine*=1.-.75*loss;
    metal*=1.-loss;
    detail*=.174+.523*loss;
  }
  float shore=1.-smoothstep(2.,2.351,place.y+.216*(grain.b-.5));
  base*=1.-.47*shore;shine+=.019*shore;
  if(clayView){base=vec3(.37);emission=vec3(0.);metal=shine=0.;}
  if(stage!=0){frag=vec4(stage==1?base:.5+.5*N,1.);return;}
  N=normalize(N+.42*detail);
  vec3 L=normalize(mix(sun,west,dusk));
  float diffuse=max(.0,dot(sun,N));
  float up=satN(.5+.5*N.y);
  float canopy=1.-.651*float(place.x< -281.85&&place.y<7.89&&abs(place.z+88.)<15.6);
  float over=1.-smoothstep(7.7,10.73,abs(place.z-24.179+.26482*(-place.x-138.)));
  float visible=canopy*(1.-.951*over*smoothstep(109.,118.,-place.x));
  if(onBoat&&visible>.102)visible*=portShadow(q,surfaceN,mat3(hullInverse)*L);
  vec3 day=vec3(.471,.553,.644)*(.137+.852*up)*occlusion*layers.y
    +vec3(1.49,1.22,.955)*diffuse*visible*layers.x+vec3(.063,.047,.029)*layers.z;
  vec3 ambient=eveningLight(N,visible,occlusion)+vec3(.031,.042,.052)*occlusion;
  if(buoyStep>=4&&onDock)ambient+=harbourSpill(place,N)*(.217+.783*occlusion);
  vec3 radiance=base*mix(day,ambient,dusk)*(1.-.52*metal);
  if(reflections&&!clayView){
    vec3 R=reflect(-V,N);
    float fre=pow(1.-satN(dot(V,N)),5.);
    vec3 env=mix(vec3(.014,.031,.043),estuaryHorizon(R)*(.621-.28*dusk),smoothstep(-.06,.218,R.y));
    if(kind==DIAL){
      float cap=smoothstep(-.06,.315,R.y+.098*grain.b);
      float glass=.17+.83*fre;
      env*=vec3(.541,.664,.817)*glass;
      radiance+=cap*glass*vec3(.053,.072,.086);
    }
    radiance+=env*shine*occlusion*(.51+1.86*fre);
    radiance+=mix(vec3(2.11,1.979,1.733),vec3(7.,3.12,.95),dusk)*shine*visible*pow(max(.0,dot(L,R)),98.);
  }
  if(onDock&&(kind==OAK||kind==BOARD)&&place.y<4.818)radiance*=benchOcclusion(landingPoint(place));
  if(N.y>.39)radiance*=footfallShade(place);
  if(layers.y>0.)radiance=estuaryAir(max(vec3(0.),radiance)+emission,place);
  frag=vec4(radiance,length(cameraPosition-place));
}
