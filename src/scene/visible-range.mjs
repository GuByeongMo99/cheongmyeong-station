import {Box3,Vector3} from 'three';

// Reorder only whole, static, opaque batches before their first upload.
// Negative X points out across the water. Work from the station towards
// the far bank so the usual trip over the river draws near surfaces first.
// We keep one indexed draw and change only its first and last face for
// each eye. No uploads when crossing a cell or switching to the mirror.
export function sliceStrip(g,pitch=18,across=23,yStep=42,origin=null){
  if(!g.index||g.index.count<3108||g.groups.length||g.drawRange.start!==0||
     g.drawRange.count<g.index.count||g.attributes.position.isInterleavedBufferAttribute)return null;
  const p=g.attributes.position.array,idx=g.index.array;
  const points=new Vector3(),map=new Map(),bySlot=[];
  const slots=new Uint32Array(idx.length/3);
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const x=Math.floor((p[a]+p[b]+p[c])/(3*pitch));
    const z=Math.floor((p[a+2]+p[b+2]+p[c+2])/(3*across));
    const y=Math.floor((p[a+1]+p[b+1]+p[c+1])/(3*yStep));
    const key=x*4194304+z*2048+y;
    let part=map.get(key);
    if(!part){
      // In the middle of a river, the most useful draw interval is
      // often an angular one. Keep the full-precision bounds for both
      // the water reflection and the main eye. Only the order changes.
      const order=origin?Math.floor(35*Math.atan2((z+.5)*across-origin[1],
        origin[0]-(x+.5)*pitch))*5000+x*11+z:key;
      part={key:order,box:new Box3(),slot:bySlot.length,count:0,from:0,to:0};
      map.set(key,part);bySlot.push(part);
    }
    slots[i/3]=part.slot;
    part.count+=3;
    // A single cable may cross several cells. Include all three corners,
    // even when only its tip is in view and the centroid is well outside.
    part.box.expandByPoint(points.fromArray(p,a));
    part.box.expandByPoint(points.fromArray(p,b));
    part.box.expandByPoint(points.fromArray(p,c));
  }
  if(bySlot.length<2)return null;
  const cells=bySlot.slice().sort((a,b)=>b.key-a.key);
  let start=0;
  for(const c of cells){
    c.from=c.to=start;
    start+=c.count;
    c.box.expandByScalar(.031);
  }
  // Stable within a cell. Retain the original typed index buffer and
  // attribute bindings. The two scratch arrays die after this method.
  const src=idx.slice();
  for(let i=0;i<src.length;i+=3){
    const c=bySlot[slots[i/3]];
    idx[c.to++]=src[i];idx[c.to++]=src[i+1];idx[c.to++]=src[i+2];
  }
  return cells;
}
export function clipStrip(frustum,g,cells){
  if(!cells)return true;
  let first=0,last=cells.length-1;
  while(first<=last&&!frustum.intersectsBox(cells[first].box))first++;
  if(first>last){g.setDrawRange(0,0);return false}
  while(last>first&&!frustum.intersectsBox(cells[last].box))last--;
  g.setDrawRange(cells[first].from,cells[last].to-cells[first].from);
  return true;
}
