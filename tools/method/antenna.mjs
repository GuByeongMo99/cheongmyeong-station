// Compare the archived game indices with a sparse connected replacement.
// Shared by the 0.7 teaching viewer and the 0.8 game build.
import * as T from 'three';
import assert from 'node:assert/strict';
export function antenna(id,g,levels,{inspectGeometry,uncoveredSpans,bridgeRings}){
  const feature=g.attributes.shaft,radio=id==='harbour';
  const lists=Array.from({length:radio?4:1},()=>[]);
  for(let j=0;j<feature.count;j++)if(feature.getX(j)>0)lists[feature.getX(j)-1].push(j);
  let rings;
  if(radio){
    assert.deepEqual(lists.map(a=>a.length),[80,80,80,80]);
    rings=[...lists.map(a=>a.slice(0,16)),lists[3].slice(32,48)];
  }else{
    assert.equal(lists[0].length,31*15);
    // The duplicated UV seam in the source counts as one angular sample.
    rings=[0,8,15,22,30].map(j=>lists[0].slice(15*j,15*j+14));
  }
  const include=(g,i,j,k)=>[i,j,k].every(v=>feature.getX(v)>0);
  const cfg=radio?{from:.252,to:.654,tolerance:.002,include}:{from:.300,to:.508,tolerance:.002,include};
  const part=g.attributes.partNumber;
  const start=part.array.indexOf(10);
  const socket=Array.from({length:24},(_,i)=>start+i);
  assert.ok(socket.every(i=>Math.abs(g.attributes.position.getY(i)-(radio?.230:.240))<1e-5));
  // Replace redundant straight samples with a ring ON the foot. Sky gaps
  // that are subpixel in-game can still be seen during magnified review.
  const terminal={from:radio?.231:.241,to:radio?.664:.514,tolerance:.002,
    include:(g,a,b,c)=>[a,b,c].every(v=>part.getX(v)===10)};
  function guardRing(r){
    const p=g.attributes.position;
    const cx=r.reduce((sum,i)=>sum+p.getX(i),0)/r.length;
    const cz=r.reduce((sum,i)=>sum+p.getZ(i),0)/r.length;
    const x=i=>p.getX(i)-cx,z=i=>cz-p.getZ(i);
    if(x(r[0])*z(r[1])-x(r[1])*z(r[0])<0)r=r.slice().reverse();
    const t=r.map(i=>Math.atan2(z(i),x(i)));
    const begin=t.reduce((k,v,i)=>Math.abs(v)<Math.abs(t[k])?i:k,0);
    return r.slice(begin).concat(r.slice(0,begin));
  }
  const reinforced=radio?[socket,rings[0],rings[1],rings[3],rings[4]]:
     [socket,guardRing(rings[0]),guardRing(rings[2]),guardRing(rings[3]),guardRing(rings[4])];
  const bridge=bridgeRings(rings,radio?4:5);
  const extended=bridgeRings(reinforced,radio?4:5);
  const p=g.attributes.position,n=g.attributes.normal;
  const read=(a,i)=>new T.Vector3().fromBufferAttribute(a,i);
  for(const path of [bridge,extended])for(let i=0;i<path.length;i+=3){
    const [a,b,c]=path.slice(i,i+3);
    const normal=read(p,b).sub(read(p,a)).cross(read(p,c).sub(read(p,a)));
    assert.ok(normal.dot(read(n,a).add(read(n,b)).add(read(n,c)))>0,id+' face winding');
  }
  const fixes=[],record=[];
  for(const [level,mesh] of levels.entries()){
    const before=uncoveredSpans(mesh,cfg),mount=uncoveredSpans(mesh,terminal);
    const count=mesh.index.count/3;
    if(!before.length&&!mount.length){
      record.push({level,count,before,after:[],newCount:count});fixes.push(null);continue;
    }
    const index=[],a=mesh.index.array;
    for(let i=0;i<a.length;i+=3){
      const tri=[a[i],a[i+1],a[i+2]];
      if(!tri.some(v=>feature.getX(v)>0))index.push(...tri);
    }
    const guarded=mount.some(([y])=>y<cfg.from);
    index.push(...(guarded?extended:bridge));
    const patched=new T.BufferGeometry();
    patched.attributes={...g.attributes};patched.setIndex(index);
    const after=uncoveredSpans(patched,terminal);
    assert.deepEqual(uncoveredSpans(patched,cfg),[],id+' pole');
    const check=inspectGeometry(patched);
    const data=patched.index.array;
    assert.deepEqual(after,[],id+' incomplete rod');
    assert.ok(Math.abs(check.triangles-count)<100);
    fixes.push({bytes:Buffer.from(data.buffer,data.byteOffset,data.byteLength).toString('base64'),size:data.BYTES_PER_ELEMENT});
    record.push({level,count,before,mount,guarded,after,newCount:check.triangles});
  }
  return {fixes,record};
}
