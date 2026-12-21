// A flood chart in the bridge's local survey coordinates [d, s] = [-x, -z].
// The player can leave the recommended passage, cross the span or return.
// Paint the *actual* pier, wreck and shoal triangles into a 1 m chart. The
// margin includes half a cell, the launch's bow and its outboard propeller.
const {hypot,floor,ceil,min,max,abs,atan2,sin,cos}=Math;
export const mooring=[35.485,10.98,Math.PI*.5];
export const underway=[39.66,11.551,-.444];
export const channel=[
  {name:'끊어진 다리',goal:[71,-4],marker:[70,-10],text:'여기서 712번이 멈췄어. 오른쪽에 보이는 배로 가.'},
  {name:'솔섬 3호',goal:[114,28],marker:[115,34],text:'저 배가 마지막까지 사람들을 실어 날랐어. 이젠 우리가 건널 차례야.'},
  {name:'다리 아래',goal:[183,-27],marker:[181,-33],text:'예전엔 여기서 고개를 들면 다리 위의 버스가 보였지.'},
  {name:'건너편 등표',goal:[224,27],marker:[230,25],text:'지붕이 꺾인 선착장이 보여? 불을 켤게.'},
  {name:'강나루 선착장',goal:[272,83],marker:[281,82],text:'배 소리가 들려. 옛날처럼 두 번만 울려 줄래?'}
];
export const turnDelta=a=>atan2(sin(a),cos(a));
const lo=33,high=289,bottom=-59,top=113,width=high-lo+1,height=top-bottom+1;
const count=width*height,offsets=[1,-1,width,-width,width+1,width-1,-width+1,-width-1];
export const chartBounds={lo,high,bottom,top,width,height};
const index=(x,y)=>x<lo||x>high||y<bottom||y>top?0:Math.round(x)-lo+(Math.round(y)-bottom)*width;
const from=i=>[lo+i%width,bottom+floor(i/width)];
function shoreline(field,geometry){
  const p=geometry.getAttribute('position'),id=geometry.index;
  if(geometry.boundingBox&&(geometry.boundingBox.min.x> -lo||geometry.boundingBox.max.x< -high||
    geometry.boundingBox.min.z> -bottom||geometry.boundingBox.max.z< -top||geometry.boundingBox.min.y>4.67))return;
  const size=id?id.count:p.count;
  for(let i=0;i<size;i+=3){
    const a=id?id.getX(i):i,b=id?id.getX(i+1):i+1,c=id?id.getX(i+2):i+2;
    if(min(p.getY(a),p.getY(b),p.getY(c))>4.67||max(p.getY(a),p.getY(b),p.getY(c))<1.824)continue;
    const x0=-p.getX(a),x1=-p.getX(b),x2=-p.getX(c);
    if(min(x0,x1,x2)>high||max(x0,x1,x2)<lo)continue;
    const z0=-p.getZ(a),z1=-p.getZ(b),z2=-p.getZ(c);
    if(min(z0,z1,z2)>top||max(z0,z1,z2)<bottom)continue;
    // Intersect each edge with a row, including thin cables and edges of
    // vertical faces that would otherwise disappear from the projection.
    const first=max(bottom,Math.round(min(z0,z1,z2))),last=min(top,Math.round(max(z0,z1,z2)));
    for(let y=first;y<=last;y++){
      let start=Infinity,end=-Infinity;
      for(let k=0;k<3;k++){
        const u=k===0?x0:k===1?x1:x2,v=k===0?z0:k===1?z1:z2;
        const s=k===0?x1:k===1?x2:x0,t=k===0?z1:k===1?z2:z0;
        if(y+.5<min(v,t)||y-.5>max(v,t))continue;
        const r=s-u,d=t-v;
        const x=abs(d)<.00001?u:u+r*max(0,min(1,(y-.5-v)/d));
        const z=abs(d)<.00001?s:u+r*max(0,min(1,(y+.5-v)/d));
        start=min(start,x,z);end=max(end,x,z);
      }
      const x=max(lo,Math.round(start)),stop=min(high,Math.round(end));
      if(x<=stop)field.fill(0,index(x,y),index(stop,y)+1);
    }
  }
}
export function floodChart(geometries){
  const grid=new Float32Array(count).fill(1000);
  for(const g of geometries)shoreline(grid,g);
  // Quay wall, open river limits and the four anchored lanterns.
  for(let i=0;i<count;i++){
    const d=lo+i%width,s=bottom+floor(i/width);
    if(d<=34||d>=283||s<=-57||s>=111||s>94&&d<98||d<46&&s< -15)grid[i]=0;
  }
  for(const {marker} of channel)grid[index(...marker)]=0;
  // Two chamfer sweeps. The pilot prefers water with five metres to spare.
  const diag=Math.SQRT2;
  for(let i=width+1;i<count-width-1;i++)grid[i]=min(grid[i],1+min(grid[i-1],grid[i-width]),diag+min(grid[i-width-1],grid[i-width+1]));
  for(let i=count-width-2;i>width;i--)grid[i]=min(grid[i],1+min(grid[i+1],grid[i+width]),diag+min(grid[i+width+1],grid[i+width-1]));
  const margin=(x,z)=>grid[index(x,z)];
  function visible(x,z,a,b,r=3.34){
    const n=ceil(hypot(a-x,b-z)*2);
    for(let i=1;i<=n;i++)if(margin(x+(a-x)*i/n,z+(b-z)*i/n)<r)return false;
    return true;
  }
  function path(x,z,goal){
    const [a,b]=goal;
    if(visible(x,z,a,b,5.17))return [goal];
    const start=index(x,z),end=index(a,b);
    if(grid[start]<3.34||grid[end]<3.34)return [];
    const cost=new Float32Array(count).fill(Infinity),prev=new Uint32Array(count);
    const queued=new Uint8Array(count),fifo=new Uint32Array(count);
    let read=0,write=1;fifo[0]=start;cost[start]=0;queued[start]=1;
    while(read<write){
      const i=fifo[read++%count];
      queued[i]=0;
      if(cost[i]>=cost[end])continue;
      for(let k=0;k<8;k++){
        const j=i+offsets[k];
        if(grid[j]<3.34)continue;
        if(k>=4&&(grid[i+(j>i?width:-width)]<3.34||grid[i+(k%2?-1:1)]<3.34))continue;
        const next=cost[i]+(k<4?1:diag)*(1+.23*max(0,7-grid[j]));
        if(next>=cost[j]-.0001)continue;
        cost[j]=next;prev[j]=i;
        if(!queued[j]){queued[j]=1;fifo[write++%count]=j}
      }
    }
    if(!Number.isFinite(cost[end]))return [];
    const reverse=[goal],result=[];
    for(let i=prev[end];i&&i!==start;i=prev[i])reverse.push(from(i));
    let j=reverse.length-1;
    while(j>=0){
      let pick=j;
      const range=min(5.125,margin(x,z));
      for(let n=0;n<j;n++)if(visible(x,z,...reverse[n],min(range,margin(...reverse[n])))){pick=n;break}
      const v=reverse[pick];result.push(v);[x,z]=v;j=pick-1;
    }
    return result;
  }
  return {margin,visible,path,grid};
}

