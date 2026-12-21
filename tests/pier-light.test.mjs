import test from 'node:test';
import assert from 'node:assert/strict';
import {deckLight} from '../tools/craft/deck-light.mjs';
import {structures,wharfParts,wharfSupplies} from '../src/equipment/works.mjs';
import {PIER,pierLocal,trunks} from '../src/scene/pier-plan.mjs';
import {workbench} from '../src/equipment/foundry.mjs';

test('lower rings cast at the concrete datum without shadowing the walkway itself',()=>{
  const fixtures=[];
  wharfParts((id,pose)=>{
    if(id==='oil'||id==='barrel')fixtures.push(structures[id](true).applyMatrix4(pose));
  });
  assert.equal(fixtures.length,3);
  const {grid:{width:w,height:h},bytes:a}=deckLight(fixtures,new Set(fixtures));
  const at=(x,z,channel=0)=>a[2*(Math.floor((x+16.8)*w/33.6)+w*Math.floor((z+3.4)*h/8.4))+channel];
  for(let i=0;i<3;i++){
    const x=8.11+i*.684;
    assert.ok(at(x,1.928)<10);
    const base=at(x,2.23);
    assert.ok(base<145,base);
    assert.ok(at(x,2.398)>206);
    assert.ok(at(x,2.23,1)<at(x,2.398,1));
  }
  assert.ok(at(6.1,2.23)>244);
});

test('the baked relief stacks line up with all four luggage collision boxes',()=>{
  const stacks=[];
  wharfSupplies((id,pose)=>{
    if(id!=='parcel'&&id!=='ration')return;
    const [x,y,z]=pierLocal(...pose.elements.slice(12,15));
    const [a,b]=trunks[stacks.length>>1];
    assert.ok(Math.abs(x-a)<.021&&Math.abs(z-b)<.019);
    assert.ok(Math.abs(y-(PIER.deck+.017+.375*(stacks.length%2)))<.0001);
    stacks.push(id);
  });
  assert.equal(stacks.length,8);
  assert.ok(stacks.includes('ration')&&stacks.includes('parcel'));
});

test('a metre along the board follows its long axis after rotating the assembly',()=>{
  for(const reduced of [false,true])for(const angle of [0,.38,-.756]){
    const k=workbench(reduced),m=[.223,.1,.073,23];
    k.group([328,681,146],[0,0,angle],()=>k.panel(m,0,0,0,1800,194,48,7,2,null,{plank:[.1,-.32],grid:92}));
    const {position:p,uv}=k.finish('raking test').attributes;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)-.328,y=p.getY(i)-.681;
      const along=x*Math.cos(angle)+y*Math.sin(angle);
      assert.ok(Math.abs(uv.getX(i)-.1-along)<.000001);
    }
  }
});
