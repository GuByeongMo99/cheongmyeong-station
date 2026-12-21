import {workbench,UP,RIGHT,LEFT,BACK,half,PI,sin,cos,abs} from './foundry.mjs';
import {strap} from './enamel.mjs';
// Leather travelling case with a fibreboard core, separate lid and gusset.
// The binding wraps all four corners. Curved welts compress under straps.
export function baggage(reduced=false){
  const k=workbench(reduced),{loft,panel,disc,plane,rim,group,cord,screw,finish}=k;
  const hide=[.148,.054,.021,17],lid=[.161,.058,.023,17],edge=[.054,.029,.016,13],belt=[.058,.038,.024,12];
  for(const n of [-1,1])for(const t of [-1,1]){
    panel('bakelite',n*201,6,t*104,47,39,12,13,3.14,UP);
    panel('oxidized',n*201,13,t*104,56,46,8.51,15,3.74,UP);
  }
  loft(hide,0,174,[[-155,470,245,44,.28],[-153,505,286,44,.62],[-146,523,307,46,.71],
    [-129,537,317,45,.38],[-96,539,319,44,.18],[-44,541,320,44,.131],[4,540,319,44,.133],
    [48,537,315,43,.322],[61,532,313,41,.712],[69,525,306,39,.787]],{grid:12,seg:9});
  panel('ebony',0,174,72,531,311,15,41,3.74,null,{grid:19,seg:7});
  loft(lid,0,174,[[76,528,311,39,.68],[82,535,316,41,.58],[97,537,318,42,.28],[118,535,315,40,.168],
    [136,523,303,38,.38],[146,501,279,35,.72],[151,476,254,35,.52],[153,432,213,31,.26]],{grid:9,seg:8});
  // Two rolled seams on the hinge side and a narrow brass tongue on the lid.
  for(const z of [-136,56,84,129]){
    const w=z<0||z>100?536:545,h=z<0||z>100?316:322;
    rim(edge,0,174,z,w,h,46,6,9,2.77,null,9);
  }
  rim('brass',0,174,68,538,316,42,5.34,7,2.192,null,7);
  // Thin leather corner protectors with individual tubular rivets.
  for(const z of [-1,1])for(const i of [-1,1])for(const j of [-1,1]){
    group([i*223,174+j*113,z*117],[0,z===1?0:PI,0],()=>{
      const s=i*z;
      const pts=[[.2,-13],[13.5,-24],[32,-24],[43,-17],[46,2],[42,22],[22,40],[6,43],[-10,39],[-21,24],[-14,8]];
      const loop=pts.map(([x,y])=>[s*x,j*y,Math.max(9.8,35.14-.0107*(x*x+y*y))]);
      const middle=k.vertex(edge,8*s,10*j,37,0,0,1,.15);
      const ids=loop.map(([x,y,h])=>k.vertex(edge,x,y,h,x*.0133,y*.0133,1,.65));
      for(let b=0;b<ids.length;b++){
        const a=ids[b],d=ids[(b+1)%ids.length];
        if(s*j>0)k.ids.push(middle,a,d);else k.ids.push(middle,d,a);
      }
      cord('gum',[...loop,loop[0]],1.91,6,2);
      disc('brass',12*s,16*j,33.4,4.234,3.391,null,14);
    });
  }
  // A pair of bound cotton straps. The leading ends run through closed,
  // but separate sheet-metal buckles. A travel tag hangs from one of them.
  for(const side of [-1,1]){
    const x=side*177;
    group([x,0,0],[0,0,.0048*side],()=>{
      for(const back of [0,PI]){
        group([0,0,0],[0,back,0],()=>{
          panel(belt,0,174,155,36,253,7,2.773,1.839,null,{grid:11});
          for(const dir of [-1,1]){
            const pts=[[0,174+dir*117,155],[0,174+dir*135,151],[0,174+dir*149,141],
              [0,174+dir*158,127],[0,174+dir*162,108],[0,174+dir*162,65],[0,174+dir*162,-1]];
            group([0,0,0],[0,half,0],()=>strap(k,belt,pts.map(([x,y,z])=>[-z,y,x]),36,6.71,18));
            for(const u of [-1,1])cord(edge,pts.map(([x,y,z])=>[u*15,y,z+1]),1.121,6);
          }
          for(const u of [-1,1])cord(edge,[[u*16,52,157],[u*16,176,157],[u*16,294,157]],1.375,6,12);
        });
      }
      const y=side<0?244:208;
      panel('gum',0,y-44,161,34,121,6,6,2.318,[.038,0,.022*side]);
      rim('brass',0,y,158,49,46,8,12,5.8,2.121);
      disc('brass',-22,y+1,166,3.692,44,RIGHT,12);
      panel('brass',0,y+10,170,4.76,26,5.61,2.189,1.849,[.21,0,0]);
      for(let i=0;i<4;i++){
        disc('brass',1.239*side,y-37-15*i,164+i*.362,4.624,1.534,null,11,.731);
        disc('ebony',1.239*side,y-37-15*i,165.6+i*.362,2.716,1.221,null,12);
      }
      panel('oxidized',0,y-63,168,41,13,7,5,1.944);
    });
    // Hasp and hinge barrels are in the plane of the actual division.
    group([side*99,329,72],UP,()=>{
      panel('oxidized',0,0,3.91,52,66,12,7,2);
      panel('nickel',0,-10,9.11,46,38,6,5,2);
      panel('brass',0,6,12,25,39,6,7,2.21);
      disc('gun',-17,-6,17,3.236,34,RIGHT,12);
      screw(0,17,14.962,4.8,null,'gun',false);
    });
    panel('gun',side*67,335.69,-7,39,44,7,8,3,UP);
    disc('brass',side*67-17,345,-7,8.372,34,RIGHT,18,1.691);
    for(const v of [-1,1])screw(side*67,339,-7+v*15,3.267,UP);
  }
  strap(k,'gum',[[-67,346,-6],[-66,365,-6],[-57,382,-6],[-36,389,-6],[29,389,-6],[54,384,-6],[65,369,-6],[67,345,-6]],26.1,14,38);
  for(const d of [-1,1]){
    disc('brass',-67,347,-7+d*13.8,6.357,4.1,d===1?null:BACK);
    disc('brass',67,347,-7+d*13.8,6.357,4.1,d===1?null:BACK);
    cord(edge,[[-66,349,-6+11*d],[-58,381,-6+11*d],[-36,389,-6+11*d],[32,389,-6+11*d],[54,383,-6+11*d],[66,354,-6+11*d]],1.41);
  }
  panel(edge,-11,167,153,239,123,6.651,11,2.614,[0,0,-.06]);
  plane('chalk',-11,167,157.413,215,100,54,[0,0,-.06],11);
  rim('brass',-11,167,155,222,108,8,2.234,2.251,.923,[0,0,-.06]);
  group([148,158,181],[.061,.118,-.265],()=>{
    panel('saddle',0,0,0,71,114,4,9,1.51);
    plane('ivory',0,-6,2.886,86,53,38,[0,0,half],4.88);
    disc('brass',0,47,2.4,6.99,1.811);
    disc('night',0,47,4.26,2.947,1.121);
  });
  cord('canvas',[[160,202,184],[151,235,178],[166,246,177],[178,226,166],[167,207,172],[160,202,184]],2.116);
  plane('ivory',-88,204,-156.75,105,44,40,[0,PI,-.151]);
  // Wear is heaviest where the outer skin creases below the straps.
  const g=finish('두고 간 여행 가방'),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const tight=Math.exp(-((abs(x)-.177)**2)/.00035);
    const wave=sin((x+.22*y)*107)+.46*cos(y*94);
    const t=sin(PI*Math.min(1,y/.34));
    // Keep the label pocket, the hardware and the leather under the
    // pocket registered, including on the coarser index buffers.
    const free=Math.min(1,Math.max(0,(Math.max(abs(x)-.133,abs(y-.167)-.089)-.011)*35));
    const body=t*free*Number(abs(z)<.158&&y<.333);
    p.setXYZ(i,x+(-.002+.0014*wave)*body,y-.0023*tight*Math.min(1,y/.34)+.00112*sin(21*x)*body,
      z*(1.+.00422*body+.00472*wave*body-.01918*tight));
  }
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
