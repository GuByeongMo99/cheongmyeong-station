import {fly} from './rainfly.mjs';
import {packages,trunks,baggage} from './stores-plan.mjs';
import {right,back} from './outpost-kit.mjs';
import {barrier,bedding,can,caseBag,cloth,cup,flask,looseSheet,openTin,parcel,trunk} from './outpost-props.mjs';

function lockers(m){
  const {group,box,plate,round,block}=m;
  const x=-5.904,s=27.869;
  block(x,1.074,s,.782,2.148,2.158);
  block(-5.339,.935,s-.312,.377,.615,.54);
  group(x,0,s,right,()=>{
    // Open lockers have actual shelves and a continuous backshell.
    box('Frame',0,.101,0,2.11,.202,.598);
    box('Teal',0,1.011,.298,2.114,1.659,.048,.76);
    box('Zinc',0,2.102,0,2.201,.043,.716,.66);
    box('Teal',0,1.969,0,2.12,.222,.636);
    plate('Ink','locker',0,1.971,-.335,.906,.209,.049);
    for(let i=0;i<=4;i++)box('Light',-1.04+.52*i,1.016,0,.039,1.698,.661,.76);
    for(let i=0;i<=3;i++)for(let j=0;j<4;j++)
      box('Frame',-.78+.52*j,.193+i*.552,.015,.481,.026,.611,.98);
    for(let i=0;i<12;i++){
      const n=i%4,j=Math.floor(i/4),cx=-.78+.52*n,y=1.573-j*.552;
      if(i===2){
        parcel(m,cx,.205+.552*2,.011,.016,.395,.285,.454,'stencil');
        continue;
      }
      if(i===5){
        flask(m,cx-.082,.757,-.135,'potable',.79);
        can(m,cx+.06,.757,-.052,'Safety');
      }
      const angle=i===5?-.987:i===10?-.343:i===0?-.108:0;
      const kind=i===9?'Teal':i===6?'Zinc':'Light';
      group(cx-.231,y,-.307,angle,()=>{
        box(kind,.231,0,0,.462,.502,.041,.763+.117*Math.sin(1.333*i));
        plate('Print','number'+i,.094,.187,-.026,.11,.066,.012,.86);
        for(let c=0;c<3;c++)box('Frame',.221,c*.029-.188,-.022,.212,.01,.017,.72,[.31,0,0]);
        box('Frame',.391,.027,-.032,.076,.176,.034);
        round('Zinc',.392,.067,-.058,.044,.027,.9,8,[right,0,.15]);
        box('Rubber',.394,-.011,-.059,.056,.041,.042);
        for(const side of [-1,1])box('Zinc',.002,.149*side,-.018,.027,.074,.043,.72);
      });
    }
    for(const c of [-1,1])box('Zinc',c*1.047,1.062,.368,.08,1.985,.123,.71);
  });
}

function hydrant(m){
  const {group,round,wire,plate,block,box}=m;
  block(-6.041,.871,34.406,.565,1.74,.907);
  group(-6.074,0,34.406,right,()=>{
    box('Frame',0,.084,0,.851,.166,.433);
    box('Vermilion',0,.951,0,.832,1.568,.472,.93);
    box('Zinc',0,1.749,-.026,.898,.043,.562,.72);
    box('Frame',0,.786,-.239,.786,1.142,.033,.87);
    box('Vermilion',0,.783,-.256,.753,1.101,.047,.83);
    plate('Vermilion','hydrant',0,.778,-.283,.337,.767,.018,1);
    for(const i of [-1,1]){
      round('Zinc',i*.184,1.517,-.247,.199,.051,.67,12,[right,0,0]);
      round(i<0?'Glass':'Vermilion',i*.184,1.517,-.294,.163,.057,.94,12,[right,0,0]);
      round('Zinc',-.339,.787+i*.35,-.283,.037,.093,.71,8);
    }
    box('Zinc',.297,.797,-.305,.063,.192,.074,.91);
    wire('Rubber',[[-.307,1.777,.178],[-.327,2.32,.117],[-.381,2.66,.064],
      [-.655,2.831,.111],[-.941,2.858,.251]],.018,.88,6,3);
    box('Frame',-1.055,2.866,.199,.289,.26,.163);
    box('Light',-1.056,2.866,.112,.244,.224,.034,.72);
    wire('Zinc',[[-.953,2.968,.204],[-.863,3.246,.207],[-.04,3.502,.244],[2.006,3.544,.296]],.022,.83,7,3);
  });
}

