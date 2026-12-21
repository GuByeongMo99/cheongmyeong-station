// The ceramic pattern wraps all four faces of each 90 cm pier. Edge
// delamination, mineral runs and the enamel plate use different coordinates.
void ceramics(inout Finish m,vec2 tile,vec2 st,vec3 N,float pix){
  bool pier=kind==COLUMN;
  float y=pos.y,s=-pos.z;
  float strand=abs(y-1.59);
  bool stripe=strand<.1105;
  bool kick=y<.255;
  float v=stripe?(y-1.481)/.218:kick?(y+.002)/.254:y<1.59?(y-1.481)/.1535:(y-1.699)/.151;
  float unit=pier?.15:.153;
  float u=(tile.x+(abs(N.x)>.65?-2.42:4.48))/unit;
  vec2 q=vec2(u,v);
  vec2 key=floor(q);
  vec3 r=hash3(key+floor(N.xz*3.+.5)*11.72);
  vec2 inner=(.5-abs(fract(q)-.5))*vec2(unit,stripe?.218:kick?.254:.152);
  float edge=min(inner.x,inner.y);
  if(abs(N.y)>.5)edge=.0039;
  float corner=max(inner.x,inner.y);
  float nearCrack=exp(-edge*142.);
  vec4 local=noise4(st*.962);
  vec4 grit=noise4(st*1.97+.04);
  vec4 chip=pigment(0.,spin*st*.54);
  vec4 crack=grains(0.,spin*st*.54);
  vec2 stainUV=tilt*st*.39+vec2(.34,.19);
  vec3 dirt=detail(0.,stainUV);
  vec2 dirtN=relief(0.,stainUV);
  vec4 body=pigment(1.,.648*st+vec2(.33,.51));
  vec4 flaws=grains(1.,.648*st+vec2(.33,.51));
  float luma=gray(chip.rgb);
  float rub=sat((.73-luma)*2.45);
  vec4 runs=noise4(vec2(tile.x*1.54,y*.065)+.19);
  vec4 tarnish=noise4(vec2(tile.x*.38,y*.037)+.34);
  float drip=smoothstep(.58,.88,.44*runs.r+.25*runs.g+.13*runs.b+.18*tarnish.g);
  float streak=smoothstep(.48,.76,.44*tarnish.r+.32*tarnish.g+.24*runs.g);
  float damp=sat(.15+smoothstep(.23,.97,1.-y*.91)*.83+.33*streak+.37*drip+.21*rub);
  float breakAt=pier?.0:1.-smoothstep(.4,3.69,abs(s-8.39)+max(0.,pos.x+6.33)*1.7);
  float floorMoss=1.-smoothstep(.04,.75,y+local.r*.34-.25);
  float topLeak=smoothstep(3.4,5.,y+.52*streak+.41*grit.g);
  float runoff=sat(stripe?.38+.67*damp:damp+.59*breakAt);
  float crackle=smoothstep(.004,.118,length(flaws.xy*2.-1.)+.38*max(.0,.48-body.r))*smoothstep(.26,.8,1.-body.r+.11);
  float fractured=sat(1.15*breakAt+1.15*floorMoss+.34*topLeak+.45*streak+.35*rub);
  float mortar=(.00153+.00083*local.g+.00061*(grit.b-.5));
  float erode=smoothstep(.52,.78,.46*grit.g+.32*local.b+.22*(1.-crack.a));
  float bite=erode*(.003+.019*fractured)*(.42+r.y);
  bite+=max(0.,r.z-.69)*(.044+.081*fractured)*exp(-corner*55.)*(.55+grit.g);
  float joint=1.-aa(mortar,edge,max(.00041,pix*.61));
  float bevel=aa(mortar+.0024,edge,max(.0024,pix));
  float pit=aa(.0,mortar+bite-edge,max(.00065,pix*.52));
  float missing=step(r.x,.003+.043*breakAt+.021*floorMoss)*step(.17,fractured);
  float loss=sat(pit-joint+missing);
  // Stones break out at the edges. A mid-tile fault only opens where the
  // height and colour of the actual plaster scan both indicate damage.
  float fault=smoothstep(.67,.95,rub*.56+(1.-crack.a)*.88+(.62-crack.b)*.46);
  loss=sat(loss+fault*(.32+.87*fractured));
  // Arc distance across two adjacent tiled faces. A branching shear line
  // is continuous across a pier corner and stops at a real grout break.
  float arc=abs(N.x)>.65?mod(s-2.42+5.625,11.25)-5.625:pos.x+3.58;
  float origin=pier?arc:7.99-s+max(.0,2.64-y)*.267;
  float centre=pier?(.02+.061*sin(3.82*y+.1)+.04*sin(9.8*y)+.014*sin(28.71*y)):
                        (.21-.078*sin(y*7.1)-.09*sin(3.4*y));
  float bend=(local.g-.5)*.051+(grit.g-.5)*.026+(grit.b-.5)*.012+(grit.a-.5)*.0071;
  float wave=origin-centre+bend;
  float fork=abs(wave+(pier?-1.:1.)*(1.938-y)*.659+.015*(runs.r-.5));
  float link=abs(wave-(.948-y)*.608+.017*(local.b-.25));
  float crackDist=min(abs(wave),min(fork+.62*max(0.,abs(y-2.169)-.24),link+.37*max(.0,abs(y-1.107)-.217)));
  float zone=pier?step(.5,N.x+N.z)*(1.-step(4.,s)):breakAt;
  zone*=smoothstep(.13,.38,y)*(1.-smoothstep(2.81,3.86,y));
  float shear=(1.-aa(.0019+.0034*local.g,crackDist,max(.0013,pix*.76)))*zone;
  float split=exp(-crackDist*48.)*zone;
  float broken=aa(.45,split*.7+.43*local.b+.15*grit.a+.142*(1.-crack.b),.097)*smoothstep(.008,.25,split);
  float quarry=pier?abs(arc):abs(wave);
  float crushed=aa(.497,exp(-quarry*27.)*.67+.46*grit.r+.33*local.b+.3*grit.g-.457,.064)*zone;
  crushed*=smoothstep(.281,.634,local.r*.51+local.g*.321+grit.g*.276+.28*grit.a);
  float scab=max(broken*smoothstep(.328,.71,.53*local.r+.57*grit.g+.16*grit.b),crushed);
  loss=sat(loss+scab+shear);
  float tileTone=(.922+.132*r.x+.079*(r.z-.5));
  vec3 glaze=mix(vec3(.755,.682,.553),vec3(.803,.771,.664),r.g);
  if(stripe)glaze=mix(vec3(.021,.086,.055),vec3(.064,.198,.147),r.x);
  if(kick)glaze=mix(vec3(.069,.061,.051),vec3(.152,.143,.129),r.z);
  glaze*=tileTone;
  float chalk=clamp(.92+.75*(luma-.68)+.55*(gray(dirt)-.54),.34,1.27);
  float speck=1.-smoothstep(.02,.31,gray(dirt));
  glaze*=mix(1.,chalk,.48+.32*fractured);
  glaze*=1.-.14*crackle-.125*streak-.145*nearCrack-.25*speck;
  float saltMarks=smoothstep(.59,.82,grit.r*.34+grit.g*.194+.415*grit.b+.233*(1.-luma));
  glaze*=1.-vec3(.21,.32,.45)*saltMarks;
  glaze*=1.-.19*smoothstep(.567,.80,.395*runs.g+.32*tarnish.r+.38*grit.b+.17*nearCrack);
  glaze*=mix(1.,.6+.91*gray(dirt),.51);
  if(stripe)glaze=mix(glaze,vec3(.302,.29,.159)*(.41+.82*grit.g),.48*saltMarks);
  vec3 salt=vec3(.39,.286,.176);
  glaze=mix(glaze,glaze*salt,sat(.53*drip+.33*topLeak+.16*streak)*runoff);
  // Rust trails start under the real lower bolts of every nameplate.
  if(pier&&N.x>.8){
    float band=mod(s-2.87+5.625,11.25)-5.625;
    float dy=2.15-y;
    float d=abs(band)-.37+.006*(tarnish.r-.42)+.011*(runs.g-.59)+.007*(grit.g-.5);
    float wd=.002+.0039*runs.g+.0017*runs.b+.015*exp(-max(.0,dy)*16.);
    float skirt=exp(-abs(d)/wd);
    float meander=d+.019+.011*(runs.r-.5)+.005*(local.g-.5);
    float secondary=exp(-abs(meander)*304.);
    float dribble=exp(-abs(d)/.031)*(.3+.51*tarnish.g+.27*local.b);
    float fade=sat(.92-dy*(band<0.?1.638:3.076)+grit.b*.18+runs.b*.32);
    float base=abs(band)<.4?.69*smoothstep(.486,.74,.78*runs.g+.32*grit.g)*exp(-max(.0,dy)*6.1):0.;
    float rust=sat((skirt*1.49+secondary*.69+.74*dribble)*fade+base)*step(.017,dy);
    glaze=mix(glaze,vec3(.237,.071,.008)*(.41+.63*grit.g+.28*grit.a),rust);
    damp+=.23*rust;
  }
  vec3 substrate=toLinear(chip.rgb)*vec3(.47,.42,.38)*(.49+.71*grit.g);
  vec3 grout=mix(vec3(.036,.026,.019),vec3(.131,.098,.069),local.g)*(.54+.56*luma);
  if(kick||stripe)grout*=.64;
  glaze=mix(glaze,grout,joint);
  glaze=mix(glaze,substrate,loss);
  float rot=sat(.44*floorMoss+.75*breakAt+.49*greenMask(dirt)+.67*drip+.4*streak+.35*(1.-local.r)+.19*grit.g);
  float moss=aa(.93,rot+.19*(1.-dirt.g)-.37+.27*fractured+.27*greenMask(dirt),.14);
  moss*=sat(.87*breakAt+.52*floorMoss+.12*topLeak);
  glaze=mix(glaze,vec3(.054,.082,.017)*(.41+dirt.g*1.65),moss);
  float runoffPath=smoothstep(.496,.847,.476*runs.g+.35*runs.r+.21*grit.b+.26*greenMask(dirt));
  float sludge=smoothstep(.55,1.,.59*tarnish.g+.33*runs.r+.55*grit.r+.194*grit.b+.188*nearCrack);
  float verdigris=sat(.49*floorMoss+breakAt*.649+topLeak*.41)*runoffPath;
  verdigris+=.79*sludge*smoothstep(.16,.83,.92-y+.24*runs.r-.19*local.b);
  glaze=mix(glaze,vec3(.069,.076,.016)*(.22+.71*dirt.g+.73*grit.b),sat(verdigris));
  if(pier&&!kick){
    glaze*=mix(vec3(1.094,1.061,1.127),vec3(1.344,1.266,1.257),.75*local.g);
  }
  if(!pier)glaze*=vec3(1.044,.92,.842);
  m.color=glaze*(1.-shear*.926)*(1.-.22*split);
  m.rough=clamp((stripe?.24:.225)+.074*r.z+.115*grit.r+.087*rub+.074*crackle+.31*loss+.34*joint+.32*moss,.17,.94);
  m.slope=dirtN*.087+(crack.xy*2.-1.)*(.11+.68*loss+.21*joint)+
    (flaws.xy*2.-1.)*(.12+.12*fractured)+.076*(r.xy-.5)+.023*(runs.yz-.5)+dirtN*(.37*scab);
  m.shine*=mix(1.18,.784,loss);
  m.height=.00178*bevel-.0039*loss-.0046*missing-.0068*shear-.0021*scab+.00018*(local.g-.5)+.00022*(r.x-.5);
  m.occlusion=mix(1.,crack.a,.26+.65*loss)*(1.-.4*joint-.19*loss)*(1.-.62*shear);
  if(!pier&&pos.x< -6.31&&s>3.69&&s<9.43&&showLitter){
    vec2 wallUV=(vec2(s,y)-vec2(3.55,-.246))/6.;
    float vegetation=texture(breachMap,vec3(wallUV,0.)).r;
    m.occlusion*=mix(.16,1.,vegetation*vegetation);
  }
  if(!pier&&pos.x< -6.348&&s>4.06&&s<9.71){
    // Abraded white porcelain on the lip. The missing glaze exposes the
    // rough bed where the fracture physically cuts through a run of tiles.
    float distance=rimDistance(pos).r;
    float width=.0037+.026*grit.b*grit.b+.012*grit.g;
    float raw=1.-aa(width,distance,max(.003,pix));
    float chipRim=1.-aa(width+.009,distance,max(.004,pix));
    float ceramicEdge=chipRim*(1.-raw);
    float wear=(1.-smoothstep(.0,.123,distance))*(.48+.46*grit.r);
    m.color=mix(m.color,vec3(.64,.53,.386)*(.44+.72*luma),ceramicEdge*.67);
    m.color=mix(m.color,substrate*(.65+.42*local.g),raw);
    m.height-=raw*.0083+wear*.0031;
    m.slope+=dirtN*wear*.47;
    m.occlusion*=1.-.33*raw-.2*wear;
    m.rough=mix(m.rough,.78,raw);
  }
  m.damp=sat(.28*damp+.28*drip+.27*breakAt+.52*floorMoss);
}

