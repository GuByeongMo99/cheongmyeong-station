import {Vector3,Quaternion,Matrix4} from 'three';
import {encounter,facePoint,nearSurvivor} from './seat.mjs';
import {name,scriptFor} from './dialogue.mjs';

const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=x=>{x=clamp(x,0,1);return x*x*x*(x*(x*6-15)+10)};
const mix=(a,b,t)=>a+(b-a)*t;

// Every shot uses the world lens and the same seated model as walking. The
// walker never teleports during conversation. Exiting restores its exact lens.
export function conversation({walker,view,play,change,mode,state,enter,wake,mark,reduced}){
  const camera=view.camera;
  const invitation=$('meet'),panel=$('dialogue'),text=$('reply');
  const choices=[$('ask-one'),$('ask-two')],done=$('farewell');
  const answerBox=$('answers'),credit=$('speaker');
  const face=new Vector3(...facePoint),at=new Vector3(),eye=new Vector3();
  const up=new Vector3(0,1,0),target=new Matrix4(),rotation=new Quaternion();
  let lines=null,chosen=-1,age=0,returnAt=-1,startZoom=1,anchorTime=0;
  let smooth=0;
  credit.textContent=name;
  function nearby(){return nearSurvivor(walker,mode()==='free'?-1:state().stage)}
  function prompt(free){
    const offer=free&&!lines&&nearby();
    if(invitation.hidden===offer)invitation.hidden=!offer;
  }
  function say(line,delay=0){
    text.textContent=line;
    view.survivor.speak(line,view.uniforms.seconds.value+delay);
  }
  function select(i){
    if(!lines||returnAt>=0)return;
    enter();
    if(i<0||i===chosen){exit();return}
    chosen=i;
    play('notch',.28);
    say(lines.choices[i][1]);
    for(const [j,el] of choices.entries()){
      el.hidden=i===j;
      el.tabIndex=el.hidden?-1:0;
    }
    done.hidden=false;
    choices[1-i].querySelector('kbd').textContent=String(2-i);
  }
  function start(quick=false){
    if(lines||!quick&&!nearby())return;
    if(quick){
      walker.place(encounter);mark(-1);
      view.drops.reset();view.survivor.reset();
    }
    const free=mode()==='free',s=state();
    lines=scriptFor(free?0:s.stage,!free&&s.home);
    age=0;chosen=-1;returnAt=-1;anchorTime=view.uniforms.seconds.value;
    startZoom=camera.zoom;
    smooth=reduced?1:0;
    const direction=Math.atan2(walker.z-face.z,walker.x-face.x);
    // Keep a few degrees of the actual angle of approach. The camera can
    // lower to seated eye level without moving through the knees or radio.
    const yaw=clamp(direction*.53+.144,-.416,.51);
    eye.set(face.x+1.08*Math.cos(yaw),1.303,face.z+1.08*Math.sin(yaw));
    change(free?'free':'story','dialogue');
    document.body.classList.add('listening');
    invitation.hidden=true;
    panel.classList.remove('leaving');
    answerBox.hidden=false;done.hidden=true;
    for(const [j,b] of choices.entries()){
      b.hidden=false;b.tabIndex=0;
      b.querySelector('span').textContent=lines.choices[j][0];
      b.querySelector('kbd').textContent=String(j+1);
    }
    say(lines.opening,reduced?0:.48);
    if(!quick)enter();
    wake();
  }
  function finish(){
    lines=null;view.survivor.speak('');
    view.finish.focus.value.set(0,1);
    document.body.classList.remove('listening');
    camera.zoom=startZoom;camera.updateProjectionMatrix();
    change(mode());wake();
  }
  function exit(){
    if(returnAt>=0||!lines)return;
    panel.classList.add('leaving');
    returnAt=age;
    view.survivor.speak('');
    if(reduced||age<.08)finish();
    else wake();
  }
  function advance(dt){
    age+=dt;
    if(returnAt>=0){
      if(age-returnAt>=.44)finish();
    }else smooth=reduced?1:ease(age/.86);
  }
  function pose(t){
    const a=returnAt<0?smooth:smooth*(1-ease((age-returnAt)/.44));
    const aspect=camera.aspect;
    const landscape=aspect>1.16,short=innerHeight<505;
    const height=short?.603:landscape?.508:aspect<.65?.767:.62;
    const move=reduced?0:.0034*Math.sin((t-anchorTime)*.74);
    const zoom=2*eye.distanceTo(face)*Math.tan(camera.fov*Math.PI/360)/height;
    camera.position.lerp(eye,a);
    camera.zoom=mix(startZoom,zoom,a);camera.updateProjectionMatrix();
    // Leave space for the two lines of Korean and keep the eyes above centre.
    at.copy(face);
    at.y-=height*(short?.166:landscape?.114:.164)+move;
    if(landscape)at.z-=height*Math.min(.231,.126*aspect);
    target.lookAt(camera.position,at,up);rotation.setFromRotationMatrix(target);
    camera.quaternion.slerp(rotation,a);
    view.finish.focus.value.set(a,face.distanceTo(camera.position));
  }
  function key(e){
    if(e.repeat)return;
    const code=e.code;
    if(code==='Escape'){exit();return}
    if(code==='Digit1'||code==='Numpad1')select(0);
    if(code==='Digit2'||code==='Numpad2')select(1);
    if(code==='Tab'||code==='ArrowDown'||code==='ArrowUp'){
      const list=[...choices,done,$('conversation-close')].filter(b=>!b.hidden);
      const pos=list.indexOf(document.activeElement);
      const direction=e.shiftKey||code==='ArrowUp'?-1:1;
      list[pos===-1?0:(pos+direction+list.length)%list.length].focus();
    }
    if(['Space','Enter','NumpadEnter'].includes(code)){
      const active=document.activeElement;
      if(panel.contains(active)&&active.tagName==='BUTTON'&&!active.hidden)active.click();
      else select(chosen<0?0:-1);
    }
  }
  choices.forEach((b,i)=>b.onclick=()=>select(i));
  $('conversation-close').onclick=done.onclick=exit;
  invitation.onclick=()=>start();
  return {nearby,start,advance,pose,prompt,key};
}
