import {UP,DOWN,BACK,LEFT,RIGHT,PI,half,cos,sin,tau} from './foundry.mjs';
import {ironwork,finish as M,shade} from './ironwork.mjs';
import {seeded} from '../scene/kit.mjs';
// The timber rests on two pressed-steel cradles. Slats run with the
// grain. The 523 mm seat is the exact datum for the radio and the bags.
export function seat(reduced=false){
  const k=ironwork(reduced),{group,panel,cord,disc,turn,nut,bar,ring,shoe,gusset,pipe}=k;
  for(const side of [-1,1]){
    const x=side*1572;
    shoe(x,0,477,307,727,28,41,M.iron);
    const offset=side>0?RIGHT:LEFT;
    // A split pedestal with open space beneath the sloping back.
    for(const dir of [-1,1]){
      const rear=dir<0;
      const z=477+177*dir;
      bar(M.mint,[x,34,z+dir*64],[x,387,z-dir*81],103,109,16,4.14);
      panel(M.slate,x,61,z+dir*64,139,66,147,14,6);
      panel(M.slate,x,362,z-dir*81,142,79,146,12,4.171);
      nut(x+side*76,356,z-dir*81,14,offset,M.zinc);
    }
    panel(M.iron,x,418,492,149,738,79,23,6.2,UP);
    panel('tyre',x,459,492,157,734,12,18,2,UP);
    const post=[[x,414,432],[x,414,211],[x,431,112],[x,507,59],[x,651,27],[x,1056,-28],[x,1241,-48]];
    cord(M.slate,post,46,12,3);
    disc(M.iron,x,1232,-48,49,16,UP,14,4.42);
    for(const [y,z]of [[596,37],[955,-13],[1164,-41]])nut(x+side*43,y,z,11,offset,M.zinc);
  }
  bar(M.black,[-1618,394,484],[1618,394,484],64,97,8.73,2);
  const plank=[.232,.095,.037,23];
  for(let j=0;j<5;j++){
    const z=219+145*j;
    panel(shade(plank,[.818,.896,1.083,1.007,.816][j]),(-1)**j*3,494,z,4148-j%2*6,135,58,11,9.83,UP,{grid:122,seg:3});
    for(const x of [-1572,1572])for(const t of [-1,1]){
      disc(M.iron,x+t*36,522,z,9.871,3,UP,12,1.36);
      if(!reduced)panel('night',x+t*36,525,z,11.7,2.341,.53,1,.21,[-half,0,x*.13+t*.716],{seg:1});
    }
  }
  // Local +Y slopes away from the seat. A rolled, unbroken handrail
  // leaves a real opening under each wooden arm cap.
  group([0,592,158],[-.139,0,0],()=>{
    for(let j=0;j<4;j++){
      const y=91+169*j;
      panel(shade(M.cedar,[.748,.973,.87,.742][j]),j*1.727,y,-9,4116+j*4,156,63,21,9.4,null,{grid:97,seg:4});
      for(const x of [-1572,1572]){
        panel(M.iron,x,y,-63,87,131,49,14,4);
        for(const a of [-41,41])nut(x,y+a,23,8.8,null,M.zinc);
      }
    }
  });
  for(const dir of [-1,1]){
    const x=1926*dir;
    for(const z of [267,761]){
      disc(M.iron,x,521,z,49,15,UP,16,3.817);
      disc(M.slate,x,535,z,37,29,UP,14,3.21);
      for(const j of [-1,1])nut(x+j*37,535,z,6.451,UP,M.zinc,false);
    }
    const rail=[[x,544,267],[x,607,263],[x,668,255],[x,731,273],[x,760,348],
      [x,756,654],[x,732,733],[x,648,765],[x,544,761]];
    cord(M.mint,rail,27,14,3);
    panel(M.iron,x,782,512,101,456,19,32,4,UP);
    panel(M.oak,x,805,512,119,481,45,42,13,UP,{grid:83});
    for(const sign of [-1,1])disc(M.zinc,x,827,512+sign*171,8,2.7,UP,12,.64);
  }
  return k.finish('강나루 · 굽힌 팔걸이와 목재 장의자');
}

