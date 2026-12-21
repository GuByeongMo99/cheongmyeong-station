import {stock} from './stock.mjs';
import {K,body,world,color,tone,glass,plus,sin,cos,PI,TAU,age,steel,dark,char,slate,tire,ivory,amber,stone} from './crossing-kit.mjs';

const red=color(K.PAINT,[.458,.039,.017]),green=color(K.TIN,[.051,.231,.185]);
const old=tone(steel,.422),brass=color(K.IRON,[.413,.244,.091]),xAxis=[1,0,0],yAxis=[0,1,0],negZ=[0,0,-1];
const lowLight=tone(ivory,.66);
export function waterworks(k,small,print){
  const {beam,box,tube}=k;
  const {casing,bolt,lathe,pipe}=stock(k,small);
  function control(x,y,z,i,h){
    const T=body([x,y,z],0);
    const coat=i%3?slate:tone(steel,.78);
    const w=.917;
    box(old,T,-1.173,.097,0,2.463,.184,.956);
    box(tire,T,-1.19,.201,0,2.423,.067,.891);
    casing(coat,T,-1.153,h*.5+.125,0,2.444,h-.194,w,.068,.029,2);
    const H=h*.466;
    box(age,T,.074,H,0,.067,h-.207,w*.938);
    casing(tone(steel,.91),T,.129,H,0,.049,h-.361,.795,.042,.012,2,null,false);
    casing(tire,T,.155,H+.104,0,.037,.334,.602,.048,.009,1,null,false);
    for(let j=0;j<6;j++)
      box(old,body(T(.204,H-.036+j*.052,0),0,-.541),0,0,0,.11,.018,.611);
    for(const s of [-1,1]){
      tube(steel,T(.168,H+s*.326,.367),T(.168,H+s*.326+.123,.367),.024,.025,6);
      bolt(steel,T(.153,H+s*.241,-.359),xAxis,.024);
    }
    pipe(tire,[T(.172,H-.123,-.341),T(.256,H-.123,-.341),T(.256,H+.091,-.341),T(.172,H+.091,-.341)],.015,.057,6);
    casing(i%2?green:red,T,.162,H-.201,0,.034,.119,.419,.014,.004,1,print(green,i%2?26:35),false);
    // Bonded conduit runs to a common cable tray below the working panel.
    if(i%2===0)pipe(old,[T(.152,.332,0),T(.347,.35,0),T(.386,.049,0),T(.572,.012,0)],.032,.131,7);
    box(steel,T,.54,.046,0,.153,.095,.987);
  }
  function manifold(j){
    const x=31.382+1.224*j,z=51.111+.392*j;
    const m=[green,tone(age,.759),tone(slate,1.129)][j];
    const at=y=>[x,y,z];
    pipe(m,[at(3.51),at(5.221),[x,5.221,55.841],[30.013,5.221,56.17+j*.947]],.187,.431,small?9:14);
    for(const y of [3.67,4.211,4.671]){
      lathe(old,at(y),yAxis,[[-.083,.191],[-.052,.248],[-.04,.263],[.038,.263],[.053,.231],[.086,.191]],13,false);
      tube(tire,at(y-.008),at(y+.009),.266,.266,13);
      if(!small)for(let i=0;i<8;i++)bolt(steel,[x+cos(i*TAU/8)*.232,y+.047,z+sin(i*TAU/8)*.232],yAxis,.023);
    }
    lathe(old,at(4.438),negZ,[[.104,.17],[.228,.166],[.276,.128],[.391,.078],[.424,.089]],13);
    tube(brass,[x,4.438,z-.409],[x,4.438,z-.601],.037,.043,9);
    const p=[x,4.438,z-.537];
    lathe(red,p,negZ,[[-.023,.204],[-.036,.24],[-.021,.269],[0,.273],[.027,.261],[.033,.227],[.019,.207],[-.023,.204]],small?16:28,false);
    for(let i=0;i<4;i++){
      const a=TAU*i/4+.362*j;
      tube(red,p,plus(p,[cos(a)*.239,sin(a)*.239,0]),.021,.016,7);
    }
    bolt(brass,plus(p,[0,0,-.061]),negZ,.043);
    if(!small){
      // Top-mounted Bourdon gauge, angled towards the apron.
      tube(steel,[x,5.372,z+.614],[x,5.582,z+.614],.033,.033,6);
      const C=[x,5.644,z+.614];
      lathe(old,C,xAxis,[[-.074,.116],[.022,.116],[.043,.103]],15);
      tube(lowLight,plus(C,[.044,0,0]),plus(C,[.05,0,0]),.093,.093,15,true);
      beam(red,plus(C,[.057,-.013,0]),plus(C,[.057,.061,.04-.03*j]),.011);
    }
    for(const a of [.81,2.491]){
      lathe(steel,[x,5.221,z+a],[0,0,1],[[-.059,.192],[-.044,.234],[.042,.234],[.061,.192]],11,false);
    }
  }
  function floodPlant(Z){
    // Stoplog guides with lift nuts, two screw spindles and a supported
    // inspection walk. Shallow U channels rather than solid steel blocks.
    for(let j=-1;j<=1;j++){
      const z=j*4.312;
      for(const s of [-1,1]){
        const t=z+1.632*s;
        box(old,Z,1.914,5.03,t,.219,6.03,.129);
        box(steel,Z,2.016,5.041,t,.042,6.183,.244);
        for(let i=0;i<7;i++)bolt(tone(steel,.72),Z(2.038,2.332+.776*i,t),negZ,.049);
        const c=z+1.211*s;
        tube(age,Z(1.967,6.044,c),Z(1.967,9.343,c),.061,.061,9);
        lathe(steel,Z(1.967,9.373,c),yAxis,[[-.218,.141],[-.092,.149],[-.051,.173],[.07,.172],[.196,.114]],9);
        tube(old,Z(1.967,9.431,c),Z(1.967,11.173,c),.079,.067,8,true);
        casing(amber,Z,1.974,8.133,c,.297,.392,.424,.077,.033);
        lathe(old,Z(1.974,8.133,c),yAxis,[[-.259,.101],[-.204,.168],[.204,.168],[.246,.123]],9);
        for(const d of [-1,1])bolt(old,Z(2.123,8.123,c+d*.141),negZ,.032);
        // Fork and captive pin tie both threaded spindles into a stoplog.
        box(age,Z,1.88,6.051,c,.192,.296,.371);
        tube(old,Z(1.88,6.086,c),Z(2.107,6.086,c),.096,.089,10,true);
        bolt(steel,Z(2.107,6.086,c),negZ,.062);
        tube(steel,Z(1.967,9.534,z),Z(1.967,9.534,c),.041,.04,8);
      }
      for(let i=0;i<13;i++){
        const h=2.237+i*.408;
        box(tone(steel,.661),Z,1.918,h,z,.096,.071,3.214);
        for(const s of [-1,1])box(old,Z,1.878,h+.149,z+.61*s,.062,.276,.078);
      }
      box(tone(stone,.67),Z,1.875,8.95,z,1.224,.268,4.279);
      casing(slate,Z,1.885,9.391,z,.51,.551,.879,.126,.046,3);
      for(let n=-2;n<=2;n++)box(old,Z,2.122,9.351+n*.065,z,.112,.037,.766);
      for(const s of [-1,1]){
        beam(age,Z(1.549,8.067,z+s*1.587),Z(2.517,8.88,z+s*1.587),.089);
        tube(old,Z(2.412,9.022,z+s*1.984),Z(2.412,10.04,z+s*1.984),.04,.04,7);
      }
    }
    for(const y of [9.389,9.99])tube(old,Z(2.411,y,-6.335),Z(2.411,y,6.335),.043,.043,8);
    for(let j=-3;j<=3;j++){
      const z=j*1.983;
      for(const s of [-.814,0,.814])box(steel,Z,1.332,10.352,z+s,.119,1.924,.067);
      box(old,Z,1.361,10.847,z,.117,.077,1.69);
      box(steel,Z,1.41,9.391,z,.498,.119,1.846);
      if(j%3===1||j===-2)beam(age,Z(1.438,9.677,z-.876),Z(1.438,10.486,z+.799),.176,.052);
    }
    for(const z of [-6.33,-3.84,0,3.84,6.33]){
      lathe(steel,Z(2.089,14.816,z),yAxis,[[-.451,.072],[.447,.071]],7);
      tube(amber,Z(2.051,13.238,z),Z(2.051,14.427,z),.054,.054,7);
      box(old,Z,1.651,13.268,z,1.098,.112,.152);
      beam(age,Z(1.112,13.189,z),Z(2.021,13.948,z),.054);
    }
    casing(green,Z,1.37,12.141,0,.26,1.037,6.302,.096,.032,2,print(green,13));
    for(const s of [-1,1]){
      beam(old,Z(1.222,12.777,2.733*s),Z(1.741,12.777,2.733*s),.071);
      beam(old,Z(1.222,11.392,2.733*s),Z(1.434,11.916,2.733*s),.064);
    }
    box(tone(steel,.718),Z,1.553,12.777,0,.527,.078,6.824);
    for(let j=0;j<4;j++){
      const y=13.469;
      box(steel,Z,2.143,y,(j-1.5)*3.276,.227,.117,3.254);
    }
    for(let i=0;i<4;i++){
      const z=-4.63+i*3.099;
      box(old,Z,-.291,13.63,z,1.593,.464,1.686);
      for(let j=0;j<3;j++)box(tire,Z,.526,13.55+j*.105,z,.062,.061,1.414);
    }
  }
  return {control,manifold,floodPlant};
}
