// Static material IDs select one family when the model is uploaded. Keeping
// D3D programs small avoids compiling the train, roof, water and streets for
// every pixel, including the single transparent flooded-track draw.
export const families=['MASONRY','PLATFORM','IRONWORK','TUNNEL','TRAIN','BANK','CAMP','WATER'];
export function finishFamily(k,d){
  if(k===d.FLOOD)return 7;
  if(k>=d.OUTFRAME&&k<=d.OUTPRINT)return 6;
  if(k>=d.QUAYSTONE&&k<=d.QUAYLETTER)return 5;
  if(k>=d.CARBODY&&k<=d.CARDARK)return 4;
  if(k===d.WAYMARK||k>=d.BOREBED&&k<=d.BOREINSULATOR)return 3;
  if(k===d.TACTILE||k===d.STEPS||k===d.PLATFORM||k===d.COLUMN||k===d.SIGN||k===d.BOLT)return 1;
  if(k===d.WIRE||k===d.SOCKET||k===d.ENAMEL||k===d.TRIM||k===d.OPAL||k===d.REFLECTOR||
    k===d.GRATE||k===d.REBAR||k===d.TIE||k===d.RAIL||k===d.SLEEPER||k===d.BENCH||k===d.CONDUIT||
    k===d.GATE||k===d.BANISTER||k===d.DUCT||k===d.LEAF||k===d.BRANCH)return 2;
  return 0;
}
