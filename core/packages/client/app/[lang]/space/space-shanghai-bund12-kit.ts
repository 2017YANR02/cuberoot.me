import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { charteredHallFinish, type HallSurface } from './space-bund-chartered-hall-finish';
import { regentGlass } from './space-shanghai-glass';
import { turn } from './space-bund-hsbc-layout';

export const sides = [-1, 1] as const;
export const tau = 2 * Math.PI;
export const oct = Math.PI / 4;
export const floor = .255;
export const centre = -12.046;
export const apothem = 7.315;
export const halfBay = apothem * Math.tan(oct / 2);
export type Mat = THREE.Material;
export type Kit = ReturnType<typeof hall>;
export type Bay = ReturnType<Kit['at']>;
export const series = (n:number) => Array.from({length:n}, (_,i) => i);
export function polar(r:number, angle:number, z=centre):Point {
  return [r*Math.sin(angle), z+r*Math.cos(angle)];
}

// Use the entrance court's metre axes. Positive x follows the Bund north,
// positive z faces the river. Heights include the existing pavement level.
export function hall(name:string, lots:Lot, material:MaterialFactory, font:Font) {
  const {g, finish, group} = block(name, [-1277.3,1716.3], lots, material);
  g.group.position.y = 0;
  const paint = (role:string, color:number, texture:HallSurface, metal=.03, rough=.5) =>
    charteredHallFinish(finish(role,color,metal,rough,.003),texture);
  const tessera = (role:string, color:number) => paint(role,color,'mosaic',.087,.36);
  const m = {
    ivory: paint('Istrian trim',0xeadcc3,'marble',.064,.34),
    ash: paint('Pale grey marble',0xcbbfaf,'marble',.068,.33),
    blush: paint('Ochre shafts',0xb8795b,'rose',.086,.268),
    deep: paint('Serpentine base',0x39413a,'marble',.073,.28),
    plaster: paint('Lime vaults',0xf2e6d4,'plaster',.02,.81),
    shadow: paint('Recessed panels',0x957861,'plaster'),
    bronze: paint('Oxidised bronze',0x4d4031,'metal',.55,.353),
    edge: paint('Polished bronze',0xb18c50,'metal',.6,.265),
    dark: paint('Blackened joinery',0x211f20,'enamel',.37,.284),
    wood: paint('Burma teak',0x956038,'wood',.059,.32),
    cream: tessera('Pearl tesserae',0xf6e6c6),
    ink: tessera('Blue black smalt',0x233440),
    red: tessera('Vermilion smalt',0xb84d35),
    blue: tessera('Cobalt smalt',0x335a89),
    aqua: tessera('Lagoon smalt',0x669e9b),
    leaf: tessera('Malachite smalt',0x385f4e),
    ochre: tessera('Honey tesserae',0xd3a060),
    skin: tessera('Rose tesserae',0xe2a580),
    aureate: paint('Gilt tesserae',0xeab754,'smalti',.37,.31),
    milk: paint('Opal pendants',0xffe2ad,'shade',.037,.352),
    wick: paint('Filaments',0xffdfa3,'wick',.03,.37),
    glass: regentGlass(finish('Interior clear glass',0xb2c4bf,.047,.176,.036)),
    calf: paint('Oxblood upholstery',0x622f27,'cloth',.036,.45),
    frost: paint('Opaline roof frit',0xdce6df,'shade',.035,.407),
    oak: paint('Black walnut',0x523328,'wood',.031,.284),
  };
  const at = (x=0, z=0, yaw=0) => {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const pos=(u:number,y:number,d=0):Vec3 => [x+c*u+s*d,y,z-s*u+c*d];
    const add=(mat:Mat,geo:THREE.BufferGeometry,u=0,y=0,d=0) =>
      g.add(yaw ? geo.rotateY(yaw) : geo,mat,pos(u,y,d));
    const box=(mat:Mat,u:number,y:number,d:number,w:number,h:number,t:number) =>
      add(mat,new THREE.BoxGeometry(w,h,t),u,y,d);
    const slab=(mat:Mat,u:number,d:number,b:number,h:number,w:number,t:number) =>
      box(mat,u,b+h/2,d,w,h,t);
    const panel=(mat:Mat,u:number,y:number,d:number,w:number,h:number) =>
      add(mat,new THREE.PlaneGeometry(w,h),u,y,d);
    const lathe=(mat:Mat,u:number,d:number,section:Point[],n=16) =>
      add(mat,new THREE.LatheGeometry(section.map(([r,h])=>new THREE.Vector2(r,h)),n),u,0,d);
    const disc=(mat:Mat,u:number,y:number,d:number,r:number,h:number,top=r,n=16) =>
      add(mat,new THREE.CylinderGeometry(top,r,h,n),u,y,d);
    const beam=(mat:Mat,a:Vec3,b:Vec3,w:number,t=w,round=false) =>
      g.beam(pos(...a),pos(...b),w,mat,t,round);
    const frame=(mat:Mat,u:number,y:number,d:number,w:number,h:number,t:number,proj:number) => {
      for(const sign of sides) {
        box(mat,u+sign*(w-t)/2,y,d,t,h,proj);
        box(mat,u,y+sign*(h-t)/2,d,w-2*t,t,proj*.97);
      }
    };
    const next=(u:number,d:number,angle=0) => {
      const [u1,,d1]=pos(u,0,d);
      return {x:u1,z:d1,yaw:yaw+angle};
    };
    return {pos,add,box,slab,panel,lathe,disc,beam,frame,next};
  };
  const radial=(angle:number,r=apothem) => at(...polar(r,angle),angle+Math.PI);
  return {g,m,at,radial,font,group};
}

