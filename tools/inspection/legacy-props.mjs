// Construction of the original station equipment, retained for the left
// view. The same dimensions, offsets, panel bevels and antenna sockets.
import * as T from 'three';
import {parts} from '../../src/game/prop-kit.mjs';
const tau=2*Math.PI,boxTransform=new T.Matrix4(),receiverTransform=new T.Matrix4();
function receiver(material){
  const {box,rod,label,wire,bolt,front,finish}=parts(material);
  // Heavy waterproof receiver. Raised rubber bumpers protect the glass.
  box('rubber',[0,.021,0],[.151,.042,.094],.008);
  box('gun',[0,.125,0],[.140,.225,.083],.011);
  box('orange',[0,.132,.006],[.133,.205,.085],.009);
  box('gun',[0,.045,.046],[.116,.052,.014],.004);
  for(let j=0;j<9;j++)box('black',[0,.082+j*.007,.049],[.089-.0011*Math.abs(j-4),.00391,.0039],.0016);
  box('black',[0,.178,.049],[.112,.062,.014],.004);
  box('crt',[0,.177,.055],[.097,.041,.004],.002);
  label('rubber',11,[0,.178,.0576],.074,.019);
  box('orange',[0,.043,.054],[.09,.031,.005],.0018,[0,0,.048]);
  label('rubber',1,[0,.043,.057],.067,.024,[0,0,.048]);
  label('bone',0,[0,.141,.0491],.096,.0096);
  for(const x of [-.055,.055]){
    for(const y of [.081,.126,.219])bolt(x,y,.047);
    box('rubber',[x*1.25,.153,-.003],[.017,.126,.073],.006);
    for(let k=0;k<12;k++)box('gun',[x*1.373,.103+k*.009,.0],[.009,.004,.069]);
  }
  box('red',[-.075,.184,.01],[.015,.044,.034],.004);
  box('black',[0,.232,0],[.123,.021,.071],.006);
  for(const [y,r,h,m] of [[.24,.017,.024,'steel'],[.258,.013,.042,'black'],[.29,.0073,.219,'rubber'],[.501,.0085,.022,'black']])
    rod(m,[-.038,y,0],[-.038,y+h,0],r,14);
  for(let i=0;i<6;i++)rod('gun',[-.038,.271+i*.006,0],[-.038,.274+i*.006,0],.014,12);
  rod('zinc',[.036,.239,0],[.036,.25,0],.022);
  rod('black',[.036,.246,0],[.036,.276,0],.0191,18);
  for(let i=0;i<14;i++){
    const a=tau*i/14;
    box('rubber',[.036+.019*cos(a),.261,.019*sin(a)],[.003,.024,.003]);
  }
  rod('steel',[.004,.239,.015],[.004,.249,.015],.008,9);
  rod('glow',[.004,.245,.015],[.004,.254,.015],.0063);
  front('gun',.034,.221,.046,.012,.005);
  front('glow',.034,.221,.05,.0083,.005);
  wire('rubber',[[.062,.204,-.036],[.097,.165,-.04],[.126,.015,-.037],[.196,.006,.029],
    [.209,.005,.086],[.161,.006,.109],[.126,.007,.066],[.092,.029,.001],[.069,.156,-.013]],.0054,6);
  // A loop secured at both sides of the battery cover.
  for(const s of [-1,1])box('black',[s*.055,.096,-.042],[.017,.172,.01],.003);
  return finish('여울의 수신기',receiverTransform);
}
const {sin,cos}=Math;
function cartridge(material,name,base,offset){
  const {rod,finish,front,box,label}=parts(material);
  rod('ceramic',[0,-.085,0],[0,.085,0],.022,20);
  for(const sign of [-1,1]){
    rod('zinc',[0,sign*.079,0],[0,sign*.138,0],.024,20);
    for(const y of [.085,.131])rod('gun',[0,sign*y,0],[0,sign*(y+.003),0],.02446,20);
    rod('brass',[0,sign*.068,0],[0,sign*.073,0],.02231,20);
  }
  rod('amber',[0,-.017,0],[0,-.009,0],.0226,20);
  label('gun',7,[0,.034,.0224],.04,.011);
  return finish(name,base.clone().multiply(new T.Matrix4().makeTranslation(...offset)));
}
function locker(material){
  const {box,rod,bolt,front,label,wire,finish}=parts(material);
  box('gun',[0,0,.018],[.412,.491,.052],.008);
  box('amber',[0,.001,.054],[.397,.472,.034],.006);
  box('black',[.086,-.014,.072],[.157,.368,.015],.005);
  box('worn',[.086,-.014,.08],[.131,.347,.009]);
  for(const s of [-1,1]){
    box('orange',[s*.187,.0,.079],[.027,.452,.082],.006);
    box('amber',[0,s*.213,.086],[.386,.039,.077],.005);
    box('gun',[.086,s*.11-.014,.094],[.086,.041,.044]);
    for(const x of [-.147,.147])bolt(x,s*.212,.126,.01);
    for(const j of [-1,1])box('brass',[.086+j*.024,s*.11-.014,.113],[.008,.041,.036]);
  }
  // Paper service label and a hinged latch. Everything fits between the two
  // grab rails of the real sloping cab. The insert uses the same car frame.
  box('bone',[-.08,.054,.074],[.149,.185,.013],.004);
  label('rubber',2,[-.079,.105,.082],.129,.041);
  label('gun',3,[-.079,.059,.082],.128,.02);
  for(let j=0;j<6;j++)box('rubber',[-.079,.031-j*.01,.081],[.096-.006*j,.003,.002]);
  front('rubber',-.081,-.087,.07,.029,.036);
  front('steel',-.081,-.087,.104,.018,.017);
  box('rubber',[-.08,-.086,.123],[.031,.005,.008],0,[0,0,.34]);
  box('gun',[-.083,-.157,.079],[.118,.036,.018],.005);
  box('filament',[-.084,-.158,.091],[.076,.012,.012],.004);
  wire('black',[[-.185,.169,.022],[-.213,.236,.061],[-.15,.272,.046],[-.115,.285,-.024]],.0096);
  return finish('4107 예비품함',boxTransform);
}
export {receiver,cartridge,locker};
