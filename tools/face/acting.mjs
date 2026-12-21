// Deterministic performance used by both the live preview and the offline capture.
export const clamp=(a,b,t)=>Math.max(a,Math.min(b,t))
export const mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,t){const q=clamp(0,1,(t-a)/(b-a));return q*q*(3-2*q)}
export function keyed(t,arr){
 if(t<=arr[0][0])return arr[0][1]
 for(let i=1;i<arr.length;i++)if(t<arr[i][0]){
  return mix(arr[i-1][1],arr[i][1],smooth(arr[i-1][0],arr[i][0],t))
 }
 return arr[arr.length-1][1]
}
export function blinkCurve(t){
 return smooth(0,.094,t)*(1-smooth(.129,.293,t))
}
export function natural(t,yaw=0,focus=0,calm=0){
 const mod=((t%13.78)+13.78)%13.78
 const blink=Math.max(...[2.18,6.37,9.03,9.52,12.61].map(x=>blinkCurve(mod-x)))
 const glance=keyed(mod,[[0,0],[1.56,0],[1.69,-3],[2.28,-3],[2.39,-12.4],[4.02,-12.4],[4.14,-1.5],[5.04,-1.5],[5.16,.7],[6.43,.7],[6.53,8.9],[8.2,8.9],[8.31,5.4],[9.13,5.4],[9.22,-1],[11.08,-1],[11.2,-5.6],[12.54,-5.6],[12.7,0],[13.78,0]])
 const vertical=keyed(mod,[[0,0],[2.29,.5],[2.42,1.8],[4.06,1.7],[4.13,.4],[6.41,.3],[6.52,-2.3],[8.36,-2.4],[8.45,-.2],[9.14,0],[9.24,2.2],[11.31,1.8],[12.72,0],[13.78,0]])
 const gaze=clamp(-14,14,Math.sin(yaw*Math.PI/180)*47)*smooth(116,62,Math.abs(((yaw%360)+540)%360-180))
 const breath=Math.sin(1.62*t)
 const breath2=Math.sin(1.07*t)
 const headY=1.07*Math.sin(t*.84)+.65*Math.sin(1.71*t)+.31*keyed(mod,[[1,0],[2.28,0],[3.11,-7.3],[3.7,-7.4],[4.94,0],[6.52,0],[7.23,6.3],[8.2,6.3],[9.32,0],[13.78,0]])
 return {
   headX:.60*breath+.48*breath2+.63*vertical+focus*1.44-calm*.44,
   headZ:-.95*Math.sin(t*.62)+.22*Math.cos(t*.42)-.34*focus,
   headY,rise:3.2*breath+1.2*Math.sin(t*3.04),
   dx:clamp(-19.5,19.5,gaze+glance-.71*headY+.43*Math.sin(t*6.4)),
   dy:clamp(-8,8,vertical+.4*Math.sin(3.21*t)+1.1+focus*.8),
   blink:Math.max(blink,.028+.012*breath+.124*focus+.067*calm+.007*Math.cos(4.7*t)),
   focus:focus+.046*(1+Math.sin(1.5*t))*(1-calm-focus),
   calm:calm
 }
}
export function composition(yaw,height,pitch,aspect){
 const a=Math.sin(yaw*Math.PI/180), b=Math.cos(yaw*Math.PI/180)
 const zoom=smooth(1270,574,height),profile=smooth(.26,.91,Math.abs(a))
 const around=smooth(.38,-.3,b)
 const x=a*mix(28.,89.,zoom)*(1-around)
 const z=mix(mix(405,163,zoom),527,Math.max(around,profile*.81))
 const y=mix(571,626,smooth(570,1240,height))+Math.max(0,height-1300)*.337
 const at=[x,y+pitch*.86,z]
 return {height,yaw,pitch,at}
}
