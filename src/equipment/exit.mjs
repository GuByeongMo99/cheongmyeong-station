import {ironwork,finish as M,shade} from './ironwork.mjs';
import {RIGHT,LEFT,UP,DOWN,BACK,PI,half,sin,cos,tau} from './foundry.mjs';
import {quayInk,mountPrint} from './signage.mjs';
import {green,white} from './wayfinding.mjs';
const patina=[.091,.227,.194,37],zinc=[.322,.343,.357,21],ox=[.122,.076,.044,25];

// Form the return hook of each corrugated slat in section. The valley
// and back are separate faces with a single, rolled bead at each pitch.
export function curtain(k,y,m,width=3376,z0=0){
  const row=[[-44,1],[-41,21],[-38,28],[-32,32],[-28,30],[-20,17],[-11,14],
    [12,10],[21,13],[31,21],[36,20],[40,11],[42,1],[39,-12],[32,-19],[27,-18],[10,-24],[-7,-27],
    [-23,-34],[-31,-35],[-36,-29],[-41,-17]];
  for(let i=0;i<row.length;i++){
    const [a,b]=row[i],[c,d]=row[(i+1)%row.length];
    const dist=Math.hypot(c-a,d-b);
    // +Z is the approaching player's side of the curtain.
    const v=(x,y0,z)=>k.vertex(i<4?M.zinc:i===18?M.iron:m,x,y+y0,z+z0,0,(b-d)/dist,(c-a)/dist,i===3?.83:.161);
    for(let j=0;j<=4;j++){
      const p=v((j-2)*width*.25,a,b),q=v((j-2)*width*.25,c,d);
      if(j)k.quad(p-2,p,q,q-2);
    }
  }
}
export function curtainDoor(reduced=false){
  const k=ironwork(reduced),{panel,group,disc,nut,turn,ring,screw,sweep}=k;
  for(let i=0;i<36;i++){
    const y=123+83*i;
    curtain(k,y,i<2||i===25?ox:shade(zinc,.914+.107*cos(i*3.61)));
    if(i%3===1)for(const q of [-1,1]){
      panel(M.iron,1607*q,y,23,49,58,21,8,2.4);
      nut(1607*q,y,34,9);
    }
  }
  panel(M.iron,0,66,0,3406,99,126,14,4.37,null,{grid:89});
  panel('rubber',0,21,0,3408,42,135,17,4.49);
  for(const x of [-1634,1634])panel(M.scale,x,70,7,137,112,141,14,3.68);
  for(const q of [-1,1])group([0,0,0],q>0?null:BACK,()=>{
    // Printed stripes stay on the kick strip and in both shadow passes.
    for(const j of [-1,1]){
      panel(M.yellow,758*j,73,65,1511,79,16,6,1.79,null,{art:101,grid:76});
      for(const f of [-1,1])nut(758*j+f*729,74,73,10);
      const x=j*1003;
      panel(M.black,x,229,44,328,85,39,16,3.98);
      panel(M.zinc,x,229,66,302,68,13,11,2.84);
      for(const a of [-1,1])nut(x+132*a,229,73,9);
      sweep('steel',[[x-97,225,66],[x-97,225,98],[x-89,225,119],[x-72,225,128],
        [x+76,225,128],[x+89,225,122],[x+97,225,103],[x+97,225,66]],14,14);
      disc('rubber',x-75,225,128,17,150,RIGHT,15);
    }
    group([0,1530,56],[0,0,-.033],()=>{
      panel(M.iron,0,0,0,1292,491,57,24,5.11,null,{grid:48});
      panel(white,0,0,32,1233,441,18,16,2.3,null,{art:102,grid:43});
      for(const i of [-1,1])for(const j of [-1,1])nut(i*597,j*203,41,12);
    });
  });
  return k.finish('1번 출구 방재 셔터');
}

