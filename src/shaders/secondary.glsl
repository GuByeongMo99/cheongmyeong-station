// Economy only. A small reflection or a torch depth pass does not need
// per-pixel corrosion, decals, parallax or a secondary bounce from every lamp.
// The camera still sees the full station shader, including underneath water.
in vec3 pos;
flat in vec3 clay;
flat in int kind;
flat in vec4 rect;
centroid in vec2 diffuseUV,solarUV,nearUV;
centroid in vec4 lampDiffuse;
uniform sampler2D diffuseAtlas,solarAtlas,contactAtlas;
uniform vec3 skyTint,solarTint,layers;
uniform int passID;
uniform float exposure,waterY;
uniform bool clayView;
out vec4 frag;
void main(){
  if(passID==1&&pos.y<=waterY+.00013)discard;
  if(!clayView){
    if(kind==JOINT||kind==WETMARK)discard;
    if(kind==TACTILE&&pos.y>.0177&&pos.z<1.90&&pos.z> -4.4)discard;
  }
  vec3 albedo=clay;
  if(!clayView){
    if(kind==WALL||kind==COLUMN){
      float stripe=step(.54,pos.y)*(1.-step(1.18,pos.y));
      albedo*=mix(vec3(.70),vec3(.046,.27,.22),stripe);
    }else if(kind==LEAF)albedo*=vec3(.38,.72,.12);
    else if(kind==TACTILE)albedo*=vec3(.71,.49,.13);
    else if(kind==REBAR||kind==BOREPIPE||kind==RAIL)albedo*=vec3(.39,.26,.20);
    else if(kind==BORELINER||kind>=CARBODY)albedo*=.58;
    else albedo*=.64;
  }
  if(passID==2){frag=vec4(albedo,1.);return;}
  vec4 field=diffuseUV.x<0.?lampDiffuse:textureLod(diffuseAtlas,diffuseUV/vec2(textureSize(diffuseAtlas,0)),0.);
  vec3 indirect=field.rgb*layers.z+field.a*skyTint*layers.y;
  float sun=0.;
  if(all(greaterThanEqual(solarUV,vec2(0.)))&&all(lessThanEqual(solarUV,vec2(1.))))
    sun=textureLod(solarAtlas,(rect.xy+solarUV*rect.zw)/vec2(textureSize(solarAtlas,0)),0.).r;
  float local=textureLod(contactAtlas,nearUV/vec2(textureSize(contactAtlas,0)),0.).r;
  float ao=local>.998?1.:max(.17,1.-local*local);
  frag=vec4((indirect*ao+solarTint*sun*layers.x)*albedo*exposure,length(pos-cameraPosition));
}
