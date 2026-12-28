import * as THREE from 'three';
import { length } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { alongZ, link, meeting, paired, pt, type PolyKit } from './space-shanghai-poly-pudong-towers-kit';

// Sample room fitted to one two-storey bay of the river link. The north
// glass, head and sill are shared with the shaft, not duplicated here.
export function polyMeeting(k:PolyKit) {
  const {m,g,slab,edge,box,cylinder}=k;
  const low=meeting, high=paired(8), x=20.16, z=25.51;
  const [sw,,,se,ne,nw]=link;
  const back=alongZ(nw,sw,se[1]), room=[nw,ne,se,back];
  slab(m.linen,room,low-.19,low);
  slab(m.white,room,high-.34,high-.15);
  for(const [a,b] of [[nw,back],[back,se],[se,ne]]) {
    const wall=edge(a,b);
    wall.pane(m.white,0,wall.span,low,high-.21);
    wall.band(m.walnut,low,low+.118,-.026,.035);
    wall.band(m.ash,high-.61,high-.373,-.01,.063);
    for(let i=1;i<7;i++) wall.post(m.cream,wall.span*i/7,.019,low+.12,high-.56,.001,.009);
  }
  // Shallow mezzanine over the rear entrance, open to the meeting area.
  const upper=low+4.3;
  slab(m.ash,[alongZ(nw,sw,29.55),alongZ(ne,se,29.55),se,back],upper-.31,upper);
  const rail=edge(alongZ(nw,sw,29.55),alongZ(ne,se,29.55));
  rail.pane(m.clear,0,rail.span,upper+.016,upper+1.083);
  rail.band(m.steel,upper+1.068,upper+1.12,-.032,.032);
  rail.band(m.graphite,upper-.078,upper+.089,-.048,.049);
  for(let i=0;i<=6;i++) rail.post(m.bronze,rail.span*i/6,.04,upper+.017,upper+1.083,-.037,.037);
  for(const y of [low,upper]) {
    box(m.walnut,17.81,y+1.284,se[1]-.055,2.31,2.568,.10);
    for(const s of [-1,1]) {
      box(m.ash,17.81+s*.536,y+1.218,se[1]-.118,1.056,2.436,.039);
      box(m.steel,17.81+s*.093,y+1.065,se[1]-.171,.033,.56,.077);
    }
    box(m.walnut,21.1,y+.403,se[1]-.31,2.5,.806,.561);
    box(m.cream,21.1,y+.824,se[1]-.31,2.565,.051,.614);
  }
  // Bronze-brown round recess, screen case and rolled-down projection cloth.
  const front=edge(se,ne);
  const u=length(se,alongZ(se,ne,z));
  const angle=Math.atan2(ne[1]-se[1],se[0]-ne[0]);
  for(const [r,d,mat] of [[1.632,.028,m.walnut],[1.515,.043,m.ash]] as const) {
    g.add(new THREE.CircleGeometry(r,34).rotateY(angle),mat.material,front.at(u,low+1.82,d));
  }
  front.band(m.graphite,low+2.934,low+3.052,.03,.223,u-1.797,u+1.797);
  front.pane(m.deep,u-1.705,u+1.705,low+1.005,low+2.959,.15);
  front.pane(m.white,u-1.664,u+1.664,low+1.067,low+2.941,.165);
  front.band(m.graphite,low+.991,low+1.037,.13,.18,u-1.723,u+1.723);
  for(const t of [-.95,-.71,.17,.53]) {
    m.deep.chain([front.at(u+t,low+1.047,.082),front.at(u+t*.64,low+.527,.079),
      front.at(u+t*.62,low+.47,.088),front.at(u+t*.2,low+.641,.09)],.012,5);
  }
  // The photo shows a modular pale tabletop with a recess for power and A/V.
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      const a=x+(j-1)*1.952;
      box(m.cream,a,low+.758,z+side*.523,1.945,.076,1.007);
      box(m.walnut,a,low+.691,z+side*.548,1.949,.067,.908);
      box(m.steel,a,low+.8,z+side*.166,.334,.009,.107);
      box(m.graphite,a,low+.806,z+side*.166,.258,.007,.045);
    }
    for(let j=0;j<6;j++) chair(k,x+(j-2.5)*.934,z+side*1.455,side<0?0:Math.PI);
    chair(k,x+side*3.346,z,side<0?Math.PI/2:-Math.PI/2);
  }
  for(const a of [-2.37,-.824,.824,2.37]) {
    box(m.ash,x+a,low+.329,z,.117,.658,1.729);
    box(m.steel,x+a,low+.033,z,.159,.066,1.788);
  }
  box(m.graphite,x,low+.667,z,5.74,.188,.281);
  for(const a of [-1,1]) {
    cylinder(m.graphite,x+a*1.51,low+.847,z,.155,.089,.191,8);
    cylinder(m.deep,x+a*1.51,low+.897,z,.107,.016,.107,8);
    for(let i=0;i<3;i++) {
      const angle=i*Math.PI*2/3;
      m.graphite.strut([x+a*1.51,low+.859,z],[x+a*1.51+.259*Math.cos(angle),low+.825,z+.259*Math.sin(angle)],.063,4,.127);
    }
  }
  const plantX=23.89,plantZ=22.89;
  cylinder(m.cream,plantX,low+.253,plantZ,.245,.506,.191,12);
  for(let j=0;j<6;j++) {
    const a=j*2.4;
    const p:Vec3=[plantX+.187*Math.cos(a),low+1.461+.14*(j%3),plantZ+.187*Math.sin(a)];
    m.walnut.strut([plantX,low+.489,plantZ],p,.024,5);
    g.add(new THREE.DodecahedronGeometry(.264).scale(1,1.43,1),(j%3?m.leaf:m.spring).material,p);
  }
  // Suspend the task-light rails below the double-height soffit.
  for(const s of [-1,1]) {
    const a=z+s*.889, h=low+3.611;
    for(const dx of [-2.51,2.51]) m.steel.strut([x+dx,h,a],[x+dx,high-.324,a],.017);
    box(m.graphite,x,h,a,5.623,.091,.159);
    box(m.lamp,x,h-.049,a,5.484,.021,.101);
    box(m.lamp,x-.31,high-.358,a,6.669,.05,.117);
  }
  for(let i=0;i<4;i++) box(m.lamp,15.24+2.073*i,upper-.328,30.48,.728,.044,.109);
  const sill=edge(nw,ne);
  sill.band(m.steel,low+.31,low+.354,-.18,.02);
  for(let i=1;i<40;i++) {
    const t=i*sill.span/40;
    const p=pt([nw[0]+t,nw[1]+(ne[1]-nw[1])*i/40],low+.356);
    box(m.deep,p[0],p[1],p[2]+.126,.156,.012,.078);
  }
}

