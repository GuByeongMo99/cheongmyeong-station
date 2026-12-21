import {ironwork,finish as M} from './ironwork.mjs';
import {LEFT,RIGHT,UP,DOWN,half,sin,cos} from './foundry.mjs';

const sheet=[.331,.316,.281,39],polish=[.383,.376,.347,40],base=[.148,.096,.068,37];
const section=[
  [-386,1052],[-384,1064],[-377,1073],[-364,1078],[-351,1075],[-340,1067],
  [-335,1055],[-321,988],[-294,874],[-268,763],[-246,677],[-232,635],
  [-219,598],[-203,564],[-185,536],[-167,516],[-146,503],[-126,494],[-104,489],[-83,487.64],
  [-70,488],[6,492.4],[82,496.8],[158,501.2],[234,505.6],[310,510],
  [329,509],[345,503],[356,493],[363,480],[363,466],[357,454],[347,447],[334,445],[326,448]
];
export const benchProfile=section;
// Perforated skins have a dedicated length coordinate. Row spacing stays
// constant through the reverse bend under the front lip.
function sling(k,x,number){
  const {vertex,quad,sweep,group,pipe,nut,screw,panel,disc}=k;
  group([x,0,0],null,()=>{
    let length=0,prev;
    const widths=k.reduced?[-292,-266,-115,0,115,266,292]:[-292,-284,-254,-205,-153,-105,-53,0,53,105,153,205,254,284,292];
    for(const [i,[z,y]]of section.entries()){
      const [z0,y0]=section[Math.max(0,i-1)],[z1,y1]=section[Math.min(section.length-1,i+1)];
      length+=Math.hypot(z-z0,y-y0);
      const ny=z1-z0,nz=y0-y1;
      const row=[];
      for(const u of widths){
        // The straight central section follows the original 22/380 slope.
        // Only the outer 41 mm of the pressing turns up towards its bead.
        const w=Math.max(0,Math.abs(u)-251)/41;
        const lift=w*w*(i<19?5.72:3.47);
        const bend=number===3&&i<11?2.867*(1-i/11)*sin(u*.024):0;
        const off=1/Math.hypot(ny,nz);
        const j=row.length;
        row.push(vertex(sheet,u,y+ny*off*lift,z+nz*off*lift+bend,-Math.sign(u)*w*.24,ny*off,nz*off,
          w*.62,u*.001,length*.001));
        if(j&&i)quad(prev[j-1],row[j-1],row[j],prev[j]);
      }
      prev=row;
    }
    for(const side of [-1,1]){
      const t=291*side;
      const roll=section.map(([z,y],i)=>[t,y+(i>=16&&i<28?3:0),z+(i<17?5:0)]);
      sweep(polish,roll,9.68,10);
      const rail=section.slice(5,-6).map(([z,y],j)=>[t-7*side,y-(j<10?0:18),z-(j<13?18:1)]);
      sweep(M.iron,rail,14,8);
      // Rivets pass through both the stiffener and the folded edge.
      for(const j of [2,6,12,17,22]){
        const [xx,yy,zz]=rail[j];
        disc('gun',xx,yy,zz,13,14,side>0?RIGHT:LEFT,10);
        screw(t+side*7,yy,zz,7.24,side>0?RIGHT:LEFT,M.zinc,false);
      }
      panel(base,t-side*68,445,129,41,36,47,6,1.9,null,{seg:2});
      panel(base,t-side*68,438,-152,45,28,44,7,2.33,null,{seg:2});
    }
    pipe(polish,[-293,1056,-358],[293,1056,-358],21,12,{lip:2.4});
    pipe('rubbed',[-291,472,334],[291,472,334],25.1,14,{lip:3});
    for(const x of [-221,222]){
      sweep(M.iron,[[x,884,-314],[x,648,-261],[x,519,-201],[x,459,-154],
        [x,449,-99],[x,463,136],[x,474,279],[x,472,333]],13,8);
      for(const z of [-156,128])nut(x,349,z,11,DOWN,M.zinc);
    }
  });
}
export function settee(reduced=false){
  const k=ironwork(reduced),{panel,group,sweep,pipe,disc,gusset,shoe,nut}=k;
  for(const z of [-156,128]){
    panel(base,0,391,z,55,78,2493,11,3.3,RIGHT,{grid:122,seg:3});
    for(const q of [-1,1])panel('rubber',1247*q,391,z,49,72,8,8,1.7,q>0?RIGHT:LEFT);
  }
  // The pedestal centreline and the four feet match the shadow proxy.
  for(const t of [-880,880]){
    group([t,0,0],null,()=>{
      shoe(0,0,0,159,531,15,15,base,0);
      for(const z of [-213,213]){
        disc(M.scale,0,19,z,34,5,UP,14);
        nut(0,22,z,22,UP,'steel');
      }
      panel(base,0,46,0,89,418,62,17,5,UP,{grid:53,seg:4});
      panel(base,0,199,-7,92,145,292,17,6,UP,{grid:59,seg:4});
      panel(M.iron,0,336,-12,112,428,37,13,4,UP,{grid:64});
      for(const s of [-1,1]){
        const z=s*77-7;
        for(const side of [-1,1]){
          gusset(M.iron,35*side,65,z,s*86,117,9,[0,-half,0]);
          gusset(base,35*side,321,z,s*94,-94,10,[0,-half,0]);
        }
        nut(0,192,z,15,[0,s>0?0:Math.PI,0]);
        panel(M.iron,0,388,s*142-14,117,74,73,9,3.3);
      }
    });
  }
  for(let j=0;j<4;j++)sling(k,-960+640*j,j);
  // Short plated grab handles at the two open ends. Keep the middle
  // free for the fallen sleeping mats and the receiver's resting loop.
  for(const q of [-1,1]){
    const x=q*1265;
    sweep(polish,[[x-37*q,398,-151],[x-4*q,398,-151],[x,425,-151],
      [x,602,-151],[x,661,-141],[x,690,-117],[x,705,-73],[x,701,161],[x,694,197],
      [x,674,224],[x,637,233],[x,511,225],[x,422,151],[x,401,126],[x-35*q,397,126]],14,14);
    pipe('rubbed',[x,705,-47],[x,701,141],18,14,{lip:3});
    for(const z of [-154,128])nut(x,396,z,13,q>0?RIGHT:LEFT,M.zinc);
  }
  return k.finish('승강장 4인석  /  곡면 타공판과 보강대');
}