export function barrel(reduced=false,first=false){
  const k=ironwork(reduced),{group,panel,turn,disc,nut,ring,cord,pipe}=k;
  const paint=[...(first?M.vermilion:M.mint).slice(0,3),31];
  const ribs=[[0,291],[11,301],[23,301],[27,294],[43,294],[67,296],[101,296],[121,294],[198,294],
    [229,294],[246,299],[256,306],[267,312],[282,312],[294,308],[308,298],[318,294],
    [396,294],[403,296],[413,296],[421,294],[482,294],[494,296],[505,296],[514,294],[571,294],
    [585,301],[596,308],[606,312],[621,312],[631,306],[644,298],[656,294],
    [723,294],[732,296],[743,296],[751,294],[836,294],[847,302],[858,302],[868,294],
    [868,282],[862,277],[850,276],[849,261],[844,255],[843,219],[849,209],[849,199],[844,191],[844,71]];
  const ding=(j,i)=>{
    const d=j/44;
    const hit=Math.exp(-Math.pow((d-(first?.036:.214))/.069,2));
    const height=ribs[i][0];
    const bend=Math.exp(-(((height-453)/81)**2));
    return [-25*hit*bend-.936*sin(31*d)*bend,0];
  };
  turn(paint,0,0,0,ribs.map(([z,r])=>[z,r,r>=300?.789:.079]),44,UP,true,ding);
  for(const y of [11,857]){
    ring(M.iron,0,y,0,298,9,UP,38,8);
    ring(M.scale,0,y===11?23:845,0,294,3.61,UP,38,6);
  }
  for(const j of [-1,1]){
    const x=174*j,z=-116*j,r=j>0?46:26;
    turn(M.iron,x,842,z,[[0,r*1.39],[9,r*1.28,.72],[16,r*.919,.64]],16,UP);
    disc('rubber',x,856,z,r*.894,5,UP,13,1);
    disc(j>0?M.plum:M.zinc,x,860,z,r*.827,11,UP,8,3.61);
    panel(M.iron,x,873,z,r*1.111,r*.329,5,5,1.2,UP,{seg:1});
    for(const s of [-1,1])nut(x+r*.47*s,875,z,r*.101,UP,M.black,false);
  }
  // Ink follows the cylindrical wall. Duplicate the vertical seam on the
  // unprinted back and keep the label clear of the two pressed hoops.
  group([0,0,0],[0,first?.12:-.16,0],()=>{
    const n=24,rad=298;
    const point=(i,j)=>{
      const a=1.361*(i/n-.5);
      return k.vertex(M.chalk,rad*sin(a),692+j*111,rad*cos(a),sin(a),0,cos(a),0,i/n,1-j,103);
    };
    for(let i=0;i<=n;i++){
      point(i,0);const id=point(i,1);
      if(i)k.quad(id-3,id-1,id,id-2);
    }
  });
  return k.finish(first?'강나루 · 방청유 보관 드럼':'강나루 · 밀폐형 윤활유 드럼');
}

export function mooringCap(reduced=false){
  const k=ironwork(reduced),{disc,ring,turn,pipe,nut,panel}=k;
  turn([...M.slate.slice(0,3),30],0,0,0,[[0,379,.14],[19,389,.871],[45,386],[56,374,.618],
    [77,362],[944,350],[1077,348],[1232,346],[1325,346,.21],[1359,357,.71],
    [1391,357],[1406,345,.77],[1411,289]],36,UP);
  for(const [m,y,w,r] of [[M.scale,55,88,382],[M.zinc,1353,44,372]]){
    turn(m,0,y,0,[[0,r-2,.36],[4,r,.63],[w-6,r],[w,r-3,.581]],36,UP,false);
  }
  ring(M.scale,0,1399,0,348,6,UP,36);
  disc(M.iron,0,1402,0,306,17,UP,36,5);
  for(let i=0;i<10;i++)nut(319*cos(i*tau/10),1406,319*sin(i*tau/10),14,UP,M.iron);
  disc(M.scale,0,1414,0,99,13,UP,22);
  pipe(M.iron,[-126,1451,0],[126,1451,0],35,14,{lip:7});
  for(const i of [-1,1])disc(M.zinc,62*i,1423,0,23,34,UP,12,3);
  return k.finish('강나루 · 계류 말뚝과 인양 고리');
}

export function wharfLamp(reduced=false){
  const k=ironwork(reduced),{panel,group,turn,disc,ring,cord,pipe,nut}=k;
  // The pendant attaches to the underside of the beam. A dark, hollow
  // reflector surrounds a ribbed glass well. Cap and cage have independent
  // profiles; the actual luminous centre is the simulated point light.
  disc(M.slate,0,130,0,118,59,UP,24,7);
  disc(M.black,0,118,0,82,13,UP,24,2);
  turn(M.mint,0,0,0,[[111,71,.13],[105,104],[89,146],[59,199],[48,238],[48,246,.69],[45,253,.92],
    [33,253],[29,249,.87],[30,235,.79],[45,207],[78,149],[95,97],[91,42]],32,UP,false);
  turn(M.chalk,0,0,0,[[34,232],[43,201],[79,139],[89,88]],32,UP,false);
  disc(M.iron,0,32,0,131,55,UP,26,4);
  ring(M.zinc,0,44,0,134,7,UP,26);
  turn(M.diffuse,0,0,0,[[-156,12],[-152,53],[-137,91],[-112,107],[-69,113],[-23,111],
     [21,109],[41,103]],36,UP,true,(j,i)=>[i>1&&i<7?(j%2?2.68:-2.28):0,0]);
  const ribs=8;
  for(let i=0;i<ribs;i++){
    const a=i*tau/ribs;
    group([0,0,0],[0,a,0],()=>{
      cord(M.iron,[[129,45,0],[133,-28,0],[128,-97,0],[109,-138,0],[69,-170,0],[28,-178,0]],4.31,6,2);
      if(i%2===0)nut(160,44,0,8,DOWN);
    });
  }
  for(const [y,r] of [[-114,124],[-42,133],[-174,55]])ring(M.iron,0,y,0,r,4.24,UP,24,6);
  disc(M.zinc,0,-186,0,41,13,UP,16,3);
  return k.finish('강나루 · 주물 반사갓과 방습 유리등');
}
