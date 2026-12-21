// The old information window at the end of the platform became a relief
// counter. The closed gate belongs to the pumps; the exit is up the stairs.
// All parts use the same physical kit, CPU ray field and visibility cells.
import * as T from 'three';
import {stock,right,left,back} from './outpost-kit.mjs';
import {plates} from './outpost-signs.mjs';
import {relief,waiting} from './outpost-camp.mjs';

export const outpostMaterials={
  outFrame:[.126,.139,.139],outZinc:[.423,.419,.378],outLight:[.677,.655,.547],
  outTeal:[.056,.189,.157],outSafety:[.722,.458,.077],outVermilion:[.422,.077,.039],
  outRubber:[.043,.039,.035],outAsh:[.322,.223,.142],outCanvas:[.264,.254,.177],
  outWood:[.291,.203,.115],outGlass:[.058,.108,.116],outPaper:[.724,.667,.489],outPorcelain:[.569,.581,.525],
  outInk:[.083,.219,.179],outPrint:[.686,.694,.605]
};
export const counter={x:-3.32,y:1.024,s:42.62};

function pendant(m,x,y,s,shelter){
  const {box,plate,rod,screw,bezel,group,wire}=m;
  const w=shelter?2.96:2.57,h=shelter?.7:.65,roll=shelter?-.009:-.066;
  group(x,y,s,0,()=>{
    box('Frame',0,0,0,w,h,.133,.83);
    bezel('Zinc',w,h,.193,.031);
    for(const j of [-1,1]){
      const orientation=j===1?0:back;
      group(0,0,-j*.077,orientation,()=>{
        const code=j<0?'exit':shelter?'shelter':'track';
        const finish=j<0?'Ink':shelter?'Print':'Safety';
        plate(finish,code,0,0,0,w-.012,h-.012,.021);
        for(const i of [-1,1]){
          for(const yy of [-1,1])screw((w/2-.041)*i,(h/2-.049)*yy,-.014,.011);
          box(j<0?'Safety':shelter?'Teal':'Frame',0,i*(h/2-.014),-.014,w-.015,.012,.012);
        }
      });
      box('Frame',j*w*.32,h/2+.055,0,.175,.055,.122,.92);
      for(const side of [-1,1])box('Zinc',j*w*.32,h/2+.02,side*.093,.125,.119,.013,.74);
    }
  },roll);
  for(const j of [-1,1]){
    const a=j*w*.32,b=h/2+.08;
    const X=x+a*Math.cos(roll)-b*Math.sin(roll),Y=y+a*Math.sin(roll)+b*Math.cos(roll);
    rod('Zinc',[X,Y,s],[X,4.99,s],.019,.89,8);
    rod('Frame',[X,Y+.011,s],[X,Y+.096,s],.031,.72);
    box('Zinc',X,5.013,s,.184,.068,.154,.77);
  }
  const a=x+.361;
  wire('Rubber',[[a,y+h/2,s],[a+.076,y+h/2+.31,s-.064],[a+.244,y+h/2+.27,s-.11],
    [a+.459,y+.968,s-.074],[a+.466,5.04,s-.045]],.015);
}

// Real circular dial, metal bezels on both sides and independent hands.
// The station stopped at 10:15. Clockwise relative to either observer.
function clock({put,box,group,round,shape}){
  const x=-3.017,y=2.904,s=25.26;
  box('Frame',-3.546,y,s,.07,.365,.256);
  for(const h of [-1,1])box('Zinc',-3.41,y+.094*h,s,.226,.043,.133,.72);
  round('Frame',x,y,s,.788,.185,.88,32,[right,0,0]);
  const g=new T.CylinderGeometry(.5,.5,1,36),{position,normal}=g.attributes;
  const [u,v,w,h]=plates.clock,uv=[];
  for(let i=0;i<position.count;i++){
    if(normal.getY(i)<.95)uv.push(-1,-1);
    else uv.push((u+w*(.5+position.getX(i)))/2048,1-(v+h*(.5+position.getZ(i)))/1024);
  }
  g.setAttribute('surfaceUV',new T.Float32BufferAttribute(uv,2));
  for(const j of [-1,1])group(x,y,s,j<0?back:0,()=>{
    round('Zinc',0,0,-.102,.773,.019,.93,32,[right,0,0]);
    put('Print',g,0,0,-.12,.708,.017,.708,1.14,[right,0,0]);
    for(const [turn,r,d,t,mat] of [[10.25/12,.202,.019,.131,'Frame'],[.25,.298,.011,.144,'Rubber']]){
      group(0,0,-t,0,()=>shape(mat,[[-d,-.042],[-d,r*.69],[0,r],[d,r*.69],[d,-.042]],'s',0,.009),-Math.PI*2*turn);
    }
    round('Vermilion',0,0,-.144,.055,.047,1,12,[right,0,0]);
  });
}

