import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {frames} from './frames.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {models} from '../../src/equipment/workshop.mjs';
import {support} from './basis.mjs';
import {original} from './original.mjs';
import {equipmentPlugin} from '../equipment-light.mjs';
const work='tools/inspection/',dest='review/workshop/';
mkdirSync(dest,{recursive:true});
const assets=['Diffuse','nor_gl'].map((name,i)=>'<script type="application/octet-stream" id="t'+i+'">'+
  readFileSync('assets/surfaces/rusty_metal_04_'+name+'.jpg').toString('base64')+'</script>').join('\n');
const version=process.argv.includes('--draft');
let pictures='';
if(!version){
  const field=side=>JSON.parse(readFileSync(dest+side+'/lenses.json'));
  const lenses=field('before');assert.deepEqual(lenses,field('after'));
  const selected=new Set(Object.values(frames).flat().map(row=>row[0]));
  assert.deepEqual([...selected].sort(),Object.keys(lenses.cameras).sort());
  for(const id of selected)for(const side of ['before','after']){
    const data=readFileSync(dest+side+'/'+id+'.jpg');
    pictures+='<script type="application/octet-stream" id="'+side+'-'+id+'">'+data.toString('base64')+'</script>';
  }
}
const app=await build({entryPoints:[work+'preview.mjs'],bundle:true,minify:true,charset:'utf8',format:'iife',
  target:'es2022',write:false,legalComments:'none',loader:{'.glsl':'text'},
  plugins:[equipmentPlugin({...models,...original,support},version)]});
const js=app.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const html=readFileSync(work+'preview.html','utf8').replace('<!--TEXTURES-->',()=>assets+pictures).replace('/*APP*/',()=>js);
writeFileSync((version?'.work/foundry/':dest)+'index.html',html+'\n<!--\n'+readFileSync('node_modules/three/LICENSE','utf8').replaceAll('--','–')+
  '\nRusty Metal 04 • Poly Haven • CC0 • https://polyhaven.com/a/rusty_metal_04\n-->\n');
console.log('Inspection',Math.round(html.length/1024),'KiB');
