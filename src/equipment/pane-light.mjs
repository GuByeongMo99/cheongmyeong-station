// Only surface defects scatter the flashlight on a thin pane. Test against
// the same depth as the opaque fittings, leaving the HDR depth channel intact.
export const paneLight=`
  uniform vec3 layers,torchOrigin,torchDir;
  uniform sampler2D shadowTex;
  uniform float intensity;
  uniform bool lampOn;
  uniform mat4 torchVP;
  vec3 paneScatter(vec3 pt,vec3 normal,float dirt,float chip){
    if(!lampOn)return vec3(0.);
    vec3 d=torchOrigin-pt;
    float cone=smoothstep(.905,.991,-dot(normalize(d),torchDir));
    if(cone<=.01)return vec3(0.);
    vec4 h=torchVP*vec4(pt+.001*(dot(d,normal)<0.?-normal:normal),1.);
    if(h.w<.041)return vec3(0.);
    vec3 samplePos=h.xyz/h.w*.5+.5;
    if(any(greaterThan(abs(samplePos-.5),vec3(.5))))return vec3(0.);
    float light=step(samplePos.z-.00012,textureLod(shadowTex,samplePos.xy,0.).r);
    return vec3(.97,.943,.884)*(.009+dirt*.0074+chip*.033)*light*cone*intensity/(.61+dot(d,d));
  }
`;
