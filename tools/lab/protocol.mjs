// Engine-neutral statistics. The unit of replication is an A/B block pair.
// Never treat all frames from one warm GPU queue as independent observations.
export function median(values){
  if(!values.length)throw Error('Empty measurement');
  const a=[...values].sort((x,y)=>x-y),k=a.length>>1;
  return a.length%2?a[k]:(a[k-1]+a[k])/2;
}
export function percentile(values,q){
  if(!values.length||q<0||q>1)throw Error('Invalid quantile');
  const a=[...values].sort((x,y)=>x-y);
  return a[Math.max(0,Math.ceil(a.length*q)-1)];
}
export function order(pair,round=0){return (pair+round)%2?'BA':'AB'}
export function summarize(pairs){
  if(!pairs.length||pairs.some(p=>!(p.A?.ms>0&&p.B?.ms>0)))throw Error('Incomplete pair');
  const a=pairs.map(p=>p.A.ms),b=pairs.map(p=>p.B.ms),diff=a.map((v,i)=>v-b[i]),pct=diff.map((d,i)=>100*d/a[i]);
  const center=median(pct),samples=pairs.length;
  const names=Object.keys(pairs[0].A.counts??{});
  const aggregate=k=>Object.fromEntries(names.map(n=>[n,median(pairs.map(p=>p[k].counts[n]/p[k].frames))]));
  const byOrder=k=>{const d=pct.filter((_,i)=>pairs[i].order===k);return d.length?median(d):null};
  return {a:median(a),b:median(b),delta:median(diff),pct:center,wins:pct.filter(x=>x>0).length,samples,
    p10:percentile(pct,.1),p90:percentile(pct,.9),mad:median(pct.map(x=>Math.abs(x-center))),
    ab:byOrder('AB'),ba:byOrder('BA'),A:aggregate('A'),B:aggregate('B')};
}
export function intervalStats(ms){
  if(!ms.length||ms.some(x=>!(x>0&&Number.isFinite(x))))throw Error('Invalid cadence');
  return {frames:ms.length,fps:1000*ms.length/ms.reduce((a,b)=>a+b,0),p50:median(ms),p95:percentile(ms,.95),
    p99:percentile(ms,.99),max:Math.max(...ms),slow:ms.filter(x=>x>1000/60+.25).length,stalls:ms.filter(x=>x>50).length};
}
// Display RGB. The >20 criterion is the largest individual channel, not all three.
// RGBA buffers can be either orientation, as long as both inputs match.
export function difference(a,b){
  if(!a.length||a.length!==b.length||a.length%4)throw Error('Dimensions differ');
  let sum=0,large=0,any=0,peak=0,luma=0,dark=0,white=0;
  const n=a.length/4;
  for(let i=0;i<a.length;i+=4){
    const r=Math.abs(a[i]-b[i]),g=Math.abs(a[i+1]-b[i+1]),bl=Math.abs(a[i+2]-b[i+2]);
    const d=Math.max(r,g,bl);peak=Math.max(peak,d);
    any+=Number(d>0);large+=Number(d>20);sum+=r+g+bl;
    const y=(b[i]*54+b[i+1]*183+b[i+2]*19)/256;
    luma+=y;dark+=Number(y<3);white+=Number(y>251);
  }
  return {pixels:n,mae:sum/(3*n),over20:100*large/n,changed:100*any/n,peak,brightness:luma/n,black:100*dark/n,white:100*white/n};
}