function trackWall(m){
  const {group,board,box,wire,rod,plate}=m;
  m.caster(()=>{
    for(const s of [19.74,40.37]){
      group(4.836,2.044,s,left,()=>{
        board('Print','station',3.395,.836,{d:.092,trim:'Teal',edge:.044,shade:1.1});
        box('Zinc',0,.483,-.036,3.59,.052,.183,.77);
        for(const x of [-1.411,1.411]){
          box('Frame',x,0,.07,.119,1.066,.046);
          box('Frame',x,-.511,-.007,.101,.058,.132);
        }
      });
    }
  });
  m.caster(()=>{
    // Only a broken cover is left over the high-water gauge. A displaced
    // cabinet lid still hangs under the severed bundle, above the safe gauge.
    group(4.825,2.045,31.67,left,()=>{
      board('Safety','level',.405,2.307,{d:.084,edge:.02,trim:'Frame',bolt:false});
      plate('Print','meter',0,1.27,0,.516,.169,.081);
      for(const x of [-.174,.174])box('Frame',x,.082,.07,.05,2.75,.062);
      for(const h of [-.799,-.11,.72])box('Vermilion',-.325,h,-.043,.227,.046,.049);
      for(const j of [-1,1]){
        box('Frame',j*.765,.18,.039,.074,1.95,.117);
        box('Zinc',j*.765,.17,-.027,.128,1.81,.022,.76);
      }
      box('Zinc',0,1.429,-.014,1.776,.053,.236,.68);
    });
    for(const s of [24.88,45.74]){
      group(4.802,2.67,s,left,()=>{
        box('Frame',0,0,0,.538,.741,.247);
        box('Teal',0,0,-.129,.502,.704,.027);
        for(let i=0;i<5;i++)box('Frame',0,-.28+i*.042,-.151,.354,.017,.028,.83,[.25,0,0]);
        plate('Safety','bay',0,.157,-.149,.365,.14,.022);
        for(const side of [-1,1])box('Zinc',.224,.213*side,-.154,.032,.103,.034);
      });
      for(const j of [-1,1]){
        const z=s+j*.133;
        rod('Frame',[4.8,.493,z],[4.8,2.31,z],.023);
        rod('Zinc',[4.796,3.041,z],[4.796,3.62,z],.026);
      }
    }
  });
  // Individual cable arcs with sag between real brackets. One free end
  // hangs from the bottom rack. Stay behind the fixed traction supply.
  const drops=[17.99,21.42,24.88,28.28,31.67,35.12,38.61,42.09,45.74,49.12];
  const mount=i=>i===4?3.691:3.527;
  m.caster(()=>{
    for(const [i,s] of drops.entries()){
      const h=mount(i);
      if(i===0||i===drops.length-1){
        box('Frame',4.771,h,s,.302,.325,.301);
        box('Zinc',4.615,h,s,.027,.274,.271,.67);
        continue;
      }
      box('Frame',4.866,h+.102,s,.115,.438,.089);
      box('Zinc',4.697,h-.055,s,.229,.041,.069,.86);
      box('Zinc',4.602,h+.04,s,.033,.154,.068,.62);
    }
  });
  for(let c=0;c<2;c++){
    const x=4.659+c*.088;
    const path=[];
    for(const [i,s] of drops.entries()){
      if(i){
        const depth=c&&i===4?.719:.187+.119*Math.sin(1.47*i+c);
        for(let j=1;j<=6;j++){
          const t=j/7,curve=4*t*(1-t);
          path.push([x-.063*curve,mount(i-1)*(1-t)+mount(i)*t-depth*curve,drops[i-1]*(1-t)+s*t]);
        }
      }
      path.push([x,mount(i),s]);
    }
    wire(c?'Rubber':'Frame',path,.029,.96,5,1);
  }
  m.caster(()=>{
    wire('Rubber',[[4.84,3.77,28.28],[4.604,3.493,28.25],[4.61,2.94,28.19],
      [4.697,2.489,27.978],[4.746,1.98,27.932],[4.679,1.38,27.99],[4.685,1.061,28.126]],.016);
    wire('Frame',[[4.685,1.066,28.126],[4.702,1.021,28.168],[4.727,1.018,28.218]],.008);
  });

}

