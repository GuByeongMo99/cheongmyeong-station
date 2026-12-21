import * as T from 'three';
import {P,UP as U} from './plan.mjs';
import {ribbed} from './sweep.mjs';
import {seeded} from './kit.mjs';

// Sections in (distance along the platform, height). There is no continuous
// wall behind these layers. Each contour is the remaining solid itself.
const rim=[
 [4.396,5.27],[4.53,5.06],[4.49,4.91],[4.717,4.72],[4.729,4.46],[4.99,4.21],
 [5.011,3.97],[5.24,3.916],[5.338,3.812],[5.48,3.807],[5.471,3.666],
 [5.628,3.659],[5.631,3.514],[5.972,3.511],[6.064,3.436],[6.188,3.435],
 [6.249,3.358],[6.541,3.352],[6.69,3.431],[6.701,3.513],[6.817,3.505],
 [6.866,3.405],[7.203,3.342],[7.349,3.346],[7.36,3.21],[7.538,3.205],
 [7.603,3.269],[7.774,3.211],[7.775,3.061],[7.919,3.051],[7.94,2.982],
 [8.061,2.851],[8.073,2.757],[8.203,2.681],[8.213,2.46],[8.335,2.38],
 [8.282,2.273],[8.341,2.151],[8.289,1.978],[8.204,1.894],[8.215,1.753],
 [8.357,1.686],[8.341,1.486],[8.428,1.398],[8.407,1.249],[8.492,1.16],
 [8.577,1.073],[8.579,.875],[8.789,.846],[8.771,.666],[8.972,.501],
 [9.172,.398],[9.335,.246],[9.316,-.018]
];
export const rear=-8.26;
const front=P.left;
const section=line=>[[P.back,-.018],[P.back,P.roof],...line];

