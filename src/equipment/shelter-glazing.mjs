import {paneLight} from './pane-light.mjs';
import * as T from 'three';
import air from '../shaders/estuary-air.glsl';
import {QUAY as Q} from '../scene/quay-plan.mjs';

// Local coordinates run along the actual glazing bars. The fracture rings
// can be concave; the tessellator never spans a missing corner. A single
// optical surface plus a real 19 mm exposed edge avoids double transmission.
const incline=Math.atan(3.97/7.8);
const c=Math.cos(incline),s=Math.sin(incline),pitch=1.157/c;
const x0=-18.86,y0=8.034+1.81*3.97/7.8;
export function roofPanes(){
  const pts=[],index=[],uv=[],kind=[];
  function point(x,d,h,type,u,v){
    pts.push(x0-c*d+s*h,y0+s*d+c*h,-Q.axis-x);
    kind.push(type);uv.push(u,v);
    return kind.length-1;
  }
  function pane(x,run,width,path,lift=0){
    const d=run*pitch+.043;
    const at=(u,v,h,type)=>point(x+u*width,d+v,h+lift*v,type,u,v);
    const outline=path.map(([x,z])=>new T.Vector2(x,z));
    const triangles=T.ShapeUtils.triangulateShape(outline,[]);
    const row=path.map(([u,v])=>at(u,v,.227,0));
    for(const t of triangles)index.push(row[t[0]],row[t[1]],row[t[2]]);
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length];
      const k=at(...a,.217,1);
      at(...a,.236,1);at(...b,.236,1);at(...b,.217,1);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  for(const side of [-1,1])for(const j of [0,1,3]){
    if(j===3&&side>0)continue;
    const x=side*1.617,p=pitch-.086;
    const outline=side<0&&j===1?
      [[-.5,0],[.5,0],[.5,.38],[.291,.561],[.347,.603],[.134,.93],[.32,.953],[.5,1.12],[.5,p],[-.5,p]]:
      side>0&&j===0?
      [[-.5,0],[.5,0],[.5,p],[-.23,p],[-.274,p-.092],[-.323,p-.083],[-.5,p-.345]]:
      [[-.5,0],[.5,0],[.5,p],[-.5,p]];
    pane(x,j,.943,outline);
  }
  pane(-.502,2,1.04,[[-.5,0],[.5,0],[.5,.128],[.43,.134],[.293,.317],[.177,.196],
    [.093,.143],[-.298,.401],[-.248,.229],[-.386,.168],[-.443,.186],[-.5,.151]],-.086);
  pane(-1.608,4,.89,[[-.5,0],[.5,0],[.5,.062],[.178,.171],[.21,.229],[.072,.252],
    [-.234,.682],[-.294,.586],[-.5,.692]],-.108);
  pane(1.506,3,.898,[[-.5,0],[.5,0],[.5,.611],[.343,.317],[.266,.361],[.018,.144],[-.27,.089],[-.5,.106]]);
  pane(.42,1,.717,[[-.5,0],[.5,0],[.5,.269],[.436,.222],[.322,.353],[.261,.274],
    [.093,.482],[-.136,.403],[-.165,.423],[-.356,.129],[-.5,.235]],.058);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('edge',new T.Float32BufferAttribute(kind,1));
  g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

export function canopyGlass(u){
  // Reserve alpha for the distance of the opaque background so that haze,
  // depth and reprojection see the skyline behind the thin sheet.
  const m=new T.ShaderMaterial({name:'계단 채광지붕 유리',uniforms:u,glslVersion:T.GLSL3,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      in float edge;
      out vec3 P;
      out vec2 st;
      flat out float border;
      void main(){
        P=position;st=uv;border=edge;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:air+paneLight+`
      uniform sampler2D weatherTex;
      uniform int passID,stage;
      uniform bool clayView;
      uniform vec3 sun;
      in vec3 P;
      in vec2 st;
      flat in float border;
      out vec4 frag;
      void main(){
        if(passID==2||passID==3)discard;
        vec3 e=normalize(cameraPosition-P);
        vec3 n=normalize(cross(dFdx(P),dFdy(P)));
        if(dot(n,e)<0.)n=-n;
        vec2 q=P.zx;
        vec4 stain=texture(weatherTex,q*1.84);
        vec4 flow=texture(weatherTex,q*vec2(4.37,.362)+.027*stain.ra);
        vec4 grit=texture(weatherTex,q*32.1);
        float edge=1.-smoothstep(.003,.084,min(.5-abs(st.x),min(st.y,1.213-st.y)));
        float scale=.416*flow.b+.33*stain.g+.184*grit.r+.164*edge+.074*flow.r;
        float dirt=smoothstep(.374,.762,scale);
        n=normalize(n+.064*(stain.rgb-.5)+.027*(grit.rgb-.5));
        vec3 ray=reflect(-e,n);
        float f=pow(max(0.,1.-abs(dot(n,e))),4.);
        vec3 ambient=estuaryHorizon(ray)*(.14+.34*max(0.,ray.y));
        vec3 window=mix(vec3(.069,.134,.131),ambient,.318+.619*f);
        window=mix(window,vec3(.185,.151,.102)*(.37+stain.r),dirt*.824);
        float g=pow(max(0.,dot(mix(sun,west,dusk),ray)),61.);
        window*=.77*layers.y+.23*layers.z;
        window+=vec3(.862,.732,.553)*g*layers.x;
        float alpha=.266+.392*dirt+.224*edge+.43*f;
        if(border>.5){
          window=mix(vec3(.058,.111,.089),vec3(.442,.503,.417),clamp(.216+f+stain.g*.611,0.,1.));
          window*=.61*layers.y+.39*layers.z;
          alpha=.93;
        }
        window+=paneScatter(P,n,dirt,border);
        if(stage==2)window=.5+.5*n;
        else if(clayView)window=vec3(.32,.34,.32);
        frag=vec4(window,min(.94,alpha));
      }`});
  const mesh=new T.Mesh(roofPanes(),m);
  mesh.name=m.name;mesh.renderOrder=6;
  return mesh;
}
