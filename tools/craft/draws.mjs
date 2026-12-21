// Inspect actual WebGL submissions including the hand lamp and reflections.
// Do not enable this instrumentation when measuring frame time.
import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {STOPS} from '../../src/scene/plan.mjs';
import {SURFACE_VIEWS} from '../../src/scene/quay-plan.mjs';
import {writeFileSync} from 'node:fs';
const [file='.work/finish.html',out='.work/craft/submissions.json',quality='native']=process.argv.slice(2);
const {browser,page,info,errors}=await open(file,1920,1080,quality);
const viewpoints={
 ...Object.fromEntries(['whiteout','strip','panel','pontoons','helm','chain','puddle','rainCover','shopWide','blocks','trainFace','entryKnob'].filter(x=>poses[x]).map(x=>[x,poses[x]])),
 platform:STOPS[0],litFloor:{...STOPS[0],beam:48},stairs:STOPS[4],roof:STOPS[2],breach:STOPS[6],
 dark:{...STOPS[11],beam:48},pool:{...STOPS[13],beam:48},train:{...STOPS[14],beam:48},
 outpost:{...SURFACE_VIEWS[2],power:1,beam:48},above:SURFACE_VIEWS[0],river:SURFACE_VIEWS[1]
};
try{
 const result=await page.evaluate(views=>{
   const {a,r,c,u,torch,drops,valley,draw,gl}=testView;
   const entries=a.props?.gear?.list||[],objects=new Map(entries.map(x=>[x.mesh,x]));
   const stats={},original=r.renderBufferDirect;
   const measure=()=>({tri:r.info.render.triangles,calls:r.info.render.calls});
   let table=[];
   r.info.autoReset=false;
   r.renderBufferDirect=function(camera,scene,g,m,object,group){
     const part=objects.get(object);
     const pass=camera===c?'eye':camera===a.mirror.mirror?'mirror':camera.isOrthographicCamera?'post':
       u.passID.value===2?'lamp':u.passID.value===3?'cube':u.passID.value===4?'riverMirror':'out';
     const before=measure();
     const result=original.apply(r,arguments),after=measure();
     if(after.calls===before.calls)return result;
     const batch=object.isBatchedMesh;
     table.push({pass,name:part?.id||object.name||g.name||m.name||'-',kind:part?'gear':batch?'batch':
       object.isInstancedMesh?'instances':m.name||'-',lod:part?.row.indexOf(g)??null,
       tri:after.tri-before.tri,calls:after.calls-before.calls});
     return result;
   };
   for(const [id,pose] of Object.entries(views)){
     table=[];testView.pose(pose);draw();draw();
     table=[];r.info.reset();c.position.x+=.00273;c.rotation.y+=.00012;c.updateMatrixWorld();draw();
     const check=measure(),passes={};
     for(const row of table){
       const item=passes[row.pass]??={tri:0,calls:0,models:{}},cat=item.models[row.kind]??={tri:0,calls:0};
       item.tri+=row.tri;item.calls+=row.calls;cat.tri+=row.tri;cat.calls+=row.calls;
     }
     stats[id]={check,passes,table};table=[];
     if(gl.getError())throw Error('GL error on '+id);
   }
   const gear=entries.map(({id,row,box,center,feature,radius})=>({id,size:row.map(g=>g.index.count/3),box:box.toJSON?.()||box,center,feature,radius}));
   return {stats,gear,gpu:r.info.memory,resources:r.info.programs.length,extensions:gl.getSupportedExtensions(),features:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),startup:performance.now()};
 },viewpoints);
 if(errors.length)throw Error(errors.join(' '));
 writeFileSync(out,JSON.stringify({info,...result},null,2)+'\n');
 for(const [name,{check}] of Object.entries(result.stats))console.log(name,check.tri,check.calls);
}finally{await browser.close()}
