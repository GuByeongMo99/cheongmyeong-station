// A dry, immutable daylight shadow field for the outdoor structure. Its coordinates
// are projected along the same solar vector as the station's CPU bake.
// Three tight windows share a single-channel 4 MiB 16-bit lookup. Generate
// it once at construction, including silhouettes, never for a water pass.
export const SUN_WIDTH=2048,SUN_HEIGHT=1024;
export const SUN_WINDOWS=[
  [10,-51,9,0,0,1024,512],
  [60,18,10,1024,0,1024,512],
  [122,-68,8,0,512,2048,512]
];
export const SKY_WIDTH=1024,SKY_HEIGHT=512;
const skyWindows=[[20,-56,4,0,0,SKY_WIDTH,SKY_HEIGHT]];
// A lower resolution top-down field also records the awnings, piers,
// sheltered road deck and debris. It attenuates sky and ground bounce in
// enclosed spots which never receive a direct solar shadow.
import {castField} from '../engine/height-field.mjs';
export function castCrossing(regions,sky=false){
  return castField(regions,sky?SKY_WIDTH:SUN_WIDTH,sky?SKY_HEIGHT:SUN_HEIGHT,
    sky?skyWindows:SUN_WINDOWS,sky);
}

// Sun direction from estuary-air.glsl. The coordinates are orthonormal,
// preserving the width of the bridge stays across the downstream bank.
export const eveningFrame={
  right:[-.268599165,0,.963252038],up:[.205011086,.977088757,.057166561],
  light:[-.941182736,.212832237,-.262445225],bias:64,units:168
};
export const EVENING_WIDTH=2560,EVENING_HEIGHT=1536;
export const EVENING_WINDOWS=[
  [20,-64,15.5,0,0,896,1536],             // piers and full western span
  [25.5,-16.25,37,896,0,1664,960],        // road break and both vehicle decks
  [-44,-30,28,896,960,1104,576]           // packet boat and shoal
];
export function sunsetCrossing(regions){
  return castField(regions,EVENING_WIDTH,EVENING_HEIGHT,EVENING_WINDOWS,false,eveningFrame);
}
