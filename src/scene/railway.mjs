import {P as p} from './plan.mjs';

import {bore} from './bore.mjs';

export function railway(k){
  const {box,rod,shape,solid,tag}=k;
  tag("trackBed");
  const t=p.track,r=p.opening,b=p.bed;
  const end=p.end, len=end-p.back,center=(p.back+end)*.5;
  box(t,b-.245,center,5.15,.26,len,.58);
  tag("wall");
  box(p.right+.16,2,20,.32,6.85,60,.88);
  box(p.right-.012,1.59,20,.028,.218,60,.63);
  box(p.right-.034,-.42,20,.078,1.83,60,.55);
  const profile=[[-79,20],[-79,29],[-65,36],[-22,43],[-11,58],[-11,118],[-18,124],[-35,132],[-37,161],[-32,169],[-17,172],
    [19,172],[33,170],[37,161],[35,132],[19,124],[11,117],[11,58],[22,43],[66,36],[79,29],[79,20]];
  const lines=[t-.7175,t+.7175];
  // Match the crown, rounded gauge face and foot of the curved rail
  // without a step at the tunnel mouth. Expansion gaps open to ballast.
  tag("rail");
  for(const x of lines){
    const contour=profile.map(([u,y])=>[x+u*.001,b+y*.001]);
    const joints=[-10,2.35,14.75,27.15,39.55,50];
    for(let i=1;i<joints.length;i++){
      const s=joints[i],lo=joints[i-1];
      shape(contour,'s',s,s-lo-.009,.347);
      if(s===50)continue;
      tag('borePlate');
      for(const q of [-1,1]){
        box(x+q*.024,b+.086,s,.027,.069,.596,.83);
        for(const j of [-.22,-.084,.084,.22])
          rod([x+q*.029,b+.086,s+j],[x+q*.052,b+.086,s+j],.016,.707);
      }
      tag('rail');
    }
  }
  tag("sleeper");
  for(let i=0;p.back+.26+i*.62<end;i++){
    const s=p.back+.26+i*.62;
    // Hewn stock. Shoulders differ slightly along the run while the
    // 10 mm bearing plane remains fixed under the two steel pads.
    const l=.116+.008*Math.sin(i*71),a=.009+.004*Math.cos(91*i);
    shape([[-l,-.144],[l,-.144],[l,-.005],[l-a,.01],[.018,.01],
      [-l+.014,.01],[-l,-.006]].map(([u,y])=>[s+u,b+y]),'x',t-1.21,2.42,.63+.065*Math.sin(i*151.65));
    for(const x of lines){
      tag('borePlate');
      box(x,b+.015,s,.326,.012,.193,.62);
      k.caster(()=>{
        for(const a of [-1,1])box(x+.115*a,b+.042,s,.064,.043,.122,.51);
      });
      tag('sleeper');
    }
  }
  tag("conduit");
  for(const x of [3.34,3.51])rod([x,3.99,p.back],[x,3.99,p.end],.042,.47);
  for(const y of [.24,.33,.43])rod([4.79,y,p.back],[4.79,y,end],.023,.48);
  k.caster(()=>{
    for(let i=0;i<12;i++){
      const s=-7.7+5.1*i;
      rod([3.4,5.1,s],[3.4,3.94,s],.04,.51);
      box(3.4,3.91,s,.51,.07,.08,.53);
      box(4.78,.32,s,.19,.38,.06,.48);
    }
  });
  function arch(R){
    const pts=[[t-R,b-.14]];
    for(let i=0;i<=40;i++){
      const a=Math.PI*i/40;
      pts.push([t-R*Math.cos(a),1.33+R*Math.sin(a)]);
    }
    pts.push([t+R,b-.14]);
    return pts;
  }
  tag("tunnel");
  // Clear the faceted 32-segment lining inside the 40-segment portal.
  // The soffit still overlaps the arch surround by 16 mm.
  const outline=arch(r+.014);
  shape([...outline,[p.right+.32,b-.14],[p.right+.32,p.roof+.16],[p.left,p.roof+.16],[p.left,b-.14]],'s',p.end+.45,.45,.83);
  bore(k);
  tag("tunnel");
  k.caster(()=>{
    const s=p.back+1.3;
    for(const x of [t-.72,t+.72])solid(x,b+.54,s,.19,1.05,.25,.52);
    solid(t,b+1,s,2.58,.24,.24,.52);
  });
  tag("gate");
  k.caster(()=>{
    // Model a recessed, barred service gate in front of the back wall.
    box(-2.6,1.38,p.end-.068,2.46,2.78,.16,.56);
    for(let i=0;i<17;i++)box(-3.8+i*.15,1.38,p.end-.176,.027,2.76,.027,.79);
    for(const x of [-3.9,-1.3])solid(x,1.47,p.end-.103,.15,2.94,.27);
    solid(-2.6,2.87,p.end-.103,2.67,.15,.27);
  });
}
