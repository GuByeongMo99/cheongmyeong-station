import * as T from 'three';

// A single watertight skin following the centre line. Transport the section's
// axes between adjacent tangents to avoid a twist where a rod goes vertical.
// Coordinates stored in surfaceUV are arc length (m) and turns around the axis.
export function sweep(k,kind,path,radius,shade=1,{sides=9,steps=4,fractured=false,ribs=false,phase=0}={}){
  const nodes=path.map(([x,y,s])=>new T.Vector3(x,y,-s));
  const line=new T.CatmullRomCurve3(nodes,false,'centripetal');
  // The two bars closest to the stairs have actual rolled deformations.
  // Sample them by distance so the spacing stays constant through a bend.
  const count=ribs?4*Math.round(line.getLength()/(radius*1.41)):nodes.length>2?(nodes.length-1)*steps:1;
  const pathPts=ribs?line.getSpacedPoints(count):line.getPoints(count);
  const pitch=4*line.getLength()/count;
  const p=[],norm=[],uv=[],indices=[];
  let old,normal,offset=0;
  const start=line.getTangent(0),end=line.getTangent(1);
  for(let i=0;i<=count;i++){
    const axis=ribs?line.getTangentAt(i/count):line.getTangent(i/count);
    if(i===0){
      normal=new T.Vector3(Math.abs(axis.y)>.94?1:0,Math.abs(axis.y)>.94?0:1,0).cross(axis).normalize();
    }else{
      offset+=pathPts[i].distanceTo(pathPts[i-1]);
      normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(old,axis)).normalize();
    }
    const cross=new T.Vector3().crossVectors(axis,normal).normalize();
    old=axis;
    for(let j=0;j<=sides;j++){
      const turn=j/sides,angle=turn*2*Math.PI;
      const out=normal.clone().multiplyScalar(Math.cos(angle)).addScaledVector(cross,Math.sin(angle));
      const broken=fractured&&i===count;
      const scale=fractured?1+.041*Math.sin(phase+5*angle+offset*68)+.026*Math.cos(3*angle-offset*103):1;
      const cut=broken?radius*(ribs?.39:1)*(.34*Math.sin(phase+angle)+.11*Math.sin(4*angle)):0;
      const dist=Math.min(i,count-i),cap=Math.min(dist/7,1);
      // The chevron meets the casting seams on opposite sides. Fade the
      // axial rake only at a cut end so the shoulder never passes its tip.
      const ridge=ribs&&i%4===2;
      const seam=ribs&&(j===0||j===sides||j===sides/2);
      const rake=ribs?pitch*.387*Math.cos(angle)*cap:0;
      const raised=ribs?Math.max(seam?.092:0,ridge?.143:.0)*cap:0;
      const q=pathPts[i].clone().addScaledVector(out,radius*(scale+raised)*(broken?.89:1)).addScaledVector(axis,cut+rake);
      if(ribs&&!seam)out.addScaledVector(axis,[0,-.287,.013,.32][i%4]*cap).normalize();
      // Use 22 mm in texture space for each complete modelled period.
      const u=ribs?.022*(i/4+(cut+rake)/pitch):offset+cut;
      p.push(...q);norm.push(...out);uv.push(u,turn+(ribs?2:0));
      if(i>0&&j>0){
        const d=i*(sides+1)+j,c=d-1,b=d-sides-1,a=b-1;
        indices.push(a,b,c,b,d,c);
      }
    }
  }
  // Ends deliberately have a hard normal break and their own UVs.
  for(const stop of [false,true]){
    const n=stop?end:start.clone().negate(),base=p.length/3;
    const first=stop?count*(sides+1):0;
    for(let j=0;j<sides;j++){
      const i=(first+j)*3;
      p.push(p[i],p[i+1],p[i+2]);norm.push(...n);uv.push(stop?offset:0,-1);
      if(j>1)indices.push(base,base+j-(stop?1:0),base+j-(stop?0:1));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setAttribute('surfaceUV',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  k.tag(kind);k.put(g,0,0,0,1,1,1,shade);
  return {line,length:offset};
}
export function ribbed(k,path,radius,shade,phase=0){
  const ribs=radius>=.015&&path.length>=8;
  return sweep(k,'rebar',path,radius,shade,{fractured:true,ribs,sides:radius>=.015?10:8,phase});
}
