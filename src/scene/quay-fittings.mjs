import * as T from 'three';
import {QUAY as Q} from './quay-plan.mjs';
import {printOn} from './quay-ink.mjs';
import {sweep} from './sweep.mjs';
import {seeded} from './kit.mjs';

const Y=Q.rise,wall=Q.crest,pi=Math.PI;
const tube=(k,kind,path,r=.015,shade=.84,sides=7)=>sweep(k,'quay'+kind,path,r,shade,{sides,steps:3});
const cell=(k,tag,x,y,s,w,h,d,shade=1,angles)=>{
  k.tag('quay'+tag);k.box(x,Y+y,s,w,h,d,shade,angles);
};
// Old service entrance. All wooden and metal slats have separate returns.
function shutters(k,s,shop){
  const {block}=k;
  const rand=seeded(Math.floor(s*814));
  const slab=(type,x,y,v,w,h,d,t,angles)=>cell(k,type,wall-x,y,s+v,w,h,d,t,angles);
  slab('Steel',.039,1.21,0,.079,2.414,2.776);
  slab('Rubber',.088,1.176,0,.022,2.312,2.651,.54);
  block(wall-.085,Y+1.22,s,.198,2.44,2.778);
  for(const sign of [-1,1]){
    const v=sign*1.319;
    slab('Steel',.149,1.148,v,.172,2.289,.067,.832);
    slab('Rust',.219,1.156,v,.054,2.30,.088);
    for(let j=0;j<5;j++)
      tube(k,'Steel',[[wall-.238,Y+.145+j*.48,s+v],[wall-.26,Y+.145+j*.48,s+v]],.011);
  }
  slab('Green',.163,2.386,0,.34,.293,2.896);
  if(shop){
    slab('Enamel',.341,2.396,0,.033,.36,2.56,.836);
    for(let j=0;j<27;j++){
      const drop=j<6?.017*(6-j):0;
      slab(j%7===0?'Green':'Enamel',.141+rand()*.008,.0785+j*.08,-.001,.074,.0796,2.574,.47+.233*rand(),[-drop*.144,0,-.028]);
      slab('Steel',.19,.059+j*.08,0,.027,.016,2.573,.56);
    }
    slab('Amber',.195,.042,0,.129,.068,2.578,.78);
    slab('Steel',.221,.194,.08,.096,.189,.191,.82);
    slab('Rubber',.272,.191,.08,.023,.039,.117,.68);
    slab('Green',.379,2.427,0,.056,.68,1.244,.927);
    printOn(k,'station',wall-.409,Y+2.427,s,1.129,.593,-pi/2,true);
    // Ghost of a fabric awning, with just three panels left and one bent arm.
    for(const sign of [-1,1]){
      const p=s+sign*1.45,tip=sign>0?2.09:2.29;
      tube(k,'Steel',[[wall-.07,Y+1.883,p],[wall-1.274,Y+tip,p]],.027);
      tube(k,'Green',[[wall-.16,Y+2.746,p],[wall-1.274,Y+tip,p]],.028);
    }
    for(const i of [0,1,2,6,9]){
      const y=2.553-.0098*i;
      slab(i%2?'Green':'Enamel',.704,y,-1.297+i*.29,1.269,.022,.288,.62,[.006*i,0,.34+.017*i]);
      slab(i%2?'Green':'Enamel',1.293,y-.307-.005*i,-1.297+i*.29,.014,.152,.28,.68,[-.01904*i,0,-.29]);
    }
    tube(k,'Green',[[wall-1.28,Y+2.29,s-1.45],[wall-1.36,Y+2.14,s],[wall-1.275,Y+2.09,s+1.45]],.023);
  }else{
    for(let n=0;n<2;n++){
      const p=n?-.646:.646;
      slab('Green',.138,1.107,p,.079,2.195,1.281,.578+.067*n);
      slab('Steel',.188,1.614,p,.036,.747,.843,.69);
      slab('Rubber',.208,1.614,p,.014,.68,.787,.69);
      slab('Glass',.219,1.614,p,.012,.634,.737,.67);
      for(let j=0;j<6;j++)slab('Rust',.246,1.616,p+(j-2.5)*.132,.024,.72,.022,.74);
      for(const y of [1.364,1.844])slab('Steel',.261,y,p,.026,.025,.819,.82);
      const v=p*.154;
      slab('Enamel',.19,1.116,v,.046,.273,.074,.8);
      tube(k,'Steel',[[wall-.214,Y+1.155,s+v],[wall-.281,Y+1.156,s+v],[wall-.287,Y+1.018,s+v],[wall-.216,Y+1.018,s+v]],.014,.91);
      for(let j=0;j<7;j++)slab('Steel',.196,.262+j*.061,p,.061,.032,.715,.68,[0,0,-.417]);
    }
    for(let j=0;j<4;j++)slab('Timber',.317,.48+.318*j,0,.061,.14,2.74,.736,[j%2?.212:-.193,.004*j,0]);
    slab('Amber',.425,1.165,0,.024,.29,1.117,.92);
    printOn(k,'rail',wall-.441,Y+1.165,s,1.012,.184,-pi/2);
  }
}
function services(k,dir){
  const s=dir<0?3.89:22.16;
  const panel=(x,y,v,w,h,d,type='Steel',shade=.83)=>cell(k,type,wall-x,y,s+v,w,h,d,shade);
  k.caster(()=>{
    panel(.224,1.353,0,.392,.774,1.18,'Enamel');
    panel(.43,1.35,0,.037,.742,1.154,'Steel');
    for(let j=0;j<11;j++){
      const p=-.529+j*.095;
      panel(.46,1.349,p,.032,.701,.015);
      panel(.472,.516,p,.108,.706,.082,'Green');
    }
    for(const y of [1.023,1.679]){
      panel(.496,y,0,.019,.021,1.14);
      panel(.251,y-.098,0,.568,.043,1.33);
    }
    panel(.27,1.808,0,.617,.053,1.49,'Rust');
    for(const [i,r] of [.036,.045,.022].entries()){
      const u=dir*(.70+i*.125);
      tube(k,'Steel',[[wall-.075,Y+3.113,s+u],[wall-.16,Y+2.726,s+u],[wall-.13,Y+.291,s+u],
        [wall-.26,Y+.13,s+u],[wall-.36,Y+.158,s+u*.66]],r);
    }
    for(let i=0;i<3;i++)tube(k,'Rubber',[
      [wall-.253-.028*i,Y+1.133,s+dir*(.56-.064*i)],[wall-.446-.041*i,Y+.924,s+dir*(.76-.053*i)],
      [wall-.36,Y+.316-i*.047,s+dir*.61],[wall-.21,Y+.28,s+dir*.823]],.014,.769);
  });
  k.block(wall-.249,Y+.92,s,.52,1.84,2.06);
  const height=dir===1?3.29:2.914;
  for(const d of [-1,1]){
    const p=s-dir*3.04;
    tube(k,'Rubber',[[wall-.24,Y+height,s],[wall-.343,Y+height-.43+d*.09,p],[wall-.281,Y+height-.068*d,s-dir*6.991]],.018,.74);
    tube(k,'Rust',[[wall-.27,Y+height+.071*d,s],[wall-.244,Y+height+.064*d,s-dir*6.8]],.025,.861);
  }
  // A struck utility box on the outer reed bed.
  const p=s-dir*5.996;
  k.caster(()=>{
    cell(k,'Rubber',wall-.146,1.176,p,.166,1.284,.68);
    cell(k,'Enamel',wall-.268,1.228,p,.184,1.149,.635,.75);
    for(let j=0;j<4;j++)cell(k,'Steel',wall-.386,.792+j*.048,p,.066,.024,.47,.68,[0,0,-.32]);
    cell(k,'Amber',wall-.367,1.44,p,.019,.19,.588,.78);
    printOn(k,'warning',wall-.379,Y+1.44,p,.56,.12,-pi/2);
  });
  k.block(wall-.232,Y+1.136,p,.44,1.659,.786);
}
function rainBench(k,x,s,dir){
  for(const j of [-1,1]){
    const p=s+.774*j;
    cell(k,'Steel',x,.223,p,.078,.412,.087);
    cell(k,'Rust',x,.052,p,.462,.103,.11);
    cell(k,'Steel',x,.387,p,.552,.057,.086);
    cell(k,'Steel',x+.24*dir,.722,p,.058,.77,.087,.687,[0,0,-.161*dir]);
  }
  for(let j=0;j<5;j++){
    if(j===1&&dir===-1)continue;
    cell(k,'Timber',x+(j-2)*.117,.445,s,.109,.064,2.218,.78+j*.027,[.0017*j,0,.0008*j]);
  }
  for(let j=0;j<4;j++)cell(k,'Timber',x+dir*(.173+j*.023),.57+.134*j,s,.058,.113,2.211,.927,[.003*j,0,-.159*dir]);
  k.block(x,Y+.528,s,.72,1.1,2.287);
}
export function fieldCaster(k,x,s){
  const b=(kind,p,y,q,w,h,d,scale=1,rot)=>cell(k,kind,x+p,y,s+q,w,h,d,scale,rot);
  b('Rubber',-.031,.968,-.19,.487,.037,.802);
  b('Green',-.031,1.111,-.19,.531,.257,.823);
  b('Steel',.238,1.097,-.19,.026,.24,.77);
  for(let j=0;j<11;j++)b('Rubber',.257,1.115,-.492+j*.027,.014,.107,.012);
  b('Rubber',.252,1.128,.021,.013,.064,.181);
  for(const [i,p] of [.185,.014,-.151].entries()){
    const radius=i?.025:.039;
    for(const [kind,x0,x1,size] of [['Steel',.244,.259,1.23],['Rubber',.258,.301,1],['Steel',.296,.304,.721]])
      tube(k,kind,[[x+x0,Y+1.045,s+p],[x+x1,Y+1.045,s+p]],radius*size,.82,18);
    b('Enamel',.305,1.062,p+radius*.211,.003,.018,.004,.86,[.34,0,0]);
    for(let j=0;j<9;j++){
      const angle=(j-4)*.462;
      b('Rubber',.252,1.045+Math.cos(angle)*radius*1.39,p+Math.sin(angle)*radius*1.39,.004,.004,.003,.91);
    }
  }
  for(const off of [-.067,.069])for(const z of [-.578,.201]){
    tube(k,'Steel',[[x+.228,Y+1.097+off,s+z],[x+.261,Y+1.097+off,s+z]],.007,.58);
  }
  // Inset analogue scale with a brass needle behind the raised edge.
  b('Enamel',.259,1.128,.021,.003,.05,.162,.72);
  for(let j=0;j<21;j++)b('Rubber',.261,1.145,.021+(j-10)*.0074,.001,j%5?.008:.018,.001,.76);
  b('Rust',.263,1.124,-.014,.003,.036,.003,.76,[-.11,0,0]);
  // Hand microphone in its clip and the curled, half-unwound lead.
  b('Steel',.248,1.098,-.581,.124,.092,.047,.66);
  b('Rubber',.33,1.091,-.599,.081,.212,.108,.69,[.13,0,0]);
  b('Rubber',.343,1.144,-.582,.085,.126,.148,.88,[.13,0,0]);
  for(let j=0;j<6;j++)b('Steel',.389,1.111+j*.012,-.593+.0017*j,.011,.006,.106,.38,[.13,0,0]);
  b('Amber',.337,1.075,-.662,.041,.055,.014,.72,[.13,0,0]);
  const coil=[[x+.33,Y+1.018,s-.61],[x+.421,Y+.934,s-.602]];
  for(let j=0;j<92;j++){
    const t=j/91,q=j*1.24;
    coil.push([x+.432+.017*Math.cos(q),Y+.918-.403*Math.sin(t*2.863)+.014*Math.sin(q),s-.591-.183*t+.008*Math.sin(q)]);
  }
  coil.push([x+.358,Y+.972,s-.762],[x+.121,Y+.994,s-.649],[x+.073,Y+1.043,s-.594]);
  sweep(k,'quayRubber',coil,.005,.841,{sides:5,steps:1});
  for(let i=0;i<6;i++)b('Steel',-.018,1.25,-.37+i*.066,.336,.028,.011,.71);
  // Battery and its cracked terminal boots under the aerial.
  b('Rubber',-.073,1.098,.478,.382,.298,.421,.628);
  b('Amber',-.073,1.232,.478,.397,.067,.432,.91);
  for(const dir of [-1,1]){
    const z=dir*.145+.478;
    b(dir===1?'Rust':'Rubber',-.052,1.291,z,.071,.063,.072,.73);
    tube(k,dir===1?'Rust':'Rubber',[[x-.062,Y+1.31,s+z],[x-.252,Y+1.359+dir*.041,s+z-.05],
      [x-.328,Y+1.084,s+.238],[x-.263,Y+1.09+dir*.032,s+.136]],.014);
  }
}
function relayStation(k,x,s){
  // The lookout has a shortwave set, a twin battery pack and a five-element
  // directional antenna. Keep the line from the stairs to the far tower clear.
  const b=(kind,p,y,q,w,h,d,scale=1,rot)=>cell(k,kind,x+p,y,s+q,w,h,d,scale,rot);
  b('Green',0,.431,0,.648,.861,1.771,.77);
  b('Steel',.332,.404,0,.054,.791,1.74,.81);
  b('Enamel',.364,.401,0,.023,.724,1.663,.88);
  for(const n of [-1,1])for(const j of [-1,1])
    tube(k,'Steel',[[x+.367,Y+.403+j*.307,s+n*.76],[x+.389,Y+.403+j*.307,s+n*.76]],.019);
  printOn(k,'signal',x+.378,Y+.42,s,1.364,.379,pi/2);
  b('Steel',0,.903,0,.767,.094,1.909,.79);
  for(const p of [-.31,.31])for(const q of [-.767,.767])b('Rust',p,.049,q,.113,.098,.126);
  k.caster(()=>fieldCaster(k,x,s));
  for(const t of [-.84,.83]){
    b('Steel',.352,.539,t,.089,.164,.044,.59);
    b('Rubber',.405,.556,t,.049,.061,.064,.79);
    tube(k,'Steel',[[x+.423,Y+.572,s+t],[x+.448,Y+.572,s+t]],.014,.71,8);
  }
  k.block(x,Y+.647,s,.876,1.316,1.94);
  const px=x-.614,t=s+.91;
  k.block(px,Y+.93,t,.236,1.91,.236);
  b('Steel',px-x,.044,.91,.279,.088,.295);
  for(const [y0,y1,rad] of [[.049,2.27,.057],[2.257,4.346,.041],[4.342,5.141,.028]])
    tube(k,'Steel',[[px,Y+y0,t],[px,Y+y1,t]],rad,.83,10);
  for(let j=0;j<3;j++){
    const y=Y+.34+1.498*j;
    tube(k,'Rust',[[px,y,t],[px,y+.086,t]],.076,.86,10);
  }
  const dirZ=.184;
  const along=(d,side=0,h=0)=>[px-d+side*dirZ,Y+5.028+h,t+dirZ*d+side];
  tube(k,'Enamel',[along(-1.12),along(1.47)],.025);
  for(const [j,width] of [1.53,1.28,1.11,.968,.91,.851,.792].entries()){
    const pos=-1.058+j*.411;
    tube(k,'Steel',[along(pos,-width*.5,.029),along(pos,width*.5,.029)],.014);
    tube(k,'Rubber',[along(pos-.04),along(pos+.04)],.038);
  }
  tube(k,'Rubber',[along(-.61),[px+.527,Y+4.8,t-.07],[px+.04,Y+4.596,t-.12],
    [px-.008,Y+3.318,t-.09],[px-.041,Y+2.118,t-.06],[px+.113,Y+.931,t-.23],[x-.28,Y+1.01,s-.56]],.017);
  for(const dir of [-1,1])tube(k,'Steel',[[px,Y+3.426,t],[Q.face+.16,Y+1.104,t+dir*2.018]],.0059);
  b('Green',px-x,2.256,.91,.079,.316,.971,.81);
  printOn(k,'signal',px+.043,Y+2.256,t,.924,.259,pi/2,true);
}
function lamp(k,x,s,lean){
  const pole=y=>[x+lean*y,Y+y,s+.004*y];
  k.block(x,Y+.958,s,.34,1.916,.34);
  cell(k,'Stone',x,.151,s,.453,.303,.445,.78);
  tube(k,'Steel',[pole(.285),pole(.41)],.157,.81,12);
  tube(k,'Green',[pole(.381),pole(1.192)],.132,.61,10);
  tube(k,'Steel',[pole(1.185),pole(4.973)],.073,.78,10);
  for(const u of [1.2,1.476,4.31,4.926])tube(k,'Amber',[pole(u-.039),pole(u+.043)],u===1.2?.143:.081,.82,10);
  const p=pole(4.824);
  tube(k,'Steel',[p,[p[0]+.237,Y+5.08,s],[p[0]+.581,Y+5.179,s],[p[0]+1.228,Y+5.201,s]],.039,.726,9);
  const shell=new T.SphereGeometry(.5,14,7);
  k.tag('quayGreen');
  k.put(shell,p[0]+1.369,Y+5.2,s,.92,.265,.43,.82,[0,.091,.073]);
  k.tag('quayEnamel');
  k.put(shell,p[0]+1.392,Y+5.128,s,.744,.174,.37,.65,[0,.091,.073]);
  tube(k,'Rubber',[[x+.14,Y+.639,s],[x+.32,Y+.417,s+.04],[x+.255,Y+.352,s+.036],[x+.147,Y+.48,s+.048]],.011);
}
export function quayFittings(k){
  k.caster(()=>{shutters(k,6.816,true);shutters(k,19.02,false)});
  for(const s of [-1,1])services(k,s);
  k.caster(()=>{rainBench(k,-31.82,5.448,-1);rainBench(k,-26.434,20.625,1)});
  k.caster(()=>{lamp(k,-32.775,8.242,.054);lamp(k,-32.592,20.472,-.028)});
  k.caster(()=>relayStation(k,-31.946,16.73));
  // Drainage channel flush with the bricks below the entrance and individual
  // bars. Interrupt the iron sill at the expansion joint.
  k.caster(()=>{
    for(const s of [11.443,12.498,13.553,14.608]){
      cell(k,'Rubber',-25.473,.0004,s,.224,.004,1.049,.428);
      for(const sign of [-1,1])cell(k,'Steel',-25.473+.109*sign,.0031,s,.019,.006,1.044,.641);
      for(let i=0;i<=18;i++)cell(k,'Steel',-25.473,.0038,s+.056*(i-9),.216,.006,.022,.579+.036*(i%4));
    }
  });
}
