// Layers on the station fittings share the existing rust, wood, plaster and
// enamel plate samplers. Lettering is optical density in a spare channel.
// Nothing here emits light. A lit paper and a marker in the shadows differ.
void outpostFinish(inout Finish m,vec2 q,vec2 st,vec3 N0,float pix){
  vec4 broad=noise4(.763*st);
  vec4 grit=noise4(4.3*st+.149);
  vec4 flow=noise4(vec2(q.x*3.584,q.y*.227)+.043*broad.rg);
  float run=smoothstep(.531,.796,.46*flow.r+.34*flow.g+.20*grit.g);
  float dust=smoothstep(.358,.792,.39*broad.r+.28*grit.r+.33*grit.b+.14*N0.y);
  float tide=1.-smoothstep(.064,.526,pos.y+.193*(broad.r-.45));
  float atBase=1.-smoothstep(.015,.059,pos.y);
  float paste=0.;
  bool graphic=kind==OUTPRINT||kind==OUTINK;
  if((graphic||kind==OUTPAPER||kind==OUTSAFETY||kind==OUTVERMILION)&&plateUV.x>=0.){
    float ink=texture(letters,plateUV).b;
    paste=smoothstep(.141,.81,ink);
    paste=mix(paste,ink,smoothstep(.004,.024,pix));
  }
  if(kind==OUTPAPER||kind==OUTASH||kind==OUTCANVAS||kind==OUTWOOD){
    bool wood=kind==OUTWOOD;
    bool linen=kind==OUTCANVAS;
    vec2 coords=wood?vec2(st.x*.647,st.y*1.773):st*2.147;
    vec3 texel=detail(wood?5.:4.,coords);
    vec2 bump=relief(wood?5.:4.,coords);
    if(wood){
      m.color=mix(clay,toLinear(texel)*vec3(.941,.817,.57),.74);
      m.color*=.711+.51*broad.g;
      m.slope=bump*.638;
      if(pos.y>1.023&&pos.y<1.025&&N0.y>.99){
        vec2 desk=pos.xz;
        float rim1=length(desk-vec2(-3.395,-42.11))-.041;
        float rim2=length(desk-vec2(-3.415,-42.124))-.044;
        float rim3=length(desk-vec2(-3.324,-43.22))-.066;
        float stain=min(abs(rim1),min(abs(rim2),abs(rim3)));
        float mark=thin(stain,.003,pix)*smoothstep(.12,.721,grit.g);
        float cut=thin(dot(desk,vec2(.96,.29))+15.46,.0009,pix);
        m.color*=1.-.58*mark-.19*cut-.26*run;
        m.color*=vec3(.946,.93,.896);
        m.slope*=1.41;
        m.height-=.0013*cut;
      }
    }else{
      float grain=.66+.44*gray(texel)+.108*grit.r;
      float weave=(1.-smoothstep(.00064,.0021,pix))*sin(st.x*2560.)*sin(st.y*2396.);
      vec3 canvas=clay;
      if(linen){
        canvas=mix(vec3(.047,.091,.092),clay,smoothstep(.154,.269,clay.r));
        grain*=1.+.112*weave;
      }
      m.color=mix(canvas,vec3(.019,.022,.017),.894*paste)*grain;
      m.slope=bump*(linen?.106:.036);
      m.height=.00016*weave*float(linen)+.00024*(broad.g-.5);
    }
    float soaked=smoothstep(.554,.851,.36*broad.b+.39*broad.g+.25*grit.g+.172*tide);
    m.color*=vec3(1.,1.-.21*soaked,1.-.329*soaked);
    m.color*=1.-.37*soaked-.225*tide-.138*run;
    m.rough=.813;m.shine=.163;m.damp=.083+.39*tide;
  }else if(kind==OUTPORCELAIN){
    float chip=smoothstep(.668,.778,.41*grit.g+.36*grit.b+.21*broad.r+.042*run);
    vec3 finish=clay.r<.23?vec3(.066,.213,.178):vec3(.742,.702,.591);
    m.color=mix(finish*(.78+.211*grit.r),vec3(.091,.051,.031),chip);
    m.rough=.181+.112*dust+.433*chip;
    m.slope=.041*(grit.gb-.5);
    m.height=-.00064*chip;
    m.metal=.35*chip;m.shine=.96;
  }else if(kind==OUTGLASS||kind==OUTRUBBER){
    bool pane=kind==OUTGLASS;
    float spot=.136*dust+.163*run+.061*grit.g;
    m.color=clay*(.56+.317*grit.b)+vec3(.179,.157,.129)*spot;
    m.slope=.031*(grit.ba-.5)+.022*(flow.gb-.5);
    m.rough=(pane?.139:.436)+.187*dust+.132*run;
    m.shine=pane?1.09:.54;
    m.damp=.289*run+.326*tide;
  }else{
    vec2 uv=spin*st*1.127+.013*broad.gb;
    vec3 bare=detail(1.,uv);
    vec2 bump=relief(1.,uv);
    float iron=smoothstep(.012,.107,bare.r-bare.g+.047*(grit.r-.47));
    float wear=.26*broad.r+.211*grit.g+.131*grit.b+.176*flow.g+.222*iron;
    wear+=.078*run+.089*tide+.017*dust-.022;
    if(graphic)wear-=.056+.13*paste;
    if(kind==OUTPRINT&&pos.x< -6.1)wear-=.068;
    if(kind==OUTSAFETY&&plateUV.x>=0.)wear-=.092+.141*paste;
    if(kind==OUTVERMILION&&plateUV.x>=0.)wear-=.046+.113*paste;
    if(kind==OUTFRAME||kind==OUTZINC)wear+=.076;
    float roughness=smoothstep(.448,.774,wear);
    float stripped=smoothstep(.617,.708,wear);
    float pitted=smoothstep(.683,.739,wear);
    float fleck=smoothstep(.681,.84,wear+.181*(grit.a-.5));
    vec3 block=kind==OUTPRINT?vec3(.894,.854,.727):clay;
    if(kind==OUTINK)block=vec3(.016,.095,.079);
    vec3 lettering=kind==OUTINK||kind==OUTVERMILION?vec3(.955,.919,.77):vec3(.009,.014,.012);
    vec3 paint=mix(block,lettering,paste);
    paint*=1.-.142*dust-.159*run-.091*broad.r;
    vec3 metal=vec3(.288,.269,.227)*(.607+.62*grit.g);
    vec3 orange=mix(vec3(.184,.051,.013)*(.548+.91*grit.r),toLinear(bare*vec3(1.21,.802,.581)),.669);
    vec3 oxide=mix(orange,vec3(.072,.031,.009),fleck*.69);
    m.color=mix(mix(paint,metal,stripped),oxide,pitted);
    m.color=mix(m.color,m.color*vec3(.639,.449,.304),.54*roughness);
    float steel=kind==OUTFRAME||kind==OUTZINC?.654:.039;
    m.metal=mix(steel,.638,stripped)*(1.-.957*pitted);
    m.rough=mix(graphic?.282:.37,.829,roughness)+.066*dust-.069*paste;
    m.slope=bump*(.055+.473*pitted+.129*stripped)+.021*(grit.rg-.5);
    m.height=.000086*paste-.000591*stripped+.00043*fleck;
    m.shine=graphic?.706:.851;
    m.damp=.12+.217*run+.418*tide;
    m.occlusion*=1.-.22*fleck;
  }
  m.occlusion*=1.-.392*atBase;
}