export function waiting(m){
  const {group,board,box,plate,block}=m;
  m.caster(()=>{
    group(-6.223,1.982,19.737,right,()=>{
      board('Print','evac',2.463,1.014,{d:.076,edge:.028,trim:'Teal'});
      box('Zinc',0,.574,0,2.613,.071,.216,.78);
      for(const j of [-1,1])box('Frame',.992*j,0,.089,.071,1.231,.099);
    });
  });
  // Four abandoned places on the same bench. The second seat still holds
  // a cinched sleeping roll, the others a dinged bottle and a case.
  m.caster(()=>bedding(m,-5.508,.498,19.338,.92));
  m.caster(()=>flask(m,-5.499,.503,20.155,'potable',.87));
  for(const record of baggage)m.caster(()=>caseBag(m,...record));
  block(-4.924,.242,20.453,.328,.517,.676);
  m.caster(()=>trunk(m,...trunks[0]));
  m.caster(()=>parcel(m,...packages[0]));
  block(-4.043,.39,21.908,.687,.795,.937);
  m.caster(()=>parcel(m,...packages[1]));
  block(-4.774,.216,22.577,.573,.45,.781);
  m.caster(()=>group(-6.243,1.631,22.164,right,()=>{
    box('Ash',0,0,.018,1.636,1.249,.051,.57);
    for(const x of [-.629,.629])box('Frame',x,0,.072,.11,1.373,.085);
    for(const [x,y,code,a,size] of [[-.587,.172,'register',.089,.381],[-.237,.224,'water',-.083,.42],
      [.13,.089,'search',.105,.374],[.53,.26,'register',-.12,.455],[.514,-.231,'search',-.131,.36]]){
      plate('Paper',code,x,y,-.015,size*.739,size,.015,.899+.22*y,[0,0,a]);
      box('Canvas',x,y+size*.438,-.026,.126,.045,.016,1.154,[0,0,-.19+x*.11]);
    }
  }));
  looseSheet(m,-4.635,21.244,1.177,'search');
  looseSheet(m,-3.217,21.071,2.202,'water',.83);
  looseSheet(m,-4.251,22.746,-.53,'register',1.12);
  looseSheet(m,-5.016,28.061,.36,'search',.92);
  m.caster(()=>lockers(m));
  m.caster(()=>hydrant(m));
  m.caster(()=>bedding(m,-5.501,.503,31.291,.574));
  m.caster(()=>parcel(m,...packages[2]));
  m.caster(()=>barrier(m,-3.742,38.936,.325));
  block(-3.742,.508,38.936,1.568,1.043,1.016);
}

