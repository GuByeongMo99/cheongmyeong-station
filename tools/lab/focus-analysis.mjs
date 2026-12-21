import assert from 'node:assert/strict';
import {summarize,median} from './protocol.mjs';
export function focusStats(study){
 const {runs}=study;
 assert.ok(runs.length>=2);
 return runs[0].rows.map(({scene})=>{
   const rows=runs.map(run=>run.rows.find(row=>row.scene===scene));
   for(const row of rows)assert.deepEqual(row.blocks.map(b=>b.order).sort(),['ABC','ACB','BAC','BCA','CAB','CBA']);
   const blocks=rows.flatMap(row=>row.blocks);
   const pairs=(left,right)=>summarize(blocks.map(item=>({
     A:item[left],B:item[right],order:item.order.indexOf(left)<item.order.indexOf(right)?'AB':'BA'
   })));
   const quality=k=>{
     const values=rows.flatMap(r=>r.quality[k]);assert.equal(values.length,4*runs.length);
     return {peak:Math.max(...values.map(q=>q.peak)),mae:median(values.map(q=>q.mae)),over20:Math.max(...values.map(q=>q.over20))};
   };
   const AB=pairs('A','B'),AC=pairs('A','C'),BC=pairs('B','C');
   return {scene,AB,AC,BC,quality:{AB:quality('AB'),AC:quality('AC'),BC:quality('BC')}};
 });
}
