precision highp sampler2DArray;
precision highp sampler3D;
in vec3 P,N,local,localN;
in vec2 uv0;
in float wear,room;
flat in vec4 paint;
flat in int item;
uniform highp sampler2DArray materialTex;
#ifdef STATION_BATCH
// Only the position offset is needed on most material paths. Read
// the three basis vectors on demand from the same four-texel layout
// used by Three's getBatchingMatrix in the vertex shader.
flat in vec4 mount;
uniform highp sampler2D batchingTexture;
mat4 fittingBasis(){
  int size=textureSize(batchingTexture,0).x,j=int(mount.w)*4;
  ivec2 at=ivec2(j%size,j/size);
  return mat4(texelFetch(batchingTexture,at,0),texelFetch(batchingTexture,at+ivec2(1,0),0),
              texelFetch(batchingTexture,at+ivec2(2,0),0),vec4(mount.xyz,1.));
}
#define modelMatrix fittingBasis()
#else
uniform mat4 modelMatrix;
#endif
uniform sampler2D artwork,weatherTex;
#ifdef ABOARD
  uniform sampler2D shipArt;
#endif
uniform bool clayView,reflections;
uniform float seconds;
uniform vec3 layers,sun;
uniform int stage,passID,storyStep;
#ifndef TABLE
  #ifdef TRANSIT
    uniform sampler2D letters,plazaLight;
    uniform vec4 plazaGrid;
    uniform vec2 plazaHeight;
    float plazaTap(ivec2 at,float height){
      vec2 bytes=texelFetch(plazaLight,at,0).rg;
      return step(dot(bytes,vec2(255.,65280.)),height);
    }
    float throughLeaves(vec3 point,vec3 normal){
      // Offset towards the light-facing side of the sheet. Compare first,
      // then interpolate the *visibility*, never a mixture of two depths.
      vec3 p=point+normal*.017;
      vec2 st=(p.xz-sun.xz/sun.y*(p.y-plazaGrid.z)-plazaGrid.xy)*plazaGrid.w-.5;
      ivec2 at=ivec2(floor(st));
      if(any(lessThan(at,ivec2(0)))||any(greaterThanEqual(at,textureSize(plazaLight,0)-1)))return 1.;
      float h=(p.y+.005-plazaHeight.x)*plazaHeight.y;
      vec2 f=fract(st);
      return mix(mix(plazaTap(at,h),plazaTap(at+ivec2(1,0),h),f.x),
        mix(plazaTap(at+ivec2(0,1),h),plazaTap(at+ivec2(1,1),h),f.x),f.y);
    }
  #endif
  uniform sampler2D shadowTex,stencilSheet,ticketSheet;
  uniform int buoyStep;
  uniform vec3 torchOrigin,torchDir;
  uniform float intensity,waterY,exposure;
  uniform bool lampOn;
  uniform mat4 torchVP;
  uniform vec3 fieldBase,fieldExtent,trackBase,trackExtent,skyTint,solarTint;
  uniform sampler3D field;
#else
  uniform vec3 key;
  uniform float warm;
#endif
out vec4 frag;
#ifdef ABOARD
  #define portDusk dusk
#else
  #define portDusk 0.