export const curb = 7.84;
export const skirt = curb*Math.tan(oct/2);
export const lip = centre+skirt;
export const apron:Point[] = [
  [curb,lip],[curb,centre-skirt],[skirt,centre-curb],
  [-skirt,centre-curb],[-curb,centre-skirt],[-curb,lip],
];
export const frontWidth = 10.24;
export const entrancePlan:Point[] = [[-frontWidth,-.338],[frontWidth,-.338],
  [frontWidth,lip],...apron,[-frontWidth,lip]];

export function octagon(flat:number, z=centre):Point[] {
  return series(8).map(i=>polar(flat / Math.cos(oct/2),(i+.5)*oct,z));
}

export function ring(b:Bay,mat:Mat,x:number,d:number,y:number,inside:number,outside:number,n=64,phase=0) {
  const geo=inside>0 ? new THREE.RingGeometry(inside,outside,n,1,phase) : new THREE.CircleGeometry(outside,n,phase);
  b.add(mat,geo.rotateX(-Math.PI/2),x,y,d);
}

export function mould(b:Bay,mat:Mat,x:number,y:number,z:number,profile:Point[],n=24) {
  const points=profile.map(([r,d])=>new THREE.Vector2(r,d));
  b.add(mat,new THREE.LatheGeometry(points,n,Math.PI/2,Math.PI).rotateX(Math.PI/2),x,y,z);
}

// Use the existing interior shader's two light attributes. The upper
// tesserae receive indirect light from the cornice, the banking floor
// receives the more diffuse return from its north-south roof lantern.
export function finishHall(k:Kit, rotunda:boolean) {
  const group=k.group();
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const geo=child.geometry as THREE.BufferGeometry;
    if (!child.material.transparent) {
      const p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
      for(let i=0; i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const r=Math.hypot(x,z-centre);
        const d=Math.abs(z+28.04);
        const contact=1-.43*Math.exp(-Math.max(0,y-floor)*4)*(1-Math.abs(n.getY(i)));
        const returnLight=rotunda
          ? .14+.11*Math.exp(-Math.abs(y-8.01))+.14*Math.max(0,1-Math.abs(y-12.1)*.19)+.08*Math.cos(8*Math.atan2(x,z-centre))*Math.min(1,r/6)**3
          : .132+.22*Math.exp(-d*d/39)*Math.max(0,Math.min(1,(21-Math.abs(x))*.35));
        const open=rotunda ? .91-.19*Math.min(1,r/7.2) : .89-.18*Math.min(1,d/10.1);
        uv.setXY(i,open*contact,returnLight);
      }
    }
    geo.rotateY(turn);
    geo.computeBoundingSphere();
  }
  return group;
}
