// metre frames shared by the tracer proxies, contact light, collision
// blocks and the new carton meshes. y is the lower face.
const side=Math.PI*.5;
export const packages=[
  [-4.043,.437,21.889,side-.21,.563,.345,.348,'supply'],
  [-4.774,.004,22.577,side+.176,.694,.426,.456,'case'],
  [-5.513,.507,30.068,side,.616,.237,.349,'case',.72],
  ...['supply','case','stencil'].map((code,i)=>[-5.686,.37,41.213+i*.838,side,.692,.457,.416,code,.76+.12*i]),
  [-5.651,.992,42.609,side-.04,.726,.349,.37,'supply'],
  [-5.309,.437,38.465,side-.092,.619,.417,.364,'case',.956],
  [-4.973,.007,39.641,side-.053,.706,.362,.431,'supply',.72]
];
export const trunks=[[-4.055,.002,21.904,side-.27],[-5.317,0,38.474,side-.14,.77]];
export const baggage=[[-5.519,.496,20.615,side-.075],[-4.925,.002,20.453,side+.136,'Teal']];
