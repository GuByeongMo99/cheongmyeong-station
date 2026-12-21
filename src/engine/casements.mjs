import * as T from 'three';
import {seeded} from '../scene/kit.mjs';
import {windowLayers,split} from '../scene/housing.mjs';

// Pre-filter hardware together with the window to which it belongs. An
// array has no atlas gutters: the last mip still belongs to just this flat.
// RGB is in a compact perceptual space.
export function housingGlass(small=false){
  const w=small?96:192,h=small?56:112,layers=windowLayers+6;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h*layers;
  const c=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  c.scale(w/192,h/112);
  const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
  const shape=(points,fill,stroke=null,width=1)=>{
    c.beginPath();
    points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  };
  function grad(x,y,a,b,colors){
    const f=c.createLinearGradient(x,y,a,b);
    colors.forEach((s,i)=>f.addColorStop(i/(colors.length-1),s));return f;
  }
  const dark='#27292a',rubber='#25282a',sash='#938f80',chalk='#b0a998';
  function edge(x,y,a,b){
    box(x-1,y-1,a+3,b+3,'#0d1318bb');
    box(x,y,a,b,sash);
    box(x,y,Math.min(a,1.2),b,'#c3bba2');box(x,y,a,1,'#9f9d8f');
    box(x+a-.68,y,.88,b,'#544e41');
  }
  function unit(i){
    const rnd=seeded(i*19237+8064);
    const damaged=i>=split;
    // A small corner of a back room, a drawn curtain, the blank side of a
    // cupboard, or the old roof line reflected in smoked glass.
    const splitX=80+Math.floor(rnd()*34),Y=22+rnd()*12,vent=rnd()>.337;
    const wall=['#504c44','#353b40','#605648','#292a28','#455054','#645e4f'][i%6];
    box(0,0,192,112,grad(0,0,0,112,['#15191b',wall,'#181a1c']));
    const sun=rnd()*100;
    shape([[sun,8],[sun+31,8],[sun+67,86],[sun+26,86]],'#d9b78329');
    if(rnd()>.37){
      const x=17+114*rnd(),y=38+43*rnd();
      box(x,y,44,107-y,'#1a1b1bee');
      box(x+2,y+1,41,2,'#373939');
      for(let j=0;j<3;j++)box(x+6+j*13,y+6,11,98-y,'#2c2d2b');
    }
    const n=rnd()>.36?2:3;
    const divs=n===2?[5,splitX,187]:[5,61,127,187];
    const broken=Math.floor(rnd()*n);
    for(let j=0;j<n;j++){
      const x=divs[j],a=divs[j+1]-x;
      const cut=damaged&&j===broken,hung=rnd()>.59;
      c.save();c.beginPath();c.rect(x,3,a,105);c.clip();
      if(hung){
        const t=x+a*(.171+.512*rnd()),l=100-21*rnd(),folds=Math.floor(8+rnd()*8);
        const curtain=['#797564','#aea48e','#5e5246','#707578','#67584d'][i%5];
        box(t,4,x+a-t,l,curtain);
        for(let k=0;k<folds;k++){
          const o=t+k*(x+a-t)/folds,span=(x+a-t)/folds;
          shape([[o,3],[o+.64*span,3],[o+.78*span-5,l+3],[o-5,l+7]],k%2?'#322c2959':'#e0cbab22');
        }
      }else if(rnd()>.73){
        const y=28+57*rnd();
        box(x,2,a,y,'#999789');
        for(let k=3;k<y;k+=3.76)box(x,k,a,1.7,'#4f4d46');
        box(x,y,a,2,'#c3b9a1');
        box(x+a*.86,1,.9,y+11,dark);
      }
      const tint=['#61849985','#4459609c','#57626293','#59696988','#48656ca8','#5b756fb2'][i%6];
      if(!cut){
        box(x,4,a,104,grad(0,25,0,103,[tint,'#2e474a6f','#1d2f3367']));
        // Reflection is shared across the sash. Keep the luminance low so
        // that the individual windows do not turn into a row of lamps.
        const line=52+12*rnd();
        for(let q=x;q<x+a;q+=11+rnd()*8)box(q,line-5*rnd(),12,71,'#101a2039');
        box(x,2,3.3,105,'#1b212477');
        if(rnd()>.618)box(x,8,a,98,'#1723214f');
      }else{
        box(x,Y,a,101-Y,'#101213cc');
        const l=x+3,b=x+a-3;
        const tip=x+a*(.31+.42*rnd());
        shape([[l,Y],[b,Y],[b,Y+34],[b-7,Y+25],[tip+6,Y+12],[tip,Y+48],[tip-3,Y+43],[l,Y+16]],'#47585c','#b6bdb5',.92);
        shape([[l,106],[l,64+16*rnd()],[l+9,88],[tip-7,93],[tip+8,86],[tip+12,99],[b,79],[b,106]],'#3d4a4b','#748282',1.34);
        shape([[tip,77],[b-12,65],[b-7,51],[b,49]],null,'#818e8a',1.2);
      }
      if(rnd()>.68){
        for(let k=0;k<16;k++)box(x+rnd()*a,10+rnd()*84,.42+rnd()*1.4,4+rnd()*17,'#b6ac8a19');
      }
      c.restore();
    }
    if(vent)edge(3,Y-1,186,2.4);
    for(const x of divs.slice(1,-1)){
      edge(x-2,1,3.75,106);
      box(x+3,47,3,11,rubber);box(x+3,48,1,8,'#908772');
    }
    // Rebated frame, steel balustrade behind the glazing, dirt on the sill.
    edge(0,1,192,3);edge(2,1,3.6,109);edge(186,1,4.3,109);
    edge(0,104,192,6);
    if(i%5!==0){
      for(let j=11;j<189;j+=12.2)box(j,79,1.21,27,'#121e21aa');
      box(3,77,185,2.43,'#151c1edc');box(3,77,185,.86,'#7b8178');
    }
    box(0,0,192,112,grad(0,0,0,112,['#060c14c2','#0205060a','#00000006','#00000625']));
    box(0,0,192,112,grad(0,0,23,0,['#00000092','#00000038','#00000000']));
    box(0,108,192,4,'#837763');
  }
  function condenser(i){
    const x=i?62:130;
    box(0,0,192,112,grad(0,0,0,112,['#aea994','#857d6e','#827261']));
    box(5,7,182,99,'#5c574d');box(7,9,178,95,'#9b9381');
    for(let j=0;j<7;j++)box(i?123:13,39+6*j,55,3,'#524e46');
    box(i?135:11,15,42,11,i?'#845d43':'#4f6662');
    function ring(radius,col){
      c.beginPath();c.arc(x,56,radius,0,Math.PI*2);c.fillStyle=col;c.fill();
    }
    ring(47,'#b3ad9c');ring(44.6,'#403e39');ring(38,'#202324');
    c.save();c.translate(x,56);
    for(let j=0;j<4;j++){
      c.rotate(Math.PI*.5);
      shape([[0,0],[-18,-6],[-34,-9],[-28,-21],[-13,-29]],'#434340');
    }
    c.restore();
    ring(11,'#616054');
    for(let j=0;j<86;j+=4.65){
      const a=Math.sqrt(43*43-(j-43)**2);
      box(x-a,13+j,a*2,1.414,'#a49c84');
    }
  }
  function stairs(i){
    const window=i<2;
    box(0,0,192,112,window?'#857d6d':'#6b6a5f');
    box(0,0,192,5,'#514d42');box(11,27,170,62,'#b3ae97');
    box(14,29,165,57,'#232525');
    box(22,32,149,51,window?'#495758':'#33393b');
    if(window){edge(93,28,5,57);edge(14,52,163,2.17)}
    else for(let k=33;k<84;k+=6)box(20,k,152,2.25,'#676356');
    box(6,88,180,3,chalk);box(11,91,169,2,'#474134');
    box(i%2?58:134,91,6,21,'#54472b66');
  }
  for(let i=0;i<layers;i++){
    c.save();c.translate(0,i*112);c.beginPath();c.rect(0,0,192,112);c.clip();
    if(i<windowLayers)unit(i);
    else if(i<windowLayers+2)condenser(i-windowLayers);
    else stairs(i-windowLayers-2);
    c.restore();
  }
  const bytes=c.getImageData(0,0,w,h*layers).data;
  const tex=new T.DataArrayTexture(new Uint8Array(bytes.buffer),w,h,layers);
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;tex.anisotropy=2;tex.needsUpdate=true;
  return tex;
}