function chair({g,m,cylinder}:PolyKit,x:number,z:number,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,y:number,d:number):Vec3 => [x+u*c+d*s,meeting+y,z-u*s+d*c];
  const cushion=(u:number,h:number,d:number,w:number,a:number,b:number,tilt=0) =>
    g.add(new THREE.BoxGeometry(w,a,b).rotateX(tilt).rotateY(yaw),m.leather.material,at(u,h,d));
  cushion(0,.478,0,.529,.089,.519);
  cushion(0,.792,-.254,.512,.533,.082,-.109);
  cylinder(m.steel,x,meeting+.264,z,.039,.358,.044,8);
  for(const side of [-1,1]) {
    const u=side*.274;
    m.steel.chain([at(u,.444,.126),at(u,.647,.161),at(u,.681,.11),
      at(u,.681,-.232),at(u,.63,-.257),at(u,.456,-.225)],.028);
    cushion(u,.703,-.052,.046,.031,.247);
    m.steel.strut(at(u,.48,-.218),at(u,1.047,-.284),.021);
  }
  for(let j=0;j<5;j++) {
    const a=j*.4*Math.PI;
    m.steel.strut(at(0,.146,0),at(.281*Math.cos(a),.084,.281*Math.sin(a)),.031,4,.045);
    cushion(.281*Math.cos(a),.048,.281*Math.sin(a),.055,.084,.085);
  }
}
