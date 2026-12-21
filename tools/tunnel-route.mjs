import {point} from '../src/scene/bore-plan.mjs';
import {controllerTrack} from './breach-route.mjs';
// Start on the approach, pass the breaker, cross the flooded track and edge
// around the cab. Turning back follows the identical route in reverse.
export const tunnelRoute=[[2.49,47.2],...[ [50,.12],[53.55,.04],[56.63,.18],
  [59.38,.24],[62.8,.398],[64.51,1.68],[66.24,1.765],[68.254,1.79] ].map(i=>point(...i))];
export const returnTrip=[...tunnelRoute,...tunnelRoute.slice(0,-1).reverse()];

// A continuous walk with the actual controller. All points use metres;
// time samples are steering inputs, never positions forced on the camera.
export function tunnelWalk(fps=30){
  const route=[
    [0,47.89,-.216],[.61,47.89,-.216],[2.54,50.23,.038],[4.12,52.251,.087],
    [5.42,53.473,-.102],[6.66,53.808,-.192],[7.352,53.808,-.192],
    [8.965,55.449,.019],[10.366,56.721,.146],[11.294,57.209,.176],
    [12.812,57.428,.242],[13.526,57.431,.242],[15.216,57.841,.468],
    [16.762,58.153,.504],[17.868,58.194,.504],[19.52,59.442,.338],
    [20.462,59.882,.221],[21.054,59.936,.195],[22.877,60.893,.342],
    [24.19,61.699,.818],[25.823,62.41,1.049],[26.32,62.55,.943],
    [28.235,61.202,.537],[29,61.202,.537]
  ].map(([t,d,u])=>[t,...point(d,u)]);
  const gaze=[
    [0,.054,-.018],[1.761,.096,-.057],[3.96,.151,-.042],
    [4.63,.416,-.096],[5.863,1.321,.051],[6.746,1.408,-.014],
    [7.342,1.146,-.155],[8.882,.267,-.414],[9.882,.112,-.233],
    [11.757,-.919,.176],[12.463,-.878,-.072],[13.242,-.748,-.576],
    [13.736,-.539,-.581],[14.862,.216,-.112],[15.693,.32,.041],
    [16.954,.357,.073],[17.916,.315,.107],[19.732,.529,.842],
    [20.41,.547,.896],[21.36,.433,.489],[22.421,.426,.099],
    [23.866,.573,.036],[24.98,.702,-.012],[26.44,.758,-.041],
    [28.179,.552,.064],[29,.535,.046]
  ];
  const kneel=12.907,stand=17.261;
  const take=controllerTrack(fps,route,gaze,[kneel,stand]);
  const [x,s]=route[0].slice(1),y=.41;
  take.start={p:[x,y,-s],look:[x-Math.sin(gaze[0][1]),y+Math.tan(gaze[0][2]),-s-Math.cos(gaze[0][1])]};
  const ease=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t)};
  for(const [i,f] of take.frames.entries()){
    const t=(i+1)/fps;
    // Ease the change of eye level without changing the horizontal route.
    if(f.input[4])f.input[4]=Math.min(ease((t-kneel)/.80),ease((stand-i/fps)/.82));
    f.torch=48*(ease((t-5.22)/.14)-ease((t-8.837)/.22)+ease((t-24.318)/.16)-ease((t-27.09)/.37));
    f.zoom=1+.086*ease((t-1.07)/2.741)-.086*ease((t-3.829)/1.161)+.138*ease((t-14.321)/2.641)-.138*ease((t-17.19)/1.797);
  }
  return take;
}
