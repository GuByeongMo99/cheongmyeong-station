in vec3 here,normal0;
centroid in vec2 grid;
flat in vec3 paint,extent;
flat in int zoning;
uniform sampler2D districtNames,weatherTex,cityHeights;
uniform highp sampler2DArray stoneTex;
uniform vec3 sun,layers;
uniform bool clayView,reflections,wet;
uniform int passID,stage,buoyStep;
out vec4 frag;

float satCity(float v){return clamp(v,0.,1.);}
vec3 roomHash(vec2 raw){
  vec3 p=fract(raw.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}
float slab(vec2 p,vec2 halfSize,vec2 width){
  vec2 reach=1.-smoothstep(halfSize-width,halfSize+width,abs(p));
  return reach.x*reach.y;
}
float rib(float x,float width,float pixel){
  return 1.-smoothstep(width-pixel,width+pixel,abs(x));
}
float rim(float x,float thickness,float pixel){
  float h=fract(x+.5)-.5;
  return mix(rib(h,thickness,pixel),2.*thickness,smoothstep(.26,.62,pixel));
}
// The far bank has a one-metre sky visibility and sun projection field.
// Blending it out past the river neighbourhood keeps the distant hills free
// of repeated mask cells. The first channel is in projected coordinates.
float buildingAt(vec3 pos,int slot){
  vec2 p=vec2(-pos.z+768.,-pos.x-128.);
  if(slot==0)p-=vec2(.25,.63)*pos.y;
  vec2 uv=p/vec2(textureSize(cityHeights,0));
  vec2 border=min(uv,1.-uv);
  float mask=smoothstep(.0,.068,min(border.x,border.y));
  return 255.*mask*textureLod(cityHeights,uv,0.)[slot];
}

// A different occupant behind each pane. The eye ray traverses a short
// reveal to the rear of the room. Curtains, desks and broken window film
// are behind the frame and shift against it as the player crosses the dock.
void glazing(inout vec3 base,inout vec3 returnLight,inout float access,
             vec3 N,vec3 eye,vec4 spread,vec4 runs){
  bool home=zoning==DISTRICT_FLATS;
  bool glass=zoning==DISTRICT_GLASS;
  bool workshop=zoning==DISTRICT_FACTORY;
  vec2 count=max(extent.xy,vec2(1.));
  vec2 tiles=clamp(grid,vec2(0.),count-.001);
  vec2 tile=floor(tiles),uv=tiles-tile;
  vec2 pix=max(vec2(.001),fwidth(grid)*.58);
  vec3 random=roomHash(tile+extent.z*vec2(.811,.583));
  vec3 room=roomHash(vec2(floor(tile.x/2.),tile.y)+extent.z);
  float weather=.44*spread.r+.32*spread.g+.24*spread.b;
  vec2 centre=glass?vec2(.5,.54):home?vec2(.5,.549):workshop?vec2(.5,.64):vec2(.5,.58);
  vec2 bounds=glass?vec2(.473,.413):home?vec2(.443,.328):workshop?vec2(.423,.211):vec2(.407,.293);
  vec2 f=uv-centre;
  float aperture=slab(f,bounds,pix);
  float edge=slab(f,bounds+vec2(.024,.035),pix);
  float grouting=rib(uv.y-.092,.025,pix.y)+rib(uv.y-.13,.011,pix.y);
  float drip=rib(uv.y-.174,.034,pix.y)*runs.g;
  float pilaster=1.-smoothstep(.0,.076,abs(uv.x-.5)-bounds.x);
  base*=1.-.43*grouting-.239*drip-.134*pilaster;
  if(home){
    float trim=1.-smoothstep(.0,.098,min(uv.x,1.-uv.x));
    base*=mix(vec3(1.),vec3(.556,.583,.577),trim);
    base*=1.-.39*rim(tiles.y*2.-.037,.017,2.*pix.y);
  }
  float divisions=home?4.:workshop?3.:glass?1.:2.;
  float frame=rim((f.x/bounds.x*.5+.5)*divisions,.032,divisions*pix.x);
  frame=max(frame,rib(f.y+bounds.y*.44,.015,pix.y));
  if(workshop)frame=max(frame,rib(f.y-.075,.015,pix.y));
  vec3 horizontal=normalize(cross(vec3(0.,1.,0.),N));
  vec2 offset=vec2(dot(eye,horizontal),eye.y)/max(.31,dot(N,eye));
  vec2 back=f/max(bounds,vec2(.071))-.38*offset;
  float shadow=.27+.73*smoothstep(-.13,.77,min(1.-abs(back.x),1.-back.y));
  float missing=smoothstep(.607,.741,.41*random.x+.27*spread.r+.29*weather+.23*room.x);
  // Film remains at the edges of wind-blown panes. Some windows have
  // broken clear out of their sash while the adjacent light stays intact.
  vec2 pane=f/(2.*bounds)+.5;
  float group=floor(pane.x*divisions);
  vec3 shard=roomHash(tile+vec2(group*71.,extent.z+47.));
  vec2 corner=mix(pane,pane.yx,step(.74,shard.z));
  corner.y=mix(corner.y,1.-corner.y,step(.53,shard.x));
  float slot=(corner.x+shard.y)*(2.15+5.34*shard.z);
  vec2 spans=floor(slot)+vec2(0.,1.);
  vec2 tooth=fract(spans*(spans*.419+shard.y)+shard.x*17.34);
  float trough=corner.y+(.5-random.z)*corner.x+.33*mix(tooth.x,tooth.y,fract(slot));
  float bite=smoothstep(.49,.68,.41*spread.g+.47*random.y+.18*shard.z);
  float line=trough-.165*runs.b+.17*spread.a-.91*shard.y+.069;
  float chip=max(missing,bite*(1.-smoothstep(-pix.y,pix.y,line)));
  float weave=.54+.46*rim((back.x+.5)*3.71,.129,pix.x*6.);
  float curtain=float(random.y>.53&&home)*smoothstep(.1,.75,abs(back.x+.31*random.z))*weave;
  float blind=(1.-smoothstep(.0,.09,random.z+.26-back.y))*float(random.z<.57);
  float interior=shadow*mix(.026,.329,random.z*random.z);
  vec3 dark=vec3(.021,.025,.026)*(.48+.53*runs.r);
  vec3 veil=vec3(.344,.317,.273)*max(curtain,.58*blind);
  vec3 roomColor=mix(veil+dark+paint*interior,dark+.06*veil,chip);
  if(home){
    // Window guards and pale air-conditioner boxes on occupied bays.
    float guard=rim(uv.x*13.,.061,pix.x*13.)*(1.-smoothstep(.371,.39,uv.y));
    frame=max(frame,.72*guard);
    if(random.y<.244){
      float unit=slab(uv-vec2(.81,.192),vec2(.13,.106),pix);
      float grille=slab(uv-vec2(.819,.188),vec2(.085,.071),pix);
      base=mix(base,vec3(.413,.39,.34),unit);
      base*=1.-.59*grille;
      aperture*=1.-unit;
    }
  }
  vec3 mullion=glass?vec3(.068,.079,.074):mix(vec3(.085,.079,.069),paint*.92,room.z);
  vec3 panel=mix(roomColor,mullion,frame*(1.-.78*chip));
  panel+=vec3(.22,.193,.149)*bite*(1.-missing)*rib(line,.014,pix.y);
  base=mix(base,paint*.42,.92*edge);
  base=mix(base,panel,aperture);
  access*=1.-.53*aperture*chip-.17*(edge-aperture);
  if(dusk>0.){
    // Isolated surviving rooms answer the harbour after the second call.
    float pulse=homeSignal<0.?0.:smoothstep(.19,1.681,homeSignal-.004*abs(here.z+82.)-random.z*1.652);
    float occupied=smoothstep(.957-.104*pulse,.971-.104*pulse,random.x);
    float inner=smoothstep(.0,.21,min(1.-abs(back.x),1.-abs(back.y)));
    vec3 light=mix(vec3(.376,.578,.556),vec3(1.192,.507,.147),step(.19,random.z));
    returnLight+=light*occupied*aperture*(.193+inner)*(.887+.413*room.x)
      *(1.-.913*frame)*(1.-.823*chip)*(1.-.517*curtain)*dusk;
  }
  if(reflections){
    vec3 reflected=reflect(-eye,N);
    reflected.y+=(random.b-.5)*.045;
    vec3 at=here+reflected*53.;
    float opening=smoothstep(-12.,8.,at.y-buildingAt(at,1));
    float amount=(glass?.141:.069)*(.37+.682*random.y)*(1.-chip);
    float silhouette=.045+.92*smoothstep(-.084,.131,reflected.y+.034*(runs.r-.5));
    vec3 skyline=estuaryHorizon(reflected)*mix(.031,silhouette,opening);
    returnLight+=skyline*amount*aperture*(1.-.93*frame);
  }
}
vec4 bushGrain(vec3 p,vec3 weights,float level){
  return weights.x*textureLod(weatherTex,p.yz,level)+
    weights.y*textureLod(weatherTex,p.zx+vec2(.182,.612),level)+
    weights.z*textureLod(weatherTex,p.xy+vec2(.479,.072),level);
}
void main(){
  if(passID==4&&here.y<1.999)discard;
  vec3 V=normalize(cameraPosition-here);
  vec3 N=normalize(normal0);
  float distanceToBank=distance(cameraPosition,here);
  bool trees=zoning==DISTRICT_THICKET;
  bool herb=zoning==DISTRICT_BLADE;
  bool hills=zoning==DISTRICT_RIDGE;
  bool steel=zoning==DISTRICT_METAL||zoning==DISTRICT_SIGNAL;
  bool wall=zoning==DISTRICT_FLATS||zoning==DISTRICT_GLASS||zoning==DISTRICT_FACTORY||zoning==DISTRICT_MALL;
  vec2 ground=vec2(-here.z,here.x);
  vec2 surface=abs(N.x)>.663?vec2(-here.z,here.y):vec2(here.x,here.y);
  if(abs(N.y)>.69||hills)surface=ground+here.y*vec2(.539,.387);
  if(trees){
    // Use the fixed river origin as a cylindrical projection. A single
    // planar axis stretches every leaf into a streak on oblique shores.
    vec2 radial=vec2(-here.z-13.,-here.x-31.);
    surface=vec2(atan(radial.x,radial.y)*(distanceToBank>930.?1408.:341.),here.y);
  }
  vec2 coords=surface*(hills?.00045:trees?.061:.00681);
  vec4 spread=texture(weatherTex,coords);
  vec4 runs=texture(weatherTex,coords*(hills?vec2(4.21):trees?vec2(1.53):vec2(9.51,2.418))+.512);
  float weather=dot(spread,vec4(.41,.31,.19,.09));
  float dirt=dot(runs,vec4(.37,.34,.21,.08));
  vec3 base=paint,returnLight=vec3(0.);
  float access=1.;
  if(clayView){
    base=vec3(.48);
  }else if(hills){
    // Narrow ridges show alternating tree cover and veined granite. A
    // second projection across the face of each slope prevents smearing
    // where the ground projection foreshortens towards the mountain top.
    vec2 contour=vec2(atan(-here.z,-here.x)*1391.,here.y);
    vec4 wood=texture(weatherTex,contour*.0039+.018*(runs.bg-.5));
    vec4 stone=texture(stoneTex,vec3(contour*.00491+.081*(spread.gb-.5),3.));
    float rock=1.-smoothstep(.51,.73,N.y+.63*(spread.r-.5)+.42*(runs.g-.5)+.46*(wood.b-.5));
    float strata=clamp((stone.g-.39)*3.7,.238,1.36);
    float shade=smoothstep(.23,.719,dot(wood,vec4(.21,.27,.34,.18)));
    vec3 forest=mix(vec3(.006,.016,.008),vec3(.094,.139,.042),shade);
    base=mix(forest,vec3(.371,.328,.282)*strata,rock);
    base*=.19+.84*weather+.65*dirt;
    N=normalize(N+.73*(runs.bgr-.5)+.563*(wood.agb-.5));
    access=.31+.34*spread.r+.34*shade;
  }else if(herb){
    float t=clamp(grid.y/floor(.5*extent.z),.0,1.);
    float x=grid.x-.5;
    float rib=abs(x),halfWidth=.397+.603*sin(3.141593*t);
    vec4 speck=texture(weatherTex,(here.xz+vec2(.18,1.)*here.y)*3.47);
    if(mod(extent.z,2.)>.5){
      float a=abs(x+.043*(speck.g-.5));
      if(a>.467*(1.-t*t*t*t))discard;
      float vein=1.-smoothstep(.0,.084+fwidth(x),a);
      float straw=smoothstep(.39,.808,t-.27*speck.g+.217*speck.b);
      base=mix(base,vec3(.316,.197,.063),straw*.739);
      base*=.279+.828*t+.246*vein+.176*abs(2.*x)+.391*(speck.g-.45);
      N=normalize(N+.226*sign(x)*vec3(.09,.64,-.24)+.146*(speck.gbr-.5));
    }else{
      float folds=9.*t-rib*3.41;
      float vein=abs(fract(folds+.178*speck.r)-.5);
      float radius=pow(max(4.*t*(1.-t),.001),.83)*(.436-.135*t+.044*vein);
      if(rib*halfWidth>radius+.054*(speck.r-.5))discard;
      float mid=1.-smoothstep(.003,.019+fwidth(rib),rib);
      float ribs=1.-smoothstep(.018,.133+fwidth(folds),vein);
      float dry=smoothstep(.592,.764,.49*speck.r+.39*speck.g+.229*rib+.162*t);
      base=mix(base,vec3(.228,.104,.031),dry*.84);
      base*=.517+.51*t+.337*mid+.18*ribs+.68*(speck.g-.5);
      N=normalize(N+.26*sign(x)*vec3(.17,.62,-.19)+.21*(speck.rgb-.5));
    }
    float low=smoothstep(4.25,4.581,here.y);
    access=(.48+.31*t+.18*spread.b)*(.388+.612*low);
  }else if(zoning==DISTRICT_BARK){
    base*=barkGrain(weatherTex,here,1.-smoothstep(2.19,3.821,here.y),N);
    access=.79+.174*spread.g;
  }else if(trees){
    // A second, finer leaf scale breaks up the crown edge. Cap its mip
    // level so individual tufts survive the minified reflection as well.
    vec2 leafUV=surface*.219;
    float lod=clamp(log2(max(.1,distanceToBank)*.014),.0,2.0);
    vec4 tufts=textureLod(weatherTex,leafUV+spread.rb*.037,lod);
    // Looking *along* the quay from the launch or pier can put the
    // original radial projection almost edge-on to the camera.
    if(distanceToBank<126.){
      vec3 weights=N*N;weights*=weights;weights/=dot(weights,vec3(1.));
      float w=1.-smoothstep(69.,126.,distanceToBank);
      spread=mix(spread,bushGrain(here*.172,weights,lod),w);
      runs=mix(runs,bushGrain(here*.548,weights,lod),w);
      tufts=mix(tufts,bushGrain(here*.818+spread.bgr*.042,weights,lod),w);
    }
    canopySurface(here,N,dot(V,N),distanceToBank,.37*tufts+.36*spread+.27*runs,base,N);
    float height=smoothstep(-.48,.91,N.y);
    float twig=dot(tufts.rgb,vec3(.4,.36,.24));
    access=clamp(.22+.53*height+.317*twig,.18,1.);
  }else{
    float chalk=smoothstep(.39,.784,.61*spread.r+.25*spread.g+.14*runs.g);
    float grime=smoothstep(.43,.719,dirt+.272*weather-.131);
    float run=smoothstep(.638,.782,.479*runs.g+.24*runs.b+.17*runs.r+.11*spread.g);
    base*=.579+.466*weather+.27*chalk-.363*grime-.193*run;
    vec2 scale=surface*.061+vec2(.091*spread.r,.074*spread.g);
    if(zoning==DISTRICT_BROKEN||zoning==DISTRICT_FORT)scale*=2.61;
    vec4 concrete=texture(stoneTex,vec3(scale,0.));
    vec4 patina=texture(stoneTex,vec3(surface*.0463+vec2(.011,-.021)*runs.gb,1.));
    float spalled=1.-smoothstep(.091,.191,patina.r-patina.g);
    float dust=clamp((concrete.g-.391)*2.91,.19,1.26);
    float age=.55+.394*spread.r+.26*fract(extent.z*.1729);
    if(!steel){
      float variance=zoning==DISTRICT_GLASS?.322:.742;
      base*=mix(1.,dust,variance*age);
      base=mix(base,concrete.rgb*concrete.rgb*.45,spalled*variance*.651);
    }
    if(wall){
      if(zoning==DISTRICT_FACTORY&&paint.r>paint.b*1.187){
        // Flush stretcher bond with variable adjacent bricks. Match the
        // mortar coverage continuously as the courses become sub-pixel.
        vec2 q=surface/vec2(.263,.096);
        vec2 pix=max(fwidth(q),vec2(.001));
        q.x+=.5*mod(floor(q.y),2.);
        vec2 edge=.5-abs(fract(q)-.5);
        vec2 line=1.-smoothstep(vec2(.009,.041)-.5*pix,vec2(.017,.053)+.5*pix,edge);
        float brick=roomHash(floor(q)).g;
        float weight=1.-smoothstep(.44,1.68,pix.y);
        base*=1.+.47*(brick-.5)*weight;
        base=mix(base,vec3(.186,.163,.12),max(line.x,line.y)*weight*.59);
      }
      glazing(base,returnLight,access,N,V,spread,runs);
    }else if(zoning==DISTRICT_ENAMEL||zoning==DISTRICT_MARKING){
      vec2 signUV=vec2(grid.x,(extent.z+1.-grid.y)*128./float(textureSize(districtNames,0).y));
      float mask=texture(districtNames,signUV).r;
      float line=slab(grid-.5,vec2(.478,.439),max(vec2(.001),fwidth(grid)*.5));
      float wear=smoothstep(.064,.33,concrete.g-.173*patina.r);
      base=mix(base,vec3(.884,.846,.711),max(mask,.38*(1.-line))*wear*(1.-.54*run));
    }else if(zoning==DISTRICT_LOADING){
      float h=rim(surface.y*8.871,.173,4.436*fwidth(surface.y));
      float jamb=slab(grid-.5,vec2(.45,.417),max(vec2(.004),fwidth(grid)*.53));
      base*=.56+.423*jamb-.29*h;
      base*=.73+.58*spread.g;
      access*=.569+.359*jamb;
    }else if(zoning==DISTRICT_BOXCAR){
      float bar=grid.x*41.;
      float pixel=fwidth(bar);
      float flutes=rim(bar,.153,max(.014,pixel*.53));
      float edge=1.-smoothstep(.27,.672,pixel);
      float damp=1.-smoothstep(.0,.31,grid.y);
      float salt=run*.318+.189*spread.g+.317*damp+.289*concrete.r;
      base*=1.-.45*flutes-.164*damp;
      base=mix(base,vec3(.157,.056,.019),smoothstep(.557,.776,salt)*.877);
      N=normalize(N+.364*edge*sin(bar*6.283185)*vec3(-N.z,0.,N.x));
    }else if(zoning==DISTRICT_FORT){
      base*=1.-.54*rim(surface.x*.318,.012,.18*fwidth(surface.x));
    }else if(zoning==DISTRICT_BROKEN){
      access*=.66;
    }
    if(steel||zoning==DISTRICT_BOXCAR){
      float oxide=smoothstep(.54,.804,.661*weather+.338*dirt);
      base=mix(base,vec3(.141,.059,.021),oxide*(zoning==DISTRICT_SIGNAL?.523:.821));
      float sunspot=pow(satCity(dot(N,normalize(V+sun))),35.);
      if(reflections)returnLight+=vec3(.112,.101,.094)*sunspot;
    }
    float vine=smoothstep(.669,.806,weather*.21+dirt*.22+spread.r*.22+.08*run+
       .024*patina.g+.248*(1.-concrete.g)+.146*runs.b+.116*spread.a);
    if(!steel){
      base=mix(base,vec3(.062,.085,.028)*(.49+.98*runs.b),vine);
      returnLight*=1.-vine;
      if(zoning!=DISTRICT_ENAMEL)base*=1.-.289*grime-.14*(1.-dust);
    }
    float bank=1.-smoothstep(2.73,5.31,here.y-.64*(spread.g-.5));
    base=mix(base,base*vec3(.38,.49,.39),bank*(wet?.98:.54));
    if(!steel)N=normalize(N+.204*(runs.rgb-.5));
  }
  if(stage==1&&passID==0){frag=vec4(base,1.);return;}
  if(stage==2&&passID==0){frag=vec4(N*.5+.5,1.);return;}
  if(passID==2){frag=vec4(base,1.);return;}
  float visibility=1.;
  if(!hills){
    float cover=buildingAt(here,0)-here.y;
    visibility=1.-smoothstep(1.22,3.72,cover);
    if(!steel){
      float block=buildingAt(here+N*12.,1)-here.y;
      access*=1.-.56*smoothstep(0.,27.,block);
      access*=.72+.28*smoothstep(1.83,12.48,here.y);
    }
  }
  float up=satCity(.53+.47*N.y);
  float cosine=max(0.,dot(N,sun));
  if(trees&&!clayView)cosine+=.23+.61*max(0.,-dot(N,sun));
  vec3 direct=vec3(1.45,1.22,.94)*cosine*visibility*layers.x;
  vec3 sky=vec3(.4,.49,.6)*up*layers.y;
  vec3 bounced=vec3(.131,.113,.091)*(1.-.61*N.y)*layers.z;
  vec3 hdr=base*((sky+bounced)*access+direct*(trees?.764:1.))+returnLight*layers.y;
  if(dusk>0.)hdr=mix(hdr,base*eveningLight(N,visibility,access)*layers.y+returnLight*layers.y,dusk);
  if(buoyStep>=4&&here.x< -276.&&here.x> -296.&&abs(here.z+88.)<21.&&here.y<11.81){
    float occlusion=distanceToBank<55.?wharfAmbient(here,N):1.;
    vec3 q=landingPoint(here);
    if(distanceToBank<61.&&!clayView&&!trees&&!herb){
      // On reaching the pier the sunlit paint resolves into small chips
      // with a stronger oxide seam near the salt-water line.
      vec3 axis=abs(landingVector(N));
      vec2 fineUV=axis.y>max(axis.x,axis.z)?q.xz:(axis.x>axis.z?q.zy:q.xy);
      vec4 speck=texture(weatherTex,fineUV*1.09);
      vec4 scratch=texture(weatherTex,fineUV*7.96);
      float rust=smoothstep(.573,.755,.42*speck.g+.159*scratch.b+.261*spread.g+.197*runs.r);
      vec3 scuff=mix(vec3(1.),vec3(.58,.272,.104),steel?rust:rust*.209);
      scuff*=.444+.672*speck.b+.372*scratch.g;
      float factor=1.-smoothstep(36.,61.,distanceToBank);
      base*=mix(vec3(1.),scuff,factor);
      hdr*=mix(vec3(1.),scuff,factor);
      N=normalize(N+factor*(speck.agr-.5)*.329);
      if(onFloor(q,N)&&q.z<2.445){
        // Scored concrete slabs, spalled edges and a patchy faded
        // ochre safety stripe. Keep the pier's local scale and axes.
        vec2 uv=(q.xz-vec2(.191,.472))/vec2(1.751,1.32);
        vec2 d=abs(fract(uv+.5)-.5)*vec2(1.751,1.32);
        float gap=min(d.x,d.y)+.006*(scratch.g-.5);
        float fw=max(.0003,.48*fwidth(gap));
        float seam=1.-smoothstep(.002-fw,.005+fw,gap);
        float chipped=(1.-smoothstep(.002,.036,gap))*smoothstep(.371,.708,speck.b);
        float soaked=smoothstep(.492,.692,.536*speck.r+.371*spread.g+.266*runs.g+.036*chipped);
        vec3 concrete=texture(stoneTex,vec3(q.xz*.37,0.)).rgb;
        vec3 aggregate=vec3(.344,.312,.263)*(.271+1.524*concrete.g+.344*scratch.b);
        float paint=1.-smoothstep(.032,.039,abs(q.z-2.178+.004*(scratch.r-.5)));
        aggregate=mix(aggregate,vec3(.683,.314,.039),paint*smoothstep(.36,.65,speck.b+.23*scratch.g));
        aggregate*=1.-.73*seam-.199*chipped;
        aggregate*=1.-.407*soaked*float(wet);
        base=mix(base,aggregate,factor);
        vec3 diffuse=eveningLight(N,visibility,.831)+vec3(.041,.039,.033);
        hdr=mix(hdr,aggregate*diffuse,factor);
        if(reflections&&wet)hdr+=vec3(.021,.024,.031)*factor*soaked*pow(1.-satCity(dot(V,N)),3.);
      }
    }
    float covered=step(q.y,7.66)*step(q.z,5.57);
    hdr*=occlusion*(1.-.381*covered);
    hdr+=base*harbourSpill(here,N)*dusk*(.31+.69*occlusion);
  }
  if(layers.y>.5)hdr=estuaryAir(max(vec3(.0),hdr),here);
  frag=vec4(hdr,distanceToBank);
}
