import {percentile} from './protocol.mjs';

// Interactive groups with matching controls, separate from the field protocol.
export const quick=['route/platform','route/hold','route/walk','route/quay','control/platform'];
export const tactics=[
  'isolated/platform','batch/platform','visibility/platform','depth/camp',
  'shadow/hold','shadow/walk','reflection/hold','reflection/walk','area/walk',
  'stable/hold','control/hold','control/walk','control/platform','control/camp'
];

// The two independent user-facing pages make the same decision from raw pairs.
export function judgeLive(row,s,all){
  const direction=Math.sign(s.pct);
  const noise=(all??[]).filter(r=>r.id.startsWith('control/')).flatMap(r=>r.pairs.map(t=>Math.abs(100*(t.A.ms-t.B.ms)/t.A.ms)));
  const floor=Math.max(2,2*s.mad,noise.length?percentile(noise,.9):0);
  const votes=row.pairs.filter(p=>Math.sign(p.A.ms-p.B.ms)===direction).length;
  const clear=!row.id.startsWith('control/')&&s.samples>=6&&votes>=.75*s.samples&&s.ab*direction>0&&s.ba*direction>0&&Math.abs(s.pct)>=floor;
  return {floor,clear,controls:noise.length};
}
