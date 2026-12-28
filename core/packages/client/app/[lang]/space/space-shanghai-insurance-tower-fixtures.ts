import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ends, pi, type Kit } from './space-shanghai-insurance-tower-kit';

export function liftDoors(k: Kit, x: number, floor: number, z: number, angle: number, up: boolean) {
  const { box, m } = k;
  const c=Math.cos(angle), s=Math.sin(angle);
  const at = (u: number,y: number,v: number): Vec3 => [x+c*u-s*v,floor+y,z+s*u+c*v];
  const post = (material: THREE.Material, size: Vec3, u: number,y: number,v: number) =>
    box(material,size,at(u,y,v),angle);
  post(m.black,[1.463,2.271,.103],0,1.136,.036);
  for (const side of ends) {
    post(m.steel,[.582,2.104,.079],side*.298,1.064,.112);
    post(m.shadow,[.104,2.18,.067],side*.652,1.095,.125);
  }
  post(m.black,[.126,.392,.055],.93,1.183,.055);
  post(m.brass,[.063,.054,.031],.93,1.119,.092);
  post(m.shadow,[.481,.143,.057],0,2.38,.054);
  const sign=up?1:-1;
  const light=(u: number,h: number) => k.point(...at(u*sign,2.38+h*sign,.086));
  k.parts(up?m.cool:m.light).triangle(light(-.074,-.038),light(.074,-.038),light(0,.045));
}

// Clip the foliage into horizontal pads, as on the entrance pines and
// the bonsai stands near the turnstiles. One small low-poly spray per pad.
function leaves(k: Kit, x: number, y: number, z: number, radius: number, index: number) {
  const geo=new THREE.IcosahedronGeometry(1,0);
  geo.scale(radius*.786,radius*.368,radius*.591).rotateY(index*.927).rotateZ(.113*Math.sin(index));
  k.g.add(geo,index%3 ? k.m.hedge:k.m.leaf,k.point(x,y,z));
  const detail=k.parts(k.m.branch);
  const count=radius>.5 ? 13:7;
  for (let j=0; j<count; j++) {
    const angle=j*2.4+index;
    const c=Math.cos(angle), s=Math.sin(angle), lift=.126+.41*(j%3)/2;
    const tip=(w: number,t: number)=>k.point(x+radius*(t*c-w*s),y+radius*(t*lift+.17*w-.107),z+radius*(t*s+w*c));
    detail.quad(tip(-.214,.038),tip(-.214,1.02),tip(.214,1.02),tip(.214,.038),.002,.995,.445,.005);
  }
}
export function planter(k: Kit, x: number, y: number, z: number, h: number, inside=false) {
  const { m, column, bar }=k;
  column(inside?m.paint:m.black,x,z,y,y+h*.221,h*.128,h*.165);
  column(m.shadow,x,z,y+h*.212,y+h*.237,h*.148);
  const trunk=(u: number,v: number,t: number): Vec3 => [x+u*h,y+t*h,z+v*h];
  bar(m.black,trunk(0,0,.212),trunk(.03,-.017,.556),h*.055,h*.05,6);
  bar(m.black,trunk(.03,-.017,.538),trunk(-.014,.018,.918),h*.039,h*.044,6);
  for (let i=0; i<8; i++) {
    const a=2.41*i, r=.22-i*.022, u=r*Math.cos(a), v=r*Math.sin(a), t=.445+i*.072;
    bar(m.black,trunk(.015,0,t-.089),trunk(u,v,t),h*.027);
    leaves(k,...trunk(u,v,t),h*(.206-i*.009),i);
  }
}

export function arrivalPlanting(k: Kit) {
  const { box, m }=k;
  for (const side of ends) {
    box(m.stone,[3.992,1.262,10.409],[side*14.379,.768,20.461]);
    box(m.black,[4.146,.137,10.588],[side*14.379,1.438,20.461]);
    for (let i=0; i<7; i++) for (const j of ends) {
      leaves(k,side*14.379+j*.788,1.628+.086*Math.sin(i),16.352+i*1.346,1.073+.153*Math.sin(j+i),i*j);
    }
    planter(k,side*12.848,1.508,17.247,2.361);
    box(m.black,[1.579,.164,1.432],[side*12.848,1.522,17.247]);
    // The brass plaque at the western door is offset from the fan.
    if (side<0) box(m.brass,[.643,.363,.044],[side*10.985,3.803,17.541]);
  }
  k.label(m.black,'166',[-10.985,3.803,17.571],.432,.169,0,.016);
  box(m.stone,[8.697,.421,1.397],[-6.627,.414,-29.203]);
  for (let i=0; i<8; i++)
    leaves(k,-10.26+i*1.06,.893,-29.262,.732,i);
  for (const side of ends) {
    box(m.stone,[4.81,.42,1.282],[side*8.478,.369,-22.385]);
    for (let i=0; i<5; i++)
      leaves(k,side*8.478+(i-2)*.925,.757,-22.367,.676,i+2);
  }
}

export function liftLanding(k: Kit, x: number, floor: number, v: number, turn: number) {
  const { box, m }=k;
  const c=Math.cos(turn), s=Math.sin(turn);
  const at=(u: number,y: number,z: number): Vec3 => [x+c*u-s*z,floor+y,v+s*u+c*z];
  box(m.marble,[3.616,.042,8.919],at(0,-.008,0),turn);
  for (const side of ends) {
    box(m.black,[.153,.016,8.785],at(side*1.491,.017,0),turn);
    box(m.black,[3.132,.017,.138],at(0,.017,side*4.348),turn);
    box(m.paint,[.637,.15,8.74],at(side*1.447,2.634,0),turn);
    box(m.cool,[.083,.025,8.45],at(side*1.106,2.607,0),turn);
  }
  for (const z of [-3.46,-1.73,0,1.73,3.46])
    box(m.black,[.446,.02,.446],at(0,.017,z),turn+pi/4);
}

