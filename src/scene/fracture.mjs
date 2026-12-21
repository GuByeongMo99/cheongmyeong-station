import {triangleAttribute} from '../engine/mesh-stream.mjs';
import {Vector3} from 'three';
import {seeded} from './kit.mjs';
import {P} from './plan.mjs';

// Recover the cut edge of each layer from its side triangles. Distances are
// measured on the wall (s, y), and never from a screen-space depth sample.
// R / G / B store 0..18 cm to the actual tile / bedding / concrete contour.
// A maps contact along the end grain, in (wall depth, s - y).
export function fracture(maps,batch,size,field){
  const point=triangleAttribute(maps.geometry,'position');
  const kind=triangleAttribute(maps.geometry,'surfaceID');
  const band=.18,ppm=size/6;
  const minX=[P.left,P.left-.026,P.left-.055];
  const layer={wall:0,mortar:1,aggregate:2};
  function border(p,q,ch){
    const x=-p.z-4,y=p.y+.24;
    const a=-q.z+p.z,b=q.y-p.y,len=a*a+b*b;
    if(len<1e-8)return;
    const left=Math.max(0,Math.floor((Math.min(x,x+a)-band)*ppm));
    const right=Math.min(size,Math.ceil((Math.max(x,x+a)+band)*ppm));
    const bottom=Math.max(0,Math.floor((Math.min(y,y+b)-band)*ppm));
    const top=Math.min(size,Math.ceil((Math.max(y,y+b)+band)*ppm));
    for(let j=bottom;j<top;j++)for(let i=left;i<right;i++){
      const u=(i+.5)/ppm-x,v=(j+.5)/ppm-y;
      const t=Math.min(1,Math.max(0,(u*a+v*b)/len));
      const distance=Math.sqrt((u-a*t)**2+(v-b*t)**2);
      const index=4*(i+j*size)+ch;
      if(distance<band)field[index]=Math.min(field[index],Math.round(distance*255/band));
    }
  }
  function contact(p,w){
    const x=(P.left-p.x)*size/.58,y=(-p.z-p.y+1.4)*size/11.5;
    const rx=w*size/.58,ry=Math.max(1.22,w*size/9.5);
    for(let j=Math.max(0,Math.floor(y-ry));j<Math.min(size,y+ry);j++){
      for(let i=Math.max(0,Math.floor(x-rx));i<Math.min(size,x+rx);i++){
        const r2=((i+.5-x)/rx)**2+((j+.5-y)/ry)**2;
        if(r2>=1)continue;
        const index=4*(j*size+i)+3;
        field[index]=Math.max(24,Math.round(field[index]*(1-.75*(1-r2)**2)));
      }
    }
  }
  const r=seeded(49786),points=[new Vector3(),new Vector3(),new Vector3()];
  const normal=new Vector3(),d=new Vector3(),e=new Vector3(),p=new Vector3();
  for(let i=0;i<point.count;i+=3){
    const ch=layer[maps.meta.materials[kind.getX(i)]];
    if(ch===undefined)continue;
    for(let j=0;j<3;j++)points[j].fromBufferAttribute(point,i+j);
    const [a,b,c]=points;
    const high=Math.max(a.x,b.x,c.x),low=Math.min(a.x,b.x,c.x);
    if(high>P.left+.0001||low<P.left-.52||high-low<.009)continue;
    if(points.some(v=>v.z> -4.29||v.z< -9.79||v.y>5.285))continue;
    const edge=points.filter(v=>Math.abs(v.x-minX[ch])<.0001);
    if(edge.length===2)border(edge[0],edge[1],ch);
    if(ch!==2||points.some(v=>v.y<.7))continue;
    // Area-uniform gravel, with each centre just INSIDE its supporting
    // triangle. An approximate contour can leave a floating row of stones.
    d.subVectors(b,a);e.subVectors(c,a);normal.crossVectors(d,e);
    const area=.5*normal.length();
    normal.normalize();
    if(normal.y-normal.z<.16)continue;
    const count=Math.floor(area*(size<400?187:448)+r());
    for(let j=0;j<count;j++){
      const u=Math.sqrt(r()),v=r();
      p.copy(a).addScaledVector(d,u*(1-v)).addScaledVector(e,u*v);
      const width=.007+.042*r()**2;
      if(p.x>P.left-.055-width*.58||p.x<P.left-.519+width*.58)continue;
      const shade=.028+.147*r()**1.8;
      contact(p,width*.97);
      p.addScaledVector(normal,-.222*width);
      batch.item('GRIT',p.x,p.y,-p.z,width,width*(.64+.52*r()),width*(.78+.37*r()),
        [shade,shade*.874,shade*(.69+.171*r())],r()*3,r()*6,r()*3);
    }
  }
}
