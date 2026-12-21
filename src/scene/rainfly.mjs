// Common support points for the cloth, ropes and CPU light proxy.
export function fly(u,v){
  const du=4*u*(1-u),dv=4*v*(1-v),d=du*dv;
  const folds=.043*Math.sin(31*u+5*v)+.022*Math.sin(47*u-1.7*v)+.033*Math.cos(21*v+3*u);
  return [-5.96+u*(2.034+.38*v)+.08*dv*(.5-u),
    2.289+.391*v+.158*(1-u)-.225*du-.163*dv-.071*d+folds*(.26+.74*d),
    37.123+3.144*v+.23*u*(1-v)+.093*du*(.5-v)];
}