function throat(m){
  const {box,board,group,wire,round,put,screw}=m;
  m.caster(()=>{
    // The service gate has a metal skin and bars already. Add the latch,
    // backing stiles, pump room sign and a real padlock on the platform side.
    for(const x of [-3.353,-2.647,-1.922])box('Teal',x,1.389,49.786,.056,2.75,.051);
    for(const y of [.147,.907,2.61]){
      box('Teal',-2.605,y,49.733,2.454,.085,.058,.87);
      for(let i=0;i<6;i++)screw(-3.684+i*.43,y,49.701,.015);
    }
    group(-2.57,3.315,49.882,0,()=>{
      board('Ink','pump',1.28,.394,{trim:'Zinc',d:.075});
      for(const x of [-.43,.43])box('Frame',x,0,.075,.085,.667,.086);
    });
    group(-2.669,1.7,49.704,0,()=>{
      board('Vermilion','restricted',1.34,.392,{trim:'Light',edge:.016});
      box('Frame',0,.001,.04,1.09,.184,.058);
    },.044);
    box('Zinc',-2.612,1.06,49.662,.435,.102,.048,.75);
    for(const x of [-2.75,-2.469])box('Frame',x,1.013,49.714,.092,.25,.071);
    wire('Zinc',[[-2.61,.962,49.607],[-2.61,1.061,49.629],[-2.59,1.092,49.657],
      [-2.558,1.065,49.661],[-2.546,.969,49.633]],.011,.75);
    box('Safety',-2.578,.947,49.616,.107,.094,.06,.66,[.072,.29,-.045]);
  });
  // Reinforced ribbed lip. Keystones run concentric to the actual arch.
  const cx=2.55,cy=1.33;
  for(let i=4;i<22;i++){
    const angle=(i+.5)*Math.PI/22;
    const a=Math.PI/44-.002;
    const width=2.4*Math.tan(a),trim=2.595*Math.tan(a);
    const p=2.483;
    group(cx+p*Math.cos(angle),cy+p*Math.sin(angle),49.973,0,()=>{
      m.shape(i===10||i===11?'Light':'Zinc',[[-width,-.083],[width,-.083],[trim,.112],[-trim,.112]],'s',.027,.091,.73+.093*Math.sin(i));
      screw(0,.019,-.066,.021);
    },angle-right);
  }
  box('Zinc',.063,.061,49.946,.21,2.537,.108,.78);
  for(let i=0;i<10;i++){
    const y=-1.109+.227*i;
    m.shape(i%2?'Frame':'Safety',[[-.057,y-.154],[.174,y-.066],[.174,y+.160],[-.057,y+.072]],'s',49.898,.045,.92);
  }
  m.caster(()=>{
    group(-.514,1.405,49.85,0,()=>{
      board('Safety','bracket',.689,.429,{trim:'Frame',d:.073,edge:.02});
      for(const x of [-.227,.227])box('Frame',x,0,.091,.092,.632,.118);
    });
    group(-.527,-.072,49.86,0,()=>board('Print','notice',.685,.186,{trim:'Zinc',d:.072,bolt:false}));
  });
  box('Frame',-.527,-.072,49.945,.435,.153,.11,.83);
  m.caster(()=>{
    // An unpowered two-colour signal. Its shields are partial cylinders,
    // leaving the lower lenses open, with a separate pair of mounting feet.
    group(-.484,2.614,49.707,0,()=>{
      for(const h of [-.43,.43])box('Frame',0,h,.144,.314,.116,.298);
      box('Frame',0,0,0,.459,1.067,.2,.68);
      for(const j of [-1,1]){
        const y=.243*j;
        round('Zinc',0,y,-.123,.384,.048,.59,20,[right,0,0]);
        round('Rubber',0,y,-.156,.319,.021,.8,20,[right,0,0]);
        round(j>0?'Vermilion':'Glass',0,y,-.173,.28,.013,.67,18,[right,0,0]);
        const profile=new T.CylinderGeometry(.176,.189,.208,11,1,true,-1.74,3.48);
        profile.rotateX(-right);
        put('Frame',profile,0,y,-.256,1,1,1,.68);
        const inverse=profile.clone(),idx=Array.from(inverse.index.array);
        inverse.setIndex(idx.reverse());
        const n=inverse.getAttribute('normal');for(let i=0;i<n.array.length;i++)n.array[i]*=-1;
        put('Rubber',inverse,0,y,-.256,.941,1,.941,.76);
      }
    });
  });
  m.caster(()=>{
    wire('Frame',[[-.401,3.14,49.74],[-.43,3.917,49.89],[.18,4.197,49.91],[2.93,4.247,49.926],[3.38,4.061,49.91]],.026,.88,7);
    wire('Rubber',[[-.512,3.143,49.741],[-.707,3.75,49.727],[-.551,4.214,49.89],[.39,4.229,49.91],
      [2.894,4.344,49.93],[3.517,4.015,49.955]],.017);
    for(const x of [.35,1.598,2.946])box('Zinc',x,4.239,49.93,.061,.319,.14,.69);
  });

}
export function outpost(k){
  const m=stock(k);
  k.caster(()=>{
    pendant(m,-1.63,3.29,17.773,true);
    pendant(m,-1.592,3.082,34.58,false);
  });
  k.caster(()=>clock(m));
  trackWall(m);
  throat(m);
  waiting(m);
  relief(m);
}
