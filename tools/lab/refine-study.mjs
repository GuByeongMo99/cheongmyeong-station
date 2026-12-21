import assert from 'node:assert/strict';
import {existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {launch,save,read,file,digest} from './driver.mjs';
import {installFocus} from './focus.mjs';
import {generate,details} from './refine-mesh.mjs';
import {installRefine} from './refine.mjs';
const [tag='fitted',adapter='low',scan='enhanced',candidate='21']=process.argv.slice(2);
if(![tag,scan].every(t=>/^[a-z0-9-]+$/.test(t)))throw Error('Bad label');
const dir='.work/lab/'+tag+'-'+adapter;
if(existsSync(dir))throw Error('Use a fresh study name');
const selected=read('.work/lab/'+scan+'-scan.json').rows[Number(candidate)];
const mesh=await generate(selected.plan);
assert.deepEqual(details(mesh),selected.index);
const near=read('.work/lab/selected.json').plan;
const faces=Object.values(selected.index);
const materials=faces.reduce((n,r)=>n+3*r.size*(r.reduced+r.depthFaces),0);
const record={adapter,display:'eco',html:digest(file),script:digest('tools/lab/refine.mjs'),baker:digest('tools/lab/refine-mesh.mjs'),
   study:digest('tools/lab/refine-study.mjs'),focus:digest('tools/lab/focus.mjs'),scan,candidate:Number(candidate),
   selected,near,materials,runs:[],views:{}};
// The existing motion slots below are used for *additional validation only*.
// Neither the field matrix nor the timing path changes. Define these new
// perspectives before inspecting any result from the candidate on this GPU.
function holdout(){
 const p=globalThis.cmSource.poses;
 const variant=(pos,look,zoom,beam)=>({...p.camp,p:pos,look,zoom,beam});
 p.aisle=variant([-1.14,1.59,-42.62],[-4.83,1.45,-41.91],1.12,31);
 p.stairs=variant([-1.78,1.45,-41.33],[-5.41,1.38,-42.48],1.09,31);
 p.panel=variant([-.31,1.64,-41.72],[-4.5,1.38,-42.46],1.25,0);
 p.trainFace=variant([-1.58,1.81,-41.77],[-3.96,1.14,-42.12],1.62,22);
 globalThis.cmValidation={camp:p.camp,cabin:p.aisle,stair:p.stairs,panel:p.panel,track:p.trainFace};
}
const order=['ABDC','BCAD','CDBA','DACB','ACDB','CBAD','BDCA','DABC'];
mkdirSync(dir,{recursive:true});
for(let round=0;round<2;round++){
 const {page,browser,info,check}=await launch(adapter==='low',file,undefined,[holdout,installFocus,installRefine]);
 const run={info,round,start:new Date().toISOString(),blocks:[]};
 try{
  assert.match(info.gpu,adapter==='low'?/Radeon/:/NVIDIA/);
  const points=await page.evaluate(async({mesh,limit,near})=>{
    await cmRefine.load('chosen',mesh,limit);
    window.setArm=letter=>{
      cmFocus.plan=letter==='C'?near:null;
      cmRefine.active=letter==='D'?'chosen':null;
    };
    cmBench.resize('eco');
    for(const l of 'BCD'){setArm(l);cmBench.prime('lod/camp',12)}
    return cmValidation;
  },{mesh,limit:selected.plan.limit,near});
  record.points=points;
  for(const letters of round?order.toReversed():order){
    const block=await page.evaluate(order=>{
      const r={order};
      for(const l of order){setArm(l);r[l]=cmBench.block('lod/camp',l==='A'?'A':'B',12)}
      return r;
    },letters);
    check();run.blocks.push(block);
    console.log(round,letters,...[...'ABCD'].map(k=>block[k].ms.toFixed(3)));
  }
  run.end=new Date().toISOString();record.runs.push(run);
  save(dir+'/partial.json',record);
  if(round===0){
    for(const scene of Object.keys(points)){
      const data=await page.evaluate(scene=>{
        const b=cmBench,id='lod/'+scene,frames=scene==='camp'?[0,1,6,11,14,19,26,31,37,42,47,53,59,63]:[0,1,6,11];
        const at=scene==='camp'?42:6,photos={},quality={};
        for(const l of 'BCD'){
          setArm(l);b.prime(id,12);
          quality[l]=b.compare(id,frames,(a,x,i)=>{if(i===at){if(l==='B')photos.A=a.toBase64();photos[l]=x.toBase64()}});
        }
        b.check();return {frames,at,photos,quality};
      },scene);
      check();const {photos,...detail}=data;record.views[scene]=detail;
      for(const [l,base64] of Object.entries(photos))writeFileSync(dir+'/'+scene+'-'+l+'.rgba',Buffer.from(base64,'base64'));
      console.log('review',scene,...[...'BCD'].map(k=>Math.max(...detail.quality[k].map(q=>q.over20)).toFixed(3)+'%'));
    }
  }
  check();
 }finally{await browser.close()}
}
save(dir+'/records.json',record);
