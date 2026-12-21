import test from 'node:test';
import assert from 'node:assert/strict';
import {PIER,pierLocal,pierWorld,bounds,passenger,nameplate,alongside} from '../src/scene/pier-plan.mjs';
import {PierWalker,openBoard,atPier} from '../src/game/pier.mjs';
import {blank,loadSave} from '../src/game/mission.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('deck positions match the wharf and vessel in world metres',()=>{
  for(const q of [nameplate,[-16,8,-4],[15,1.68,5],[...passenger,.078]]){
    const actual=pierLocal(...pierWorld(...q));
    q.forEach((n,i)=>near(n,actual[i]));
  }
  const [u,h,v]=pierLocal(-alongside[0],alongside[1],-alongside[2]);
  near(h,2);near(v,7.782);
  assert.ok(Math.abs(u-PIER.ladder)<.11);
  near(atPier(0,3)[1],PIER.deck+.021+1.63);
  for(const box of bounds())assert.ok(!openBoard((box.left+box.right)/2,(box.front+box.back)/2),box.tag);
  for(const pos of [[0,0],[0,4.42],[10.12,3.3],[-13.2,3.3]])assert.ok(!openBoard(...pos));
});

test('there is a continuous walkable path from the gangway to both interactions and both ends',()=>{
  const w=new PierWalker(),width=590,height=113,step=.04,free=new Set();
  let tickets=0,bell=0;
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    const u=passenger[0]+(col-253)*step,v=passenger[1]+(row-84)*step;
    if(openBoard(u,v))free.add(col+row*width);
  }
  const first=253+84*width,queue=[first];
  assert.ok(free.delete(first));
  for(let n=0;n<queue.length;n++){
    const i=queue[n];
    w.u=passenger[0]+(i%width-253)*step;
    w.v=passenger[1]+(Math.floor(i/width)-84)*step;
    const target=w.item();
    tickets+=Number(target==='tickets');
    bell+=Number(target==='counter');
    for(const offset of [-1,1,width,-width])if(free.delete(i+offset))queue.push(i+offset);
  }
  assert.ok(tickets*step*step>2&&bell*step*step>1);
  assert.ok(queue.length>30000);
  assert.equal(free.size,0,'no isolated pockets behind props');
});

test('forward boarding walk reaches both tickets at different frame rates and cannot tunnel',()=>{
  for(const hz of [14,24,30,60,144]){
    const w=new PierWalker();
    assert.ok(openBoard(w.u,w.v));
    for(let i=0;i<2*hz;i++)w.update(1/hz,1,0,false,false,1);
    assert.equal(w.item(),'tickets');
    w.aim(nameplate);
    assert.ok(w.pitch<0);
    for(let k=0;k<8;k++){
      w.walk(Math.sin(k*2.421)*39,Math.cos(k*2.421)*39);
      assert.ok(openBoard(w.u,w.v));near(w.local[0],w.u);near(w.local[2],w.v);
    }
    w.stand(-9.747,3.072,-9.72,2.334);
    assert.equal(w.item(),'counter');
  }
});

test('older saves can land, ticket replay survives a departure and malformed landings are rejected',()=>{
  const saved={...blank(),stage:7,angles:Array(12).fill(0),frequency:1015,leg:5,aboard:true,home:true};
  const load=changes=>loadSave(JSON.stringify({...saved,...changes}));
  assert.deepEqual(load({ashore:undefined,ticket:undefined}),saved);
  assert.ok(load({ashore:true,ticket:true}).ticket);
  assert.ok(load({leg:0,ticket:true}).ticket);
  for(const invalid of [{ticket:'yes'},{ticket:true,home:false},{ashore:2},{ashore:true,home:false},
    {ashore:true,leg:4},{ashore:true,aboard:false},{ashore:true,leg:-1}])assert.equal(load(invalid),null);
});
