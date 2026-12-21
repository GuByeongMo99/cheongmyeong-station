// Non-destructive build instrumentation for the teaching viewer only.
// Attach a layer to each emitted vertex. Keep the player's meshes, vertex
// order, AO and simplification results unchanged and compare them at build time.
export function instrument(name,source){
  const edit=(key,str)=>{
    const i=source.indexOf(key);
    if(i<0||source.indexOf(key,i+key.length)>=0)throw Error(name+': ambiguous source anchor '+key);
    source=source.replace(key,()=>str);
  };
  function label(id,key){ edit(key,'k.tag('+id+');'+key) }
  if(name==='foundry'){
    edit('const p=[],n=[],c=[]','const steps=[],rods=[];let layer=0;function rod(i){layer=i}let level=0;function tag(i){level=i}const p=[],n=[],c=[]');
    edit('extras.push(wear,art);','steps.push(level);rods.push(layer);extras.push(wear,art);');
    edit('g.setIndex(ids);',"g.setAttribute('shaft',new T.Float32BufferAttribute(rods,1));g.setAttribute('partNumber',new T.Float32BufferAttribute(steps,1));g.setIndex(ids);");
    edit('return {reduced,group,plane','return {tag,rod,reduced,group,plane');
  }else if(name==='workshop'){
    label(1,"panel('tyre',0,121,-7");
    label(2,'loft([.515,.235,.027,2]');
    label(3,"panel('tyre',0,121,55.7");
    label(4,'group([-66,121,66.39]');
    label(5,"turn('nickel',0,0,.23");
    label(4,"turn('ebony',0,0,.12");
    label(5,"turn('mesh',0,0,2.66");
    label(6,"group([80,164,66.39]");
    label(7,"plane('ivory',80,107");
    label(3,'for(const i of [-1,1])for(const j of [-1,1])screw(i*142');
    label(8,'handle(k,0,186,-27');
    label(2,'group([171*i,107,14]');
    label(9,'group([0,121,-72.943]');
    label(10,"disc('gun',124,230,17");
    label(2,"group([-97,231,18]");
    edit("turn('chrome',0,0,d,","k.rod(i+1);turn('chrome',0,0,d,");
    edit("disc('gun',0,0,d+103,","k.rod(0);disc('gun',0,0,d+103,");
  }else if(name==='handset'){
    label(10,"disc('gun',-35,240,-1");
    label(0,"group([34,241,-1],UP");
    edit("cord('tyre',[[-35,298","k.rod(1);cord('tyre',[[-35,298");
    edit("disc('rubber',-54.48","k.rod(0);disc('rubber',-54.48");
  }else if(name==='chest'){
    label(1,'for(const i of [-1,1])for(const j of [-1,1]){');
    label(0,'group([0,0,0],UP,()=>{');
    label(2,"loft(paint,0,0,[[300,744");
    label(3,"panel('tyre',0,0,320");
    label(4,"loft(hem,0,0,[[322,748");
    label(0,'for(const flip of [0,PI])');
    label(5,'clasp(k,251*i');
    label(6,'group([0,0,0],BACK,()=>{');
    edit('group([i*369,0,0]', 'k.tag(i>0?7:10);group([i*369,0,0]');
    label(8,'swing(k,-.6,262');
    label(0,"plane('chalk',-2,123");
    label(4,"plane('chalk',0,377");
    label(0,'group([0,148,-201.632]');
    label(9,"cord('copper',[[252,269");
  }else if(name==='freight'){
    edit('const p=g.attributes.position;',`const p=g.attributes.position;
      g.setAttribute('relaxed',p.clone());g.setAttribute('restN',g.attributes.normal.clone());`);
    label(1,'for(const n of [-1,1]){\n      panel(carton');
    label(2,'panel(tape,0,378.17');
    label(3,'for(const i of [-1,1]){\n    const x=i*(i<0?239');
    label(4,"plane('chalk',food?-22");
  }
  return source;
}
