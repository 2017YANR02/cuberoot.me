import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, counterclockwise, length, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const way = 865171647;
export const pi = Math.PI;
export const twoPi = 2 * pi;
export const signs = [-1, 1] as const;
export const half = Math.hypot(58.9, 10.4) / 2;
export const axis = Math.atan2(-10.4, 58.9);
const anchor: Point = [-3840.05 + 16 * Math.sin(axis), 10266.7 - 16 * Math.cos(axis)];
export const floor = [0, 5.65, 10.7, 14.9, 19.1, 23.3, 27.5, 31.7, 35.9] as const;
export const eighth = floor[7];
export const roof = floor[8];

// The south facade follows Longtai Road. The north elevation bends back
// through the way's actual vertices. The eastern return is not orthogonal.
export function intercity(lots: Lot, material: MaterialFactory, font: Font, label: string, bottom = 0) {
  const site = block('West Bund IntercityHotel ' + label, anchor, lots, material);
  const { g, finish } = site;
  const c = Math.cos(axis), s = Math.sin(axis);
  const plan: Plan = site.outline(way).map(([x, z]) => [x*c + z*s, z*c - x*s]);
  const east = (z: number) => half + (16-z) * (plan[2][0]-half) / (16-plan[2][1]);
  const make = (m: THREE.Material, both = false) => {
    if (both) m.side = THREE.DoubleSide;
    return new Members(g, m);
  };
  // Only batches with actual faces enter the exported group.
  const m = {
    black: make(finish('Anodized bronze',0x24272b,.48,.34,.06)),
    fin: make(finish('Cool white fins',0xe8e6e3,.19,.41,.068)),
    dark: make(finish('Graphite fins',0x28252a,.25,.37,.021)),
    steel: make(finish('Satin stainless',0xa5adb1,.69,.25,.18)),
    brass: make(finish('Warm brass',0xc29968,.58,.31,.22)),
    bronze: make(finish('Smoked mirror',0x5a4037,.62,.19,.16)),
    shadow: make(finish('Recesses',0x181819,.13,.65,.03)),
    window: make(curtain(finish('Guest windows',0x476276,.36,.22,.001),'guestbay')),
    shop: make(curtain(finish('Show windows',0x4a535c,.36,.24,.001),'entrance')),
    glass: make(regentGlass(finish('Low iron glass',0xa9bfc3,.09,.134,.001))),
    terrace: make(exteriorFinish(finish('Stone flags',0xbab6ae,.045,.82,.051),'terrace')),
    fascia: make(exteriorFinish(finish('Metal screens',0x807e7a,.36,.52,.05),'louvre')),
    charcoal: make(heritageFinish(finish('Black granite',0x383338,.16,.26,.14),'granite')),
    marble: make(exteriorFinish(finish('Grey marble',0xb5a89d,.13,.29,.24),'marble')),
    plaster: make(finish('Ivory plaster',0xf0e9dd,.01,.73,.35)),
    ash: make(finish('Stone porcelain',0xbfb5a9,.01,.72,.25)),
    oak: make(heritageFinish(finish('Honey oak',0xad6d48,.04,.57,.31),'wood')),
    walnut: make(heritageFinish(finish('Stained walnut',0x6a4130,.045,.51,.25),'wood')),
    cognac: make(finish('Saddle leather',0xb36a3a,.025,.65,.27)),
    graphite: make(finish('Charcoal wool',0x4a4d53,.018,.92,.27)),
    taupe: make(finish('Soft taupe',0x9f8e80,.01,.86,.29),true),
    linen: make(finish('White linen',0xfdfaf4,.01,.9,.39),true),
    china: make(finish('Vitreous china',0xf8f6f1,.075,.22,.36)),
    leaf: make(finish('Leaves',0x55723a,.01,.88,.14),true),
    moss: make(finish('Privet',0x75964b,.01,.88,.12),true),
    amber: make(finish('Champagne lighting',0xffc687,.08,.32,1.84)),
    lamp: make(finish('Milk glass',0xffebcb,.07,.29,1.66)),
    cool: make(finish('White letters',0xfff9f4,.11,.32,1.58)),
    red: make(finish('Red letters',0xde3541,.13,.38,1.82)),
    azure: make(finish('Blue diodes',0x588ac9,.12,.38,1.23)),
  };
  function box(b: Members,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0) {
    if (yaw) g.add(new THREE.BoxGeometry(w,h,d).rotateY(-yaw),b.material,[x,y,z]);
    else g.box([w,h,d],[x,y,z],b.material);
  }
  const span = (b:Members, x0:number,x1:number, y0:number,y1:number,z0:number,z1:number) =>
    box(b,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
  function soft(b:Members,x:number,y:number,z:number,w:number,h:number,d:number,r:number,yaw=0,tip=0,roll=0) {
    const part = new RoundedBoxGeometry(w,h,d,1,r);
    part.rotateZ(roll).rotateX(tip).rotateY(-yaw);
    g.add(part,b.material,[x,y,z]);
  }
  function ellipse(b:Members,x:number,y:number,z:number,rx:number,ry:number,rz:number,n=10,yaw=0) {
    const geo = new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n/2)));
    g.add(geo.scale(rx,ry,rz).rotateY(-yaw),b.material,[x,y,z]);
  }
  function drum(b:Members,x:number,y:number,z:number,r:number,h:number,top=r,n=16) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),b.material,[x,y,z]);
  }
  function slab(b:Members,outline:Plan,lo:number,hi:number,holes?:Plan[]) {
    g.extrude({points:counterclockwise(outline), holes:holes?.map(h=>counterclockwise(h).slice().reverse())},
      lo,hi-lo,b.material);
  }
  function pane(b:Members,face:Face,l:number,r:number,lo:number,hi:number,out=0,u=0,t=0,du=1,dt=1) {
    b.quad(face(r,lo,out),face(r,hi,out),face(l,hi,out),face(l,lo,out),u+du,t,u,t+dt);
  }
  function round(b:Members,x:number,y:number,z:number,r:number,w:number,start=0,end=twoPi,n=32) {
    const points = Array.from({length:n+1},(_,i):Vec3=>{
      const a=start+(end-start)*i/n;
      return [x+r*Math.cos(a),y,z+r*Math.sin(a)];
    });
    b.chain(points,w,6);
  }
  // Channel lettering follows one face. Use the shipped glyphs, thinning
  // collinear cap samples before they are transformed into city space.
  function text(b:Members,label:string,x:number,y:number,z:number,w:number,h:number,yaw=0) {
    const letters = new THREE.ShapeGeometry(font.generateShapes(label,1),3);
    const p=letters.getAttribute('position'), index=letters.index!.array, valid:number[]=[];
    for (let i=0;i<index.length;i+=3) {
      const a=index[i], j=index[i+1], k=index[i+2];
      const area = (p.getX(j)-p.getX(a))*(p.getY(k)-p.getY(a))-(p.getY(j)-p.getY(a))*(p.getX(k)-p.getX(a));
      if (Math.abs(area)>2e-6) valid.push(a,j,k);
    }
    letters.setIndex(valid);
    letters.computeBoundingBox();
    const size=letters.boundingBox!.getSize(new THREE.Vector3());
    letters.center().scale(w/size.x,h/size.y,1).rotateY(-yaw);
    g.add(letters,b.material,[x,y,z]);
  }
  function end(extra?:THREE.Group) {
    for (const b of Object.values(m)) b.flush();
    const group=site.group();
    if (extra) group.add(...extra.children.slice());
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      child.geometry.rotateY(-axis).translate(0,bottom+.21,0);
      child.geometry.computeBoundingSphere();
      child.geometry.computeBoundingBox();
    }
    return group;
  }
  return {g,m,font,plan,east,box,soft,ellipse,span,drum,slab,pane,round,text,end};
}
export type IC = ReturnType<typeof intercity>;

export function side(a:Point,b:Point) {
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  return {at:localFace(a[0],a[1],yaw),yaw,len:length(a,b)};
}