export function operator(reduced=false){
  const k=ironwork(reduced),{panel,turn,nut,screw,disc,ring,pipe,sweep}=k;
  panel(patina,0,64,0,347,578,142,26,5.54,null,{grid:43});
  panel('rubber',0,62,69,323,545,23,13,3.23);
  panel(M.zinc,0,65,86,306,521,48,17,4.06,null,{grid:46});
  panel(M.iron,0,-9,115,186,233,29,21,4.7,null,{grid:24});
  panel(white,0,247,119,178,132,24,9,2.62,null,{art:quayInk('gate'),grid:23});
  for(const q of [-1,1]){
    for(const x of [-1,1])nut(x*126,65+q*232,110,11);
    for(const y of [195,301])screw(76*q,y,131,5);
  }
  // Raised pilot switch in a compressible boot and rolled collar.
  disc('rubber',0,0,127,80,13,null,26);
  turn(M.yellow,0,0,135,[[0,73],[6,77,.759],[12,77],[17,73],[21,63],[22,53],[18,46]],30,null,false);
  ring('bakelite',0,0,154,49,5,null,28,7);
  turn(M.iron,0,0,133,[[0,48],[13,49],[18,46,.72],[21,44],[22,38]],30,null,false);
  turn([.089,.814,.526,47],0,0,143,[[0,39],[9,40],[15,39.2],[18,35.1],[20,25],[21,12],[21.22,1]],36);
  ring('nickel',0,0,155,41.16,1.61,null,32,6);
  for(const s of [-1,1])for(const j of [-1,1])screw(s*74,j*93-9,130,6);
  panel(M.iron,0,358,17,398,251,26,14,4.61,[-half+.084,0,0]);
  turn(M.scale,0,382,-39,[[0,35],[31,36],[42,29]],6,UP);
  sweep('rubber',[[0,418,-39],[0,1511,-39],[-16,1634,-42],[-63,1707,-51],[-192,1741,-72],
    [-626,1741,-137]],23,13);
  for(const y of [531,1131,1467]){
    panel(M.iron,0,y,-44,181,51,61,9,1.98);
    for(const j of [-1,1])nut(j*59,y,-14,11);
    disc(M.zinc,0,y-18,-33,33,36,UP,12);
  }
  return mountPrint(k.finish('비상 셔터  /  방우형 개폐 스위치'));
}
export function guides(reduced=false){
  const k=ironwork(reduced),{group,panel,disc,nut,turn,screw,rim,pipe,sweep,cord}=k;
  panel(M.iron,0,3322,0,4329,542,487,26,7.3,null,{grid:124});
  panel(patina,0,3337,246,4198,421,62,16,4.27,null,{grid:91});
  panel(green,0,3340,282,1740,361,21,13,2.3,null,{grid:53,art:quayInk('exit',true)});
  rim(M.zinc,0,3340,252,1777,398,21,47,14,3.63);
  for(const j of [-1,1]){
    const x=j*1915;
    for(const z of [-66,66]){
      panel(M.iron,x-j*263,1511,z,96,3028,69,11,2.92,null,{grid:112});
      panel(M.zinc,x-j*250,1514,z<0?-93:93,190,3042,48,11,2.94,null,{grid:109});
      panel('rubber',x-j*291,1518,z<0?-39:39,49,3012,19,8,1.94);
    }
    k.fixture(()=>panel(M.scale,x,1490,251,476,2980,32,14,2.53,null,{grid:83}));
    for(const dir of [-1,1]){
      for(let i=0;i<6;i++){
        const h=150+505*i;
        nut(x+j*170,h,dir===1?267:-236,19,dir<0?BACK:null);
        nut(x-j*222,h,dir*117,13,dir<0?BACK:null);
      }
    }
    panel(M.iron,x,122,266,484,244,29,14,2.81);
    for(const q of [-1,1])nut(x+163*q,119,281,17);
    // Brackets link both indicators to the headbox above the curtain.
    k.fixture(()=>panel(M.iron,j*1289,2975,244,93,260,46,11,3.26));
    k.fixture(()=>panel(M.zinc,j*1289,2851,234,291,147,63,19,3.21));
    panel(foot,j*1289,2941,258,301,119,23,14,3.12,UP);
    group([1289*j,2847,266],null,()=>{
      k.fixture(()=>panel(foot,0,0,5,263,121,31,19,4.73));
      panel(M.black,0,0,24,237,104,23,18,3.21);
      rim(M.zinc,0,0,32,218,91,18,23,7.8,2.41,null,4);
      panel([.073,.696,.495,48],0,0,40,205,77,31,13,6.71,null,{grid:18,seg:5});
      panel(M.iron,0,65,31,286,108,11,14,3,UP);
      for(const a of [-1,1]){
        screw(a*117,0,21,7,null,'nickel');
        for(const z of [-21,21])screw(a*98,z*1.523,44,3.23);
      }
      cord('rubber',[[0,49,0],[0,73,-27],[-34*j,88,-92],[-56*j,186,-81],
        [-93*j,263,-19]],9.42,9,3);
    });
    for(const x of [-99,99])nut(j*1289+x,2850,265,11);
    for(const z of [981,1997])for(const y of [3163,3517])nut(j*z,y,278,13);
    panel(M.iron,j*1196,3107,278,1068,64,66,9,2.13);
  }
  return mountPrint(k.finish('출구  /  방재셔터 권취부와 양쪽 안내 레일'));
}
const foot=[.091,.116,.116,21];
