import {circuit,hint,fixed,rotate,WIRES} from './circuit.mjs';
const $=id=>document.getElementById(id);
const ends=['50 0','100 50','50 100','0 50'];
const names=['위','오른쪽','아래','왼쪽'];
// Keep the contact pads fixed while each rotor moves between four detents.
export function switchboard({state,save,play,powered}){
  let selected=1,done=false;
  const controls=WIRES.map((v,i)=>{
    const rotor=document.createElement('button');
    rotor.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path/><circle cx="50" cy="50" r="8"/></svg>';
    rotor.type='button';
    rotor.disabled=fixed.includes(i);
    rotor.onfocus=()=>select(i);
    rotor.onclick=()=>turn(i);
    $('board').appendChild(rotor);
    return rotor;
  });
  function select(i){
    selected=i;
    for(const [j,b] of controls.entries())b.classList.toggle('cursor',j===i);
  }
  function paint(){
    const {masks,ends:out,seen,complete}=circuit(state().angles);
    for(const [i,m] of masks.entries()){
      const el=controls[i];
      const match=(_,dir)=>m&(1<<dir);
      const dirs=names.filter(match);
      el.classList.toggle('live',seen.has(i));
      el.querySelector('path').setAttribute('d',ends.filter(match).map(p=>'M50 50 L'+p).join(' '));
      el.setAttribute('aria-label',((i>>2)+1)+'행 '+(i%4+1)+'열 · '+dirs.join(' ')+' · '+(el.disabled?'고정 ':'')+(seen.has(i)?'통전':'꺼짐'));
    }
    $('line-a').classList.toggle('lit',!!(out&1));
    $('line-b').classList.toggle('lit',!!(out&2));
    $('connections').textContent=complete?'전원 복구　·　12 / 12':'연결　'+seen.size+' / 12';
    if(complete&&!done){
      done=true;play('close');
      // Commit before the confirmation flash. Closing the app here must
      // leave the exit powered on the next start.
      powered();
    }
  }
  function open(){
    done=false;
    select(hint(state().angles)??1);
    paint();
  }
  function turn(i,solve=false){
    if(done||fixed.includes(i))return;
    select(i);
    const a=state().angles;
    do{a[i]=(a[i]+1)&3}while(solve&&rotate(WIRES[i],a[i])!==WIRES[i]);
    play('rotate');paint();save();
  }
  function nudge(){
    const i=hint(state().angles);
    if(i!==undefined)turn(i,true);
  }
  function key(c,repeat){
    const dir={ArrowUp:-4,KeyW:-4,ArrowDown:4,KeyS:4,ArrowRight:1,KeyD:1,ArrowLeft:-1,KeyA:-1}[c];
    if(dir){
      let i=selected;
      do{i=(i+dir+12)%12}while(fixed.includes(i));
      select(i);controls[i].focus({preventScroll:true});
    }else if(!repeat){
      if(['Space','Enter'].includes(c))turn(selected);
      if(c==='Slash')nudge();
    }
  }
  $('hint').onclick=nudge;
  return {open,key};
}
