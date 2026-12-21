import {stock} from './stock.mjs';
import {K,body,age,tone,steel,stone,char,slate,dark,ivory,amber,color,tire,world,plus,cos,sin,PI,TAU} from './crossing-kit.mjs';

const outer=[1,0,0],up=[0,1,0],side=[0,0,1];
const teal=color(K.TIN,[.037,.239,.191]),red=color(K.PAINT,[.546,.061,.037]);
const old=tone(steel,.39),copper=color(K.IRON,[.292,.143,.079]);
const gasket=tone(tire,.54),zinc=tone(steel,1.176);
// Meter, fenders, service cabinet and drains share a site datum. Forward
// faces look across the river. Leave the boarding well at S 10.98 open.
export function quayWall(k,small,print){
  const {lathe,casing,pipe,bolt}=stock(k,small);
  const {box,tube,beam,quad}=k;
  const D=33.699;
  function sign(z,y,w,h,coat,id){
    const T=body([D,y,z],0),count=w>4?4:2;
    for(let j=0;j<count;j++){
      const s=(j/(count-1)-.5)*(w-.51);
      box(old,T,.186,.0,s,.392,.063,.102);
      box(age,T,.036,0,s,.079,h+.289,.116);
      for(const dir of [-1,1]){
        const dy=dir*(h*.5+.083);
        beam(steel,T(.032,dy,s),T(.337,.34*h*dir,s),.061);
        bolt(zinc,T(.074,dy,s),outer,.033);
      }
    }
    casing(old,T,.369,0,0,.153,h+.112,w+.118,.101,.022,3);
    casing(steel,T,.449,0,0,.037,h+.077,w+.078,.088,.012,3);
    casing(coat,T,.468,0,0,.028,h,w,.067,.006,3,print(coat,id),false);
    for(const a of [-1,1])for(const b of [-1,1])
      bolt(zinc,T(.479,a*(h/2-.076),b*(w/2-.088)),outer,.022);
    // Bent rain shield and a folded drip lip. No extra lettering surface.
    const top=h*.5+.115;
    box(age,T,.336,top,0,.689,.044,w+.18);
    box(steel,T,.67,top-.037,0,.032,.097,w+.18);
    for(let i=1;i<count;i++){
      const s=w*((i-.5)/(count-1)-.5);
      pipe(steel,[T(.101,top,s),T(.101,top+.284,s),T(.897,top+.284,s),T(.897,top+.135,s)],.023,.118,7);
      const A=body(T(.897,top+.121,s),0,.469);
      casing(old,A,0,0,0,.187,.119,.428,.033,.008,2);
      box(tone(ivory,.62),A,-.01,-.063,0,.124,.023,.368);
    }
  }
  sign(17.276,6.916,7.489,1.264,teal,30);
  sign(7.603,7.214,3.071,.762,amber,31);
  // Compliant fenders. Each wide pad is suspended between steel jaws
  // with replaceable rubber blocks, clamp bands and through bolts.
  for(const z of [2.414,5.896,9.381,13.201,16.38,19.84,23.27]){
    const T=body([D,0,z],0);
    box(tone(stone,.681),T,.071,4.193,0,.148,5.426,.357);
    box(tone(age,.72),T,.158,3.766,0,.114,4.325,.27);
    for(const h of [2.571,3.569,4.576]){
      casing(tire,T,.261,h,0,.189,.956,.303,.043,.024,2,null,false);
      box(gasket,T,.355,h,0,.022,.714,.074);
    }
    for(const y of [2.097,3.078,4.082,5.047,5.81]){
      const x=y>5.4?.214:.363;
      box(y>5.4?age:steel,T,x,y,0,.057,.104,.348);
      for(const s of [-.117,.117])bolt(old,T(x+.031,y,s),outer,.026);
    }
  }
  for(const [j,z] of [3.163,4.34,17.433,19.52,21.484].entries()){
    const p=(x,y)=>[D+x,y,z];
    const tubeMat=j%2?age:tone(slate,.77);
    const top=j<2?7.973:5.873;
    const bottom=3.543+(j%3)*.275;
    const edge=top<=6?.1:.58;
    pipe(tubeMat,[p(-.073,top),p(.217,top),p(.217,bottom),p(.671,bottom)],.086,.222,9);
    for(const y of [bottom+.404,top-edge-.38]){
      box(steel,world,D+.116,y,z,.268,.054,.237);
      lathe(age,p(.217,y),up,[[-.061,.098],[-.036,.123],[.029,.123],[.061,.099]],9,false);
      for(const dir of [-1,1])bolt(steel,[D+.242,y,z+dir*.101],outer,.016);
    }
    // Bell, open interior and inset grate. A dark back stop is set inside
    // the outlet and cannot clip through the lip at grazing angles.
    lathe(age,p(.576,bottom),outer,[[.0,.087],[.052,.123],[.071,.159],[.169,.167],[.183,.164],[.183,.134],[.084,.129]],15,false);
    tube(gasket,p(.666,bottom),p(.677,bottom),.13,.132,14,true);
    for(let n=-2;n<=2;n++)box(old,world,D+.726,bottom,z+.043*n,.027,.253-.027*Math.abs(n),.012);
  }
  // Protected tide gauge bolted to a return plate.
  const gauge=body([D,0,12.322],0);
  box(old,gauge,.125,4.819,0,.189,5.716,.409);
  for(let i=0;i<28;i++){
    const y=2.23+.194*i;
    box(i%2?ivory:red,gauge,.228,y,0,.028,.191,.356);
    box(gasket,gauge,.247,y,.057,.018,.022,.232);
    if(i%5===0){
      box(amber,gauge,.212,y,-.32,.08,.15,.316);
      for(let s=0;s<=i/5;s++)box(old,gauge,.256,y,-.23-s*.035,.013,.089,.012);
    }
  }
  for(const s of [-.189,.189]){
    tube(age,gauge(.241,1.934,s),gauge(.241,7.68,s),.02,.021,7);
    for(let j=0;j<6;j++)bolt(zinc,gauge(.243,2.214+j*.998,s),outer,.018);
  }
  // Two field boxes are deliberately different. The smaller one has an
  // inspection hatch, the larger has a vented access door and safety label.
  for(const [i,z]of [14.56,6.813].entries()){
    const y=i?5.771:5.014,T=body([D,y,z],0);
    const w=i?1.226:.986,h=i?1.114:.843;
    for(const s of [-1,1]){
      const a=s*w*.318;
      box(steel,T,.054,0,a,.113,h+.245,.093);
      for(const dir of [-1,1])bolt(old,T(.109,dir*(h/2+.071),a),outer,.029);
    }
    casing(i?teal:slate,T,.237,.0,0,.346,h,w,.061,.017,3,null,false);
    casing(gasket,T,.41,0,0,.046,h-.057,w-.071,.044,.016,3,null,false);
    casing(tone(steel,1.046),T,.441,0,0,.044,h-.099,w-.111,.037,.011,2,null,false);
    box(old,T,.269,h/2+.04,0,.523,.048,w+.077);
    const signY=h*.5-.226;
    casing(i?red:teal,T,.478,signY,.0,.042,.183,.483,.025,.005,2,print(i?red:teal,i?27:26));
    for(const a of [-1,1]){
      lathe(old,T(.452,h*.292*a,w/2-.061),up,[[-.116,.034],[-.083,.043],[.087,.043],[.119,.032]],9);
      bolt(zinc,T(.469,h*.284*a,.107-w*.5),outer,.029);
    }
    pipe(tire,[T(.452,-.127,.148-w*.5),T(.563,-.127,.148-w*.5),T(.563,.121,.148-w*.5),T(.452,.121,.148-w*.5)],.017,.052,8);
    if(i){
      casing(gasket,T,.464,-.162,0,.015,.317,.59,.04,.002,2,null,false);
      for(let j=0;j<5;j++){
        const A=body(T(.49,-.28+j*.056,0),0,-.502);
        box(steel,A,0,0,0,.125,.025,.61);
      }
    }else{
      lathe(old,T(.465,-.092,0),outer,[[0,.131],[.044,.136],[.071,.12]],16);
      tube(tone(ivory,.803),T(.53,-.092,0),T(.54,-.092,0),.109,.109,18,true);
      for(let j=0;j<9;j++){
        const a=(j-4)*.508;
        beam(dark,T(.545,-.092+.079*cos(a),.079*sin(a)),T(.545,-.092+.099*cos(a),.099*sin(a)),.009);
      }
      beam(red,T(.549,-.113,.016),T(.549,-.021,-.057),.011);
      bolt(copper,T(.552,-.092,0),outer,.019);
    }
    for(const [line,s] of [-.22,0,.207].entries()){
      lathe(copper,T(.271,-h*.5,s),up,[[-.116,.049],[-.048,.05],[-.037,.067],[0,.067]],7);
      const t=z+s+(i?.801:-.573);
      const f=i?(8.913-t)/6.342:(22.811-t)/9.765;
      const sag=i?.273+.096*line:.62+.289*line;
      const contact=4.948+line*.083+f*(i?.681:-.119)-4*f*(1-f)*sag;
      const end=[D+.113,contact,t];
      pipe(char,[T(.271,-h*.5-.092,s),T(.273,-h*.5-.313,s),[D+.274,y-h*.5-.45,t],end],.027,.131,7);
      tube(copper,plus(end,[0,0,-.074]),plus(end,[0,0,.074]),.057,.055,7,true);
    }
  }
}
