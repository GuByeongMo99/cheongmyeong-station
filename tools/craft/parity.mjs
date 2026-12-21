// Controlled comparisons between two builds. Pixel differences are measured
// before JPEG compression. Optional crops are for diagnosis, never the score.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {open} from './probe.mjs';
import {poses,list} from './views.mjs';
const [base,file,dir='.work/craft/diff',pick='issues,station',width='1280',mode='native']=process.argv.slice(2);
const w=Number(width),h=Math.round(w*9/16);
const standalone=process.argv.includes('--individual');
// Exercise the installed fallback on hardware that normally accepts
// WEBGL_multi_draw. All other capabilities and rendering state stay put.
function individualMeshes(){
  const proto=WebGL2RenderingContext.prototype;
  const extension=proto.getExtension,supported=proto.getSupportedExtensions;
  proto.getExtension=function(key){
    return String(key).toLowerCase()==='webgl_multi_draw'?null:extension.call(this,key);
  };
  proto.getSupportedExtensions=function(){
    return supported.call(this)?.filter(name=>name.toLowerCase()!=='webgl_multi_draw')??null;
  };
}
// Closed, raised and partly rolled slats pierce the headbox differently.
// Check the clipping limit diagonally too, with and without the torch.
if(pick==='shutters'){
  for(const [id,lens]of Object.entries({door:poses.floodgate,bay:poses.gatePilot,trim:{
    p:[-14.627,6.093,-14.366],look:[-15.726,7.547,-12.801],story:5,zoom:1.55
  }}))for(const gate of [0,.0001,.002,.1,.275,.466,.65,.848,.999,1]){
    for(const beam of [0,28])poses['raise-'+id+'-'+gate+'-'+beam]={...lens,gate,beam};
  }
}
const tests=pick==='shutters'?Object.keys(poses).filter(k=>k.startsWith('raise-')):pick==='inside'?Object.keys(poses).filter(k=>!poses[k].boat&&poses[k].p?.[0]>-25):list(pick);
const unknown=tests.filter(id=>!poses[id]);
if(unknown.length)throw Error('Unknown lenses '+unknown.join(', '));
mkdirSync(dir,{recursive:true});
const a=await open(base,w,h,mode);
let b;
try{
  b=await open(file,w,h,mode,[],standalone?individualMeshes:undefined);
  if(standalone){
    const batch=client=>client.page.evaluate(()=>typeof testView.a.props.gear.batch==='function');
    if(!await batch(a)||await batch(b))throw Error('Both station draw methods are required');
  }
  if(a.info.renderer!==b.info.renderer||a.info.w!==b.info.w||a.info.h!==b.info.h)throw Error('Different devices or surfaces');
  const report={info:a.info,mode,base,file,standalone,views:{}};
  for(const id of tests){
    const pose=poses[id];
    if(!pose)throw Error(id);
    const ref=await a.page.evaluate(p=>{
      const t=testView;t.pose(p);t.draw();t.draw();t.ctx.drawImage(t.r.domElement,0,0);
      return t.canvas.toDataURL('image/png');
    },pose);
    const result=await b.page.evaluate(async({p,ref})=>{
      const t=testView,{w,h,ctx}=t;
      const im=new Image();im.src=ref;await im.decode();ctx.drawImage(im,0,0);
      const old=ctx.getImageData(0,0,w,h).data;
      t.pose(p);t.draw();t.draw();ctx.drawImage(t.r.domElement,0,0);
      const now=ctx.getImageData(0,0,w,h).data;
      let l1=0,l2=0,changed=0,strong=0,over=0,worst=0,x0=w,x1=0,y0=h,y1=0;
      const n=w*h;
      const diff=ctx.createImageData(w,h),heat=diff.data;
      for(let i=0;i<n;i++){
        const j=i*4,d=Math.abs(old[j]-now[j])+Math.abs(old[j+1]-now[j+1])+Math.abs(old[j+2]-now[j+2]);
        const c=d/3;
        if(d>15)changed++;
        if(d>60){
          strong++;
          const x=i%w,y=(i/w)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        }
        if(d>180)over++;
        worst=Math.max(worst,c);l1+=c;l2+=c*c;
        heat[j]=old[j]*.21+Math.min(226,c*4);
        heat[j+1]=old[j+1]*.21+Math.min(135,c*.6);
        heat[j+2]=old[j+2]*.21;
        heat[j+3]=255;
      }
      const psnr=l2>0?10*Math.log10(n*65025/l2):null;
      const out={mean:l1/n,psnr,over5:changed/n,over20:strong/n,over60:over/n,worst,bounds:strong?[x0,y0,x1,y1]:null};
      if(strong/n>.001||over/n>.00018){
        out.snapshot=t.canvas.toDataURL('image/jpeg',.982).split(',')[1];ctx.putImageData(diff,0,0);
        out.heat=t.canvas.toDataURL('image/jpeg',.976).split(',')[1];
      }
      if(t.gl.getError())throw Error('GL error');
      return out;
    },{p:pose,ref});
    const {snapshot,heat,...row}=result;
    if(snapshot){
      writeFileSync(join(dir,id+'-a.png'),Buffer.from(ref.split(',')[1],'base64'));
      writeFileSync(join(dir,id+'-b.jpg'),Buffer.from(snapshot,'base64'));
      writeFileSync(join(dir,id+'-d.jpg'),Buffer.from(heat,'base64'));
    }
    report.views[id]=row;
    if(a.errors.length||b.errors.length)throw Error(id+' '+a.errors.concat(b.errors).join(' '));
    console.log(id,row.mean.toFixed(3),(100*row.over20).toFixed(3)+'%',row.psnr?.toFixed(2)??'exact');
  }
  writeFileSync(join(dir,'comparison.json'),JSON.stringify(report,null,2)+'\n');
}finally{await a.browser.close();await b?.browser.close()}
