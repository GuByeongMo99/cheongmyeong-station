// s is measured towards the tunnel (-Z). Screen right is +s when facing the city.
export const QUAY=Object.freeze({
  gate:-15.766, pass:3.08, base:-16.1, run:-17.05, crest:-24.85, rise:8.84, steps:26,
  face:-33.6, near:2.25, far:23.8, axis:13.015, half:2.165, tide:2, beacon:[-455,112,-90], radio:[-31.977,9.79,-16.54]
});
export const SKY_WINDOW={y:18,x0:-40,x1:-15.35,z0:-29.5,z1:-.45};
export const SURFACE_VIEWS=[
  {name:'1번 출구',key:'O',p:[-26.44,10.47,-13.44],look:[-73,12.43,-10.75]},
  {name:'강변 난간',key:'I',p:[-32.38,10.47,-11.92],look:[-105,14,-15]},
  {name:'임시 구호소',key:'X',p:[-1.86,1.63,-40.36],look:[-3.77,1.17,-43.09]}
];
export const quayKinds={
  quayStone:[.427,.408,.392],quayMortar:[.403,.384,.353],quayStucco:[.641,.602,.517],
  quayPaver:[.477,.462,.424],quayBrick:[.36,.166,.096],quayBark:[.251,.172,.112],
  quaySteel:[.352,.312,.27],quayEnamel:[.586,.596,.531],quayRust:[.251,.115,.056],
  quayRubber:[.061,.055,.051],quayGreen:[.038,.24,.185],quayAmber:[.94,.55,.071],
  quayTimber:[.354,.214,.122],quayGlass:[.091,.151,.164],quayBlue:[.057,.163,.248],
  quayPlate:[.713,.702,.611],quayLetter:[.027,.118,.094]
};
