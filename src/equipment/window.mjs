import {paneLight} from './pane-light.mjs';
import * as T from 'three';
// A fractured pane in the movable door. Its cut edge follows the actual
// polygon. Transparent fragments leave the HDR distance channel alone.
export function splinter(frame,u,table){
  const rim=[[-68,-174],[68,-174],[68,174],[-68,174],[-68,145],[-54,117],[-49,120],[-31,91],[-34,83],[-14,60],[5,52],[16,21],[25,13],
    [27,-14],[39,-38],[28,-34],[24,-56],[9,-69],[3,-85],[-29,-117],[-45,-122],[-68,-104]];
  const shape=new T.Shape(rim.map(p=>new T.Vector2(...p)));
  const g=table?new T.ShapeGeometry(shape):paneGlass(shape,rim);
  const material=new T.ShaderMaterial({
    uniforms:u,
    glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`out vec3 P,N;out vec2 q;flat out float edgeFlag;void main(){
      edgeFlag=1.-abs(normal.z);
      vec4 wp=modelMatrix*vec4(position,1.);
      P=wp.xyz;N=normalize(mat3(modelMatrix)*normal);q=position.xy;
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
    fragmentShader:(table?'#define TABLE\n':paneLight)+`
      uniform sampler2D weatherTex;
      uniform bool clayView;
      uniform int passID;
      in vec2 q;in vec3 P,N;flat in float edgeFlag;
      out vec4 frag;
      float line(vec2 a,vec2 b){
        vec2 d=q-a,l=b-a;
        return length(d-l*clamp(dot(d,l)/dot(l,l),0.,1.));
      }
      void main(){
        if(passID==2||passID==3)discard;
        vec3 V=normalize(cameraPosition-P);
        vec3 R=reflect(-V,normalize(N));
        vec4 smudge=texture(weatherTex,q*.00185);
        vec2 drift=.055*smudge.gr+.021*smudge.bb;
        vec4 dirt=texture(weatherTex,q*.00381+drift);
        vec4 fine=texture(weatherTex,mat2(.69,.72,-.72,.69)*q*.01531+drift*.7);
        vec4 runs=texture(weatherTex,q*vec2(.0069,.0007)+.71*drift);
        float edge=min(68.-abs(q.x),174.-abs(q.y));
        float cloud=.163*dirt.r+.233*dirt.g+.143*runs.g+.201*fine.g+.122*fine.b+.138*smudge.a;
        float scuff=smoothstep(.273,.819,cloud+.198*(1.-smoothstep(.0,12.,edge)));
        float crack=1.-smoothstep(.07,.63,min(min(line(vec2(-30,88),vec2(-9,107)),line(vec2(-9,107),vec2(2,137))),
          min(line(vec2(-9,107),vec2(22,116)),line(vec2(7,-82),vec2(36,-116)))));
        float F=pow(max(0.,1.-abs(dot(normalize(N),V))),3.);
        float stripe=smoothstep(.22,.31,R.y)-smoothstep(.66,.74,R.y);
        float r=clamp(.26+stripe*.28+scuff*.26+crack*.8+F*.23,0.,1.);
        vec3 c=mix(vec3(.091,.137,.133),vec3(.584,.669,.694),r);
        float alpha=.17+.286*scuff+F*.41+.27*stripe;
        #ifndef TABLE
          float pix=max(.01,length(fwidth(q)));
          float hair=min(line(vec2(2,137),vec2(1,154)),line(vec2(1,154),vec2(-9,173)));
          hair=min(hair,min(line(vec2(36,-116),vec2(45,-121)),line(vec2(45,-121),vec2(60,-157))));
          hair=min(hair,min(line(vec2(36,-116),vec2(28,-147)),line(vec2(28,-147),vec2(38,-174))));
          float shard=1.-smoothstep(.03,.24+.318*pix,hair);
          crack=max(edgeFlag,max(crack,shard*.817)*(1.-smoothstep(.87,4.,pix)));
          c=mix(vec3(.019,.032,.029),vec3(.114,.139,.139),r);
          c=mix(c,vec3(.297,.36,.352),crack*.738);
          c*=.397*layers.y+.603*layers.z;
          c+=paneScatter(P,normalize(N),scuff,crack)*.584;
          alpha=.143+.187*scuff+F*.48+.165*stripe;
        #endif
        if(clayView){c=vec3(.477);alpha=.84;}
        frag=vec4(c,min(.94,alpha+crack));
        #ifdef TABLE
          frag=linearToOutputTexel(frag);
        #endif
      }`
  });
  const pane=new T.Mesh(g,material);
  pane.name='깨진 보호창';
  const pivot=new T.Group();pivot.position.set(.188,-.014,.119);pivot.rotation.y=2.279;
  frame.add(pivot);pivot.add(pane);
  pane.position.set(-.085,0,.003);pane.scale.setScalar(.001);
  return pane;
}

// Single optical layer plus the real 3.2 mm cut, not two blended faces.
function paneGlass(shape,rim){
  const original=new T.ShapeGeometry(shape).toNonIndexed();
  const p=Array.from(original.attributes.position.array);
  const n=Array.from(original.attributes.normal.array);
  for(let i=4;i<rim.length-1;i++){
    const a=rim[i],b=rim[i+1];
    const u=a[1]-b[1],v=b[0]-a[0],d=Math.hypot(u,v);
    for(const [point,z] of [[a,-1],[b,-1],[b,1],[a,-1],[b,1],[a,1]]){
      p.push(...point,z*1.6);n.push(u/d,v/d,0);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g;
}
