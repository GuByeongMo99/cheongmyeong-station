import {PlaneGeometry} from 'three';
export const labels={
  exit:[800,16,1216,250], concourse:[10,312,1382,240], numeral:[1440,312,250,250],
  signal:[12,585,780,220], danger:[805,590,780,200], rail:[10,825,1008,175],
  warning:[1050,810,966,199], station:[1620,572,394,215], gate:[1730,315,290,230]
};
// The green channel of the lettering atlas also has the 768x288 tunnel sign.
// All decals are actual faces on their printed enamel, with their own UVs.
export function printOn(k,id,x,y,s,w,h,yaw,green=false){
  const [u,v,a,b]=labels[id];
  const geo=new PlaneGeometry();
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+a*uv.getX(i))/2048,1-(v+b*(1-uv.getY(i)))/1024);
  geo.setAttribute('surfaceUV',uv);
  k.tag(green?'quayLetter':'quayPlate');
  k.put(geo,x,y,s,w,h,1,1,[0,yaw,0]);
}
export function drawQuayInk(g){
  g.save();
  g.fillStyle=g.strokeStyle='white';
  g.textAlign='center';g.textBaseline='middle';
  const print=(name,fn)=>{
    const [x,y,w,h]=labels[name];
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    fn(w,h);g.restore();
  };
  const type=(words,size,x,y,width,weight=700)=>{
    g.font=weight+' '+size+'px "Malgun Gothic", Arial, sans-serif';
    g.fillText(words,x,y,width);
  };
  const ring=(x,y,r,width=8)=>{
    g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,6.283185);g.stroke();
  };
  print('exit',()=>{
    g.fillRect(22,43,14,152);g.fillRect(22,42,104,14);g.fillRect(22,180,104,14);
    g.beginPath();g.moveTo(85,109);g.lineTo(184,109);g.lineTo(152,78);
    g.lineTo(177,78);g.lineTo(225,118);g.lineTo(177,161);g.lineTo(151,161);
    g.lineTo(184,129);g.lineTo(86,129);g.fill();
    type('나가는 곳',125,531,101,563);
    type('EXIT     /     강변광장',46,529,199,575);
    ring(998,121,88,10);type('1',134,997,116,140);
  });
  print('concourse',()=>{
    ring(141,118,93,10);type('1',124,140,115,136);
    type('청  명  역',154,615,106,638);
    type('Cheongmyeong',52,1152,120,406);
    g.fillRect(365,209,982,6);
  });
  print('numeral',()=>{ring(125,125,112,8);type('1',162,123,117,155)});
  print('signal',()=>{
    type('비 상 교 신 소',111,390,79,728);
    g.fillRect(28,145,724,4);
    type('RIVERSIDE   •   RADIO   01',43,390,180,704);
  });
  print('danger',()=>{
    type('추  락  주  의',105,390,68,729);
    type('난간에 기대지 마시오',45,390,153,687,500);
  });
  print('rail',()=>type('침수 구간   ·   출입 금지',91,501,78,959));
  print('warning',()=>{
    type('동  력  차  단',96,483,69,900);
    type('비상 전원   /   선로 B-17',51,482,151,830);
  });
  print('station',()=>{
    type('한들전파사',69,197,68,373);
    type('무전기   •   수리',36,196,148,349);
    g.fillRect(21,110,352,4);
  });
  print('gate',()=>{
    type('B-17',86,145,66,264);
    type('개 방',48,145,160,269);
  });
  g.restore();
}