function stall(m){
  const {box,group,board,plate,screw,rod,wire,shape,block}=m;
  const s=42.107,wall=-3.702;
  // The rear panel is just short of the original tiled wall. A shallow
  // plinth, four upright channels and the two remaining sills carry the roof.
  block(-4.7,1.346,s,2.971,2.71,3.614);
  block(-3.367,.511,s,.532,1.025,3.609);
  box('Frame',-4.895,.081,s,2.451,.162,3.479);
  box('Wood',-4.863,.171,s,2.354,.048,3.403,.81);
  box('Light',-6.047,1.371,s,.084,2.421,3.432,.79);
  // One panel and its glazing are gone from the skylight, admitting the
  // same light that reaches the counter from the vent above.
  const cut=[[-5.323,41.37],[-4.049,41.37],[-4.049,43.49],[-5.323,43.49]];
  for(const [kind,x,y,w,h,d] of [['Teal',-4.852,2.65575,2.695,.1745,3.797],
    ['Zinc',-4.842,2.762,2.79,.038,3.879],['Light',-4.842,2.543,2.734,.051,3.825]]){
    const rim=[[x-w/2,s-d/2],[x+w/2,s-d/2],[x+w/2,s+d/2],[x-w/2,s+d/2]];
    shape(kind,rim,'y',y-h/2,h,kind==='Zinc'?.87:.937,[cut]);
  }
  for(const a of [41.41,43.45,42.429])box('Zinc',-4.695,2.66,a,1.327,.078,.046,.71);
  wire('Rubber',[[-5.278,2.649,41.404],[-5.093,2.406,41.511],[-5.125,2.301,41.823],
    [-5.233,2.392,42.088],[-5.173,2.67,42.44]],.012);
  m.caster(()=>{
    for(const i of [-1,1]){
      const a=s+i*1.698;
      for(const x of [-6.009,wall]){
        box('Frame',x,1.373,a,.129,2.453,.126);
        box('Zinc',x+.052,1.313,a+.037*i,.048,2.366,.096,.83);
      }
      box('Teal',-4.858,.56,a,2.166,.814,.072,.81);
      box('Zinc',-4.852,.971,a,2.171,.065,.153,.67);
      box('Frame',-4.861,2.411,a,2.171,.216,.113,.86);
      box('Light',-5.286,1.644,a,.072,1.32,.093,.79);
      box('Light',-4.19,1.644,a,.076,1.32,.089,.76);
      const lip=a+i*.039;
      box('Glass',-5.641,1.661,a,.65,1.323,.027,.76);
      box('Glass',-3.966,1.65,a,.372,1.293,.031,.8);
      box('Zinc',-4.474,1.027,lip,1.32,.051,.096,.61);
      // Only part of the original pane survives in either side window.
      const z=a+.007;
      shape('Glass',[[-5.258,2.308],[-4.226,2.308],[-4.226,1.898],[-4.321,2.105],
        [-4.399,2.154],[-4.453,2.049],[-4.592,2.238],[-4.74,2.217],[-4.909,2.127],
        [-4.992,2.137],[-5.019,2.068],[-5.123,2.14],[-5.251,1.726]],'s',z,.019,.71);
      if(i>0){
        m.caster(()=>group(-4.728,1.59,a+.057,back,()=>{
          box('Wood',0,0,0,1.122,.884,.041);
          for(let j=0;j<3;j++){
            const x=(j-1)*.337;
            plate('Paper',['register','search','water'][j],x,.056*Math.sin(j*3.83),-.026,.276,.423,.017,.93,[0,0,.067*j-.084]);
            box('Canvas',x,.191+.053*Math.sin(j*3.83),-.04,.161,.049,.015,.71,[0,0,.043]);
          }
          box('Safety',0,-.316,-.027,1.163,.049,.028,.75);
        }));
      }else{
        // A pair of split planks hold the shutter of the ration store.
        box('Wood',-4.736,1.695,a-.081,1.998,.173,.053,.87,[0,0,-.353]);
        box('Wood',-4.759,1.366,a-.149,1.749,.122,.061,.75,[0,0,.16]);
        for(const x of [-5.302,-4.171]){
          const y=1.36+.163*(x+4.753);
          box('Wood',x,y,a-.078,.079,.194,.11,.71);
          screw(x,y,a-.182,.018);
        }
        group(-4.827,.531,a-.059,0,()=>board('Print','case',1.056,.424,{edge:.019,trim:'Teal'}),-.046);
      }
      for(const x of [-5.656,-4.895,-4.079])
        box('Frame',x,.526,a+.051*i,.044,.709,.064,.84);
    }
  });
  m.caster(()=>{
    // Widthwise rain gutter and a short length of the lost drain run.
    for(const a of [40.623,43.657]){
      box('Zinc',-3.421,2.606,a,.469,.079,.077,.61);
      rod('Frame',[-3.602,2.27,a],[-3.241,2.59,a],.02);
    }
    box('Zinc',-3.423,2.702,s,.506,.049,3.742,.72,[0,0,-.117]);
    box('Frame',-3.18,2.661,s,.047,.083,3.757,.84);
    wire('Frame',[[-3.19,2.684,43.922],[-3.191,2.541,43.935],[-3.151,2.29,43.9],
      [-3.261,2.113,43.853],[-3.266,1.887,43.87]],.031,.87,8,3);
    // A partly lowered roller shutter. Only one side remains in its guide.
    for(let i=0;i<5;i++){
      const a=i*.052;
      box('Zinc',-3.654+(i>2?.023*i:0),2.354-a,s+.456,.036,.059,2.472,.718+.037*(i%2),[.01+i*.009,0,.104]);
    }
    box('Frame',-3.569,2.089,s+.458,.053,.053,2.424,.77,[.058,0,.09]);
    box('Teal',-3.659,2.446,s,.173,.316,3.381);
    group(-3.545,2.386,s,right,()=>{
      board('Ink','kiosk',1.195,.286,{d:.071,edge:.018});
      for(const x of [-1.167,1.167])box('Light',x,.027,.014,.872,.047,.082,.82);
    });
    // Broken glass held by a surviving aluminium mullion next to the serving hatch.
    box('Frame',wall,1.68,41.305,.106,1.343,.069);
    box('Glass',wall,1.697,40.895,.027,1.38,.803,.91);
    box('Zinc',-3.662,1.657,40.521,.068,1.226,.062,.74);
    group(-3.668,1.625,40.9,right,()=>{
      plate('Paper','water',0,0,0,.437,.553,.041,1.05);
      for(const j of [-1,1])box('Canvas',j*.162,.269,-.027,.148,.052,.021,.89,[0,0,.413*j]);
    },.067);
    // Counter top extends to x=-3.113 m. The notebook has a clear, level
    // patch centred on (-3.32,1.024,-42.62), with no lamp or prop over it.
    box('Teal',-3.699,.573,s,.119,.802,3.289,.94);
    for(let i=0;i<12;i++){
      if(i===8||i===9)continue;
      box('Zinc',-3.637,.547,s-1.542+.28*i,.038,.708,.028,.71);
    }
    box('Frame',-3.635,.193,s,.091,.147,3.423);
    box('Wood',-3.618,.981,s,1.01,.086,3.612,1.14);
    box('Zinc',-3.104,.977,s,.024,.073,3.6,.88);
    box('Light',-3.604,.893,s,1.027,.106,3.55,.93);
    for(const a of [40.512,41.434,42.77,43.704]){
      box('Frame',-3.611,.654,a,.091,.477,.068);
      rod('Zinc',[-3.581,.492,a],[-3.192,.846,a],.028,.81,7);
      box('Zinc',-3.381,.822,a,.508,.053,.073,.73);
    }
    group(-3.593,.544,42.076,right,()=>board('Safety','supply',.774,.206,{trim:'Frame',d:.051,edge:.017}),-.026);
  });
  // The hand-written inventory and supplies leave room for the notebook.
  m.caster(()=>cup(m,-3.334,1.024,42.144,-1.365));
  m.caster(()=>flask(m,-3.507,1.024,41.861));
  m.caster(()=>can(m,-3.404,1.024,43.438,'Vermilion'));
  m.caster(()=>can(m,-3.29,1.024,43.469,'Light',.82));
  m.caster(()=>group(-3.331,1.03,41.442,right+.315,()=>{
    plate('Paper','register',0,0,0,.215,.319,.007,.92,[-right,0,0]);
    rod('Vermilion',[-.083,.006,-.123],[-.056,.006,.056],.0052,.77,6);
  }));
}