// A closed structural core with a torn cap. Its depth is visible from the
// stairs, and its four jagged fracture rings meet the two end faces exactly.
function concrete(k){
  const rand=seeded(24617);
  const edge=[
    [4.59,5.27],[4.77,5.07],[4.81,4.87],[5.07,4.72],[5.12,4.33],[5.46,4.17],
    [5.41,3.99],[5.74,3.88],[5.86,3.68],[6.15,3.77],[6.39,3.65],[6.79,3.719],
    [7.03,3.61],[7.34,3.76],[7.47,3.64],[7.71,3.61],[7.924,3.43],[8.14,3.45],
    [8.325,3.17],[8.36,3.02],[8.58,2.84],[8.52,2.65],[8.73,2.55],[8.78,2.31],
    [8.65,2.14],[8.725,2.041],[8.603,1.9],[8.658,1.71],[8.774,1.538],
    [8.759,1.45],[8.952,1.22],[9.12,1.052],[9.05,.89],[9.32,.726],[9.49,.63],
    [9.58,.276],[9.61,-.018]
  ];
  const rings=[.055,.135,.246,.39,.519].map((depth,j)=>section(edge).map(([s,y],i)=>{
    const core=i>2&&i<edge.length+1;
    const bump=core&&j>0?(rand()-.47):0;
    const cols=j===0||j===4||!core?0:(rand()-.5)*.082;
    return [front-depth+cols,y+bump*(s<8.18?.23:.067),-s-bump*(s<8.18?.086:.234)];
  }));
  const v=[];
  const triangle=(a,b,c)=>v.push(...a,...b,...c);
  for(const side of [0,4]){
    const r=rings[side];
    const pts=r.map(([,y,z])=>new T.Vector2(-z,y));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[])){
      const cross=(pts[b].x-pts[a].x)*(pts[c].y-pts[a].y)-(pts[b].y-pts[a].y)*(pts[c].x-pts[a].x);
      if((cross>0)===(side===0))triangle(r[a],r[b],r[c]);
      else triangle(r[c],r[b],r[a]);
    }
  }
  const count=rings[0].length;
  for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
    const h=(i+1)%count;
    const a=rings[j-1][i],b=rings[j-1][h],c=rings[j][h],d=rings[j][i];
    if(rand()>.5){triangle(a,b,c);triangle(a,c,d)}
    else {triangle(a,b,d);triangle(b,c,d)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.computeVertexNormals();
  k.tag('aggregate');k.put(g,0,0,0,1,1,1,.77);
}
function reinforcement(k){
  k.tag('rebar');
  // Reinforcement runs INSIDE the thickness until it exits a fractured edge.
  const bars=[
    [[-6.59,3.02,7.94],[-6.61,3.03,8.62],[-6.58,2.67,8.831],[-6.49,2.18,8.86],[-6.34,1.38,9.21],[-6.22,.78,9.37]],
    [[-6.54,3.92,7.08],[-6.57,3.45,7.18]],
    [[-6.69,3.06,7.61],[-6.68,3.81,7.61],[-6.51,3.946,7.74],[-6.41,3.79,8.03]],
    [[-6.70,2.42,8.29],[-6.70,2.39,8.88],[-6.72,2.19,9.02]],
    [[-6.76,5.52,6.117],[-6.753,5.346,6.538],[-6.73,4.73,6.72],[-6.52,4.02,6.93],[-6.49,3.71,7.07]],
    [[-6.507,1.746,8.41],[-6.492,1.67,8.91],[-6.43,1.41,9.36]],
    [[-6.617,3.41,5.95],[-6.577,3.937,5.971],[-6.452,4.069,6.176],[-6.535,3.991,6.42],[-6.563,3.525,6.434]]
  ];
  for(const [j,pts] of bars.entries())ribbed(k,pts,.011+(j%3)*.003,.79,j+1);
}
export function brokenSide(k){
  // Front tile, setting bed and concrete all stop at different torn edges.
  // No box crosses from this face to the stairs.
  const missing=[
    [[7.47,2.754],[7.605,2.777],[7.622,2.90],[7.531,2.871],[7.47,2.81]],
    [[7.927,2.303],[8.078,2.303],[8.079,2.425],[7.996,2.455],[7.927,2.403]],
    [[7.774,2.152],[7.81,2.152],[7.918,2.25],[7.917,2.294],[7.774,2.295]],
    [[8.081,1.73],[8.185,1.779],[8.178,1.853],[8.081,1.849]],
    [[7.009,3.061],[7.152,3.057],[7.16,3.195],[7.101,3.207],[7.011,3.152]]
  ];
  k.tag('wall');k.shape(section(rim),'x',front-.026,.026,1,missing);
  const bed=rim.map(([s,y],i)=>[
    s+.045+(s>7.63?.061:.0)+.025*Math.sin(i*1.739),
    i===0||i===rim.length-1?y:y+(s<8.09?.081:.014)+.023*Math.cos(i*2.03)
  ]);
  k.tag('mortar');k.shape(section(bed),'x',front-.056,.03,.87);
  concrete(k);reinforcement(k);
  // A recessed bay shares an opening with the near side of the staircase.
  // The back is 1.91 m behind the old tiled plane. Floor, soffit and
  // returns enclose the outside, including views from the opposite side.
  const start=4.213,run=U.near-start,mid=(U.near+start)*.5;
  k.tag('backfill');
  k.box(rear-.123,(P.roof-.18)/2,mid-.11,.246,P.roof+.18,run-.22,.92);
  k.box((front-.49+rear)*.5,(P.roof-.07)/2,start-.104,front-.49-rear,P.roof+.07,.208,.89);
  k.box((front+rear)*.5,-.139,mid,front-rear,.26,run,.68);
  // Exposed diagonal concrete cheek follows the real treads below the
  // handrail. Standing in the breach, the flight is visible through it.
  const rise=x=>U.rise*(U.foot-x)/(U.foot-U.top);
  k.tag('aggregate');
  k.shape([[rear,-.009],[front,-.009],[front,rise(front)+.077],[rear,rise(rear)+.098]],'s',U.near,.17,.89);
}
