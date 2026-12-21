// The rotary links have four contacts, clockwise from north. An isolated
// island never counts as connected, even if both output lamps have power.
export const WIRES=[10,14,10,10,6,9,6,12,3,10,9,3];
export const initial=[0,2,1,0,3,1,0,2,0,1,2,1];
export const fixed=[0,3,6,8];
export const rotate=(mask,q)=>((mask<<(q&3))|(mask>>(4-(q&3))))&15;
export const validLinks=a=>Array.isArray(a)&&a.length===12&&a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<4&&(!fixed.includes(i)||v===0));
export const sockets=[[-4,1,4],[1,2,8],[4,4,1],[-1,8,2]];
export function circuit(angles){
  const masks=WIRES.map((v,i)=>rotate(v,angles[i]));
  const seen=new Set(),next=(masks[0]&8)?[0]:[];
  let leaks=0,ends=0;
  while(next.length){
    const i=next.pop();if(seen.has(i))continue;
    seen.add(i);
    for(const [step,bit,other] of sockets){
      if(!(masks[i]&bit))continue;
      if(!i&&bit===8)continue;
      if(bit===2&&(i===3||i===11)){ends|=i===3?1:2;continue}
      const valid=bit===2?i%4!==3:bit===8?i%4!==0:true;
      const j=i+step;
      if(!valid||!(masks[j]&other)){leaks++;continue}
      next.push(j);
    }
  }
  return {masks,seen,ends,leaks,complete:ends===3&&leaks===0&&seen.size===12};
}
export function hint(angles){
  // Give one reachable correction. Straight links have a period of two.
  const {seen,masks}=circuit(angles);
  const order=[1,2,5,4,9,10,7,11];
  const correct=i=>masks[i]===WIRES[i];
  const index=order.find(i=>seen.has(i)&&!correct(i))??order.find(i=>!correct(i));
  return index;
}
