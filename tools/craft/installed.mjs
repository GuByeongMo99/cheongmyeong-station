// Inspect actual registrations in the shipped scene. Alternate views can
// intentionally contain the same radio on the quay. Count that physical
// placement once and reject exact duplicates inside any one scene.
import {poses} from './views.mjs';
import {open} from './probe.mjs';
import {shipParts} from '../../src/equipment/launch-gear.mjs';
import {digest,json} from './io.mjs';
import assert from 'node:assert/strict';

const [file='index.html',target='.work/craft/installed.json',mode='native',fallback='']=process.argv.slice(2);
const html=digest(file),ship=[];
shipParts((id,matrix)=>ship.push({id,expected:matrix.toArray()}));
const keys=['stop0','floodgate','train','whiteout','lowFlood','blocks','estate','helm','pierSun','pontoons','desk'];
const views=Object.fromEntries(keys.map(k=>[k,poses[k]]));
assert.ok(Object.values(views).every(Boolean));
async function examine(disable){
  const {page,browser,info,errors}=await open(file,1280,720,mode,fallback?['--disable-webgl-extensions='+fallback]:[],disable?()=>{
    Object.defineProperty(globalThis,'Worker',{value:undefined});
  }:null);
  try{
    const details=await page.evaluate(async({ship,views})=>{
      const {a,gl,valley}=testView;
      const boat=valley.boat,rows=[],models={},hashes=new WeakMap();
      async function hash(array){
        if(hashes.has(array))return hashes.get(array);
        const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',array));
        const value=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
        hashes.set(array,value);
        return value;
      }
      // Compare every placed instance with the first one for its model ID,
      // and then record the actual buffers for the independent offline audit.
      async function placed(scene,{id,mesh,row}){
        if(!mesh.parent||!mesh.matrix.determinant())throw Error('Unattached '+id);
        const attrs=row[0].attributes;
        const buffers={};
        for(const [name,v] of Object.entries(attrs)){
          if(name==='visibility')continue; // unique to one installation
          if(row.some(g=>g.attributes[name]!==v))throw Error('Separate '+name+' for '+id);
          buffers[name]=await hash(v.array);
        }
        const indices=await Promise.all(row.map(g=>hash(g.index.array)));
        const entry={buffers,indices};
        if(models[id]&&JSON.stringify(models[id])!==JSON.stringify(entry))throw Error('Inconsistent geometry '+id);
        models[id]=entry;
        rows.push({scene,id,matrix:mesh.matrix.toArray()});
      }
      for(const e of a.props.gear.list)await placed('station',e);
      for(const e of boat.dockside.list)await placed('wharf',e);
      const fittings=boat.ship.children.filter(m=>m.geometry?.attributes.alloy);
      if(fittings.length!==ship.length)throw Error('Missing hardware on the launch');
      for(const [j,{id,expected}]of ship.entries()){
        const mesh=fittings[j];
        if(mesh.matrix.elements.some((x,i)=>Math.abs(expected[i]-x)>1e-6))throw Error('Boat pivot '+id);
        const aboard=boat.aboard.list[j];
        if(!aboard||aboard.id!==id||aboard.mesh!==mesh)throw Error('Wrong model at '+id);
        await placed('launch',aboard);
      }
      const {u,w,h,draw}=testView;
      const captures={};
      for(const [name,pose]of Object.entries(views)){
        testView.pose(pose);draw();draw();
        const pixels=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        captures[name]=await hash(pixels);
      }
      const fields={contact:await hash(u.breachMap.value.image.data),ground:await hash(u.groundTex.value.image.data)};
      return {models,rows,fields,captures,assembly:a.assembly,error:gl.getError(),lost:gl.isContextLost()};
    },{ship,views});
    assert.deepEqual(errors,[]);
    assert.equal(html,digest(file));
    assert.ok(!details.error&&!details.lost);
    return {html,info,...details};
  }finally{await browser.close()}
}
const scene=await examine(false);
const alternate=await examine(true);
assert.deepEqual(alternate.assembly,[]);
for(const key of ['models','rows','fields','captures','info'])assert.deepEqual(scene[key],alternate[key],key);
const {fields,captures,assembly}=alternate;
json(target,{...scene,fallback:{fields,captures,assembly}});
console.log('scene',Object.keys(scene.models).length,'registered models',scene.rows.length,'transforms');
console.log('same',keys.length,'framebuffers with and without workers',scene.assembly);
