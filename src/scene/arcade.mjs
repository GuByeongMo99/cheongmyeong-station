// A strip of small storefronts above the towpath. The front metalwork is
// rolled out as one profile per sign. Cabinet lettering uses its front UVs.
// Independent seeds avoid changing the neighbouring flats when adding bolts.
import {seeded} from './kit.mjs';
import {stock} from './stock.mjs';
import {FACADE} from './housing.mjs';
import {body,K,color,tone,plus,steel,age,stone,slate,char,glass,dark,ivory,tire,amber,PI} from './crossing-kit.mjs';
const metal=tone(steel,.56),xAxis=[1,0,0],zAxis=[0,0,1];
const red=color(K.PAINT,[.36,.044,.022]),blue=color(K.TIN,[.069,.184,.226]);
export function arcade(k,small,print){
  const {casing,pipe,lathe,bolt}=stock(k,small);
  const {quad,tube,box,beam}=k;
  const layer=(type,id,gain,tint)=>color(type,[(id/255)**2,gain,tint]);
  function printFrame(T,m,id,width){
    const n=id%4===0;
    const paint=n?tone(m,.961):m;
    casing(metal,T,.194,2.987,0,.399,.889,width+.017,.071,.021,2,null,false);
    casing(steel,T,.391,2.987,0,.095,.836,width-.027,.05,.016,2,null,false);
    casing(paint,T,.446,2.987,0,.037,.788,width-.116,.045,.011,2,print(paint,id),false);
    if(!small)for(const s of [-1,1]){
      const z=s*width*.359;
      pipe(oldPaint(),[T(.072,3.61,z),T(.689,3.61,z),T(.713,3.467,z)],.029,.118,6);
      box(steel,T,.73,3.431,z,.242,.109,.381);
      box(metal,T,.677,3.376,z,.161,.043,.319);
      for(const j of [-1,1])bolt(steel,T(.458,2.982+j*.259,s*(width*.5-.211)),xAxis,.033);
    }
    function oldPaint(){return id%3===0?age:metal}
  }
  function glassPanel(T,y,z,w,h,seed,broken,level=.037){
    const rnd=seeded(seed);
    const index=broken?36+seed%12:seed%36;
    const f=level,b=y+h/2,l=y-h/2;
    const m=layer(FACADE.CASEMENT,index,.313+.638*rnd(),rnd());
    quad(m,T(f,b,z+w/2),T(f,b,z-w/2),T(f,l,z-w/2),T(f,l,z+w/2),[0,0,1,1]);
    if(rnd()>.683){
      // A shallow sloping sun hood. The rear flashing and both braces
      // follow its pitch across the wall reveal.
      const x=f+.528;
      quad(seed%4?slate:age,T(f,b+.073,z-w*.55),T(f,b+.073,z+w*.55),T(x,b-.061,z+w*.55),T(x,b-.061,z-w*.55));
      box(metal,T,x,b-.095,z,.049,.092,w*1.1);
      for(const s of [-1,1])beam(steel,T(f,b-.441,z+s*w*.482),T(x-.039,b-.083,z+s*w*.482),.034);
    }
  }
  function compressor(T,y,s,salt){
    const h=y-1.077,w=.976;
    const m=layer(FACADE.CONDENSER,salt%2,.843,.0);
    box(steel,T,.247,h,s,.507,.636,1.028);
    quad(m,T(.538,h+.287,s+w*.5),T(.538,h+.287,s-w*.5),T(.538,h-.287,s-w*.5),T(.538,h-.287,s+w*.5),[0,0,1,1]);
    for(const j of [-1,1]){
      const z=s+j*.321;
      box(age,T,.314,h-.352,z,.613,.066,.072);
      beam(metal,T(.032,h-.71,z),T(.511,h-.353,z),.053);
    }
  }
  function services(T,h,w,id){
    // Service riser with swept return, roof valve and small terminal box.
    const z=-w*.5+.392;
    pipe(age,[T(-.431,h+.31,z+.834),T(.359,h+.31,z+.834),T(.359,h-.38,z+.834),
      T(.351,h-.843,z),T(.355,9.331,z),T(.537,9.066,z)],.074,.178,7);
    for(let i=9.719;i<h-.34;i+=2.481){
      box(metal,T,.176,i,z,.376,.061,.226);
      tube(steel,T(.357,i-.056,z),T(.357,i+.056,z),.099,.099,7);
    }
    const signZ=w*.5-.619;
    if(id%3!==2){
      const color=id%2?red:blue;
      casing(metal,T,.271,13.313,signZ,.419,2.583,.721,.088,.017,2,null,false);
      casing(color,T,.483,13.313,signZ,.061,2.48,.65,.057,.012,2,null,false);
      for(let i=0;i<3;i++){
        box(ivory,T,.521,12.522+i*.768,signZ,.064,.41,.392);
        box(color,T,.559,12.525+i*.768,signZ,.031,.266,.25);
      }
      tube(age,T(.269,11.671,signZ),T(.269,12.069,signZ),.05,.05,6);
    }
    if(!small){
      const S=Math.min(w*.32,3.137);
      casing(tone(steel,.814),T,.17,10.212,S,.29,1.054,.568,.043,.014,2,null,false);
      box(metal,T,.322,10.323,S,.062,.381,.423);
      for(const j of [-1,1])tube(tire,T(.193,8.886,S+j*.161),T(.193,9.735,S+j*.161),.043,.043,6);
      if(id%2){
        const q=body(T(-3.12,h+.323,w*.308),0);
        pipe(steel,[q(.52,1.611,.19),q(1.034,1.611,.19),q(1.034,0,.19)],.053,.191,7);
        tube(steel,q(0,1.927,0),q(0,2.033,0),.415,.41,10,true);
      }
    }
  }
  function shopDoor(T,width,id,pairs){
    const w=width-.827;
    if(id%4!==2){
      // Shutter side tracks hold a raised, chamfered lock bar.
      box(steel,T,.186,.188,0,.096,.211,w);
      for(const s of [-1,1]){
        const z=s*w*.381;
        pipe(metal,[T(.207,.193,z-.219),T(.334,.193,z-.219),T(.334,.193,z+.219),T(.207,.193,z+.219)],.026,.071,6);
        box(age,T,.2,2.411,s*w*.47,.141,.211,.097);
      }
      box(tire,T,.122,.037,0,.221,.094,w);
      lathe(metal,T(.217,.179,.0),xAxis,[[0,.106],[.064,.091],[.127,.056]],7);
      return;
    }
    for(let j=0;j<4;j++){
      const z=(j-1.5)*w*.25;
      const {shown,a}=pairs[j>>1];
      glassPanel(T,1.386,z,w*.247,2.159,22631+id*707+j+Math.floor(a*8),!shown||j===3,.124);
      box(slate,T,.183,1.342,z-w*.125,.146,2.533,.074);
      box(metal,T,.181,.211,z,.142,.214,w*.25);
    }
    for(const s of [-1,1])pipe(steel,[T(.173,.768,.151*s),T(.331,.768,.151*s),
      T(.331,1.396,.151*s),T(.173,1.396,.151*s)],.019,.094,6);
    box(stone,T,.551,.082,0,1.09,.163,w+.473);
  }
  return {printFrame,glassPanel,compressor,services,shopDoor};
}
