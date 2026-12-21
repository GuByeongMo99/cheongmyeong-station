// Standalone reader. Use the same mesh constructor, contact bake, reducer,
// antenna constraints and typed attributes as the full game. Runtime imports
// of the viewer stay outside the game and the Windows executable.
import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {library,featured} from './register.mjs';
import {keys} from './catalogue.mjs';
import {equipmentModels,structures,indoor} from '../../src/equipment/works.mjs';
import {fittings} from '../../src/equipment/launch-gear.mjs';
import {equipmentPlugin} from '../equipment-light.mjs';
import {digest,home,read} from './io.mjs';

const ids=library.map(v=>v.id);
assert.deepEqual([...ids].sort(),Object.keys(equipmentModels).sort());
for(const item of library)assert.ok(keys.includes(item.photo));
for(const [photo,item]of Object.entries(featured))assert.ok(keys.includes(photo)&&ids.includes(item));

const variant=Object.fromEntries(ids.map(id=>[id,Object.hasOwn(fittings,id)?'ship':Object.hasOwn(structures,id)?'pier':Object.hasOwn(indoor,id)?'transit':'gear']));
const src='tools/craft/',text=path=>readFileSync(path,'utf8');
const tools={name:'bench',setup(b){
  b.onResolve({filter:/^virtual:station$/},()=>({path:'empty',namespace:'bake'}));
  b.onLoad({filter:/.*/,namespace:'bake'},()=>({contents:'export default {}'}));
  // Only expose the two existing helpers in this bundle. Release each
  // geometry after the inspection so visiting all items does not pin them.
  b.onLoad({filter:/[\\/]equipment[\\/]parts\.mjs$/},({path})=>{
    const source=text(path);
    for(const phrase of ['const library=new Map','const levels=new Map','function meshes(id)'])assert.ok(source.includes(phrase));
    return {contents:source+'\nexport function inspect(id){const row=meshes(id);library.delete(id);levels.delete(id);return row}'};
  });
  b.onLoad({filter:/[\\/]engine[\\/]maps\.mjs$/},({path})=>({contents:text(path)+'\nexport {typePlate}'}));
}};
const sources=['worn_mossy_plasterwall_Diffuse','rusty_metal_04_Diffuse','weathered_brown_planks_Diffuse','rusty_metal_04_nor_gl'];
const maps=sources.map((id,i)=>'<script type="application/octet-stream" id="t'+i+'">'+readFileSync('assets/surfaces/'+id+'.jpg').toString('base64')+'</script>').join('\n');
const pack=await build({entryPoints:[src+'inventory.mjs'],bundle:true,minify:true,charset:'utf8',format:'iife',
  target:'es2022',write:false,legalComments:'none',loader:{'.glsl':'text'},
  define:{INVENTORY_VARIANTS:JSON.stringify(variant)},plugins:[tools,equipmentPlugin(equipmentModels,false,true)]});
const js=pack.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const page=text(src+'inventory.html').replace('<!--TEXTURES-->',()=>maps).replace('/*APP*/',()=>js);
const notices=text('node_modules/three/LICENSE')+'\nPoly Haven • CC0 • Worn Mossy Plasterwall, Rusty Metal 04, Weathered Brown Planks • see ../../THIRD_PARTY.md';
const target=join(home,'parts.html');
mkdirSync(home,{recursive:true});
const game=digest('index.html');
writeFileSync(target,page+'\n<!--\n'+notices.replaceAll('--','–')+'\n-->\n');
console.log(read('package.json').version,game.slice(0,12),ids.length,'entries',target,Math.round(page.length/1024),'KiB');
