import * as THREE from 'three';
import { ribbon, type Plan } from './space-shanghai-block';
import { RIGHT, type CourtFrame } from './space-shanghai-bund-shuyin-kit';
import type { Vec3 } from './space-state';

export const sides = [-1,1] as const;

// Cool clay pan tiles with running cover tiles. The shallow lower courses,
// turn of the upper pitch and straight gable walls follow the 1999 survey.
export function roof(f:CourtFrame,w:number,d:number,eave:number,rise:number,
  options:{gable?:boolean; rafters?:boolean; rolls?:number; barrel?:boolean}={}) {
  const { m, g, at, sub, box, beam }=f;
  const { gable=false, rafters=false, rolls=.285, barrel=false }=options;
  const h=w/2, edge=d/2;
  const section:Plan=barrel ?
    [[-1,0],[-.52,.68],[-.23,.93],[0,1],[.23,.93],[.52,.68],[1,0]] :
    [[-1,0],[-.57,.29],[0,1],[.57,.29],[1,0]];
  const profile:Plan=section.map(([s,t])=>[s*edge,eave+rise*t]);
  const thickness=Math.min(.158,d*.066);
  const back:Plan=profile.slice().reverse().map(([z,y])=>[z,y-thickness]);
  const sectionFrame=sub(0,0,RIGHT);
  sectionFrame.elevation(m.tile,[...profile,...back],-h,w);

  // Low narrow ridges are contiguous ribbons instead of a cylinder per tile.
  // Direction of each strip places the normal out of the roof.
  const count = Math.ceil(w/rolls), pitch=w/count;
  const spans=(x:number,lift:number)=>profile.map(([z,y])=>at(x,y+lift,z));
  const ridgeRadius=Math.min(.057,pitch*.31);
  for (let i=0;i<count;i++) {
    const x=(i+.5)*pitch-h;
    const crown=spans(x,ridgeRadius);
    ribbon(g,crown,spans(x-ridgeRadius,-.006),m.cap);
    ribbon(g,spans(x+ridgeRadius,-.006),crown,m.cap);
  }
  if(!barrel) {
    box(m.tile,0,eave+rise+.061,0,w+.072,.18,.206);
    box(m.cap,0,eave+rise+.163,0,w+.15,.088,.25);
  }
  for(const side of sides) {
    box(m.frame,0,eave-thickness-.016,side*(edge-.079),w+.02,.121,.117);
    if (!gable) {
      const verge=profile.map(([z,y])=>[z,y+.057] as [number,number]);
      sectionFrame.elevation(m.dark,[...verge,...back],side*h-.048,.096);
      continue;
    }
    const end = side*(h-.132);
    const r=eave+rise;
    const wall:Plan=[[-edge+.41,eave-.51],[-edge+.41,eave+.38],[-edge*.57,eave+.38],
      [-edge*.57,r-.24],[-edge*.27,r-.24],[-edge*.27,r+.38],[edge*.27,r+.38],
      [edge*.27,r-.24],[edge*.57,r-.24],[edge*.57,eave+.38],[edge-.41,eave+.38],[edge-.41,eave-.51]];
    sectionFrame.elevation(m.lime,wall,end-.132,.264);
    sectionFrame.box(m.tile,0,r+.431,end,d*.54+.2,.129,.356);
    for (const dir of sides) {
      sectionFrame.box(m.tile,dir*edge*.42,r-.19,end,d*.15+.126,.123,.36);
      sectionFrame.box(m.tile,dir*(edge*.785-.205),eave+.416,end,edge*.43-.231,.128,.37);
    }
  }
  if (!rafters) return;
  const n=Math.floor(w/.447);
  for (let j=0;j<n;j++) {
    const x=(j+.5)*w/n-h;
    for(let i=1;i<profile.length;i++) {
      const [z0,y0]=profile[i-1], [z1,y1]=profile[i];
      beam(m.strip,[x,y0-thickness-.029,z0],[x,y1-thickness-.029,z1],.077,.096);
    }
  }
}

export function post(f:CourtFrame,x:number,z:number,base:number,head:number,r=.134) {
  const {box,cylinder,m}=f;
  box(m.sill,x,base+.074,z,r*2.83,.148,r*2.83);
  cylinder(m.dark,x,z,base+.137,base+.305,r*1.38,r*1.11,8);
  cylinder(m.frame,x,z,base+.3,head,r,r*.923,10);
  box(m.strip,x,head-.071,z,r*2.62,.166,r*2.58);
}

export function bracket(f:CourtFrame,at:number,y:number,direction:number,span=.82) {
  const {m}=f;
  const p: Plan=[[0,0],[1,0],[.93,-.118],[.784,-.15],[.73,-.225],[.645,-.2],
    [.53,-.23],[.46,-.35],[.36,-.326],[.23,-.45],[.29,-.539],[.18,-.62],[0,-.565]];
  f.elevation(m.strip,p.map(([u,v])=>[at+u*direction*span,y+v*span]),-.084,.168);
  f.beam(m.wood,[at+.127*direction*span,y-.37*span,.091],[at+.691*direction*span,y-.069*span,.091],.041);
}