export const clearance=3.34;
export const voyageStart=()=>({leg:0,reached:false});
export const checkpoint=(leg)=>leg===0?[...underway]:(()=>{
  const [x,z]=channel[leg-1].goal;
  const next=channel[min(leg,channel.length-1)].goal;
  return [x,z,leg===channel.length?.07:atan2(next[1]-z,next[0]-x)];
})();
export function launch(chart,leg=0){
  const boat={d:0,s:0,yaw:0,rpm:0,speed:0,turn:0,helm:0,throttle:0,surge:0,
    leg,automatic:false,way:[],limit:'',impact:0,distance:0,travelled:0,arrived:false};
  const slide=(a,b,rate,dt)=>b+(a-b)*Math.exp(-rate*dt);
  const clip=(x,a=-1,b=1)=>min(b,max(x,a));
  const distanceTo=([d,s])=>hypot(d-boat.d,s-boat.s);
  function reset(i=boat.leg){
    boat.leg=i;
    [boat.d,boat.s,boat.yaw]=checkpoint(i);
    boat.way=[];boat.speed=boat.rpm=boat.turn=boat.helm=boat.throttle=boat.impact=boat.surge=0;
    boat.distance=i<channel.length?distanceTo(channel[i].goal):0;
    boat.automatic=false;boat.arrived=i===channel.length;boat.limit='';
  }
  function pilot(on=true){
    if(on&&!boat.arrived){
      boat.way=chart.path(boat.d,boat.s,channel[boat.leg].goal);
      if(!boat.way.length)return false;
    }
    boat.automatic=on&&!boat.arrived;
    return boat.automatic;
  }
  function steering(){
    const w=boat.way;
    if(!w.length)return [0,0];
    if(w.length>1&&distanceTo(w[0])<4.1&&chart.visible(boat.d,boat.s,...w[1]))w.shift();
    const [x,z]=w[0],dist=distanceTo(w[0]);
    const desired=atan2(z-boat.s,x-boat.d),angle=turnDelta(desired-boat.yaw);
    const steer=clip((angle-boat.turn*.19)*2.17);
    const free=chart.margin(boat.d,boat.s);
    const target=min(6.45,boat.leg===4&&w.length===1?.21*dist+.09:dist*.74+.23,
      free*.493+.561)*clip(1.224-abs(angle)*1.121,0,1);
    return [clip((target-boat.speed)*1.69+.132*target),steer];
  }
  function integrate(dt,gas,helm){
    if(boat.automatic)[gas,helm]=steering();
    if(boat.arrived)gas=helm=0;
    boat.throttle=slide(boat.throttle,clip(gas),gas<0?11:4.6,dt);
    boat.helm=slide(boat.helm,clip(helm),6.8,dt);
    const a=boat.throttle,g=abs(boat.speed);
    const push=a>=0?a*3.396:a*(boat.speed>0?5.894:1.672);
    const gain=push-boat.speed*(.133+.028*g+.128*abs(boat.helm)+Number(boat.arrived)*1.82);
    boat.speed=clip(boat.speed+gain*dt,-2.66,8.72);
    boat.surge=slide(boat.surge,gain,3.4,dt);
    boat.rpm=slide(boat.rpm,clip(.63*abs(a)+g*.044,0,1),4.46,dt);
    boat.turn=slide(boat.turn,boat.helm*(.897-.022*g),5.286,dt);
    boat.yaw=turnDelta(boat.yaw+boat.turn*dt);
    const bearing=boat.yaw-.148*boat.turn;
    const dx=cos(bearing)*boat.speed*dt,dz=sin(bearing)*boat.speed*dt;
    const x=boat.d+dx,z=boat.s+dz;
    boat.impact=max(0,boat.impact-dt*2.743);
    if(chart.margin(x,z)<clearance){
      // A soft fender catches the hull. Sliding along the unobstructed
      // component allows a player to turn away without teleporting.
      if(chart.margin(x,boat.s)>=clearance)boat.d=x;
      if(chart.margin(boat.d,z)>=clearance)boat.s=z;
      boat.impact=max(boat.impact,min(1,g*.143));
      boat.speed*=-.147;
      boat.limit=x<38||x>278||z< -52||z>106||x<97&&z>88?'수로의 끝':'얕은 물';
      if(boat.automatic)pilot();
    }else{
      boat.d=x;boat.s=z;boat.travelled+=abs(boat.speed)*dt;
      if(chart.margin(x,z)>4.5)boat.limit='';
    }
    if(boat.arrived)return;
    boat.distance=distanceTo(channel[boat.leg].goal);
    if(boat.distance<=(boat.leg===channel.length-1?5.8:9.4)){
      boat.leg++;
      if(boat.leg===channel.length){
        boat.arrived=true;boat.automatic=false;boat.way=[];
        boat.distance=0;boat.speed=clip(boat.speed,-.2,2.17);
      }else{
        if(boat.automatic)pilot();
        boat.distance=distanceTo(channel[boat.leg].goal);
      }
    }
  }
  function step(dt,gas=0,helm=0){
    if(boat.automatic&&(abs(gas)>.083||abs(helm)>.083))pilot(false);
    const n=max(1,ceil(dt*90));
    for(let i=0;i<n;i++)integrate(dt/n,gas,helm);
  }
  reset(leg);
  return Object.assign(boat,{step,reset,pilot});
}
