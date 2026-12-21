import * as T from 'three';

// The HDR buffer already holds metric range in alpha for both lenses.
// Read just 121 visibility flags asynchronously, once on acquiring a
// subject. A railing can cross a photograph, a concrete wall cannot.
export function sightMeter(renderer,target,camera,flat){
  const size=11,scene=new T.Scene();
  const meter=new T.WebGLRenderTarget(size,size,{depthBuffer:false});
  const frame=new T.Vector4(),depth={value:0};
  const shader=new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},frame:{value:frame},depth},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 p;
    uniform vec4 frame;
    void main(){
      p=frame.xy+position.xy*frame.zw;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
    fragmentShader:`varying vec2 p;
    uniform sampler2D image;
    uniform float depth;
    void main(){
      float distanceToScene=texture2D(image,p).a;
      gl_FragColor=vec4(step(depth,distanceToScene),0.,0.,1.);
    }`
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  const anchor=new T.Vector3();
  async function measure(at,radius,tolerance){
    anchor.fromArray(at);
    const range=anchor.distanceTo(camera.position);
    depth.value=range-tolerance;
    const r=Math.min(.064,.5*camera.projectionMatrix.elements[5]*radius/range);
    anchor.project(camera);
    frame.set(.5+.5*anchor.x,.5+.5*anchor.y,r/camera.aspect,r);
    render();
    const samples=new Uint8Array(size*size*4);
    await renderer.readRenderTargetPixelsAsync(meter,0,0,size,size,samples);
    let good=0;
    for(let i=0;i<samples.length;i+=4)if(samples[i]>127)good++;
    return good>=size*size*.54;
  }
  function render(){
    const last=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(meter);
      renderer.render(scene,flat);
    }finally{renderer.setRenderTarget(last)}
  }
  return {scene,measure,prime:render};
}
