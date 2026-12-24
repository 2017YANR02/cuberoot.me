import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  onFace, panel, planPoint, ribbon, wall, type Face, type Plan,
} from './space-shanghai-block';
import { arrival, drum, move, pool, tau, tileField, type Paint } from './space-bund-regent-kit';
import { boxwood } from './space-bund-regent-garden';

// The published capacity sheet gives 25 by 28 m, a 7 m clear height and
// a 26 by 10 m terrace. The exact position inside the wing is inferred.
const f: Face=(x,y,z=0)=>arrival(-17.74-x,y,-8.076-z);
const level=5.1;
const peak=level+7;
const arch=(x:number)=>peak-2.46*(1-Math.pow(Math.max(0,Math.cos(x*Math.PI/25)),1.59));
// The crown of the vault rises above the flanking balconies. Carry the
// recess all the way to the facade to leave the river-side fanlight clear.
export const vaultOpening: Plan=[[13.532,27.243],[12.674,28.084],[10.136,28.084],
  [10.136,-.97],[-10.136,-.97],[-10.136,28.084],[-12.674,28.084]].map(([x,z])=>planPoint(f,x,z));

function vault(g:CityGeometry,m:Paint) {
  const row=(z:number,dy=0)=>Array.from({length:41},(_,i)=>{
    const x=i*.625-12.5;
    return f(x,arch(x)+dy,z);
  });
  for(let j=0;j<7;j++) {
    const z=j*4;
    for(let strip=0;strip<4;strip++) ribbon(g,row(z+strip+1),row(z+strip),m.fabric);
    if(j===0)continue;
    ribbon(g,row(z+.166,-.048),row(z-.166,-.048),m.frame);
    ribbon(g,row(z+.127,-.051),row(z-.127,-.051),m.brass);
    for(const sign of [-1,1]) {
      const q=z+sign*.182;
      ribbon(g,row(q+.027,-.034),row(q-.027,-.034),m.gold);
    }
    for(const x of [-8.07,-4.196,0,4.196,8.07]) {
      const dz=j%2?.262:-.262;
      for(const d of [-.117,0,.117]) drum(g,f(x+d,arch(x+d)-.054,z+dz),.044,.029,m.led,.044,8);
      pool(m,f(x,arch(x)-.427,z+dz),.486,2.621);
    }
  }
  // The bowed surface rises through the flat roof of the low western
  // wing and closes against an elevated section of the terrace above.
  const curve=Array.from({length:41},(_,i)=>i*.625-12.5);
  const heights=curve.map(arch);
  wall(g,curve.slice().reverse().map(x=>planPoint(f,x,0)),level,heights,m.wood,undefined,false);
  const glazing=curve.slice().reverse().map(x=>planPoint(f,x,28));
  wall(g,glazing,level,heights,m.clear,undefined,false);
  ribbon(g,curve.map(x=>f(x,12.263,28.131)),row(28.131),m.vent);
  ribbon(g,row(28.137,.097),row(28.137,-.046),m.brass);
  const transom=10.103;
  for(let k=-5;k<=5;k++) {
    const x=k*2.5,h=arch(x)-level;
    const pier=k%2!==0;
    panel(g,f,[pier?.617:.119,h,.21],[x,level+h/2,28.001],m.frame);
    if(pier) {
      panel(g,f,[.581,h,.468],[x,level+h/2,27.961],m.trim);
      panel(g,f,[.49,h,.078],[x,level+h/2,27.697],m.brass);
    }
    panel(g,f,[.029,h,.018],[x,level+h/2,pier?27.652:27.888],m.gold);
    if(k===5) continue;
    if(k>=-4&&k<4) panel(g,f,[2.494,.067,.176],[x+1.25,transom,28.007],m.brass);
    // Shallow folded valances gathered between adjacent bronze mullions.
    const pleat=(drop:number)=>Array.from({length:13},(_,j)=>{
      const u=x+j*2.5/12;
      return f(u,arch(u)-.047-drop*(.164+.836*Math.sin(Math.PI*j/12)),27.796+.048*Math.cos(tau*j/3));
    });
    ribbon(g,pleat(.264),pleat(.013),m.fabric);
  }
  panel(g,f,[24.994,.064,.162],[0,level+.04,28.006],m.gold);
}