function inside(m){
  m.caster(()=>{
    const {group,plate,box,round,rod,wire}=m;
    // Steel shelves viewed through the two openings. Cartons, ring binders
    // and old tins have independent depths and cast into the same light field.
    for(const a of [40.77,42.067,43.503])for(const x of [-5.909,-5.479])
      box('Frame',x,1.128,a,.041,1.86,.038);
    for(const y of [.342,.964,1.482,2.002])
      box('Zinc',-5.688,y,42.136,.534,.047,2.937,.86);
    for(let i=3;i<=5;i++)m.caster(()=>parcel(m,...packages[i]));
    for(let i=0;i<7;i++){
      const angle=i===6?-.158:0;
      const s=40.913+.116*i+(i===6?.061:0);
      group(-5.636,.9875,s,right,()=>{
        box(i===4?'Vermilion':i<3?'Teal':'Canvas',0,.208,0,.09,.416,.272,.77+.113*(i%3));
        plate('Paper','number'+i,0,.303,-.139,.074,.061,.015);
        round('Frame',0,.092,-.143,.034,.018,.83,8,[right,0,0]);
      },angle);
    }
    m.caster(()=>parcel(m,...packages[6]));
    for(const [i,kind] of ['Teal','Light','Vermilion','Light'].entries())
      m.caster(()=>can(m,-5.568,1.507,42.694+.192*i,kind,1.42));
    group(-5.928,1.746,41.609,right,()=>{
      box('Wood',0,0,0,.991,.531,.16,.65);
      for(let i=0;i<3;i++)plate('Paper',i===0?'search':'register',-.316+i*.312,.026*Math.cos(i),-.084,.258,.394,.016,.9,[0,0,-.08+.11*i]);
    });
    // The stool is pulled slightly away from the rear shelf.
    round('Frame',-4.719,.727,42.52,.432,.067,.86,16);
    round('Canvas',-4.719,.763,42.52,.403,.063,.61,15);
    for(let i=0;i<4;i++){
      const a=right*i+.327,b=a+right;
      const p=(a,d,y)=>[-4.719+d*Math.cos(a),y,42.52+d*Math.sin(a)];
      rod('Zinc',p(a,.232,.191),p(a,.139,.723),.019,.72);
      rod('Zinc',p(a,.203,.371),p(b,.203,.371),.012,.77);
    }
    // Disconnected flexible conduit from the unused intercom.
    box('Light',-3.974,1.391,43.739,.231,.347,.12,.64);
    box('Rubber',-3.973,1.493,43.671,.179,.086,.022,.65);
    wire('Rubber',[[-3.951,1.255,43.681],[-3.985,1.144,43.561],[-4.007,1.057,43.408],
      [-3.867,1.036,43.302],[-3.761,1.041,43.384]],.009,.78,6,3);
  });
}

