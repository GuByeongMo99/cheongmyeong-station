import {open} from './probe.mjs';
import {poses} from './views.mjs';
import {writeFileSync} from 'node:fs';
const {page,browser}=await open('.work/finish.html',1176,662);
try{
 const d=await page.evaluate(p=>{
   const view=testView;
   view.pose(p);view.draw();
   const m=view.valley.background.getObjectByName('전파사 골목').children[0].material;
   const keys=m.fragmentShader.match(/if\(finishID==BARK[^}]+/g);
   const norm=m.fragmentShader;
   const tests={uniform:'vec3(1.,.0,.0)',ridge:'texture(weatherTex,place.zy*vec2(1.972,.334)).rgb',bark:'barkGrain(weatherTex,place,flood,n)',result:'base'};
   const shots={};
   for(const [key,src]of Object.entries(tests)){
     m.fragmentShader=norm.replace('if(wet)base*=', 'if(finishID==BARK){frag=vec4('+src+',length(cameraPosition-place));return;}if(wet)base*=');
     m.needsUpdate=true;
     const {out}=view.shot(p);shots[key]=out;
   }
   return {keys,defines:m.defines,shots};
 },poses.pumpTree);
 console.log(d.keys,d.defines);
 for(const [key,img] of Object.entries(d.shots))writeFileSync('.work/craft/bark'+key+'.jpg',Buffer.from(img,'base64'));
}finally{await browser.close()}