#endif
float unit(float x){return clamp(x,0.,1.);}
vec3 toFilm(vec3 x){
  x=max(x,vec3(0.));
  return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
}
#ifndef TABLE
vec3 stationLight(vec3 p,vec3 n){
  bool track=p.z< -46.;
  vec3 base=track?trackBase:fieldBase,span=track?trackExtent:fieldExtent;
  vec3 f=clamp((vec3(p.x,-p.z,p.y)-base)/span,0.,1.);
  vec3 dim=vec3(textureSize(field,0));
  vec3 coord=(.5+f*(dim*vec3(.5,1.,.5)-1.))/dim;
  if(track)coord.x+=.5;
  vec4 a=textureLod(field,coord,0.),b=textureLod(field,coord+vec3(0.,0.,.5),0.);
  vec4 e=mix(b,a,.54+.418*n.y);
  vec3 energy=(e.rgb*layers.z+e.a*skyTint*layers.y)*exposure;
  vec3 dome=mix(vec3(.247,.246,.198),vec3(.421,.536,.732),.5+.5*n.y);
  if(P.x< -14.){
    // Exposure falls as the visitor leaves the adapted interior.
    // Do not extend the boundary cell of the GI grid along the steps.
    float outwards=smoothstep(15.7,23.95,-P.x);
    float entry=smoothstep(14.,15.52,-P.x);
    vec3 sky=dome*(.347+.476*outwards+.169*n.y)*layers.y;
    vec3 lit=sky+dome*(.131-.098*outwards)*layers.z;
    if(P.x< -24.)lit=mix(lit,dome*layers.y,smoothstep(24.,25.8,-P.x));
    return mix(max(energy*.81,dome*.27*(layers.y+layers.z)),lit,entry);
  }
  if(P.z< -63.)energy+=vec3(.032,.031,.025)*(.49+.37*n.y)*layers.z;
  else if(P.z< -50.)energy=mix(vec3(.112,.097,.072)*layers.z,energy,.462)*(.711+.442*n.y+.273*n.z);
  else energy=max(energy*.922,dome*(.26*layers.y+.18*layers.z));
  // The stall is shielded from the platform tubes. Only skylight reaches
  // through the broken top. Make the flashlight shadow readable here.
  vec2 awning=abs(p.xz+vec2(4.788,42.107))-vec2(1.529,1.735);
  float coverage=(1.-smoothstep(-.204,.294,max(awning.x,awning.y)))*(1.-smoothstep(2.33,2.82,p.y));
  float hole=1.-smoothstep(-.008,.66,length(max(vec2(0.),abs(p.xz+vec2(4.67,42.43))-vec2(.66,1.07))));
  return energy*mix(1.,.321+.363*hole,coverage);
}
#endif
float highlight(vec3 R,vec3 dir,float rough){
  float b=max(.011,rough*rough);
  float m=dot(R,dir);
  return b*b/(.0001+pow(1.+(b*b-1.)*unit(m),2.));
}
#ifndef TABLE
// Interpolate the four offset depth comparisons, not the raw depths. This
// keeps a thin shadow under the clasp, even against a nearby bright face.
float edgeShadow(vec3 f){
  vec2 res=vec2(textureSize(shadowTex,0)),p=f.xy*res-.5;
  vec2 uv=(floor(p)+.5)/res,t=fract(p);
  vec2 dx=vec2(1./res.x,0.),dy=vec2(0.,1./res.y);
  float ref=f.z-.000093;
  float a=step(ref,textureLod(shadowTex,uv,0.).r);
  float b=step(ref,textureLod(shadowTex,uv+dx,0.).r);
  float c=step(ref,textureLod(shadowTex,uv+dy,0.).r);
  float d=step(ref,textureLod(shadowTex,uv+dx+dy,0.).r);
  return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
}
#endif
float band(float a,float lo,float hi,float w){return smoothstep(lo-w,lo+w,a)-smoothstep(hi-w,hi+w,a);}
vec3 windowLight(vec3 R,float rough){
  float blur=.015+rough*.34;
  float rail=band(R.x,-.92,.138,blur)*smoothstep(.17,.57,R.z);
  float window=band(R.y,.21,.81,blur)*rail;
  float mullion=band(R.x,-.42,-.355,.44*blur);
  float rim=band(R.x,.81,.94,blur*.82)*band(R.y,-.24,.63,blur)*smoothstep(-.341,.02,R.z);
  return mix(vec3(.119,.096,.078),vec3(.426,.501,.59),smoothstep(-.07-blur,.07+blur,R.y))
     +vec3(2.862,2.51,2.096)*window*(1.-mullion*.976)+rim*vec3(1.64,1.81,2.32);
}
void main(){
  #ifndef TABLE
    #ifndef SEALED_PARTS
    #ifdef TRANSIT
      if(abs(modelMatrix[3].x+15.766)<.002&&modelMatrix[3].y>4.421&&P.y>7.496)discard;
    #endif
    if(passID==1&&P.y<=waterY+.0001)discard;
    if(passID==4&&P.y<2.)discard;
    #endif
    // The torch reads albedo only around its 16 bounce taps. Preserve
    // every punched hole, printed cutout and depth sample in the shadow.
    if(passID==2&&(item==0||paint.a>=20.)&&abs(paint.a-11.)>.5&&abs(paint.a-39.)>.5&&texelFetch(shadowTex,ivec2(gl_FragCoord.xy)/8,0).r==0.){
      frag=vec4(0.,0.,0.,1.);return;
    }
  #endif
  vec3 base=paint.rgb;
  int id=int(paint.a+.5);
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  if(!gl_FrontFacing)n=-n;
  vec3 an=abs(normalize(localN));
  vec2 q=an.z>max(an.x,an.y)?local.xy:an.x>an.y?local.zy:local.xz;
  vec2 s=q+vec2(.276*local.z,.143*local.x)+vec2(.38,.44);
  if(id>=20){
    // Axis-normal projection avoids the collapsed vertical strip on a
    // curved post. Different installed pieces have different salt tracks.
    #ifdef ABOARD
      // The gear moves with the boat. Keep the oxide in its own frame.
      vec2 offset=vec2(.331,.675);
    #else
      vec2 offset=fract(modelMatrix[3].xz*vec2(.073,.153));
    #endif
    s=q+offset+vec2(.118*local.z,.117*local.x);
  }
  // A wrapped radial coordinate follows the leaning bole. Keep both base
  // and micro texture continuous across the widest root and the back seam.
  bool bole=id==44&&uv0.x<-.5;
  if(bole)s=uv0+vec2(.391,-.271)+local.y*vec2(.133,.106);
  float pixel=max(length(dFdx(q)),length(dFdy(q)));
  float micro=1.-smoothstep(.00069,.0036,pixel);
  vec4 big=texture(weatherTex,s*.875);
  vec4 grain=texture(weatherTex,s*3.42);
  vec4 fine=texture(weatherTex,s*13.67);
  vec2 tile=s*1.725+big.rr*.019;
  vec3 patina=texture(materialTex,vec3(tile,1.)).rgb;
  vec3 pit=texture(materialTex,vec3(tile,7.)).rgb*2.-1.;
  float w=grain.g*.248+grain.b*.211+fine.g*.214+big.b*.191+patina.r*.136;
  float metal=id==1?.881:id==3?.46:id==11?.614:0.;
  float gloss=id==1?.291:id==4?.192:id==2?.348:id==3?.72:id==11?.441:id==12?.84:.558;
  float ao=.147+.853*room;
  float height=.0;
  float light=0.;
  bool acrylic=item==1||item==9||item==43;
  float reflectance=id==4?.069:id==2?.038:id==0?.029:id==11?.03:id==12?.013:.026;
  if(id>=20){
    float coverage=1.;
    if(id==30||id==31){
      // Paint, not a second skin. The lift pin's bands and the three
      // inventory rings must not compete with the cylinder's depth.
      float fw=max(.0004,fwidth(local.y)*.56);
      if(id==30){
        float ochre=band(local.y,.962,1.119,fw)+band(local.y,1.179,1.24,fw);
        base=mix(base,vec3(.817,.421,.033),min(ochre,1.));
        base=mix(base,vec3(.024,.031,.031),band(local.y,1.125,1.17,fw));
      }else{
        float h=local.y-.133;
        float ring=band(h,-.004,.004,fw)+band(h,.018,.026,fw)+band(h,.04,.048,fw);
        base=mix(base,vec3(.61,.57,.46),min(1.,ring));
      }
    }
    #ifndef TABLE
    #ifdef ABOARD
    if(item>=301){
      vec4 ink=texture(shipArt,uv0);
      base=mix(base,ink.rgb*ink.rgb,ink.a);coverage=.51;
    }else
    #endif
    #ifdef TRANSIT
    if(item>=501){
      vec2 sheet=texture(letters,uv0).bg;
      float mark=item<601?sheet.x:sheet.y;
      vec3 textink=(item&1)==1?vec3(.011,.016,.014):vec3(.812,.763,.613);
      base=mix(base,textink,mix(smoothstep(.143,.791,mark),mark,smoothstep(.006,.032,pixel)));
      coverage=.899-.216*mark;
    }else if(item>=401){
      int n=item-401;
      int cell=10+n/20;
      vec2 at=vec2(8+512*(cell%4),520+256*(cell/4));
      vec2 coord=vec2(n%5,(n%20)/5)+.026+.948*uv0;
      vec4 ink=texture(stencilSheet,(at+coord*vec2(99.2,60.))/2048.);
      base=mix(base,ink.rgb*ink.rgb,ink.a);coverage=.623;
    }else
    #endif
    if(item>=201){
      vec4 ink=texture(ticketSheet,uv0);
      base=mix(base,ink.rgb*ink.rgb,ink.a);
      coverage=.733;
    }else if(item>=101){
      int l=item-(item<=104?101:105);
      vec2 wh=item<=104?vec2(1024.,256.):vec2(512.,256.);
      int count=item<=104?2:4;
      vec2 at=vec2(l%count,l/count)*wh;
      if(item>104)at.y+=512.;
      vec2 xy=(at+vec2(8.)+uv0*(wh-16.))/2048.;
      vec4 ink=texture(stencilSheet,xy);
      base=mix(base,ink.rgb*ink.rgb,ink.a);
      coverage=.792;
    }
    #endif
    // Thicker coating on protected parts, polished high spots and scale
    // under a flange. Keep the scars dull and the rubbed zinc directional.
    float edge=smoothstep(.348,.949,wear);
    float pocket=1.-ao;
    float thin=1.-smoothstep(.003,.024,pixel);
    vec4 wash=texture(weatherTex,s*vec2(1.48,.153)+.024*big.rb);
    vec4 corrosion=texture(materialTex,vec3(s*.604+big.bg*.025,1.));
    float rust=clamp(.32*corrosion.r+.29*big.b+.22*grain.b+.17*wash.b,0.,1.);
    float runs=smoothstep(.516,.829,.643*wash.g+.246*grain.b+.112*corrosion.r);
    float salt=smoothstep(.49,.768,.49*big.a+.234*grain.a+.28*wash.g);
    #ifdef ABOARD
      float shore=1.-smoothstep(2.03,2.33,P.y+(big.g-.49)*.231);
      // Maintained exposed enamel, wet recesses and worn flanges.
      float clean=(1.-.77*edge)*(1.-smoothstep(.05,.5,pocket));
      rust-=.117*clean;
      wash.g=mix(wash.g,.5,.678*clean);
    #else
      #ifdef TRANSIT
        // Tidal marks stop at the real tunnel flood line. The top edge
        // of the cabinet, trays and cold stair rails catch condensation.
        float sill=P.z < -50.?-1.141:P.x< -24.?9.01:.02;
        float shore=1.-smoothstep(.037,.249,P.y-sill+(big.g-.49)*.114);
        // Fade on the open side of the panel. Water sits at the foot,
        // in seams and beneath its hardware, not uniformly across the ink.
        if(P.x< -24.3&&P.z> -24.&&P.z< -2.)rust-=.056*(1.-edge)*ao*(1.-shore);
        if(id==37){
          float bloom=smoothstep(.416,.706,.54*big.r+.477*corrosion.r+.081*wash.g);
          rust+=.106*bloom-.042;
          runs=max(runs,.44*smoothstep(.414,.783,wash.g+.172*bloom));
        }
      #else
        float shore=1.-smoothstep(2.163,2.86,P.y+(big.g-.49)*.388);
      #endif
    #endif
    float fleck=.392*big.r+.246*grain.b+.161*fine.r+.217*wash.g;
    if(id==34||id==35||id==36){
      if(id==34){
        // Enclosed dial behind convex glazing. The dial index and the
        // rotating pointer share one axis but occupy different depths.
        reflectance=.021;gloss=.217;height=.014;light=.588+.254*portDusk;
        base*=.974+.075*grain.g;
      }else if(id==35){
        gloss=.187;reflectance=.065;light=.466+2.15*portDusk;height=.024;
      }else{
        gloss=.486;reflectance=.035;height=.074;
        base*=.814+.291*big.r;
      }
    }else if(id==44){
      vec2 slope;
      vec3 bark=oldBark(weatherTex,materialTex,P,n,slope);
      base=bark*vec3(1.067,.947,.786)*smoothstep(.293,.569,local.y);
      vec2 axis=bole?uv0+vec2(1.,0.):vec2(localN.x,localN.z);
      vec3 across=normalize(mat3(modelMatrix)*vec3(-axis.y,.0001,axis.x));
      if(bole){
        // A few deeper fissures follow the cambium through the root flare.
        vec2 c=axis+.013*big.rb+.004*grain.ag;
        float h=local.y;
        vec4 walls=mix(texture(weatherTex,vec2(c.x*6.99,h*1.072)),texture(weatherTex,vec2(c.y*7.07,h*1.121)),
                       smoothstep(.059,.193,abs(axis.x)));
        base*=.75+.467*smoothstep(.328,.726,walls.g);
        base=mix(base,vec3(.054,.025,.011)*(.54+walls.b),smoothstep(.02,.82,wear));
        slope.x+=.313*(walls.r-walls.g);
      }
      n=normalize(n+.84*across*slope.x+vec3(.0,.475*slope.y,.0));
      height=.229;gloss=.856;reflectance=.016;
    }else if(id==43){
      vec4 grit=texture(weatherTex,P.xz*6.14+vec2(.069,.141)*big.gr);
      float ridge=smoothstep(.35,.629,.516*grit.g+.294*grain.r+.19*fine.b);
      float moss=smoothstep(.521,.768,.516*grain.b+.294*wash.r+.19*fine.a);
      base*=.324+ridge*1.17;
      base=mix(base,vec3(.076,.084,.032),moss*.711);
      height=.748+.234*grit.b;gloss=.816;reflectance=.014;
      n=normalize(n+.578*(grit.rgb-.5)+.298*(grain.rgb-.5));
    }else if(id==32){
      // Edge-on the leaves of the ticket pad read as stacked paper.
      float thickness=max(.0001,fwidth(local.y));
      float fibre=(1.-smoothstep(.0003,.0017,thickness))*cos(local.y*3834.);
      base*=.854+.273*big.b+.069*(1.-abs(localN.y))*fibre-.259*runs;
      height=.074;gloss=.828;reflectance=.017;
    }else if(id==22){
      // The twists follow the rope's section UVs, including its sag.
      float t=uv0.x*4.+uv0.y*26.;
      float twist=cos(6.283*t)*(1.-smoothstep(.066,.48,fwidth(t)));
      base*=.746+.474*grain.b+.117*twist-.375*shore;
      gloss=.772;reflectance=.017;height=.37+.187*twist;
    }else if(id==23||id==33||id==42){
      vec2 plank=id==23?uv0:(abs(localN.y)>.59?local.xz:local.xy);
      vec2 uv=plank*vec2(.47,2.67)+vec2(0.,.044*big.g)+.5*fract(modelMatrix[3].xz*.319);
      vec3 wood=texture(materialTex,vec3(uv,5.)).rgb;
      float grainline=sin(plank.y*512.+6.78*big.r+1.926*grain.b);
      float split=smoothstep(.566,.836,fleck+.139*edge+.122*pocket);
      base*=.48+1.123*wood.r+.042*grainline*thin;
      base=mix(base,vec3(.088,.048,.022),.634*split);
      base=mix(base,vec3(.317,.246,.156),.392*edge+.101*salt);
      base*=1.-.47*shore;
      gloss=.611+.243*split-.151*edge;reflectance=.026;height=.328;
      if(id==23){
        // Grain follows the cut through a split end. Bow it around the
        // occasional knot, then filter the finer torn fibres separately.
        vec2 bed=plank+.63*fract(modelMatrix[3].xz*.219);
        vec2 cell=bed*vec2(1.46,4.73);
        vec3 seed=textureLod(weatherTex,(floor(cell)+.5)*vec2(.0871,.137),.0).rgb;
        vec2 mid=vec2(.5)+.58*(seed.rg-.5);
        vec2 scar=(fract(cell)-mid)*vec2(21.,14.);
        float knot=length(scar+vec2(.16*scar.y,.081*scar.x));
        float live=smoothstep(.339,.535,seed.b)*thin;
        float root=live*(1.-smoothstep(.19,2.47,knot));
        bed.y+=.0147*root*scar.y+.0027*(grain.b-.5)+.0122*(big.b-.5);
        float mark=live*(1.-smoothstep(.189,.652,knot));
        float circle=live*(1.-smoothstep(.026,.217,abs(knot-.81)));
        vec4 fibres=texture(weatherTex,bed*vec2(.92,12.81));
        float fibre=dot(fibres,vec4(.114,.247,.398,.241));
        float tear=smoothstep(.563,.737,fibre+.057*fine.r)*thin;
        float flake=smoothstep(.409,.727,fibres.g+.136*fleck-.153*grain.r)*(.37+.366*edge);
        base*=.55+.682*fibre+.203*fine.b+.118*grain.r;
        base=mix(base,vec3(.249,.184,.108),flake*.582);
        base*=1.-.367*tear-.14*root-.214*circle-.518*mark;
        base*=1.-.181*smoothstep(.143,.574,pocket)-.231*runs;
        gloss=mix(gloss,.846,unit(.246+tear+.476*flake));
        height=.166+.451*tear+.166*root;
      }
      #ifdef TRANSIT
      if(id==23&&P.x< -24.){
        // Rained-on hardwood fades where the finish lifted. Keep the
        // original clear varnish only along the less exposed grain.
        float silvered=smoothstep(.31,.614,big.b+.236*fine.r-.23*wood.r+.13*runs);
        float bleach=smoothstep(.146,.61,wood.g+.12*grain.r)*(.173+.19*silvered);
        base=mix(base,vec3(.281,.221,.166),bleach);
        base*=.637+.364*grain.b+.27*wood.r-.331*runs;
        gloss=mix(gloss,.81,silvered);
      }
      if(id==42&&localN.y>.88&&local.y>1.023){
        vec2 p=local.xz;
        float cup=length(p-vec2(.037,.284))-.039;
        float flask=length(p-vec2(-.246,.111))-.06;
        float cans=min(length(p-vec2(1.331,.214))-.052,length(p-vec2(1.362,.328))-.043);
        vec2 book=mat2(.9975,-.071,.071,.9975)*(p-vec2(.527,.279));
        vec2 list=mat2(.963,.271,-.271,.963)*(p-vec2(-.665,.262));
        float desk=min(length(max(vec2(0.),abs(book)-vec2(.203,.144))),
                       length(max(vec2(0.),abs(list)-vec2(.115,.174))));
        float d=min(min(flask,cup),min(desk,cans));
        ao*=.156+.48*smoothstep(.0,.006,d)+.364*smoothstep(.002,.042,d);
        float ring=1.-smoothstep(.0002,.004,abs(length(p-vec2(.173,.239))-.044+.004*big.r));
        float cut=1.-smoothstep(0.,.0016+pixel,abs(dot(p,vec2(.24,-.91))+.205));
        base*=1.-(.45*ring+.427*cut)*smoothstep(.276,.678,grain.r+.127*big.g);
        gloss+=ring*.139;
      }
      #endif
      if(id==33&&localN.y>.88&&local.y>-.0011){
        vec2 p=local.xz;
        float cup=min(length(p-vec2(-.454,-.088)),length(p-vec2(.308,-.065)))-.046;
        float bell=length(p-vec2(-.262,.265))-.096;
        float files=length(max(vec2(.0),abs(p-vec2(-.021,-.338))-vec2(.256,.196)));
        vec2 q=mat2(.992,.1277,-.1277,.992)*(p-vec2(.112,.264));
        float edge=length(max(vec2(.0),abs(q)-vec2(.134,.094)));
        float seal=length(max(vec2(.0),abs(q-vec2(.196,-.051))-vec2(.036,.025)));
        float shade=min(min(files,seal),min(min(cup,bell),edge));
        ao*=.265+.5*smoothstep(.0,.012,shade)+.235*smoothstep(.008,.057,shade);
        float r=length(p-vec2(-.318,.023));
        float ring=1.-smoothstep(.0003,.005,abs(r-.047+.003*grain.g));
        float dark=smoothstep(.366,.701,grain.r+.076*big.g);
        base*=1.-(.51*ring+.119*(1.-smoothstep(.044,.052,r)))*dark;
        gloss+=ring*.11;
      }
    }else if(id==26||id==27){
      base*=.652+.426*big.g;
      gloss=.222;reflectance=.062;
      #ifndef TABLE
      light=id==26?(buoyStep>=4?5.24:.032):.076;
      #endif
    }else if(id==41){
      // Slight dust on the inside face, a brighter rim on the curved edge.
      // Time comes from three-dimensional hands in front of this dial.
      vec2 centre=uv0-.5;
      float rim=smoothstep(.421,.493,length(centre));
      base*=.98-.208*rim-.113*runs-.07*salt;
      n=normalize(n+.123*mat3(modelMatrix)*vec3(centre,0.));
      height=.019;reflectance=.036+.071*rim;gloss=.175+.087*salt;
    }else if(id==39||id==40){
      // Developed sheet coordinates along the whole bend. Preserve the
      // apparent area of punched metal when individual holes disappear.
      float scuff=1.;
      if(id==39){
        vec2 f=uv0/.0145;
        vec2 px=vec2(length(dFdx(uv0)),length(dFdy(uv0)));
        float pitch=mix(sqrt(px.x*px.y),max(px.x,px.y),.273);
        float skin=1.-smoothstep(.0041,.0086,pitch);
        float cutoff=1.-smoothstep(.00196,.00486,pitch);
        f.x+=.5*mod(floor(f.y),2.);
        vec2 d=fract(f)-.5;
        float radius=length(d);
        float lip=min(.292-abs(uv0.x),min(uv0.y-.056,1.12-uv0.y));
        float mask=smoothstep(.012,.034,lip);
        #ifndef SEALED_PARTS
          if(!clayView&&radius<.228*cutoff*mask)discard;
        #endif
        float blur=min(.15,pitch*28.);
        float hole=1.-smoothstep(.211-blur,.262+blur,radius);
        float edge=1.-smoothstep(.02,.127,lip);
        base*=1.-mask*mix(.216,hole*.909,skin);
        base*=1.-.038*edge;
        float seam=1.-smoothstep(.232,.317,radius);
        n=normalize(n+mat3(modelMatrix)*vec3(d.x,d.y*localN.z,-d.y*localN.y)*skin*seam*mask*.72);
        scuff=.46+.54*edge+.327*pocket;
      }
      float wear=clamp(.62*rust+.28*fleck+.11*grain.r+.31*scuff,0.,1.);
      float tarnish=smoothstep(.681,.824,wear);
      float wipe=(.711+.719*grain.r)*(.818+.267*fine.b);
      base=mix(base*wipe*vec3(.897,.859,.796),corrosion.rgb*vec3(.172,.096,.051),tarnish*.683);
      reflectance=.051;gloss=.173+.259*tarnish;
      metal=.886-.436*tarnish;height=.088+.169*tarnish;
      #ifdef TRANSIT
        if(id==39&&P.y<.528&&P.y>.446){
          float footprint=0.;
          if(storyStep<=0&&abs(P.z+5.77)<.32){
            vec2 d=vec2(P.x+5.503,P.z+5.753);
            vec2 p=vec2(dot(d,vec2(.237703,-.971338)),dot(d,vec2(.971338,.237703)));
            float edge=length(max(abs(p)-vec2(.054,.033),vec2(.0)))-.013;
            footprint=.62*(1.-smoothstep(-.003,.016,edge))+.32*(1.-smoothstep(.0,.082,edge));
            float loop=abs(length((p-vec2(.152,.042))*vec2(1.,.94))-.042);
            footprint+=.56*(1.-smoothstep(.003,.017,loop));
          }else if(P.z< -18.){
            float d=length(max(vec2(0.),abs(P.xz+vec2(5.52,20.615))-vec2(.131,.313)));
            d=min(d,length(max(vec2(0.),abs(P.xz+vec2(5.513,30.068))-vec2(.149,.281))));
            d=min(d,length(max(vec2(0.),abs(P.xz+vec2(5.508,19.338))-vec2(.019,.479))));
            d=min(d,length(P.xz+vec2(5.499,20.155))-.051);
            footprint=.714*(1.-smoothstep(-.006,.068,d));
          }
          ao*=1.-min(.921,footprint);
        }
      #endif
    #ifdef TRANSIT
    }else if(id>=47&&id<=50){
      // Fluted indicator optics. Retain glass and rubber separation on
      // unpowered equipment. Preserve the relay's paired pulse on power.
      float t=mod(seconds,3.176);
      float pulse=1.-smoothstep(.053,.163,min(abs(t-.35),abs(t-.899)));
      float phase=id==47?length(local.xy)*1551.:id==48?local.x*946.:
                  id==49?local.x*3385.:length(local.xy-vec2(.342,-.249))*2349.;
      float arc=1.-smoothstep(.48,3.,fwidth(phase));
      float rib=cos(phase)*arc;
      float beam=smoothstep(.37,1.,abs(localN.z));
      bool powered=id==50?storyStep==4:storyStep>=5;
      float intensityPulse=id==50?1.35+2.14*pulse:id==49?1.87:1.612+.825*pulse;
      float dots=id==48?.81+.19*cos(251.*local.x)*cos(249.*local.y):1.;
      base*=mix(.71,.962,beam)*(.91+.216*rib+.174*grain.r-.126*runs);
      light=powered?intensityPulse*dots*(.342+.745*beam):0.;
      base*=powered?1.:.262;
      n=normalize(n+.065*rib*modelMatrix[0].xyz);
      reflectance=.083;gloss=.163+.085*runs;height=.013;
    #endif
    }else if(id==45||id==46){
      // Two moulds. Linear flutes split the headlamp horizontally, while
      // the red marker has concentric steps. Neither one is energised.
      bool marker=id==46;
      vec2 centre=vec2(abs(local.x)-(marker?.765:.974),local.y-1.423);
      float r=length(centre);
      float cycle=(marker?r*1139.:centre.x*773.);
      float prism=1.-smoothstep(.68,3.18,fwidth(cycle));
      float rib=cos(cycle)*prism;
      float lip=smoothstep(.68,.98,r/(marker?.052:.096));
      float spot=smoothstep(.479,.769,.349*grain.r+.34*big.r+.311*wash.g);
      vec2 dir=marker?centre/max(.001,r):vec2(1.,0.);
      dir.x*=sign(local.x);
      n=normalize(n+mat3(modelMatrix)*vec3(dir*.117*sin(cycle)*prism,.0));
      base*=.914+.123*rib+.194*grain.r-.41*lip;
      base=mix(base,vec3(.117,.088,.049),.234*spot+.143*runs);
      reflectance=.071;gloss=.152+.078*spot+.048*lip;height=.019;
    }else if(id==38){
      // Unpowered ribbed globe, slightly fogged on the inner wall.
      float phase=local.x*903.;
      float rib=cos(phase)*(1.-smoothstep(.48,3.,fwidth(phase)));
      base*=.656+.23*grain.r+.173*rib-.171*runs;
      base=mix(base,vec3(.076,.064,.043),.374*smoothstep(.09,.121,abs(local.y)));
      n=normalize(n+.134*rib*modelMatrix[0].xyz);
      reflectance=.087;gloss=.251+.083*runs;height=.015;
    }else if(id==28){
      base*=.467+.726*big.b;
      reflectance=.071;gloss=.204+.319*runs;height=.04+.105*salt;
    }else if(id==29){
      base*=.446+.912*texture(materialTex,vec3(s*.831,0.)).r-.221*runs;
      height=.268;gloss=.78;reflectance=.021;
    }else{
      bool galvanized=id==21||id==24;
      float seam=.091*pocket+.094*edge+.059*runs+.091*shore;
      float flake=smoothstep(.537,.641,rust+.237*(fleck-.497)+seam+(id==25?.159:galvanized?.031:-.005));
      float cutoff=.038*(1.-thin);
      float chip=smoothstep(.508-cutoff,.615+cutoff,coverage*( .676*rust+.324*fleck+seam+.11*edge+.028*grain.b-.009+(id==25?.217:0.)));
      vec3 brown=corrosion.rgb*corrosion.rgb*vec3(.776,.461,.232);
      vec3 zinc=vec3(.308,.276,.212)*(.671+.474*big.g);
      vec3 scar=mix(zinc,brown,flake);
      base*=.748+.29*big.r+.156*grain.g-.163*salt-.239*runs;
      base=mix(base,scar,chip);
      base*=1.-.328*shore;
      height=mix(.107,.514,flake*chip)*(.34+.66*thin);
      metal=mix(galvanized?.633:.073,.81-.736*flake,chip);
      gloss=.399+.276*chip*flake+.096*runs-.143*edge-.088*shore;
      reflectance=galvanized?.053:.042;
      #ifdef TRANSIT
        if(P.x< -31.52&&P.x> -32.36&&P.z> -17.655&&P.z< -15.776&&P.y>9.768&&P.y<9.791&&n.y>.84){
          vec2 d=vec2(-P.z-16.540,P.x+31.977);
          float rack=length(max(vec2(0.),abs(d)-vec2(.376,.249)));
          float battery=length(max(vec2(0.),abs(d-vec2(.668,-.042))-vec2(.203,.183)));
          float boot=length(max(vec2(0.),abs(abs(d)-vec2(.314,.188))-vec2(.046,.034)));
          ao*=.518+.482*smoothstep(0.,.083,rack);
          ao*=.17+.83*smoothstep(.0,.041,min(boot,battery));
        }
      #endif
      if(id==24){
        vec2 m=mat2(.7071,-.7071,.7071,.7071)*local.xz*24.;
        vec2 x=abs(fract(m)-.5);
        if(mod(floor(m.x)+floor(m.y),2.)<.5)x=x.yx;
        float lozenge=1.-smoothstep(.071,.187,x.x+.321*x.y);
        float tread=lozenge*(1.-smoothstep(.003,.026,pixel));
        base*=.511+.416*grain.g+.432*tread;
        n=normalize(n+vec3(.362*tread,0.,-.163*tread));height+=.09;
      }
    }
  #ifndef SEALED_PARTS
  }else if(item>0){
    if(clayView)discard;
    vec2 cell=vec2((item-1)%4,(item-1)/4);
    vec2 uv=(cell+vec2(.0078125,.015625)+uv0*vec2(.984375,.96875))*vec2(.25,1./14.);
    vec4 ink=texture(artwork,uv);
    if(ink.a<.42)discard;
    base=ink.rgb*ink.rgb;
    if(item==1||item==9||item==22||item==43){
      light=item==43?(storyStep>=5?.362:.016):.147;gloss=.167;reflectance=.067;
    }else if(item==5||item==12||item==6||(item>=33&&item<=42)){
      base*=.937-.44*smoothstep(.527,.719,w);
      reflectance=.012;gloss=.771;
    }else{
      if(w>.761&&micro>.12)discard;
      gloss=.49;
    }
    metal*=.091;
  }else if(id==11){
    // Staggered round punches, with a narrow bright cut edge on the
    // light side. At distance the mean open area replaces tiny holes.
    vec2 a=local.xy*vec2(311.,359.);
    a.x+=.5*mod(floor(a.y),2.);
    vec2 b=fract(a)-.5;
    float radius=length(b);
    float opacity=1.-smoothstep(.00051,.00153,pixel);
    if(radius<.328*opacity)discard;
    float lip=1.-smoothstep(.318,.442,radius);
    base*=mix(.686,1.,opacity);
    n=normalize(n-vec3(b,.0)*opacity*lip*.936);
  #endif
  }else if(id==12||id==13||id==17){
    vec2 f=q*vec2(932.,978.);
    float weave=sin(f.x*5.1+sin(f.y*2.2))*cos(f.y*4.6);
    float close=1.-smoothstep(.00024,.00112,pixel);
    base*=(.761+.423*w)*(1.+.178*weave*close);
    base+=vec3(.091,.059,.032)*smoothstep(.576,.772,w+.193*wear)*wear;
    height=.181+weave*close*.139;
    if(id==17){
      float teal=float((P.x< -200.&&P.z> -85.)||(P.x> -10.&&P.z< -18.&&P.x> -5.263));
      base=mix(base,base.g*vec3(.483,1.571,1.281),teal);
    }
  }else if(id==14||id==15){
    vec3 fiber=texture(materialTex,vec3(q*vec2(.81,2.98),5.)).rgb;
    base*=id==14?.58+1.279*fiber.r:.847+grain.b*.311;
    if(id==15){
      float stain=1.-smoothstep(.0,.079,local.y-.041*(grain.r+fine.r-.55));
      float ridges=cos(q.x*1284.+.843*grain.g);
      float split=smoothstep(.61,.848,grain.g*.48+fine.a*.219+wear*.192+grain.b*.347);
      base=mix(base,vec3(.181,.09,.028),.544*stain+.348*split);
      base*=(.829+.216*big.r+.133*fine.g)*(1.+.041*ridges*micro);
      base+=.033*vec3(.944,.811,.544)*wear;
      n=normalize(n+vec3(ridges*.037*micro,.01*grain.b,.0));
    }
    reflectance=.018;gloss=.793;height=id==15?.094:.42;
  }else if(id==1||id==2||id==3){
    float edge=wear*wear;
    float scratch=texture(weatherTex,vec2(s.x*.49+s.y*.066,s.y*15.7)).b;
    float stain=w+.127*(patina.r-.41)+.061*(scratch-.4)+.119*(1.-ao);
    float chip=smoothstep(.689,.747,stain+.228*edge+(id==3?.128:id==2?.016:-.037));
    float crust=smoothstep(.579,.746,stain+.162*(1.-ao)-.089*edge);
    if(id==2&&local.y<.44&&abs(local.z)>.191){
      float streak=texture(weatherTex,vec2(local.x*3.2+.013*big.g,local.y*.371)).b;
      float fromLatch=1.-smoothstep(.019,.078,abs(abs(local.x)-.251));
      float fromGrip=1.-smoothstep(.016,.037,abs(abs(local.x)-.082));
      float runoff=max(fromLatch*band(local.y,.184,.292,.063),fromGrip*band(local.y,.156,.252,.031));
      float wet=runoff*smoothstep(.384,.844,streak+.143*grain.g);
      base=mix(base,vec3(.125,.062,.032),wet*.611);
      chip=max(chip,smoothstep(.493,.664,wet*grain.b));
      crust=max(crust,wet*.909);
    }
    float bare=unit(.511+.366*patina.g+.173*grain.r);
    vec3 oxide=patina*patina*vec3(.676,.396,.227);
    vec3 exposed=mix(vec3(.26,.23,.188)*bare,oxide,crust);
    base=mix(base,exposed,chip);
    base*=.747+.428*big.b+.112*grain.b-.262*crust;
    metal=mix(metal,.797-.711*crust,chip);
    gloss+=.37*crust-.073*edge;
    height=.094+.39*chip+.081*crust;
  }else{
    height=id==4?.034:.088;
    base*=.792+.438*grain.r;
    base+=vec3(.092,.079,.051)*smoothstep(.57,.756,w+.095*wear)*(.411+.546*wear);
    if(id==7||id==9)light=storyStep>=5?(id==7?1.596+.366*sin(3.32*seconds):.893):0.;
    if(id==5||id==6){
      float t=mod(seconds,3.176);
      float d=min(abs(t-.35),abs(t-.899));
      light=(id==6&&storyStep!=2)?.01:.854+5.93*(1.-smoothstep(.054,.145,d));
      gloss=.212;
    }
  }
  vec3 dust=vec3(.143,.109,.067);
  float dirt=(id==15? .511:id==13||id==17?.38:1.)*smoothstep(.536,.864,w+.138*(1.-ao)+.043*n.y);
  base=mix(base,dust,dirt*.389);
  base*=.881+.242*fine.b;
  n=normalize(n+height*vec3(pit.x,pit.y,(fine.b-.5)*.731)+.067*(fine.bgr-.5));
  gloss=clamp(gloss+.231*(grain.b-.5)+.163*dirt,.139,.875);
  if(acrylic){
    // A slightly bowed acrylic cover. Feather the edge where the old
    // scale is set back under the brass surround. Reflections slide
    // across it as the head moves, while the printed scale stays put.
    vec2 q=uv0-.5;
    vec2 edge=(.5-abs(q))*vec2(item==43?3.74:2.,1.);
    float rim=1.-smoothstep(.002,.079,min(edge.x,edge.y));
    base*=1.-.314*rim;
    vec3 bend=mat3(modelMatrix)*vec3(q.x*.202,-q.y*.167,0.);
    n=normalize(mix(n,normalize(N),.616)+bend*(1.+rim*.122));
    gloss=clamp(.138+.236*dirt+.074*(fine.b-.5),.123,.412);
    reflectance=.053;
  }
  if(clayView){base=vec3(.444,.427,.397);n=normalize(N)*(gl_FrontFacing?1.:-1.);metal=.0;gloss=.597;reflectance=.032;light=0.;}
  if(passID==2){frag=vec4(base*(1.-.611*metal),1.);return;}
  if(stage!=0){frag=vec4(stage==1?base:.5+.5*n,1.);return;}
  vec3 R=reflect(-v,n);
  float F=pow(1.-unit(dot(n,v)),5.);
  vec3 f0=mix(vec3(reflectance),base,metal);
  vec3 spec=mix(f0,vec3(.834),F*(1.-.55*gloss));
  vec3 diffuse=base*(1.-.78*metal);
  vec3 radiance,env;
  #ifdef TABLE
    vec3 L=normalize(key);
    float sky=.5+.5*n.y;
    vec3 keyTint=mix(vec3(1.17,1.09,.954),vec3(1.57,.827,.358),warm);
    vec3 fill=mix(vec3(.17,.19,.224),vec3(.453,.525,.612),sky)*mix(1.,.446,warm);
    float edge=unit(dot(n,normalize(vec3(.534,.597,-.537))));
    vec3 sunbeam=keyTint*unit(dot(L,n))*.917;
    env=windowLight(R,gloss)*.731;
    radiance=diffuse*(fill+sunbeam+edge*edge*vec3(.371,.462,.536))*ao;
    radiance+=spec*keyTint*highlight(R,L,gloss+.128)*.169*ao;
    if(local.y<.00001&&local.y>-.011&&abs(local.x)<1.16&&N.y>.78){
      float a=length(max(vec2(.0),abs(local.xz)-vec2(.341,.235)));
      float b=length(max(vec2(.0),abs(local.xz-vec2(.668,-.042))-vec2(.191,.173)));
      if(id==19){float shade=.29+.71*smoothstep(.0,.094,min(a,b));radiance*=shade;env*=shade;}
    }
  #else
    #ifdef ABOARD
    {
      vec3 point=(hullInverse*vec4(P,1.)).xyz;
      vec3 norm=mat3(hullInverse)*n;
      vec3 L=normalize(mix(sun,west,dusk));
      float over=1.-smoothstep(7.68,10.76,abs(P.z-24.179+.26482*(-P.x-138.)));
      float shade=(1.-.95*over*smoothstep(109.,118.,-P.x));
      if(shade>.1&&dot(L,n)>.01)shade*=portShadow(point,norm,mat3(hullInverse)*L);
      float cavity=mix(.461,1.,cabinSpace(point,norm));
      vec3 day=vec3(.463,.542,.667)*(.137+.852*unit(.5+.5*n.y))*layers.y
        +vec3(1.49,1.22,.955)*unit(dot(L,n))*shade*layers.x+vec3(.063,.047,.029)*layers.z;
      vec3 sunset=eveningLight(n,shade,1.)+vec3(.031,.042,.052);
      if(P.x< -277.&&buoyStep>=4)sunset+=harbourSpill(P,n);
      vec3 energy=mix(day,sunset,dusk);
      radiance=diffuse*energy*ao*cavity;
      float bandView=smoothstep(-.044-gloss*.2,.071+gloss*.2,R.y);
      env=mix(vec3(.049,.063,.082),estuaryHorizon(R)*(.63-.192*dusk),bandView)*cavity;
      float glint=highlight(R,L,gloss+.083);
      if(id==34){
        float stripes=band(R.y+.141*R.z,-.007,.201,.063);
        env*=.403+.237*stripes;
        radiance+=base*.229;
      }else env+=mix(vec3(2.14,1.78,1.36),vec3(4.18,2.37,.84),dusk)*min(1.77,.08*glint)*shade;
    }
    #else
#ifndef STATION_BATCH
    if(P.x< -200.){
      float visible=.357;
      vec3 lambert=eveningLight(n,visible,1.)+vec3(.032,.041,.051);
      lambert+=harbourSpill(P,n);
      radiance=diffuse*lambert*ao;
      // The roof ends on the water side of the bench. A cool strip of
      // open sky and its warm rippled reflection face the two handles.
      vec3 r=landingVector(R);
      float soft=.011+gloss*gloss*.39;
      float river=band(r.y+.051*r.x,-.211,.081,soft)*smoothstep(.073,.47,r.z);
      float horizon=band(r.y+.051*r.x,.087,.471,soft)*smoothstep(.11,.593,r.z);
      float rail=band(r.y+.051*r.x,.048,.093,soft*.56);
      float post=band(r.x,-.231,-.192,soft*.83)+band(r.x,.491,.51,soft*.83);
      env=vec3(.061,.044,.031)+vec3(.645,.338,.157)*river+
        vec3(.456,.584,.788)*horizon*(1.-.946*post)*(1.-.88*rail);
      vec3 p=landingPoint(P);
      // A polished sign may straddle two spans. Include both lobes,
      // fading only at the outer ends. Never switch at the midpoint.
      float bay=floor(p.x/4.13);
      if(buoyStep>=4&&abs(p.x)<16.52&&p.y<7.61&&p.z<6.5){
        float lightSum=0.;
        for(int i=0;i<2;i++){
          float j=bay+float(i);
          if(abs(j)>3.1)continue;
          vec3 to=vec3(j*4.13,7.381,3.32)-p;
          float lobe=highlight(r,normalize(to),gloss+.086);
          lightSum+=lobe*(1.-smoothstep(2.793,4.13,abs(to.x)))/(.608+dot(to,to));
        }
        float attenuation=item>=101?.128:1.;
        env+=vec3(1.,.66,.32)*(attenuation*min(6.7,16.8*lightSum));
      }
    }else
#endif
    {
      vec3 E=stationLight(P+n*.026,n);
      vec3 L=normalize(vec3(.79,.614,.117));
      float facing=unit(dot(n,L));
      radiance=E*diffuse*ao*(.724+.483*facing);
      env=windowLight(R,gloss)*E;
      #ifdef TRANSIT
        if(id==39||id==40){
          float pass=smoothstep(-.4,.31,R.y);
          env*=mix(.293,.7,pass);
          env+=vec3(.077,.064,.047)*pass*layers.z;
          if(storyStep==0&&abs(P.z+5.75)<.88){
            vec3 delta=vec3(-5.418,.747,-5.772)-P;
            float t=mod(seconds,3.176);
            float pulse=1.-smoothstep(.054,.145,min(abs(t-.35),abs(t-.899)));
            float light=(.133+.66*unit(dot(normalize(delta),n)))/(.026+dot(delta,delta));
            radiance+=base*vec3(.064,.019,.001)*pulse*light;
          }
        }
      #endif
      if(P.x>=-24.8){
        float inside=1.-smoothstep(13.35,16.7,-P.x);
        // High clerestory and the closest lit fixture. The long tube
        // makes a narrow reflection across curved nickel hardware.
        float soft=.006+gloss*gloss*.29;
        float strip=band(R.y+.042*R.x,.347,.407,soft)*smoothstep(.34,.647,R.x);
        float open=band(R.y-.217*R.z,.062,.622,soft)*smoothstep(.51,.718,R.x);
        env+=inside*(vec3(.425,.583,.82)*open*layers.y+vec3(1.47,1.221,.816)*strip*layers.z);
      }
      if(P.x< -16.){
        float outside=smoothstep(18.33,25.81,-P.x);
        float stepLight=smoothstep(-.49,.34,(P.y-7.)+.566*(P.x+20.));
        float shine=outside*mix(.63,1.,max(stepLight,smoothstep(24.14,25.15,-P.x)));
        env=mix(env,(.218+.671*unit(R.y+.16))*vec3(.544,.652,.713)*layers.y,smoothstep(16.,20.3,-P.x));
        #ifdef TRANSIT
          float transmitted=throughLeaves(P,n);
          float cover=mix(1.,.692+.308*transmitted,outside);
          radiance*=cover;
          env*=cover;
          shine*=transmitted;
        #endif
        radiance+=diffuse*solarTint*layers.x*1.28*shine*unit(dot(n,sun))*ao;
        #ifdef TRANSIT
          if(dusk>0.){
            vec3 fill=eveningLight(n,.693,1.)+vec3(.017,.022,.028);
            radiance=mix(radiance,diffuse*ao*fill,dusk);
            env=mix(env,estuaryHorizon(R)*.474,dusk);
          }
        #endif
      }
      if(id==39||id==40){
        float warm=1.-smoothstep(11.,16.,-P.z);
        env*=mix(vec3(.249,.217,.173),vec3(.667,.516,.383),warm);
        radiance*=mix(.518,.875,warm);
      }
      if(lampOn&&passID!=3){
        vec3 d=torchOrigin-P;float dist=length(d);
        L=d/max(.001,dist);
        float cone=smoothstep(.899,.992,dot(-L,torchDir));
        if(cone>.001&&dist<32.){
          vec4 pr=torchVP*vec4(P+.003*n,1.);
          vec3 fc=pr.xyz/pr.w*.5+.5;
          float shadow=edgeShadow(fc);
          float beam=cone*intensity*.153*shadow/(.547+pow(dist,1.785));
          radiance+=mix(1.,.29,smoothstep(14.1,15.41,-P.x))*vec3(1.,.946,.839)*(diffuse+spec*min(2.5,highlight(R,L,gloss+.167)*.132))*beam*unit(dot(n,L))*(.42+.58*ao);
        }
      }
    }
    #endif
  #endif
  if(reflections){
    float visibility=acrylic&&!clayView?.46+.54*ao:ao;
    radiance+=spec*env*visibility*(1.-gloss*.578);
  }
  radiance+=base*light*layers.x*layers.y;
  #ifdef TABLE
    frag=vec4(toFilm(radiance*.955),1.);
    frag=linearToOutputTexel(frag);
  #else
    #ifndef ABOARD
    if(P.x< -200.&&id==23)radiance*=benchOcclusion(landingPoint(P));
    #endif
    if((P.x< -200.||dusk>0.)&&stage==0)radiance=estuaryAir(radiance,P);
    frag=vec4(max(vec3(0.),radiance),length(cameraPosition-P));
  #endif
}
