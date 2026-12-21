import {watersideModel} from '../../src/scene/waterside.mjs';
import {skylineData} from '../../src/scene/skyline-city.mjs';
import {crossingModel} from '../../src/scene/crossing-model.mjs';
import {launchParts,pierParts} from '../../src/scene/patrol.mjs';
for(const small of [false,true]){
 for(const [name,parts] of Object.entries({homes:watersideModel(small),sky:skylineData(small).geometry,crossing:crossingModel(small),boat:launchParts(small).map(p=>p.geometry),pier:pierParts(small,false),old:pierParts(small,true)})){
 const data=parts.map(g=>[g.name,g.index.count/3,g.attributes.position.count,g.index.array.byteLength+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)]);
 console.log(name,small,parts.length, data.reduce((s,r)=>s+r[1],0),Math.max(...data.map(r=>r[2])),(data.reduce((s,r)=>s+r[3],0)/1048576).toFixed(2)+' MiB');
 if(!small&&process.argv.includes(name))console.log(data.map(([k,n,v])=>k+'='+n+'/'+v).join(' '));
 }
}
