import * as T from 'three'
// The station plates are screenshots from this project's own builds.
// The moving portrait is lit and shadowed in real time, independent of the plates.
export const lights={
 neutral:{sky:0xd6e6ff,ground:0xffdbc9,hemi:1.23,key:[0xffebd7,2.56,-3.5,3.4,4.6],fill:[0xe3efff,.54,3,.5,3],rim:[0xd3e5ff,2.1,3,2,-3],shadow:.55,background:0},
 station:{sky:0xc1d8ed,ground:0xffccaf,hemi:.94,key:[0xffdfb1,3.24,-4.15,3.2,2.56],fill:[0xd0e2ef,.68,2,.75,4],rim:[0xffe2a4,4.4,-1.2,2.7,-4],shadow:.65,background:1},
 dusk:{sky:0xd6d6f2,ground:0xf2ae96,hemi:.77,key:[0xffb478,3.16,4.6,1.63,2.24],fill:[0xbecced,.74,-4,1.3,3],rim:[0xffb875,4.1,3,1.7,-4.1],shadow:.59,background:2},
 tunnel:{sky:0x98bbce,ground:0xc09981,hemi:.56,key:[0xceddec,2.34,-2.8,3.8,3.2],fill:[0x9ebbc2,.30,3.5,1.,3.4],rim:[0xf1e8c2,4.7,2.4,1.9,-2.8],shadow:.8,background:3}
}
export async function booth(scene,plates,lights3d){
 const {hemi,key,fill,rim}=lights3d
 const pictures=await Promise.all(plates.map(async url=>{
  const t=await new T.TextureLoader().loadAsync(url)
  t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true
  return t
 }))
 const U={photo:{value:pictures[0]??null},plate:{value:0},aspect:{value:1},film:{value:16/9},orbit:{value:new T.Vector2()},blur:{value:4.4}}
 const m=new T.ShaderMaterial({
  uniforms:U,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,.999,1.);}',
  fragmentShader:/*glsl*/`
   uniform sampler2D photo;
   uniform float aspect,film,blur;
   uniform vec2 orbit;
   uniform int plate;
   varying vec2 uv0;
   vec3 bokeh(vec2 p){
    vec2 s=exp2(blur)/vec2(textureSize(photo,0));
    vec3 c=textureLod(photo,p,blur-.5).rgb;
    for(int i=0;i<10;i++){
     float a=float(i)*2.399963;
     vec2 j=vec2(cos(a),sin(a))*s*sqrt(.1+float(i)*.09);
     c+=textureLod(photo,p+j,blur-.68).rgb;
    }
    return c/11.;
   }
   void main(){
    vec2 d=uv0-.5;
    vec2 p=d*vec2(min(1.,aspect/film),min(1.,film/aspect))*.91+.5+orbit;
    float lit=exp(-2.06*dot(vec2(d.x*aspect+.14,d.y-.04),vec2(d.x*aspect+.14,d.y-.04)));
    float vignette=1.-.63*smoothstep(.06,.82,dot(d,d)*1.87);
    vec3 color=mix(vec3(.011,.015,.016),vec3(.175,.188,.19),lit*.82);
    if(plate>0){
     vec3 src=bokeh(p);
     vec3 daylight=vec3(.89,1.,.99)*src*.91+vec3(.011,.017,.018);
     if(plate==1){
       float sun=exp(-18.*dot(d-vec2(-.22,.33),d-vec2(-.22,.33)));
       color=daylight*.78+sun*vec3(.17,.135,.077);
     }else if(plate==2)color=src*.67+vec3(.024,.013,.012);
     else color=src*vec3(.40,.54,.62)+vec3(.005,.012,.015);
    }
    color*=vignette;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }
  `}
 )
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),m)
 mesh.frustumCulled=false;mesh.renderOrder=-100;scene.add(mesh)
 function direct(a,[c,i,x,y,z]){
   a.color.set(c);a.intensity=i
   a.position.set(x,y,z).normalize().multiplyScalar(6.2)
 }
 let current
 return (mode,w,h,yaw,pitch,height)=>{
   const l=lights[mode]??lights.neutral
   if(current!==mode){
    current=mode
    hemi.color.set(l.sky);hemi.groundColor.set(l.ground);hemi.intensity=l.hemi
    direct(key,l.key);direct(fill,l.fill);direct(rim,l.rim)
    key.shadow.intensity=l.shadow
    const src=pictures[l.background-1]
    U.plate.value=src?l.background:0
    if(src){U.photo.value=src;U.film.value=src.image.width/src.image.height}
   }
   U.aspect.value=w/h
   U.orbit.value.set(-.043*Math.sin(yaw*.01745329),-.028*Math.sin(pitch*.041))
   U.blur.value=3.67+Math.log2(1440/Math.max(680,height))*.6
 }
}
