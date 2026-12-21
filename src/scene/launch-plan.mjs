// Metres in the river d/up/s survey. All moving and static parts share
// the same inclined axes, reference planes and calibrated dial centres.
export const helmEye=[1.293,1.723,.061];
export const art={
  rpm:[0,0,512,512],speed:[512,0,1024,512],oil:[1024,0,1408,384],
  volts:[1408,0,1792,384],notice:[1024,389,2017,509],
  number:[0,516,864,748],license:[865,516,1841,745],maker:[0,759,741,917],
  handle:[749,759,1539,899],unit:[1611,750,2032,1012],sticker:[6,924,1232,1021]
};
export const stations=[
  // distance, maximum beam / 2, sheer, height of the keel
  [-2.411,.827,.566,-.226],[-2.029,.909,.578,-.286],[-1.18,.974,.591,-.352],
  [-.13,.991,.604,-.392],[.715,.957,.632,-.354],[1.232,.877,.679,-.286],
  [1.664,.759,.723,-.211],[2.014,.587,.783,-.138],[2.37,.333,.847,.027],
  [2.562,.137,.912,.321],[2.646,.022,.939,.698]
];
export const wheelAt=[-.477,1.013,-.061],wheelSlope=-.438;
export const gauges=[
  [-.121,1.17,-.238,.086,'speed'],[-.12,1.17,-.023,.087,'rpm'],
  [-.136,1.122,.163,.053,'oil'],[-.136,1.122,.315,.053,'volts']
];
export const lever=[-.184,1.029,.537];
export function dialPivot([d,y,s]){
  const reach=.081;
  return [d-reach*Math.cos(.286),y+reach*Math.sin(.286),s];
}
