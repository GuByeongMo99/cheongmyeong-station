import {paneLight} from './pane-light.mjs';
import * as T from 'three';

// Both public windows. The top remnants break at different points and a
// crack continues into the surviving side leaf. Depth is tested against
// the notices, boards, mullions and stock inside the real kiosk.
export function counterGlass(u){
  const p=[],uv=[],modes=[],index=[];
  for(const sign of [-1,1]){
    const z=-42.107+sign*1.698;
    const emit=(x,y,d,mode)=>{uv.push(x,y);modes.push(mode);p.push(x-4.858,y,z+d);return modes.length-1};
    function panel(nodes){
      const faces=T.ShapeUtils.triangulateShape(nodes.map(a=>new T.Vector2(...a)),[]);
      const ids=nodes.map(([x,y])=>emit(x,y,0,0));
      for(const [a,b,c]of faces)index.push(ids[a],ids[b],ids[c]);
      for(let i=0;i<nodes.length;i++){
        const a=nodes[i],b=nodes[(i+1)%nodes.length];
        const n=emit(...a,-.008,1);emit(...a,.008,1);emit(...b,.008,1);emit(...b,-.008,1);
        index.push(n,n+1,n+2,n,n+2,n+3);
      }
    }
    panel([[-1.098,1.017],[-.464,1.017],[-.464,2.284],[-1.098,2.284]]);
    panel([[.708,1.017],[1.085,1.017],[1.085,2.284],[.708,2.284]]);
    panel(sign>0?[[-.393,2.284],[.635,2.284],[.635,1.891],[.533,2.097],
      [.456,2.151],[.411,2.06],[.269,2.231],[.114,2.211],[-.047,2.118],[-.136,2.14],
      [-.166,2.057],[-.274,2.139],[-.393,1.733]]:
      [[-.393,2.284],[.635,2.284],[.635,2.125],[.344,2.223],[.321,2.194],[.248,2.21],
        [.153,2.177],[-.143,1.876],[-.18,2.029],[-.229,2.113],[-.323,1.744],[-.393,1.891]]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('edge',new T.Float32BufferAttribute(modes,1));
  g.setIndex(index);g.computeBoundingSphere();g.computeBoundingBox();
  const m=new T.ShaderMaterial({uniforms:u,glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      in float edge;
      out vec3 P;
      out vec2 st;
      flat out float rim;
      void main(){
        st=uv;P=position;rim=edge;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:paneLight+`
      in vec3 P;
      in vec2 st;
      flat in float rim;
      uniform sampler2D weatherTex;
      uniform bool clayView;
      uniform int passID,stage;
      out vec4 frag;
      float hair(vec2 a,vec2 b){
        vec2 v=b-a,d=st-a;return length(d-v*clamp(dot(v,d)/dot(v,v),0.,1.));
      }
      void main(){
        if(passID==2||passID==3)discard;
        vec3 eye=normalize(cameraPosition-P);
        vec4 broad=texture(weatherTex,vec2(.67,.51)*st);
        vec2 warp=.064*broad.gr+.012*broad.bb;
        vec4 dirt=texture(weatherTex,st*1.036+warp);
        vec4 flow=texture(weatherTex,st*vec2(2.528,.176)+warp*.719);
        vec3 n=normalize(vec3(.037*(flow.rg-.5)+.06*(dirt.rg-.5),sign(eye.z)));
        vec3 r=reflect(-eye,n);
        float dirtiness=smoothstep(.113,.85,dirt.r*.321+broad.r*.155+flow.g*.214+dirt.g*.17+flow.b*.061+dirt.a*.079);
        float fw=clamp(fwidth(st.y),.0003,.016);
        vec2 j=vec2(-.749,1.777);
        float dist=min(hair(j,vec2(-.814,1.412)),hair(vec2(-.814,1.412),vec2(-1.104,1.281)));
        dist=min(dist,min(hair(j,vec2(-.581,1.925)),hair(j,vec2(-.781,1.932))));
        dist=min(dist,min(hair(vec2(-.581,1.925),vec2(-.442,1.97)),hair(vec2(-.781,1.932),vec2(-.804,1.965))));
        float fissure=(1.-smoothstep(.0003,.001+fw,dist))*(1.-smoothstep(.003,.011,fw));
        float edge=1.-smoothstep(.0,.114,min(st.y-1.017,2.284-st.y));
        dirtiness+=.24*edge;
        float graze=pow(max(0.,1.-abs(dot(n,eye))),3.);
        float strength=.106+.247*dirtiness+.188*edge+.223*graze;
        float glow=(1.-smoothstep(.077,.161,abs(r.y-.266-.31*r.x)))*smoothstep(-.2,.24,r.x);
        vec3 color=mix(vec3(.008,.016,.024),vec3(.067,.071,.06),dirtiness)*(.329*layers.y+.487*layers.z);
        color+=vec3(.117,.112,.089)*glow*layers.z;
        float chip=max(rim,fissure);
        color=mix(color,vec3(.11,.136,.119)*(.42*layers.y+.58*layers.z),chip);
        color+=paneScatter(P,n,dirtiness,chip);
        if(clayView)color=vec3(.27);
        if(stage==2)color=n*.5+.5;
        frag=vec4(color,min(.937,strength+.571*chip));
      }`});
  const mesh=new T.Mesh(g,m);mesh.name='배급소 창구  /  남은 유리';mesh.renderOrder=7;
  return mesh;
}
