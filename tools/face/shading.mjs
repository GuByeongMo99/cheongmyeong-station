import * as T from 'three'
// Approximate short-range scattering with different widths for red, green and blue.
// The blue channel of the packed mask stores tissue transmission, chiefly on the ears.
export function skinMaterial(mat){
 mat.onBeforeCompile=shader=>{
   const code=T.ShaderChunk.lights_physical_pars_fragment
   .replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
   /*glsl*/`
    float tissue=texture2D(aoMap,vAoMapUv).b;
    float rawN=dot(geometryNormal,directLight.direction);
    vec3 wrapWidth=(.52+tissue)*vec3(.36,.155,.085);
    vec3 wrap=max(vec3(0.),(rawN+wrapWidth)/(1.+wrapWidth));
    vec3 diffuseLighting=mix(vec3(dotNL),wrap,vec3(.61,.48,.41));
    float trans=pow(clamp(dot(-directLight.direction,geometryViewDir),0.,1.),3.)*smoothstep(.30,.80,tissue);
    diffuseLighting+=vec3(.43,.058,.018)*trans*(1.-dotNL);
    reflectedLight.directDiffuse+=directLight.color*diffuseLighting*diffuseBRDF*(1.-F);
   `)
   shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_physical_pars_fragment>',code)
   .replace('#include <opaque_fragment>',/*glsl*/`
    float cavity=texture2D(aoMap,vAoMapUv).r;
    outgoingLight*=mix(.56,1.,smoothstep(.16,.99,cavity));
    float rootOcclusion=(1.-smoothstep(.012,.048,diffuseColor.g))*smoothstep(.56,.78,texelRoughness.g);
    outgoingLight-=totalSpecular*mix(.18+.60*(1.-cavity),.92,rootOcclusion);
    outgoingLight=max(outgoingLight,vec3(.0005));
    #include <opaque_fragment>
   `)
 }
 mat.customProgramCacheKey=()=> 'cm-skin-v3'
}
export function eyeMaterial(mat,side,eye){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.eyeShift={value:eye}
  shader.uniforms.faceSide={value:side}
  shader.vertexShader='varying vec3 vEyeP;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vEyeP=position;')
  shader.fragmentShader='varying vec3 vEyeP;\nuniform vec3 eyeShift;\nuniform float faceSide;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',/*glsl*/`
    // Wet conjunctiva. The upper lid casts a moving occlusion over the eyeball.
    vec2 rel=vEyeP.xy/.000216-vec2(139.*faceSide,30.);
    float x=rel.x*faceSide;
    float y=-rel.y;
    float up=-18.+.0062*x*x-.095*x-1.35*faceSide;
    float down=16.2-.0033*x*x-.024*x-1.25*faceSide;
    float y0=mix(up,20.-.0018*x*x,eyeShift.z);
    float coverage=smoothstep(-1.,10.,y-y0);
    float limbus=smoothstep(19.,27.,length(vec2(rel.x-eyeShift.x,y+2.-eyeShift.y)));
    float tear=smoothstep(34.,58.,-x);
    float line=exp(-abs(down-y-1.)*.54);
    vec3 eyeNormal=normal;
    vec3 viewDir=normalize(vViewPosition);
    vec3 refl=reflect(-viewDir,eyeNormal);
    // Two broad sources with a broken reflection on the corneal meniscus.
    vec2 h=refl.xy+vec2(-.003*eyeShift.x,.003*eyeShift.y);
    float r0=length((h-vec2(-.265,.205))*vec2(.67,1.0));
    float r1=length(h-vec2(-.096,.218));
    float r2=length(h-vec2(.32,.258));
    float mainSpot=.57*(1.-smoothstep(.023,.068,r0))*(.51+.49*smoothstep(.004,.013,abs(h.x+.26)));
    float lightSpot=.29*(1.-smoothstep(.007,.038,r1))+.30*(1.-smoothstep(.022,.059,r2));
    vec3 sky=vec3(.013,.019,.023)*(smoothstep(-.06,.24,h.y)*(1.-smoothstep(.23,.56,h.y)));
    vec3 catchLight=(vec3(.88,.94,1.)*(mainSpot+lightSpot)+sky)*smoothstep(-.15,.35,refl.z);
    // Attenuate specular bloom near the lashes, preserve a warm break in the lower iris.
    vec2 dial=vec2(rel.x-eyeShift.x,y+2.-eyeShift.y);
    float radius=length(dial);
    float crypts=.68+.23*sin(86.*atan(dial.y,dial.x)+.14*radius)+.09*cos(14.*atan(dial.y,dial.x));
    float bank=smoothstep(10.,16.,radius)*(1.-smoothstep(18.,25.,radius))*smoothstep(-4.,15.,dial.y);
    catchLight+=vec3(.012,.006,.002)*crypts*bank;
    float lobe=dot(refl,normalize(vec3(.67,.21,.54)));
    catchLight+=vec3(.21,.208,.192)*smoothstep(.9978,.9998,lobe);
    vec3 water=(.036*line+.017*tear)*vec3(1.,.87,.77);
    water+=.12*line*pow(.5+.5*sin(.47*x+5.*refl.x),15.);
    vec3 base=totalDiffuse*mix(1.17,.94,limbus)+tear*vec3(.096,.022,.016);
    outgoingLight=(base+min(totalSpecular,vec3(.23))*.19+water)*(.41+.59*coverage);
    outgoingLight+=(catchLight+vec3(.002,.0028,.0034)*(1.-limbus))*smoothstep(-1.,4.,y-y0);
    #include <opaque_fragment>
   `)
 }
 mat.customProgramCacheKey=()=> 'cm-cornea-v2'
}

// The strand tangent is the V direction of every ribbon. Evaluate the highlight around
// this axis, independent of how the ribbon turns towards the eye.
export function hairMaterial(mat){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 _groomflow; varying vec3 vComb;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vComb=normalMatrix*_groomflow;')
  shader.fragmentShader='varying vec3 vComb;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
    vec3 Tdir=normalize(vComb);
    vec3 Vdir=normalize(vViewPosition);
    vec3 Ndir=normal*faceDirection;
    if(dot(Vdir,Ndir)<-.25)Ndir=-Ndir;
    float fiber=texture2D(map,vMapUv).g;
    float perturb=(fiber-.36)*.175;
    float k=clamp(.48+fiber*.93,.41,1.45);
    vec3 aniso=vec3(0.);
    #if NUM_DIR_LIGHTS > 0
    for(int i=0;i<NUM_DIR_LIGHTS;i++){
      vec3 lightDir=directionalLights[i].direction;
      vec3 halfway=normalize(lightDir+Vdir);
      float comb=dot(Tdir,halfway);
      float off=comb+.12*dot(Ndir,halfway)+perturb;
      float narrow=exp(-off*off*78.);
      float broad=exp(-pow2(comb-.20+.6*perturb)*25.);
      float amount=.26+.74*smoothstep(-.34,.98,dot(Ndir,lightDir));
      aniso+=directionalLights[i].color*(narrow*vec3(.034,.032,.031)+broad*vec3(.0084,.0062,.0059))*amount;
    }
    #endif
    float oc=clamp(.51+dot(totalDiffuse,vec3(7.,17.,7.)),.48,1.);
    outgoingLight=(totalDiffuse*.91+vec3(.0021,.0016,.00145))*k+aniso*oc*(.27+1.26*fiber);
    #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=> 'cm-wet-locks-v2'
}