function portal(g:CityGeometry,face:Face,m:Paint) {
  // Recessed dark double doors, continuous curved stone surrounds and
  // twin satin-brass sconces as seen against the long sides of the room.
  const opening=(w:number,h:number,r:number,depth:number,out:number,mat:THREE.Material)=>{
    const p=new THREE.Shape();
    p.moveTo(-w/2,0);p.lineTo(-w/2,h-r);
    p.quadraticCurveTo(-w/2,h,-w/2+r,h);
    p.lineTo(w/2-r,h);p.quadraticCurveTo(w/2,h,w/2,h-r);
    p.lineTo(w/2,0);
    const frame=new THREE.ExtrudeGeometry(p,{depth,bevelEnabled:false,curveSegments:5});
    onFace(g,face,frame.translate(0,level,out),mat);
  };
  opening(2.819,3.672,.498,.078,.049,m.cushion);
  opening(2.638,3.582,.466,.067,.126,m.gold);
  opening(2.524,3.492,.417,.054,.192,m.frame);
  opening(2.263,3.341,.34,.019,.248,m.black);
  panel(g,face,[.019,3.302,.023],[0,level+1.676,.28],m.frame);
  for(const hand of [-1,1]) {
    const x=hand*1.412;
    panel(g,face,[.029,.424,.093],[hand*.111,level+1.265,.315],m.brass);
    panel(g,face,[.123,1.11,.208],[x,level+2.099,.195],m.brass);
    drum(g,face(x,level+2.099,.313),.084,.91,m.light,.084,10);
    pool(m,face(x,level+2.086,.516),.692,2.308);
  }
}

function panelling(g:CityGeometry,m:Paint) {
  for(const s of [-1,1]) {
    const face:Face=(x,y,z=0)=>f(s*(12.51-z),y,14+s*x);
    // Positive U runs towards the river on the east interior face.
    panel(g,face,[28.183,4.627,.149],[0,level+2.314,-.083],m.rear);
    for(let j=-2;j<=2;j++) {
      const x=j*5.54;
      panel(g,face,[4.842,4.552,.057],[x,level+2.278,.009],m.silk);
      for(const hand of [-1,1]) {
        panel(g,face,[.041,4.549,.059],[x+hand*2.434,level+2.28,.032],m.gold);
      }
      portal(g,move(face,x),m);
    }
  }
  const rear=f;
  for(let j=-8;j<=8;j++) {
    const x=j*1.434,h=arch(x)-level;
    panel(g,rear,[1.39,h-.26,.124],[x,level+h/2,.033],Math.abs(j)<5?m.slate:m.wood);
    panel(g,rear,[.02,h-.316,.049],[x+.684,level+h/2,.101],m.gold);
  }
  for(const s of [-1,1]) portal(g,move(rear,s*8.243,.091),m);
  panel(g,rear,[11.486,3.928,.172],[0,level+2.623,.117],m.rear);
  panel(g,rear,[11.152,3.641,.104],[0,level+2.622,.201],m.marble);
  for(let i=-34;i<=34;i++) {
    const h=.257+1.683*Math.pow(Math.cos(.12*i),2);
    panel(g,rear,[.036,h,.082],[i*.142,level+2.634+.52*Math.sin(.172*i),.259],m.gold);
  }
}


// Pleated covers fall to the carpet. The softer backrest is wider at the
// shoulders, leaving a narrow reveal at the line of the seat cushion.
function chair(g:CityGeometry,face:Face,m:Paint) {
  const hem=[[-.226,-.221],[-.164,-.211],[-.157,-.231],[.16,-.231],[.166,-.213],[.224,-.221],
    [.235,-.166],[.211,-.14],[.226,-.12],[.225,.149],[.18,.213],[-.172,.213],
    [-.223,.168],[-.224,-.13],[-.21,-.144],[-.231,-.166]];
  const cut=(scale:number)=>hem.map(([x,z])=>planPoint(face,x*scale,z*scale));
  wall(g,cut(1.115),level+.008,level+.421,m.fabric,cut(.987));
  panel(g,face,[.451,.063,.437],[0,level+.446,.008],m.cushion);
  const waist=[[-.226,-.212],[0,-.234],[.226,-.212],[.226,-.165],[0,-.161],[-.226,-.165]];
  const upper=waist.map(([x,z])=>planPoint(face,x*1.067,z-.083));
  wall(g,waist.map(([x,z])=>planPoint(face,x,z)),level+.431,level+.913,m.cushion,upper);
  panel(g,face,[.478,.031,.069],[0,level+.908,-.273],m.cushion);
}

