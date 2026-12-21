const round=x=>Math.round(100*x)/100;
export function distribution(samples){
  if(!samples.length)return null;
  if(samples.some(v=>!Number.isFinite(v)||v<0))throw Error('bad sample');
  const sum=s=>s.reduce((a,b)=>a+b,0);
  const sorted=Array.from(samples).sort((a,b)=>a-b),n=samples.length;
  const at=q=>round(sorted[Math.max(0,Math.ceil(n*q)-1)]);
  const slow=sorted.slice(-Math.ceil(n*.01));
  return {frames:n,seconds:round(sum(samples)/1000),fps:round(n*1000/sum(samples)),
    low:round(slow.length*1000/sum(slow)),p50:at(.50),p95:at(.95),p99:at(.99),max:at(1),
    over16:samples.filter(x=>x>1000/60).length,over33:samples.filter(x=>x>1000/30).length,
    over50:samples.filter(x=>x>50).length,over100:samples.filter(x=>x>100).length};
}
