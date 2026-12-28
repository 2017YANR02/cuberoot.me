import * as THREE from 'three';
import { localFace, onFace, type Plan } from './space-shanghai-block';
import { sides, type Hospital } from './space-shanghai-bund-qin-hospital-kit';

// A small, original relief in the street-facing bays. The silhouettes refer
// to the departing students collectively, without depicting named people.
export const galleryWall=localFace(-10.865,0,Math.PI/2);
export const halfRelief=9.835;
const f=galleryWall;

function casting(k:Hospital,m:THREE.Material,outline:Plan,at:number,height:number){
  const path=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  const g=new THREE.ExtrudeGeometry(path,{depth:height,bevelEnabled:false});
  onFace(k.g,f,g.translate(0,0,at),m);
}

function steamer(k:Hospital) {
  const {m,plate,bar}=k;
  casting(k,m.patina,[[-2.461,1.763],[-1.947,1.254],[-1.428,1.083],[4.287,1.114],
    [5.128,1.407],[5.871,2.084],[3.246,1.778],[-1.461,1.679]],.152,.082);
  casting(k,m.edge,[[-2.439,1.773],[-1.464,1.687],[3.238,1.789],[5.891,2.101],
    [5.827,1.971],[3.207,1.673],[-1.451,1.609],[-2.371,1.679]],.231,.026);
  for(let i=0;i<3;i++){
    const u=.953+i*.166,h=1.874+i*.271,w=4.638-i*.982;
    plate(m.edge,f,u,h,.192,w,.246,.072);
    plate(m.patina,f,u,h+.133,.236,w+.202,.051,.053);
    for(let j=0;j<11-i*2;j++){
      plate(m.patina,f,u+(j-5+i)*.387,h+.006,.246,.219,.101,.047);
    }
  }
  for(const x of [.407,1.545]){
    casting(k,m.patina,[[x-.197,2.547],[x+.232,2.547],[x+.123,3.139],[x-.317,3.139]],.148,.072);
    plate(m.edge,f,x-.089,3.029,.228,.479,.085,.037);
    const path=Array.from({length:17},(_,j)=>f(x-.151-j*.163,3.209+.074*Math.sin(.811*j+x)+.023*j,.188));
    k.batch(m.edge).chain(path,.063);
  }
  for(const [x,tip] of [[-1.688,3.031],[3.717,3.547]]){
    bar(m.edge,f(x,1.719,.227),f(x-.056,tip,.227),.059,.047);
    for(const s of sides){
      const end=x+s*(x<0?.644:1.781);
      bar(m.edge,f(x-.047,tip-.264,.213),f(end,1.856,.213),.026,.031);
    }
  }
  for(let i=0;i<18;i++){
    const x=-1.571+i*.339;
    plate(m.edge,f,x,1.429+Math.max(0,x-2.641)*.082,.239,.119,.065,.028);
  }
}

function traveller(k:Hospital,x:number,scale:number,side:number,pose:number){
  const {m,plate,bar}=k;
  const y=.781+pose*.071;
  const u=(p:number)=>x+side*scale*p,h=(p:number)=>y+p*scale;
  const p=(a:number,b:number,d:number)=>f(u(a),h(b),d);
  const shape=(mat:THREE.Material,o:Plan,d:number,depth:number)=>
    casting(k,mat,o.map(([a,b])=>[u(a),h(b)]),d,depth);
  const brow=pose%2===0;
  shape(m.patina,[[-.146,.932],[.206,.925],[.219,.518],[.325,.177],[.405,.127],[.407,.067],[.129,.077],
    [-.026,.615],[-.173,.076],[-.063,.042],[-.068,-.017],[-.367,-.012],[-.294,.519]],.171,.065);
  shape(pose%2?m.copper:m.patina,[[-.218,.622],[-.329,.734],[-.267,1.263],[-.258,1.534],
    [-.116,1.642],[.129,1.666],[.278,1.587],[.216,1.179],[.279,.729],[.082,.644]],.202,.074);
  shape(m.edge,[[-.113,1.584],[-.153,1.789],[-.097,1.949],[.097,1.96],[.171,1.846],
    [.19,1.801],[.15,1.772],[.15,1.698],[.069,1.672],[.029,1.568]],.197,.09);
  shape(m.patina,[[-.157,1.789],[-.171,1.921],[-.107,1.998],[.079,1.977],[.176,1.901],
    [.145,1.847],[.018,1.876],[-.037,1.722]],.259,.039);
  if(brow)shape(m.patina,[[-.186,1.893],[-.169,2.008],[.088,2.022],[.231,1.881],[.201,1.862]],.277,.034);
  shape(m.edge,[[-.214,1.565],[-.123,1.639],[.069,1.493],[-.032,1.256]],.274,.029);
  for(let i=0;i<3;i++)bar(m.edge,p(-.136+i*.095,.688,.282),p(-.154+i*.107,1.103,.282),.016);
  if(pose===1){
    shape(m.copper,[[.13,1.516],[.536,1.592],[.662,1.98],[.771,1.968],[.694,1.472],[.153,1.339]],.245,.068);
    shape(m.edge,[[.633,1.97],[.653,2.176],[.784,2.13],[.757,1.965]],.264,.058);
  }else{
    bar(m.edge,p(.197,1.524,.257),p(.366,1.156,.257),.062,.106);
    bar(m.edge,p(.366,1.156,.257),p(.309,.965,.257),.059,.102);
    plate(m.patina,f,u(.317),h(.726),.276,.408*scale,.349*scale,.097);
    for(const d of sides)bar(m.edge,p(.317+d*.141,.559,.326),p(.317+d*.141,.895,.326),.026);
    bar(m.edge,p(.257,.909,.327),p(.364,.909,.327),.023);
  }
  bar(m.edge,p(.192,.862,.284),p(.089,1.417,.284),.026);
}

export function mural(k:Hospital){
  const {m,plate,bar}=k;
  plate(m.patina,f,0,2.259,.047,halfRelief*2+.187,3.707,.125);
  plate(m.copper,f,0,2.26,.111,halfRelief*2,3.54,.089);
  for(const y of [.446,4.073])plate(m.edge,f,0,y,.117,halfRelief*2+.102,.021,.052);
  for(const t of sides)plate(m.patina,f,t*(halfRelief+.031),2.261,.138,.103,3.631,.128);
  for(let i=0;i<8;i++){
    const v=i*.091+.601;
    for(let j=0;j<34;j++){
      const u=(a:number)=>-9.783+19.566*(a+j)/34;
      const p=(a:number,h:number)=>f(u(a),v+.042*Math.sin(i*.791+u(a)*2.31)+h,.164+i*.0014);
      k.batch(i%3===2?m.patina:m.edge).quad(p(0,-.021),p(1,-.021),p(1,.021),p(0,.021));
    }
  }
  steamer(k);
  for(const [x,s,p] of [[-8.923,1.176,0],[-7.659,1.046,1],[-6.34,1.334,2],[-5.103,1.205,0],
    [-3.858,1.297,1],[8.876,1.178,1],[7.714,1.314,2],[6.445,1.022,0]])traveller(k,x,s,x<0?1:-1,p);
  for(const [x,y] of [[-4.08,3.654],[-2.375,3.431],[4.591,3.627],[5.262,3.162],[6.041,3.463]]){
    for(const s of sides)bar(m.patina,f(x,y,.181),f(x+s*.236,y+.106,.181),.029,.057);
  }
}
