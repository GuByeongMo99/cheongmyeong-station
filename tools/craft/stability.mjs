// Fixed-time dolly through user viewpoints. The default 4 mm step
// corresponds to less than a tenth of a pixel on the measured facades.
// Measure the actual display pixels after the HDR pass, not JPEGs.
import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {sha} from './io.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [file='.work/craft/before/index.html',dir='.work/craft/shimmer0',wide='1280',quality='native',N='40',dx='.004']=process.argv.slice(2);
const {browser,page,info,errors}=await open(file,+wide,Math.round(+wide*9/16),quality);
const cases=process.argv.includes('--water')?[
 ['blocks',[.166,.694,.798,.218]],
 ['pontoons',[.419,.184,.531,.158]],
 ['apartments',[.07,.699,.88,.246]],
 ['river',[.47,.812,.49,.121]],
 ['farBank',[.26,.741,.522,.151]]
]:[
 ['tall',[.02,.045,.941,.722]],
 ['blocks',[.03,.23,.646,.319]],
 ['apartments',[.008,.143,.816,.421]],
 ['farBank',[.672,.483,.168,.141]],
 ['rooftop',[.02,.26,.944,.483]],
 ['daytime',[.131,.067,.696,.221]],
 ['estate',[.024,.081,.611,.417]]
];
const report={info,quality,step:Number(dx),frames:+N,regions:{}};
mkdirSync(dir,{recursive:true});
try{
 if(process.env.FAR_TEST)await page.evaluate(f=>{
   const {r,valley}=testView,render=r.render.bind(r);
   r.render=(s,c)=>{if(s===valley.background){c.near=f;c.updateProjectionMatrix()}render(s,c)};
 },Number(process.env.FAR_TEST));
 for(const [id,roi] of cases){
   const sheet=id==='blocks'&&process.argv.includes('--sheet');
   const {png,...summary}=await page.evaluate(({pose:p,roi,N,step,sheet})=>{
     const {gl,c,pose,draw,w,h}=testView;
     const [x,y,width,height]=roi.map((z,i)=>Math.floor(z*(i%2?h:w)));
     const len=width*height,delta=new Uint32Array(256),hist=new Uint32Array(256);
     const previous=new Uint8Array(len),v=new Uint8Array(len),buf=new Uint8Array(4*len);
     // Lossless sheet of the same viewport samples, without a second draw.
     // Store bottom-up WebGL rows as top-down RGB and leave unused cells black.
     let grid,pixels;
     const cells=4,rows=Math.ceil((N+1)/cells);
     if(sheet){
       const canvas=document.createElement('canvas');
       canvas.width=width*cells;canvas.height=height*rows;
       grid=canvas.getContext('2d',{alpha:false});
       pixels=grid.createImageData(width,height);
     }
     let sum=0,loud=0,measurements=0,identical=0,totalEdge=0,frames=[];
     const lastStep=new Int16Array(len),returns=[];
     const xyz=p.p;
     pose(p);draw();
     const right=c.position.clone().set(1,0,0).applyQuaternion(c.quaternion).toArray();
     const shift=right.map(k=>k*step);
     const focalPx=c.projectionMatrix.elements[5]*.5*h;
     for(let f=-1;f<=N;f++){
       const times=Math.max(f,0);
       const a=q=>q.map((z,i)=>z+times*shift[i]);
       pose({...p,p:a(xyz),look:a(p.look)});
       draw();
       gl.readPixels(x,h-height-y,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
       if(sheet&&f>=0){
         const stride=4*width;
         for(let y=0;y<height;y++){
           const j=(height-y-1)*stride;
           pixels.data.set(buf.subarray(j,j+stride),y*stride);
         }
         for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=255;
         grid.putImageData(pixels,(f%cells)*width,Math.floor(f/cells)*height);
       }
       let s=0,m=0,reversed=0;
       for(let i=0;i<len;i++){
         const j=i*4,k=(buf[j]*54+buf[j+1]*183+buf[j+2]*19+128)>>8;
         v[i]=k;
         if(f===0&&i>width&&i%width)totalEdge+=Math.abs(k-v[i-1])+Math.abs(k-v[i-width]);
         const change=k-previous[i],d=Math.abs(change);
         if(f>1&&d>=12&&Math.abs(lastStep[i])>=12&&change*lastStep[i]<0)reversed++;
         lastStep[i]=change;
         s+=d;if(d>=12)m++;
         if(f>0){hist[k]++;delta[d]++}
       }
       if(!f)identical=s/len;
       if(f>0){sum+=s;loud+=m;measurements+=len;frames.push([s/len,m/len])}
       if(f>1)returns.push(reversed);
       previous.set(v);
     }
     const q=(array,t)=>{let s=0;for(let i=0;i<256;i++){s+=array[i];if(s>=t*measurements)return i}};
     return {png:grid?.canvas.toDataURL('image/png').split(',')[1],returns,roi:[x,y,width,height],focalPx,identical,edge:totalEdge/len/2,mean:sum/measurements,flashes:loud,measurements,
       percent:100*loud/measurements,delta99:q(delta,.99),delta999:q(delta,.999),range:[q(hist,.025),q(hist,.975)],frames,err:gl.getError()};
   },{pose:poses[id],roi,N:+N,step:report.step,sheet});
   if(errors.length||summary.err)throw Error(errors.join('\n')+' gl '+summary.err);
   console.log(id,summary.identical,'at rest, mean',summary.mean.toFixed(3),'flash %',summary.percent.toFixed(4),'p99',summary.delta99,'edge',summary.edge.toFixed(2));
   if(sheet){
     const raw=Buffer.from(png,'base64');
     writeFileSync(join(dir,'windows.png'),raw);
     summary.sheet={cols:4,sha256:sha(raw)};
   }
   report.regions[id]=summary;
 }
 writeFileSync(join(dir,'stability.json'),JSON.stringify(report,null,2));
}finally{await browser.close()}
