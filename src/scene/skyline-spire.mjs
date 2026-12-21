import {SURF,add,dark,frame,lerp} from './skyline-mesh.mjs';
import {seeded} from './kit.mjs';

// The glass district's older office tower has lost an entire corner. Its
// neighbour was still under construction. The shaft narrows in stages,
// exposing two plant floors and a partially installed crown above the roof.
export function westernSpire(g){
  const s=-177,d=744;
  g.choose(s,d);
  const f=frame(s,d,-.317,2.32,-.021);
  const box=(...params)=>g.box(f,...params);
  const pipe=(a,b,r,col)=>g.tube(a,b,r,col,SURF.METAL,5);
  const steel=0x988e7d,aluminium=0xb2aea0,girder=0x534f47;
  const rand=seeded(9871774);
  const plan=[[-.724,1],[.724,1],[1,.694],[1,-.694],[.724,-1],[-.724,-1],[-1,-.694],[-1,.694]];
  const level=n=>n*3.953;
  const ring=(n,offset=0)=>{
    const width=20.91-n*.142;
    return plan.map(([x,z])=>f(x*(width+offset)-.117*n,level(n),z*(width-1.612+offset)));
  };
  // A reinforced core contributes to the common height and shadow field
  // and remains visible through the open equipment storeys.
  box(-2.1,level(19),0,18.11,level(38),17.92,0x595a53,SURF.FACTORY,6,29,77);
  function band(n,height,offset,col){
    const a=ring(n,offset),b=ring(n+height,offset);
    const top=f(-.117*n,level(n+height),0),bottom=f(-.117*n,level(n),0);
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      g.quad(a[j],a[k],b[k],b[j],col,SURF.METAL);
      g.tri(top,b[j],b[k],col);
      g.tri(bottom,a[k],a[j],girder);
    }
  }
  for(const [lo,hi] of [[0,11],[11,24],[25,32],[34,38]]){
    const a=ring(lo),b=ring(hi);
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      const tint=j%2?0x5f625d:0x728082;
      g.quad(a[j],a[k],b[k],b[j],tint,SURF.GLASS,j%2?4:12,hi-lo,37+lo*2+j);
    }
  }
  for(let n=3;n<38;n+=3)if(n!==24&&n!==33)
    band(n-.029,.101,.178,0x777567);
  for(const n of [11,24,25,32,34,38])band(n-.21,.317,.672,n===34?aluminium:girder);
  const lower=ring(0,.32),top=ring(38,.32);
  for(let j=0;j<8;j++){
    pipe(lower[j],top[j],.394,steel);
    if(j%2)continue;
    for(const u of [.25,.5,.75]){
      const a=lerp(lower[j],lower[j+1],u),b=lerp(top[j],top[j+1],u);
      pipe(a,b,.198,aluminium);
    }
    for(const [lo,hi] of [[24,25],[32,34]]){
      const a=ring(lo),b=ring(hi);
      for(let i=0;i<6;i++){
        const p=i%2?b:a,q=i%2?a:b;
        pipe(lerp(p[j],p[j+1],i/6),lerp(q[j],q[j+1],(i+1)/6),.277,steel);
      }
      if(j===0&&hi===34){
        // The two surviving ends of a window washing gantry hang at
        // different heights on the river façade.
        const start=add(a[0],[3,-14.312,1.08]),end=add(start,[9,-2.37,.88]);
        pipe(start,end,.479,girder);
        for(const p of [start,end]){
          pipe(p,add(p,[.92,19.72,.142]),.112,girder);
          pipe(p,add(p,[0,1.18,0]),.14,steel);
        }
        pipe(add(start,[0,1.18,0]),add(end,[0,1.18,0]),.145,steel);
      }
    }
  }
  const roof=level(38);
  box(-6.83,roof+4.729,-.48,13.61,8.86,17.56,0x656058,SURF.MALL,6,2,191);
  box(-6.83,roof+9.27,-.48,14.82,.68,18.26,0x9e978b,SURF.METAL);
  box(-8.91,roof+12.67,-2.19,7.42,6.72,10.21,0x7c7768);
  for(const x of [-11.1,-8.7]){
    const a=f(x,roof+16,-2.41);
    pipe(a,add(a,[.13,x===-11.1?10.6:5.63,.039]),.181,steel);
  }
  const crown=top.map((p,j)=>add(p,[.127,22.51-.7*(14+plan[j][0]*14),0]));
  for(let j=0;j<8;j++){
    const k=(j+1)%8;
    pipe(top[j],crown[j],.278,aluminium);
    if(j===4)continue;
    pipe(crown[j],crown[k],.284,steel);
    const n=j%2?3:9;
    for(let i=0;i<n;i++){
      const a=lerp(top[j],top[k],i/n),b=lerp(top[j],top[k],(i+1)/n);
      const p=lerp(crown[j],crown[k],i/n),q=lerp(crown[j],crown[k],(i+1)/n);
      if(i)pipe(a,p,.169,girder);
      if(rand()<.43){
        const dim=dark(0x686d64,.77+.36*rand());
        g.quad(a,b,q,p,dim,SURF.GLASS,2,4,82+j);
        g.quad(b,a,p,q,girder,SURF.METAL);
      }else pipe(i%2?a:b,i%2?q:p,.13,steel);
    }
  }
}