// Carved skirt and open lattice. The joined, offset rectangular motif comes
// from the ground-storey long windows at the north side of the inner court.
export function fret(f:CourtFrame,width:number,lo:number,hi:number,detail=false) {
  const {m,box}=f;
  const foot=lo+.89;
  box(m.frame,0,lo+.435,0,width-.012,.88,.078);
  box(m.strip,0,lo+.41,.042,width-.128,.576,.034);
  box(m.wood,0,lo+.41,.063,width-.208,.449,.018);
  box(m.frame,0,hi-.104,0,width-.007,.205,.09);
  for(const side of sides) {
    box(m.frame,(width-.064)*.5*side,(foot+hi-.21)/2,0,.062,hi-foot-.16,.089);
    box(m.wood,side*width*.235,(foot+hi-.21)/2,0,.03,hi-foot-.142,.052);
  }
  const h=hi-.17-foot;
  const n=detail?4:3;
  for(let i=0;i<n;i++){
    const a=foot+h*(i+.18)/n, b=foot+h*(i+.81)/n;
    box(m.strip,0,a,0,width*.501,.032,.057);
    for(const side of sides) box(m.wood,side*width*.355,b,0,width*.25,.034,.056);
    if(detail){
      box(m.strip,0,(a+b)/2,0,.03,b-a+.01,.052);
      box(m.strip,0,b,0,width*.48,.034,.052);
    }
  }
  if(detail) {
    // Shallow landscape on a recessed wooden panel.
    const w=width*.318, y=lo+.37;
    f.elevation(m.strip,[[-w,y-.124],[-w,y-.042],[-w*.56,y+.016],[-w*.23,y-.007],
      [w*.24,y+.154],[w*.64,y+.024],[w,y+.009],[w,y-.124]],.07,.012);
    box(m.wood,0,y-.048,.085,w*1.62,.025,.011);
    box(m.metal,0,foot-.117,.061,.12,.03,.026);
  }
}

export function lights(f:CourtFrame,w:number,lo:number,hi:number,n:number,paper=false) {
  const {m,box,add}=f;
  const y=(lo+hi)/2, h=hi-lo;
  if(paper) box(m.paper,0,y,-.018,w-.022,h-.03,.01);
  else add(m.glass,new THREE.PlaneGeometry(w-.023,h-.041),0,y,0);
  for(let i=0;i<=n;i++) box(m.frame,(i/n-.5)*(w-.064),y,0,.065,h,.096);
  for(const v of [lo+.028,y+.103,hi-.035]) box(m.strip,0,v,0,w,.061,.078);
}

export function balcony(f:CourtFrame,w:number,level:number,n:number) {
  const {m,box}=f;
  box(m.frame,0,level+.09,0,w,.136,.144);
  box(m.strip,0,level+.89,0,w,.118,.147);
  box(m.wood,0,level+.959,0,w+.027,.04,.161);
  box(m.wood,0,level+.314,0,w,.06,.088);
  for(let i=0;i<=n;i++) {
    const x=(i/n-.5)*(w-.048);
    box(m.strip,x,level+.487,0,.052,.798,.056);
    if(i<n && i%2===0) {
      const a=x+w/(2*n);
      for(const side of sides) f.beam(m.wood,[a,level+.158,0],[a+side*.072,level+.231,0],.034);
    }
  }
}

export function lantern(f:CourtFrame,x:number,y:number,z:number,top:number,r=.226) {
  const {m,cylinder,box}=f;
  const a=y-r*1.04, b=y+r*1.04;
  cylinder(m.iron,x,z,b,top,.013,.013,6);
  cylinder(m.lamp,x,z,a,b,r,r,8);
  for(const side of sides) {
    cylinder(m.frame,x,z,y+side*1.04*r-.03,y+side*1.04*r+.03,r*1.09,r*1.09,8);
    cylinder(m.metal,x,z,y+side*1.22*r-.024,y+side*1.22*r+.024,r*.62,r*.62,8);
    for(const k of sides) box(m.strip,x+side*.706*r,y,z+k*.706*r,.023,2.1*r,.023);
  }
  cylinder(m.red,x,z,y-1.65*r,y-1.28*r,.024,.012,6);
}

// Under the boat hall eaves the pendants are carved flower baskets. Leave
// the base open between the struts, with a small lotus-shaped boss below.
export function basket(f:CourtFrame,x:number,y:number,z:number) {
  const { m, cylinder, beam, add }=f;
  cylinder(m.strip,x,z,y-.24,y-.14,.194,.226,8);
  cylinder(m.wood,x,z,y-.277,y-.23,.235,.241,8);
  cylinder(m.strip,x,z,y-.47,y-.421,.067,.151,8);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    const upper:Vec3=[x+.193*c,y-.24,z+.193*s];
    beam(m.wood,[x+.119*c,y-.445,z+.119*s],upper,.04);
    const geo=new THREE.OctahedronGeometry(1).scale(.056,.146,.062).rotateZ(-.45).rotateY(-a);
    add(i%2?m.strip:m.wood,geo,x+.137*c,y-.086,z+.137*s);
  }
}
