import * as T from 'three';

// Only select the early-depth shader for materials that have no alpha
// test, moving dial or actual perforations. Water cuts and the station
// shutter have separate runtime restrictions.
export function continuousPaint(g){
  const {alloy,stamp}=g.attributes;
  for(let i=0;i<alloy.count;i++){
    const tag=alloy.getW(i);
    if(tag===11||tag===18||tag===39||tag<20&&stamp.getY(i)>0)return false;
  }
  return true;
}
export function sealedFinish(m){
  return new T.ShaderMaterial({
    name:m.name+' · 불투명',uniforms:m.uniforms,defines:{...m.defines,SEALED_PARTS:1},
    glslVersion:m.glslVersion,side:m.side,vertexShader:m.vertexShader,fragmentShader:m.fragmentShader
  });
}

// A nearby piece can have many layers (cabinet, frame, breakers, glass
// bezels, screws). Submit just its largest opaque triangles first. The
// light, mirror and reduced views have independent visibility and indices.
export function opaqueFaces(source,area=.00025){
  const {position:p,stamp,alloy}=source.attributes;
  const faces=source.index.array,out=[];
  // Equipment uses compact, noninterleaved xyz triples. Walk the same
  // vectors in place before deciding whether the finish needs a hole.
  const pts=p.array,min=4*area*area;
  if(p.itemSize!==3||p.isInterleavedBufferAttribute)throw Error('Expected equipment positions');
  for(let i=0;i<faces.length;i+=3){
    const m=faces[i],n=faces[i+1],o=faces[i+2];
    const j=3*m,k=3*n,l=3*o;
    const x=pts[j],y=pts[j+1],z=pts[j+2];
    const bx=pts[k]-x,by=pts[k+1]-y,bz=pts[k+2]-z;
    const cx=pts[l]-x,cy=pts[l+1]-y,cz=pts[l+2]-z;
    const dx=by*cz-bz*cy,dy=bz*cx-bx*cz,dz=bx*cy-by*cx;
    if(dx*dx+dy*dy+dz*dz<min)continue;
    const id=alloy.getW(m),item=stamp.getY(m);
    // Punched grilles, alpha-tested ink and the moving dial do not have
    // a solid static footprint. A printed enamel face *is* a solid.
    if(id===11||id===18||id===39||(item>0&&id<20))continue;
    out.push(m,n,o);
  }
  return out;
}

export function fittingDepth(gear){
  const depth=new T.ShaderMaterial({
    name:'조립체 깊이',colorWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:0,glslVersion:T.GLSL3,
    vertexShader:`void main(){
      vec3 P=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:'out vec4 unused;void main(){unused=vec4(0.);}'
  });
  const known=new Map();
  function footprint(source,area){
    if(known.has(source))return known.get(source);
    const index=opaqueFaces(source,area);
    let g=null;
    if(index.length>=36){
      g=new T.BufferGeometry();
      g.setAttribute('position',source.attributes.position);
      g.setIndex(index);
      g.boundingBox=source.boundingBox;
      g.boundingSphere=source.boundingSphere;
    }
    known.set(source,g);
    return g;
  }
  for(const entry of gear.list){
    if(entry.id==='curtainDoor'||entry.radius<.157)continue;
    const source=entry.row[0];
    const g=footprint(source,source.userData.structural?.0011:.00025);
    if(!g)continue;
    const seed=new T.Mesh(g,depth);seed.renderOrder=-2;
    seed.visible=false;seed.matrixAutoUpdate=false;
    seed.name='fitting depth';
    entry.mesh.add(seed);entry.depth=seed;
    // Never use the survey hull to occlude an opening in a simplified
    // part. A second seed uses that level's own opaque panel triangles.
    const low=source.userData.structural&&entry.radius>.428?footprint(entry.row[1],.0011):null;
    entry.seeds=[g,low];
  }
}