function bouquet(g:CityGeometry,face:Face,m:Paint,n:number) {
  const y=level+.806;
  drum(g,face(0,y+.018,0),.126,.025,m.gold,.126,12);
  drum(g,face(0,y+.199,0),.066,.347,m.clear,.047,9);
  drum(g,face(0,y+.186,0),.047,.351,m.green,.031,8);
  g.add(new THREE.IcosahedronGeometry(.161,1),m.warm,face(0,y+.46,0));
  for(let j=0;j<26;j++) {
    const a=j*2.399963+n*.721,t=(j+.5)/26;
    const r=.177*Math.sqrt(1-t*t);
    const bloom=face(r*Math.cos(a),y+.406+t*.217,r*Math.sin(a));
    const ball=new THREE.IcosahedronGeometry(.054*(1+.204*Math.sin(j)),0);
    ball.scale(1,.86,1).rotateY(a);
    g.add(ball,j%3===0?m.petals:m.saffron,bloom);
    // Pale rolled petal tips trace the visible top of each flower.
    const rim=new THREE.TorusGeometry(.034,.013,3,5,5.271);
    rim.rotateX(Math.PI/2-.326).rotateY(a);
    g.add(rim,j%3===0?m.saffron:m.petals,[bloom[0],bloom[1]+.031,bloom[2]]);
  }
  pool(m,face(0,y+.86,0),.738,1.728);
}

function banquetTable(g:CityGeometry,face:Face,m:Paint,n:number,hero:boolean) {
  const edge=(r:number,fold:number)=>Array.from({length:92},(_,i)=>{
    const a=tau*i/92;
    const rho=r+fold*Math.sin(23*a)*(.59+.39*Math.cos(13*a));
    return planPoint(face,rho*Math.cos(a),rho*Math.sin(a));
  });
  wall(g,edge(1.065,.048),level+.023,level+.755,m.fabric,edge(1.013,.009));
  drum(g,face(0,level+.758,0),1.029,.048,m.cushion,1.023,24);
  drum(g,face(0,level+.794,0),.537,.017,m.clear,.537,20);
  bouquet(g,face,m,n);
  for(let j=0;j<10;j++) {
    const theta=j*tau/10+.157*(n%3);
    const ca=Math.cos(theta),sa=Math.sin(theta);
    const seat:Face=(u,y,z=0)=>face(-u*ca-(1.267-z)*sa,y,-u*sa+(1.267-z)*ca);
    chair(g,seat,m);
    drum(g,seat(0,level+.795,.478),.136,.022,m.enamel,.147,hero?14:8);
    if(!hero) continue;
    drum(g,seat(0,level+.811,.478),.112,.016,m.green,.109,10);
    panel(g,seat,[.132,.016,.183],[0,level+.825,.478],m.cushion);
    for(const s of [-1,1]) panel(g,seat,[.012,.009,.233],[s*.184,level+.788,.466],m.gold);
    drum(g,seat(.144,level+.884,.706),.031,.147,m.clear,.044,8);
  }
}

function feast(g:CityGeometry,m:Paint) {
  // A central aisle between two banks of tables keeps the view through
  // to the city open. The centre-near settings get the finer silverware.
  for(let j=0;j<6;j++) {
    const z=3.128+j*4.317;
    for(const x of [-9.426,-4.999,4.999,9.426]) {
      const n=4*j+(x>0?2:0)+(Math.abs(x)>6?1:0);
      banquetTable(g,move(f,x,z),m,n,j===0||j>=3||Math.abs(x)<6);
    }
  }
}

function ballroomTerrace(g:CityGeometry,m:Paint) {
  const paving:Plan=[[-13,28],[13,28],[13,35.9],[11.67,38],[-13,38]].map(([x,z])=>planPoint(f,x,z));
  g.extrude({points:paving},level-.043,.043,m.paving);
  for(const x of [-10.53,-6.32,-2.11,2.11,6.32,10.53]) {
    boxwood(g,move(f,x,36.966),3.11,level,.651,m,1,.4);
    for(const s of [-1,1]) {
      drum(g,f(x+1.414*s,level+.414,36.427),.079,.814,m.frame,.063,8);
      drum(g,f(x+1.414*s,level+.932,36.427),.084,.254,m.light,.084,8);
    }
  }
}

export function ballroom(g:CityGeometry,m:Paint) {
  const floor:Plan=[[-12.5,0],[12.5,0],[12.5,28],[-12.5,28]].map(([x,z])=>planPoint(f,x,z));
  g.extrude({points:floor},level-.041,.031,m.carpet);
  tileField(g,f,level,m.carpet,[[-12.5,0],[12.5,0]],[[-12.5,28],[12.5,28]],.343);
  vault(g,m);
  panelling(g,m);
  feast(g,m);
  ballroomTerrace(g,m);
}
