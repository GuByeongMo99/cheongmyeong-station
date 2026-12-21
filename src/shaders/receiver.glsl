// The three fixed lighting layers are the CPU solutions at this surface.
// Only the handheld lamp uses Three's live lighting calculations.
uniform highp sampler2D diffuseAtlas, formAtlas, contactAtlas, solarAtlas, letters;
uniform vec3 layers,solarTint,skyTint;
uniform float exposure;
centroid varying vec2 vAmbient,vSun,vType;
varying vec4 vRect;
varying vec3 vReflectance;
centroid varying vec2 vNearUV;
varying float backScatter;
float solarCosine(){
    if(any(lessThan(vSun,vec2(0.)))||any(greaterThan(vSun,vec2(1.))))return 0.;
    return texture2D(solarAtlas,(vRect.xy+vSun*vRect.zw)/vec2(textureSize(solarAtlas,0))).r;
}
vec3 baseTone(){
    float ink=0.;
    if(all(greaterThanEqual(vType,vec2(0.)))&&all(lessThanEqual(vType,vec2(1.)))){
        ink=texture2D(letters,vType).a;
    }
    return mix(vReflectance,vec3(.028),ink);
}
vec3 radianceAt(vec3 albedo,vec3 lamp){
    vec2 uv=vAmbient/vec2(textureSize(diffuseAtlas,0));
    vec4 e=texture2D(diffuseAtlas,uv);
    vec4 detail=texture2D(formAtlas,uv);
    vec3 direct=solarTint*solarCosine()*layers.x*backScatter;
    vec3 sky=skyTint*e.a*layers.y;
    vec3 bounce=e.rgb*layers.z;
    vec2 at=vNearUV/vec2(textureSize(contactAtlas,0));
    float local=texture2D(contactAtlas,at).r;
    float visibility=1.;
    if(local<.9999){
        float average=detail.a*detail.a;
        // Replace the low frequency contact response instead of applying it twice.
        visibility=clamp((1.-.99*local*local)/max(.16,1.-.83*average),.10,1.12);
        visibility=pow(visibility,1.48);
    }
    return (direct+(sky+bounce)*visibility)*albedo*exposure+lamp*min(1.,visibility);
}
