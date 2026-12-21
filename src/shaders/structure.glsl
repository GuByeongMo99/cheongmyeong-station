// Interlocking patches of exposed stone. An oblique projection follows the
// front and the torn edge without restarting at every small triangle.
void brokenFace(inout Finish m,float pix){
  float depth=-6.35-pos.x;
  float s=-pos.z;
  vec3 d=rimDistance(pos);
  vec2 wall=vec2(s,pos.y)+depth*vec2(.72,.596);
  vec4 fleck=noise4(wall*1.814);
  vec4 chips=noise4(wall*4.721+.157);
  vec2 surfaceUV=tilt*wall*.838;
  vec4 rubble=pigment(3.,surfaceUV);
  vec4 rough=grains(3.,surfaceUV);
  vec2 shift=.048*(fleck.rg-.5)+.018*(fleck.gb-.5)+.014*(chips.gb-.5);
  vec2 q=(wall+shift)*vec2(5.41,4.26);
  vec2 base=floor(q);
  float first=5.,second=5.,value=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 tile=base+vec2(i,j);
    vec3 id=hash3(tile);
    vec2 v=tile+.12+.76*id.xy-q;
    float r=dot(v,v);
    if(r<first){
      second=first;first=r;value=id.z;
    }else second=min(r,second);
  }
  float rift=(sqrt(second)-sqrt(first))*.09;
  float radius=max(pix*.659,.00082);
  float jagged=smoothstep(.28,.742,.42*fleck.r+.39*fleck.g+.24*chips.b+.23*(1.-rough.a));
  float split=(1.-aa(.0011+.0036*jagged,rift,radius))*(.27+.73*jagged);
  float bed=kind==MORTAR?1.:0.;
  float block=(1.-smoothstep(.108,.304,depth))*(1.-.64*bed);
  float lip=exp(-d.r*75.);
  float stepBack=exp(-d.g*79.);
  float openEdge=exp(-d.b*22.);
  float wear=smoothstep(.21,.63,(1.-rough.a)*.79+.27*chips.r+.26*fleck.g+.26*openEdge);
  float crack=sat(.76*split+.31*(1.-rough.a));
  vec3 stone=toLinear(rubble.rgb)*mix(vec3(.368,.322,.291),vec3(.653,.653,.609),value);
  m.color=mix(m.color,stone,.21+.353*wear);
  m.color=mix(m.color,vec3(.178,.157,.124)*(.46+.83*chips.g),.691*bed);
  m.color*=mix(.58,1.39,value)*(.686+.471*chips.g);
  m.color*=1.-.46*split;
  m.slope+=tilt*(rough.xy*2.-1.)*.96;
  m.height-=.0107*split+.0039*(1.-rough.a)+.0081*lip*bed;
  m.height+=.009*value*block+.0091*(rough.b-.5);
  m.rough=mix(m.rough,.813,.55+.38*wear);
  m.occlusion*=mix(.36,1.,rough.a)*(1.-.73*crack);
  m.occlusion*=(1.-.69*lip*bed)*(1.-.66*stepBack*block)*(1.-.36*lip*block);
  if(showLitter&&depth>.054){
    vec2 inside=vec2(depth/.58,(s-pos.y+1.4)/11.5);
    float embedded=texture(breachMap,vec3(inside,1.)).a;
    m.occlusion*=.27+.73*embedded;
  }
}
void spalledRoof(inout Finish m,float pix){
  vec2 p=vec2(pos.x,-pos.z);
  float depth=pos.y-5.27;
  vec2 extent=vec2(-9.24,4.75);
  vec2 uv=(p-extent)/8.5;
  vec4 mask=texture(breachMap,vec3(uv,2.));
  float border=1.-smoothstep(.156,.498,mask.r);
  vec2 skew=p+depth*vec2(.41,.279);
  vec4 pepper=noise4(skew*6.28);
  vec4 wear=noise4(skew*2.16);
  float moisture=.296*pepper.g+.28*wear.r+.194*pepper.b+.23*wear.b;
  float bleeding=1.-smoothstep(.036,.828,mask.g+.292*(moisture-.61));
  float split=1.-aa(.153+.174*pepper.b,mask.b,.094+min(.16,pix*4.1));
  float roughEdge=smoothstep(.251,.687,.473*border+.274*wear.r+.31*pepper.g+.158*pepper.b);
  vec3 oxide=vec3(.105,.035,.009)*(.219+.95*moisture);
  if(kind==SPALL){
    // Use an additional side projection for the steep chipped faces.
    vec3 n=abs(normalize(nGeom));
    vec2 side=vec2(.718*p.x+.803*p.y,depth+.061*p.y);
    float vertical=.78*smoothstep(.18,.78,1.-n.y);
    vec4 gravel=mix(pigment(3.,skew*1.344+.24),pigment(3.,side*1.413),vertical);
    vec4 gn=mix(grains(3.,skew*1.344+.24),grains(3.,side*1.413),vertical);
    vec4 core=pigment(0.,skew*1.531);
    vec2 detailUV=tilt*vec2(p.y-.78*p.x,depth*1.17+.28*p.x)*3.524;
    vec4 rubble=grains(3.,detailUV);
    float crevices=smoothstep(.14,.68,(1.-rubble.a)*.79+.67*(1.-gn.a)+.32*pepper.g);
    vec3 chips=toLinear(gravel.rgb)*vec3(.522,.487,.438);
    vec3 rock=toLinear(core.rgb)*vec3(.38,.365,.328);
    vec3 dust=toLinear(pigment(3.,detailUV).rgb)*vec3(.482,.411,.343);
    float stone=smoothstep(.412,.729,.241*wear.g+.321*pepper.r+.292*pepper.b+.61*gn.b-.16);
    m.color=mix(mix(chips,rock,stone),dust,.38+.192*crevices)*(.56+.75*moisture);
    vec4 mineral=noise4(side*5.16+skew*1.38);
    float nodule=smoothstep(.389,.659,.283*mineral.b+.193*mineral.r+.476*rubble.b+.22*gn.a);
    vec3 flint=toLinear(pigment(3.,side*2.418+.797).rgb)*vec3(.213,.211,.204);
    m.color=mix(m.color,flint,.512*nodule);
    m.color*=(1.-.238*crevices)*(.621+.527*mineral.g);
    if(clay.r<.264)m.color*=.531;
    m.slope=(gn.xy*2.-1.)*.51+(rubble.xy*2.-1.)*.598;
    m.height=.0023*(rubble.b-.5)+.0017*(gn.b-.5);
    m.occlusion*=(.28+.72*min(gn.a,rubble.a))*(.839+.153*mineral.r);
    if(showLitter)m.occlusion*=.31+.69*texture(breachMap,vec3((skew-extent)/8.5,2.)).a;
    m.rough=.859;m.shine=.108;m.damp=.379;
    bleeding=sat(bleeding*1.36);
  }else{
    float stress=split*(.29+.71*(1.-mask.r));
    float cavity=roughEdge*smoothstep(.26,.59,.291*wear.g+.356*pepper.r+.52*border);
    vec3 delaminate=toLinear(pigment(3.,skew*2.413).rgb)*vec3(.312,.295,.241);
    m.color=mix(m.color,delaminate,.529*cavity);
    m.occlusion*=(1.-.748*stress)*(1.-.34*cavity);
    m.height-=.0071*stress+.00321*cavity;
    m.color*=1.-.32*stress;
    m.damp+=.08*cavity;
  }
  m.color=mix(m.color,oxide,.589*bleeding);
  m.occlusion*=1.-.359*bleeding;
}
void mineral(inout Finish m,vec2 tile,vec2 uv,float pix){
  if(kind==SPALL){spalledRoof(m,pix);return;}
  vec2 coatUV=spin*uv*.383;
  vec4 coat=pigment(0.,coatUV);
  vec4 cr=grains(0.,coatUV);
  vec4 skin=pigment(1.,uv*.414);
  vec4 sn=grains(1.,uv*.414);
  vec4 plaster=pigment(3.,tilt*uv*.707);
  vec4 pn=grains(3.,tilt*uv*.707);
  vec4 field=noise4(uv*.46);
  vec4 small=noise4(uv*1.72+.277);
  vec3 wetWall=detail(0.,uv*.4+.43);
  float c=gray(coat.rgb),b=gray(wetWall),u=gray(plaster.rgb);
  float mottled=gray(detail(4.,uv*.437));
  float grit=.66+.61*(c-.4)+.43*(b-.43)+.28*(u-.51)+.3*(mottled-.4);
  float spall=sat((.739-c)*1.45+.13*field.g+.13*small.g+.17*(1.-sn.a)+.28*(1.-cr.a));
  float peel=smoothstep(.5,.709,spall+(1.-field.r)*.21+.27*abs(skin.g-skin.r-.202));
  vec3 concrete=vec3(.431,.398,.34)*grit;
  vec3 exposed=toLinear(plaster.rgb)*vec3(.72,.748,.721)*mix(.56,.94,b);
  vec3 fresh=mix(concrete,exposed,peel);
  m.slope=spin*(cr.xy*2.-1.)*.88+tilt*(pn.xy*2.-1.)*(.2+.71*peel)+
    (sn.xy*2.-1.)*.64+relief(4.,uv*.437)*.39;
  m.rough=.53+.28*coat.a;
  m.occlusion=clamp(cr.a*mix(.7+.3*sn.a,pn.a,.22+.54*peel),.21,1.);
  m.height=.00174*(cr.b-.5)-.0024*peel+.00033*field.b;
  if(kind==BACKFILL){
    vec4 streak=noise4(vec2(uv.x*.771,uv.y*.089));
    float wash=smoothstep(.32,.74,.55*streak.r+.32*streak.g+.22*small.r);
    m.color=mix(fresh*vec3(.416,.403,.32),vec3(.034,.042,.016)*(.82+field.r),wash*.67);
    m.shine=.29;m.damp=.67;
    return;
  }
  if(kind==RUBBLE||kind==FRACTURE||kind==AGGREGATE||kind==MORTAR||kind==TILESHARD){
    m.color=mix(exposed*1.26,concrete,.35)*(.27+1.64*clay.r);
    m.slope=(m.slope+relief(4.,uv*.443)*.37)*.63;
    m.shine=.14;
    m.height+=(u-.5)*.00441;
    m.damp=.32+.37*field.g;
    if(kind==AGGREGATE||kind==MORTAR||kind==TILESHARD){
      vec3 gravel=toLinear(pigment(3.,uv*1.737).rgb);
      float fill=kind==MORTAR?.471:.394;
      m.color=mix(m.color,gravel*vec3(.61,.54,.441),.61)*fill*(.64+.54*small.g);
      float exposedEdge=smoothstep(.26,.68,field.b*.41+small.g*.36+gray(gravel)*.54);
      vec3 coarse=toLinear(detail(4.,uv*.885));
      m.color=mix(m.color,coarse*vec3(.423,.37,.294),.38*exposedEdge);
      m.occlusion*=mix(.69,1.,exposedEdge);
      m.slope+=relief(4.,uv*.885)*(.26+.39*exposedEdge);
      m.slope+=(grains(3.,uv*1.737).xy*2.-1.)*.61;
      if(kind==TILESHARD&&plateUV.x> -90.){
        vec2 units=plateUV/.153+.45;
        vec2 edge=abs(fract(units)-.5);
        float d=(.5-max(edge.x,edge.y))*.153;
        float chipEdge=aa(.59,.38*small.g+.35*field.g+.27*small.b,.135);
        float border=aa(.0027+.0125*chipEdge*chipEdge,d,max(.0011,pix*.62));
        float erosion=smoothstep(.287,.659,spall+.19*field.r+.171*(1.-border)+.21*small.g);
        float loose=hash(floor(units)+vec2(1.78,5.062));
        vec3 glaze=vec3(.481,.449,.398)*(.48+.42*c+.29*hash(floor(units)));
        glaze*=1.-.276*chipEdge-.17*small.b;
        if(loose<.128)erosion=1.;
        glaze*=.87+.154*small.r;
        m.color=mix(m.color,glaze,border*(1.-erosion*.86));
        m.height=m.height*.43+border*.0015;
        m.slope*=.43+.57*erosion;
        m.rough=.398+.37*erosion;
        m.occlusion*=mix(.52,1.,border);
      }
    }
    if(kind==AGGREGATE||kind==RUBBLE||(kind==TILESHARD&&plateUV.x<=-90.)){
      vec2 stoneUV=tilt*uv*1.267;
      vec4 fine=grains(3.,stoneUV);
      float gritMask=smoothstep(.135,.525,.48*small.b+.74*(1.-fine.a));
      float dust=field.r*.38+small.g*.34+small.a*.28;
      vec3 chip=toLinear(pigment(3.,stoneUV).rgb)*vec3(.44,.418,.393);
      float bright=clamp(.38+1.12*clay.r,.52,1.04);
      float damaged=1.-smoothstep(.0,.68,abs(pos.y-.44));
      m.color=mix(m.color,chip*bright,(.13+.48*gritMask)*(.7+.26*damaged));
      m.color*=vec3(.943,1.037,1.18)*(.57+.78*dust);
      m.occlusion*=mix(.55,1.,fine.a);
      m.slope+=tilt*(fine.xy*2.-1.)*.47;
    }
    if((kind==MORTAR||kind==AGGREGATE)&&pos.x< -6.374&&pos.x> -6.88&&
       pos.z< -4.14&&pos.z> -9.79&&pos.y>.38&&pos.y<5.28){
      brokenFace(m,pix);
    }
    if(pos.y<1.66&&pos.x> -7.98&&pos.x< -2.01&&pos.z< -6.01&&pos.z> -11.91){
      vec4 shield=debrisAt(pos);
      float tucked=max(.0,shield.g*1.65-pos.y-.029);
      float exposureAtTop=exp(-tucked*9.16);
      float obstruction=shield.b*mix(.247,1.,exposureAtTop);
      // A chip can darken the rock beneath it, never the entire vertical
      // column above it. Fade by clearance, with no horizontal cutoff line.
      float gap=pos.y-shield.g*1.65;
      if(showLitter)obstruction*=mix(1.,.3+.7*shield.a,1.-smoothstep(.014,.055,abs(gap)));
      float proximity=(1.-smoothstep(.018,.189,gap))*(1.-smoothstep(1.44,1.656,pos.y));
      m.occlusion*=mix(1.,.127+.873*obstruction,proximity);
      m.shine*=mix(1.,.274+.66*obstruction,proximity);
    }
    if(kind!=TILESHARD)m.damp*=.62;
    return;
  }
  if(kind==TUNNEL||kind==TRACKBED){
    float soot=sat(.32+.58*(1.-field.g)+.17*peel);
    m.color=mix(vec3(.228,.197,.153)*grit,exposed*.34,soot);
    m.metal=0.;m.damp=.63;
    if(kind==TRACKBED){
      // Crushed fines, then damp dust accumulated below the ballast. The
      // contact field is derived from the actual rotated stone footprints.
      vec2 bed=spin*tile*4.776;
      vec4 soil=pigment(3.,bed);
      vec4 granules=grains(3.,bed);
      m.color=mix(m.color,toLinear(soil.rgb)*vec3(.432,.428,.44),.566);
      m.color*=.61+.53*small.b;
      m.slope=spin*(granules.rg-.5)*1.42+.34*m.slope;
      m.height=.0011*(granules.b-.5);
      m.rough=.851;m.shine=.142;m.damp=.247;
      m.occlusion*=.688+.309*granules.a;
      if(showLitter&&pos.z> -47.8)m.occlusion*=.24+.76*ballastShade(pos);
    }
    return;
  }
  bool roof=kind==CEILING||kind==BEAM;
  float perimeter=length((vec2(pos.x,-pos.z)-vec2(-4.17,8.9))*vec2(.46,.306));
  float leak=roof?1.-smoothstep(.82,1.63,perimeter+field.g*.19):.0;
  if(kind==CEILING&&leak>0.){
    vec2 hs=(vec2(pos.x,-pos.z)-vec2(-9.24,4.75))/8.5;
    float edge=texture(breachMap,vec3(hs,2.)).r;
    leak*=.179+.65*(1.-smoothstep(.04,1.,edge))*(.28+.89*small.g);
  }
  float moss=smoothstep(.693,1.1,.623*leak+.382*(1.-b)+.392*greenMask(wetWall)+.19*field.r);
  vec2 seam=abs(fract((tile+vec2(.68,.19))/vec2(1.22,2.44))-.5)*vec2(1.22,2.44);
  float d=min(seam.x,seam.y);
  float joint=(kind==CEILING)?thin(d,.0034,pix):0.;
  float veins=smoothstep(.024,.238,length(sn.xy*2.-1.))*.67;
  fresh*=1.-.40*joint-.20*veins-.14*(1.-field.r);
  fresh=mix(fresh,vec3(.04,.063,.017)*(.19+1.44*b),moss);
  m.color=fresh*mix(.86,1.03,field.r);
  if(roof){
    float white=smoothstep(.486,.777,.34*field.r+.39*field.g+.44*c+.123*small.b-.374*peel);
    float force=clamp(.229+white*.422+(b-.52)*.29+.158*small.g,.14,.82);
    // Large surviving areas of whitewash break up the finer pitting. Stains
    // follow the joints and mounting plates instead of repeating by panel.
    vec4 tide=noise4(uv*.114+.117*field.rb+.052*small.bb);
    float pool=.338*tide.r+.366*tide.g+.406*field.b+.091*small.g;
    float wash=smoothstep(.414,.711,pool);
    float bleed=smoothstep(.54,.807,.51*tide.b+.38*tide.g+.21*field.r+.113*small.g);
    vec3 intact=concrete*vec3(.386,.36,.34)*(.64+.36*sn.a);
    intact*=.795-.43*joint-.176*veins+.145*(cr.a-.87);
    m.color*=vec3(.61,.546,.512)*force;
    m.color=mix(m.color,intact,clamp(.042+.588*wash-.31*moss-.195*leak,0.,.656));
    m.color*=mix(vec3(1.),vec3(.657,.588,.521),bleed*.668);
    m.slope*=.96-.47*wash;
    m.occlusion=mix(m.occlusion,1.,.32*wash);
    m.height*=1.-.52*wash;
    m.height+=.00219*white*(1.-.55*wash);
    float bay=floor((-pos.z-ROW_FIRST)/ROW_PITCH+.5);
    if(bay>=-1.&&bay<=8.&&abs(pos.x-ROW_X)<.74){
      float z=-pos.z-ROW_FIRST-bay*ROW_PITCH;
      vec2 p=vec2(pos.x-ROW_X,z);
      float rose=length(vec2(p.x,abs(z)-.414))-.062;
      float junc=length(p+vec2(.384,.855))-.065;
      // Wiring over the later bays emerges from the cross beam.
      if(abs(pos.y-5.27)>.001)rose=1.;
      if(abs(pos.y-(bay>=2.?5.045:5.27))>.001)junc=1.;
      float distanceToMetal=min(rose,junc);
      float ring=max(0.,distanceToMetal+.023*(small.r-.5)+.061*(field.b-.5));
      float corrode=exp(-ring*19.)*(.929-.491*small.b);
      m.color=mix(m.color,vec3(.057,.022,.007)*(.524+.833*field.r),corrode);
      m.occlusion*=1.-.69*exp(-max(0.,distanceToMetal)*59.);
    }
    m.rough=.71+.21*peel;
    m.shine=.237;
  }
  if(kind==BEAM)m.color*=.832;
  m.damp=sat(.178+leak*.68+field.g*.18);
  m.height-=.0022*joint;
  if(kind==CEILING&&abs(pos.y-5.27)<.003&&pos.x<-.81&&pos.x> -9.19&&pos.z< -4.84&&pos.z> -13.18)
    spalledRoof(m,pix);
}
void iron(inout Finish m,vec2 tile,vec2 st,vec3 N,float pix){
  vec2 u=st*.835;
  vec4 g=noise4(st*1.352);
  vec3 p=detail(1.,u);
  vec3 rust=toLinear(p*vec3(1.17,.82,.68));
  float broken=smoothstep(.017,.074,p.r-p.g+.035*(g.g-.5));
  float brown=smoothstep(.28,.71,.42*(1.-gray(p))+.32*broken+.32*g.r);
  vec3 steel=mix(vec3(.216,.198,.176),vec3(.349,.331,.295),g.g);
  vec3 paint=vec3(.246,.274,.256);
  m.slope=relief(1.,u)*(.11+.63*broken);
  m.rough=clamp(.282+.43*broken+.082*g.g,.19,.88);
  m.metal=.73-.63*broken;
  m.height=-broken*.00047;
  m.color=mix(steel,rust,broken);
  m.damp=.32;
  if(kind==SLEEPER){
    if(pos.y< -1.207){
      m.rough=.71;m.metal=.0;m.damp=.53;
      {
        vec2 frame=pos.z< -50.?boreCoords(pos):vec2(-pos.z,pos.x-2.55);
        float across=frame.y,stepIndex=floor((frame.x+9.74)/.62+.5);
        float centre=stepIndex*.62-9.74;
        float seed=hash(vec2(stepIndex,2.43));
        vec2 board=vec2(across*.749+seed,abs(N.y)>.72?(frame.x-centre)*1.72+seed:pos.y*1.913+seed);
        if(abs(N.x)>.85)board=vec2(frame.x,pos.y)*1.726;
        vec3 timber=toLinear(detail(5.,board));
        vec4 damp=noise4(board*2.21+.116);
        float fibrous=weather(vec2(across*.217,board.y*3.82));
        float lines=smoothstep(.682,.82,fibrous*.84+.16*damp.g);
        float grime=smoothstep(.47,.72,.336*damp.g+.475*damp.r+.244*fibrous);
        float groove=abs(abs(across)-.7175);
        float iron=1.-smoothstep(.069,.203,groove+.048*grime);
        m.color=timber*vec3(.427,.465,.502)*(.79+.422*seed);
        float lip=abs(frame.x-centre);
        float cut=1.-smoothstep(.014,.096,1.212-abs(across));
        float split=.5+.5*sin(62.*across+seed*3.26+2.*damp.b);
        float edge=1.-smoothstep(.0,.016,abs(lip-.112));
        float notch=smoothstep(.831,.968,.61*damp.b+.46*split+.17*cut);
        m.color*=1.-lines*.564-grime*.184-.116*notch-.089*edge;
        m.color*=1.-.27*cut*(.463+.78*notch);
        float pad=length(max(vec2(0.),vec2(groove-.159,lip-.09)));
        m.occlusion*=.46+.54*smoothstep(.0,.025,pad);
        m.color=mix(m.color,m.color*vec3(.592,.324,.191),iron*.843);
        m.slope=relief(5.,board)*.874;
        m.height=.00163*(damp.g-.49)-lines*.00267;
        m.damp=.394+.44*smoothstep(54.,56.24,frame.x)*(1.-smoothstep(63.,66.,frame.x));
        m.shine=.282;
      }
    }
  }
  if(kind==RAIL){
    float s=pos.y+1.22;
    float top=smoothstep(.138,.164,s)*smoothstep(.14,.82,N.y);
    float scrape=noise4(vec2(pos.x*2.47,pos.z*.108)).g;
    float wheel=abs(abs(pos.z< -50.?boreCoords(pos).y:pos.x-2.55)-.7175);
    float polish=top*(1.-smoothstep(.015,.033,wheel));
    m.color=mix(mix(vec3(.091,.053,.038),rust*vec3(.563,.692,1.04),.76),steel*(.83+.64*scrape),top*.86);
    m.color+=vec3(.31,.318,.353)*polish;
    float fissure=sin(2561.*wheel+scrape*7.8)*(1.-smoothstep(.000293,.0019,pix));
    m.color*=1.+.068*fissure*top;
    m.rough=mix(.712,.251+.069*g.g,top)-polish*(.063+.017*fissure);
    m.metal=.32+.61*top;
    m.slope*=1.-.91*top;
    m.height*=1.-.964*top;
  }
  if(kind==DUCT)m.color=mix(paint*.448,rust*.47,broken*.74);
  if(kind==BANISTER){
    m.color=mix(steel*.744,rust*.514,.31*broken+.13*brown);
    m.metal=.924-.27*broken;m.slope*=.16;m.rough=.159+.163*broken;
  }
  if(kind==CONDUIT||kind==GATE){
    m.color=mix(steel*.116,rust*vec3(.298,.238,.169),max(.52,broken));
    m.rough=.477+.21*broken;m.shine=.412;
    if(kind==CONDUIT)m.color=mix(.67*m.color,steel*.092,.383);
  }
  if(kind==BENCH){
    float s=-pos.z;
    float at=s<13.?6.07:s<26.?19.72:30.87;
    float lateral=mod(s-at,.64)-.32;
    float edge=.30-abs(lateral);
    bool seat=pos.x> -5.709&&pos.y>.426&&pos.y<.53;
    bool back=pos.y>.59&&pos.y<1.072;
    float axis=back?pos.y-.594:pos.x+5.709;
    float end=(back?.452:.46)-axis;
    float rim=min(edge,min(axis,end));
    bool body=clay.r>.343;
    float wear=body?min(1.,smoothstep(.017,.112,rim)):.0;
    float oxidation=sat((brown*.41+broken*.46+(.71-wear)*.38)*(.86-.51*wear));
    oxidation=sat(oxidation*(.54+.68*broken)-.072);
    vec3 alloy=vec3(.289,.259,.201)*(.76+.319*g.g);
    m.color=mix(alloy,rust*vec3(.378,.299,.162),oxidation*(body?.69:.96));
    m.rough=.109+.267*oxidation;
    m.metal=.942-.388*oxidation;
    m.slope*=.216;
    m.occlusion*=smoothstep(-.029,.041,edge)*.61+.37;
    if(!body)m.color*=.746;
    if(back||seat){
      m.height+=smoothstep(.0,.028,edge)*.0076;
      m.height+=smoothstep(.0,.052,axis)*.0081;
      m.height+=smoothstep(.0,.031,end)*.0079;
    }
    if(body&&(seat||back)){
      // Perforations run through both sides of the pressed seat. Resolve
      // to area coverage when their pitch falls below two pixels.
      vec2 q=vec2(lateral,axis)/.0145;
      q.x+=mod(floor(q.y),2.)*.5;
      float d=length(fract(q)-.5);
      // Fade the opening radius itself before a hole shrinks below one
      // screen pixel. A binary distance switch causes a band of pinpricks
      // across successive seats while walking past them.
      float fade=1.-smoothstep(.0031,.0085,pix);
      float cutoff=1.-smoothstep(.00265,.0059,pix);
      float inside=smoothstep(.017,.037,rim);
      float perforation=1.-smoothstep(.194,.32,d);
      #ifndef DIRECT_SOLID
      if(d<.235*cutoff*inside)discard;
      #endif
      m.color*=1.-inside*mix(.278,perforation*.881,fade);
      float lip=smoothstep(.001,.009,rim)*(1.-smoothstep(.009,.021,rim));
      float edgeRoll=smoothstep(.0,.04,axis)*(1.-smoothstep(.02,.083,axis));
      m.slope+=vec2(.038*(g.g-.46),edgeRoll*.31-.048+.026*axis);
      m.color*=mix(vec3(.836,.868,.908),vec3(1.67,1.73,1.83),lip);
      m.rough*=1.-.44*lip;
      m.shine*=1.+lip*.37;
      m.height-=perforation*.00075*inside*fade;
      m.height+=.0028*smoothstep(.0,.013,edge);
    }
  }
}
void shoot(inout Finish m,vec2 uv){
  vec4 v=noise4(uv*1.48);
  if(kind==BRANCH){
    vec2 bark=vec2(uv.x*2.58,uv.y*.71);
    m.color=toLinear(detail(5.,bark))*vec3(.236,.197,.147)*(.371+.71*v.r);
    m.slope=relief(5.,bark)*.49;
    m.rough=.812;m.shine=.12;
    return;
  }
  float u=abs(plateUV.x),t=plateUV.y;
  float seed=clamp((clay.g-.129)*5.6,.0,1.);
  float side=.049*sign(plateUV.x);
  vec2 scan=vec2(u,t)+seed;
  vec4 f=noise4(scan*.816);
  float green=smoothstep(.07,.882,seed*.661+.31*t+.292*v.g-.174*f.r);
  vec3 mature=vec3(.016,.041,.0033);
  vec3 young=vec3(.106,.149,.008);
  vec3 pigment=mix(mature,young,green);
  vec2 detailUV=uv*2.471;
  float grain=gray(detail(3.,detailUV));
  float p=sat(1.-abs(u)*1.246);
  float rib=thin(u,.024,max(.014,fwidth(u)));
  float q=t*8.76-1.337*u+side+u*u*.26;
  float vein=thin(fract(q)-.5,.052,fwidth(q))*(1.-smoothstep(.17,.51,fwidth(q)));
  float blemish=smoothstep(.49,.79,.487*f.g+.19*f.b+.35*v.g+.34*u-.18*t);
  m.color=pigment*(.628+.551*grain+.289*f.g+.176*t);
  m.color=mix(m.color,m.color*vec3(1.67,.743,.376),blemish*.85);
  m.color*=.71+.49*p-.22*u;
  m.color=mix(m.color,vec3(.156,.19,.043)*(.41+.53*green),.419*vein+.624*rib);
  m.slope=(v.yz-.5)*.114;
  m.rough=.55;m.damp=.33;m.shine=.26;
}
