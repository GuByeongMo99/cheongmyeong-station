import * as T from 'three';
import {railSeats} from './rail-seat.mjs';
import {seeded} from './kit.mjs';
import {xyz,point,boreWater,yaw,BORE} from './bore-plan.mjs';

const sat=n=>Math.max(0,Math.min(1,n));
const tau=Math.PI*2;
const ballast=[[.126,.117,.097],[.174,.172,.15],[.091,.094,.097],[.156,.144,.139],
  [.062,.058,.053],[.207,.192,.154],[.103,.087,.066],[.127,.127,.141]];
const chips=[[.191,.168,.135],[.309,.294,.27],[.193,.192,.209],[.113,.117,.123]];
const litter=[[.169,.089,.027],[.232,.139,.038],[.133,.059,.023],[.098,.064,.028]];
export function boreDebris(batch,small){
  railSeats(batch);
  // Each family owns its seed, so a lower density never changes the shape
  // of the large stones or where a branch lands.
  function gravel(seed,begin,end,count,large){
    const r=seeded(seed),tint=(colors,scale)=>colors[Math.floor(r()*colors.length)].map(c=>c*scale);
    for(let i=0;i<count;i++){
      const d=begin+(end-begin)*r(),inside=d>=50;
      const u=(inside?-2.315:d>46.1?-2.303:-1.778)+r()*(inside?4.63:d>46.1?4.6:4.05);
      const [x,s]=point(d,u),edge=Math.abs(u);
      if(d<50&&x<.715&&d>46.1)continue;
      const lane=Math.abs(edge-.7175),cross=Math.abs((d+9.74)/.62-Math.round((d+9.74)/.62));
      if(cross<.207&&edge<1.214&&r()<.94)continue;
      const h=boreWater(d,u),slope=sat((edge-1.53)*1.6);
      const crest=.113*sat(1-Math.abs(h+.14)*1.91);
      const w=large?.068+r()**1.47*.117:.015+r()*.069;
      const H=w*(.37+r()*.53),length=w*(.6+.69*r());
      const layer=inside?-1.298+crest+.094*slope+r()*.047:-1.338+r()*.047*slope;
      const y=layer+H*(inside?.23:.39)+.014*Math.sin(7.03*d-8*u);
      if(lane<.091&&y> -1.263||lane<.148&&y> -1.209&&cross<.23)continue;
      if(!large&&h>.21&&r()<.73)continue;
      const palette=r()<.077&&inside?chips:ballast;
      batch.item(large?'BALLAST':'GRIT',x,y,s,w,H,length,tint(palette,.51+r()*.78),r()*.76-.41,r()*tau,.23-r()*.57);
    }
  }
  gravel(8246,22.66,50,small?8497:14138,true);
  gravel(8239,49.02,69.76,small?8714:13886,true);
  gravel(8248,47.45,68.94,small?3908:12688,false);
  const r=seeded(92419);
  // Windblown scraps collect in eddies against the inner rail. Leave the
  // middle mostly clear so that the reflection of the break stays legible.
  for(let k=0;k<26;k++){
    const center=56.24+r()*7.06;
    const line=(r()>.5?-1:1)*(k%2?.899+r()*.619:.61);
    for(let j=0;j<4+r()*12;j++){
      const d=center+(r()-.5)*1.19,u=line+(r()-.5)*.38;
      if(boreWater(d,u)<.12||Math.abs(Math.abs(u)-.7175)<.063)continue;
      const base=new T.Vector3(...xyz(d,u,BORE.water+.0023));
      const a=r()*tau,w=.051+r()*.126;
      const dir=new T.Vector3(Math.sin(a),-.009+r()*.023,Math.cos(a));
      const col=litter[Math.floor(r()*litter.length)].map(c=>c*(.42+.73*r()));
      const twig=r()<.126;
      if(twig){
        const end=base.clone().addScaledVector(dir,w*1.21);
        batch.rod('TWIG',base,end,.005+.009*r(),col);
      }else batch.plant('DRY',base,dir,w*(.26+.39*r()),w,col,new T.Vector3(0,1,0),.23*r()-.11,.18+.32*r());
    }
  }
  // Blade clusters in damp aggregate where the roof is open, and a few
  // coarse fragments next to the fallen slab. All have real depth.
  for(let i=0;i<34;i++){
    const d=i<13?53.52+r()*2.02:60.16+r()*4.16;
    const u=(i%3?-1:1)*(1.817+.326*r());
    for(let j=0;j<10+r()*4;j++){
      const base=new T.Vector3(...xyz(d+.32*(r()-.5),u+.18*(r()-.5),-1.217));
      const a=r()*tau,H=.097+r()**1.5*.337;
      const f=new T.Vector3(Math.cos(a)*.61,.31+r()*.76,Math.sin(a)*.61);
      const col=[.089+r()*.075,.141+r()*.072,.027+r()*.031];
      batch.plant('BLADE',base,f,.014+.024*r(),H,col,new T.Vector3(0,1,0),.9*r()-.45,.77);
    }
  }
}