void plate(inout Finish m,vec2 st,vec3 N,float pix){
  float z=mod(-pos.z-2.87+5.625,11.25)-5.625;
  vec2 p=vec2(z,pos.y-2.302);
  vec2 edge=vec2(.4017,.1849)-abs(p);
  float d=min(edge.x,edge.y);
  float hole=length(abs(p)-vec2(.37,.15));
  vec4 grain=noise4(st*3.15);
  vec4 fleck=noise4(st*1.63+vec2(.2,.0));
  vec2 uv=st*1.42;
  vec3 exposed=crust(uv);
  vec3 paint=detail(1.,uv);
  float oxide=smoothstep(.003,.116,paint.r-paint.g);
  float damage=sat(.44*grain.g+.27*grain.b+.19*grain.r+.22*fleck.b+.12*oxide);
  float rim=1.-smoothstep(.004,.015,d);
  float bolt=1.-smoothstep(.013,.045,hole);
  float peel=aa(.743,damage*.789+.33*rim+.42*bolt+.157*exp(-max(.0,d)*35.),.052);
  peel=sat(peel+thin(d-.002,.0025,pix)*.93+step(.952,damage)*.73);
  if(N.x<.8||kind==BOLT)peel=1.;
  float ink=texture(letters,clamp(plateUV,vec2(0.),vec2(1.))).a*step(.8,N.x)*step(.0,plateUV.x);
  if(kind==SIGN&&N.x>.8)peel*=1.-.94*ink;
  vec3 enamel=vec3(.909,.887,.828)*(.86+.113*fleck.r+.046*grain.g+.056*grain.b);
  enamel=mix(enamel,vec3(.004,.005,.004),ink);
  enamel*=1.-vec3(.24,.4,.51)*(.47*rim+.41*bolt+.11*damage);
  vec3 rust=mix(vec3(.20,.087,.028),exposed,.74)*(.56+.88*grain.b);
  m.color=mix(enamel,rust,peel);
  if(kind==BOLT)m.color*=.42+.54*oxide;
  m.metal=mix(.02,.46-.25*oxide,peel);
  m.rough=mix(.236+.091*fleck.r,.53+.26*grain.g,peel);
  m.slope=relief(1.,uv)*(.046+.61*peel)+.01*(fleck.gb-.5);
  m.height=.00085*smoothstep(.0,.0048,d)-.00046*peel;
  m.occlusion=1.-.2*bolt-.11*peel;
}