function awning(m){
  const {box,wire,block}=m;
  // Four knotted corners carry the rain fly. The ridge bows in both
  // directions, with radial folds gathered toward each tether.
  m.caster(()=>{
    cloth(m,'Canvas',16,11,fly,.78);
    for(const j of [0,1]){
      wire('Canvas',Array.from({length:8},(_,i)=>fly(j,i/7)),.017,.63,5,1);
      const q=fly(j,0),p=fly(j,1);
      wire('Rubber',[q,[q[0]-.052,q[1]-.021,q[2]-.12],j?[-3.978,2.301,36.805]:[-6.341,2.479,37.111]],.0115);
      wire('Rubber',[p,[p[0]+.044,p[1]-.073,p[2]+.042],[p[0]+.021,2.61,40.392]],.012);
    }
    // One complete windward edge and two short torn flaps.
    wire('Canvas',Array.from({length:11},(_,i)=>fly(i/10,0)),.016,.66,5,1);
    for(const [a,w,h] of [[.014,.383,.431],[.469,.483,.178]])
      cloth(m,'Canvas',9,3,(u,v)=>{
        const [x,y,s]=fly(a+u*w,0);
        return [x,y-v*h*(.793+.219*Math.sin(13.16*u)+.241*Math.cos(7*u)),s-v*(.064+.066*Math.cos(14*u))];
      },.894);
    box('Frame',-6.298,2.474,37.114,.157,.147,.086);
  });
  m.caster(()=>trunk(m,...trunks[1]));
  m.caster(()=>parcel(m,...packages[7]));
  block(-5.309,.423,38.466,.621,.86,.936);
  m.caster(()=>parcel(m,...packages[8]));
  block(-4.973,.199,39.641,.53,.411,.739);
  m.caster(()=>flask(m,-4.941,.369,39.778,'potable',1.29));
  m.caster(()=>flask(m,-5.023,.369,39.53,'potable',1.06));
}

export function relief(m){
  stall(m);inside(m);awning(m);
  m.caster(()=>openTin(m,-3.257,40.085,.785));
  m.caster(()=>openTin(m,-2.766,43.807,2.117));
  looseSheet(m,-2.972,40.202,.983,'register');
  looseSheet(m,-2.59,40.393,.17,'water');
  looseSheet(m,-2.452,41.142,1.861,'register',.93);
}
