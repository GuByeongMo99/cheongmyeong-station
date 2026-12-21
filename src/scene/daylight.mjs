import {quayKinds,SKY_WINDOW} from './quay-plan.mjs';
import {outpostMaterials} from './outpost.mjs';
// Neutral material IDs are also the diffuse reflectances seen by the CPU tracer.
// Values are linear RGB for the brightest version of each type, multiplied by
// the original white model's relative grey levels. No lighting in this table.
export const surfaces={
  plaster:[.55,.54,.52],ceiling:[.51,.50,.48],fracture:[.46,.43,.395],
  grate:[.37,.35,.32],beam:[.53,.52,.49],fixture:[.53,.52,.49],
  platform:[.41,.406,.397],wall:[.645,.64,.62],column:[.65,.64,.61],
  joint:[.42,.41,.40],tactile:[.65,.62,.535],steps:[.49,.48,.46],
  banister:[.46,.455,.45],gate:[.44,.44,.44],trackBed:[.37,.36,.35],
  rail:[.41,.402,.39],sleeper:[.39,.38,.36],conduit:[.43,.42,.41],
  tunnel:[.47,.465,.46],sign:[.77,.765,.74],bolt:[.32,.31,.30],
  bench:[.43,.43,.43],rubble:[.47,.44,.40],wetMark:[.39,.386,.38],duct:[.49,.495,.50],
  leaf:[.31,.33,.28],branch:[.19,.18,.16],
  mortar:[.424,.386,.329],aggregate:[.398,.366,.324],rebar:[.233,.133,.071],
  backfill:[.314,.278,.237],tileShard:[.62,.591,.542],
  wire:[.099,.085,.075],tie:[.214,.15,.11],enamel:[.62,.598,.539],opal:[.77,.75,.693],
  socket:[.172,.158,.121],reflector:[.651,.637,.589],trim:[.374,.339,.281],spall:[.384,.35,.297],
  boreBed:[.32,.309,.282],boreLiner:[.414,.407,.371],boreRib:[.443,.427,.408],boreScar:[.386,.347,.28],
  boreMud:[.217,.18,.127],borePlate:[.268,.218,.181],flood:[.16,.162,.136],
  boreCable:[.055,.049,.043],boreMetal:[.356,.326,.285],boreBox:[.438,.476,.434],borePipe:[.267,.23,.183],
  boreHazard:[.777,.503,.118],boreCeramic:[.67,.648,.553],boreYellow:[.663,.372,.049],boreLabel:[.656,.67,.597],boreInsulator:[.121,.106,.089],
  carBody:[.62,.594,.51],carTeal:[.053,.227,.20],carFrame:[.267,.263,.229],carRubber:[.048,.043,.036],
  carGlass:[.066,.107,.115],carRust:[.218,.115,.06],carStripe:[.613,.356,.128],carLamp:[.565,.52,.432],
  carSeat:[.084,.168,.175],carMark:[.721,.694,.547],carSteel:[.373,.377,.355],carDark:[.133,.122,.108],waymark:[.208,.281,.243],
  ...quayKinds,...outpostMaterials
};
export const SUN=[-.63,1,-.25];
export const solarRadius=.00465;
export const sunlight=[1,.855,.653], skylight=[.154,.192,.258];
// Aperture bounding rectangle at the top of the slab. The broken lip,
// reinforcement bars and metal grille are traced as three-dimensional solids.
export const shaft={y:5.81,x0:-8.232,x1:-1.82,z0:-12.36,z1:-5.58};
// Recessed ventilation wells. Depth prevents direct sun from crossing the
// lower outlet. None adds an ambient constant to the room.
export const vents=[
  {x:-2.91,s:-2.08,w:1.49,d:4.6,base:5.27,top:7.78},
  {x:-2.94,s:20.56,w:.98,d:3.8,base:5.27,top:7.01},
  {x:1.04,s:31.65,w:1.17,d:4.22,base:5.27,top:7.3},
  {x:-2.85,s:42.9,w:.92,d:3.6,base:5.27,top:6.92},
  {x:2.15,s:46.15,w:1.1,d:3.85,base:5.27,top:7.18},
  {x:-13.83,s:13.02,w:.77,d:2.95,base:8.06,top:9.44}
];
// The daylight integrator tests these bounds against the actual holes in the vault.
export const boreShaft={x0:-3.06,x1:2.32,y:6.42,z0:-65.48,z1:-51.79};
export const manhole={x0:.31,x1:2.72,z0:-55.398,z1:-52.84,y:5.434};
export const apertures=[shaft,...vents.map(({x,s,w,d,top})=>({
  x0:x-w/2,x1:x+w/2,z0:-s-d/2,z1:-s+d/2,y:top
})),manhole,SKY_WINDOW,boreShaft];
