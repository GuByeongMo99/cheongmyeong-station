import * as T from 'three';
import {seeded} from '../scene/kit.mjs';
import {BORE,xyz} from '../scene/bore-plan.mjs';
import {IMPACTS as DRIPS} from '../scene/ground.mjs';
// Short streaks below the slab and tiny beads returning to the puddle.
// Specks of dust are visible only inside the baked sun volume.
export function particles(u,small){
  const g=new T.BufferGeometry(),p=[],cycle=[],weight=[];
  const r=seeded(282281);
  function add(x,y,z,period,phase,index,power){
    p.push(x,y,z);cycle.push(period,phase,index);weight.push(power);
  }
  for(const [x,z,h,period,phase,power] of DRIPS){
    add(x,h,z,period,phase,0,power);
    for(let i=1;i<8;i++)add(x,h,z,period,phase,i,power*(.46+r()*.6));
  }
  for(let i=0;i<(small?352:1196);i++){
    const x=-6.91+r()*7.69;
    add(x,.18+r()*4.94,-4.69-r()*7.48,13+r()*11,r()*6.28,-1,.36+r()*.659);
  }
  for(let i=0;i<(small?274:651);i++){
    add(...xyz(59.24+r()*5.98,-2.02+r()*4.23,BORE.bed+.45+r()*4.33),12+r()*16,r()*6.28,-1,.29+r()*.67);
  }
  for(const [key,v,n] of [['position',p,3],['cycle',cycle,3],['weight',weight,1]]){
    g.setAttribute(key,new T.Float32BufferAttribute(v,n));
  }
  const material=new T.ShaderMaterial({
    glslVersion:T.GLSL3,uniforms:u,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      precision highp sampler3D;
      uniform float seconds,trackWaterLevel;
      uniform vec3 sun,layers,apertureMin,apertureSize,boreMin,boreSize;
      uniform sampler3D shaftTex;
      uniform bool wet,showLitter;
      in vec3 cycle;
      in float weight;
      out float alpha,elongation;
      void main(){
        vec3 v=position;
        bool tunnel=position.z< -46.;
        float waterY=tunnel?trackWaterLevel:.002;
        float size=0.;
        elongation=1.;
        alpha=0.;
        if(cycle.z<0.){
          float a=seconds*6.283185/cycle.x+cycle.y;
          v+=vec3(.228*sin(a*1.67),.102*sin(a*2.17),.239*cos(a));
          vec3 base=tunnel?boreMin:apertureMin,span=tunnel?boreSize:apertureSize;
          vec3 origin=vec3(v.xz+sun.xz*((base.z+span.z-v.y)/sun.y),v.y);
          vec3 f=(origin-base)/span;
          if(showLitter&&all(lessThan(abs(f-.5),vec3(.5)))){
            float pad=1./float(textureSize(shaftTex,0).z);
            f.z=.5*((tunnel?1.:0.)+clamp(f.z,pad,1.-pad));
            float vis=textureLod(shaftTex,f,0.).x;
            alpha=weight*weight*vis*layers.x*(.099+.096*sin(7.26*a));
          }
          size=weight*.015;
        }else if(wet){
          float age=mod(seconds+cycle.y,cycle.x);
          if(cycle.z==0.){
            float t=sqrt(2.*(position.y-waterY)/9.81)-(cycle.x-age);
            if(t>=0.){
              v.y-=4.905*t*t;
              alpha=weight*.94;
              size=.017+.041*t;
              elongation=2.73+4.06*t;
            }
          }else{
            float speed=.384+.866*weight;
            float y=age*(speed-4.905*age);
            if(y>.0){
              v.y=waterY+y;
              v.xz+=age*vec2(cos(cycle.z*2.4),sin(cycle.z*2.4))*(1.04-weight*.51);
              size=.012;
              alpha=.58*weight;
            }
          }
          alpha*=min(1.,dot(layers,vec3(.36,.36,.28)));
        }
        vec4 h=projectionMatrix*viewMatrix*vec4(v,1.);
        gl_Position=h;
        gl_PointSize=clamp(820.*size/max(.036,h.w),1.2,20.);
        if(alpha<.0003)gl_Position=vec4(-3.,-3.,0.,1.);
      }`,
    fragmentShader:`
      in float alpha,elongation;
      out vec4 frag;
      void main(){
        vec2 a=(gl_PointCoord-.5)*vec2(elongation,1.);
        float factor=1.-smoothstep(.016,.222,dot(a,a));
        vec3 tint=elongation>1.?vec3(.86,.946,.976):vec3(1.73,1.432,.914);
        frag=vec4(tint,factor*alpha);
      }`
  });
  const points=new T.Points(g,material);
  points.frustumCulled=false;
  return points;
}
