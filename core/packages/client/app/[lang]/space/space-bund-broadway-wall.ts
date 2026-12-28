import * as THREE from 'three';
import { block, panel, type Face, type Lot } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { broadwayCladding } from './space-bund-broadway-cladding';
import { suitePane } from './space-shanghai-broadway-room-plan';

export const storey = (n: number) => 5.2 + 3.45 * (n - 1);
export const frontZ = 15.67;
export const elbow = 20.3;
export const backset = 8.74;
export const turretX = 28.65;
export const sides = [-1,1];

export function house(lots: Lot, material: MaterialFactory) {
  const shell = block('Broadway Mansions',[-1295.1,787.9],lots,material);
  const { finish } = shell;
  const brick = broadwayCladding(finish('Taishan brick',0xaf8d6e,.045,.79,.036));
  const granite = broadwayCladding(finish('green marble',0x384e48,.14,.21,.089),'granite');
  const stone = broadwayCladding(finish('cut stone',0xd5c0aa,.05,.67,.043),'stone');
  const room = broadwayCladding(finish('sashes',0x516272,.26,.26,.001),'sash');
  const restaurant = broadwayCladding(finish('dining',0x455560,.31,.23,.001),'hall');
  const glass = architecturalGlass(finish('clear panes',0x83939b,.42,.16,.001));
  const reveal = finish('rebates',0x533e35,.09,.71,.074);
  const bronze = finish('patinated bronze',0x483b35,.56,.39,.087);
  const frame = finish('casements',0x776758,.38,.41,.186);
  const ledge = finish('sill courses',0xbca17b,.08,.69,.173);
  const copper = finish('weathered copper',0x767164,.39,.51,.082);
  const steel = broadwayCladding(finish('satin steel',0xbbb4a6,.72,.28,.13),'metal');
  const brass = broadwayCladding(finish('brushed brass',0xd5a158,.56,.36,.29),'metal');
  const lamp = broadwayCladding(finish('opal glass',0xffe6b2,.09,.39,1.19),'lamp');
  const ivory = broadwayCladding(finish('oyster marble',0xe6d7c4,.08,.32,.143),'ivory');
  const wood = broadwayCladding(finish('mahogany',0x633628,.12,.39,.21),'wood');
  const lacquer = broadwayCladding(finish('ebony',0x221a18,.34,.23,.11),'lacquer');
  const leaves = broadwayCladding(finish('foliage',0x3c6035,.03,.65,.056),'plant');
  leaves.side=THREE.DoubleSide;
  const flower = broadwayCladding(finish('orchids',0xb04588,.03,.56,.14),'plant');
  flower.side=THREE.DoubleSide;
  const floor = broadwayCladding(finish('inlaid marble',0xe3d5c2,.1,.24,.012),'floor');
  const rattan = broadwayCladding(finish('basket weave',0x47291d,.08,.47,.12),'rattan');
  const linen = broadwayCladding(finish('oatmeal upholstery',0xc7b5a1,.04,.78,.15),'linen');
  const pavers = broadwayCladding(finish('flagstones',0xaaa49a,.039,.86,.074),'pavers');
  const print = broadwayCladding(finish('sepia studies',0xc8c7cc,.047,.57,.037),'print');
  return {
    floor, rattan, linen, pavers, print, ...shell, brick, granite, stone, room, restaurant, glass, reveal, bronze, frame, ledge,
    copper, steel, brass, lamp, ivory, wood, lacquer, leaves, flower, serial: 0, quads: new Quads(),
  };
}

export type House = ReturnType<typeof house>;
type Material = THREE.Material;

// Batch the aperture cuts and their reveals directly. Every triangle uses
// metres except for the innermost pane, whose UVs address a single room.
class Quads {
  private sheets = new Map<Material, { xyz: number[]; st: number[] }>();
  add(m: Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3, u = 0, v = 0, du = 1, dv = 1) {
    let sheet = this.sheets.get(m);
    if (!sheet) { sheet = {xyz:[],st:[]}; this.sheets.set(m,sheet); }
    sheet.xyz.push(...a,...b,...c,...a,...c,...d);
    sheet.st.push(u,v,u+du,v,u+du,v+dv,u,v,u+du,v+dv,u,v+dv);
  }
  flush({ g }: House) {
    for (const [m,{ xyz,st }] of this.sheets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(st,2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
    this.sheets.clear();
  }
}

export type Bay = [centre: number, width: number, leaves?: number];
export function mirrored(bays: Bay[]): Bay[] {
  return [...bays.map(([x,w,count]): Bay => [-x,w,count]).reverse(),...bays];
}

export function cladding(h: House, f: Face, m: Material, x0: number, x1: number,
  low: number, high: number, out = 0) {
  if (x1-x0 < .0005 || high-low < .0005) return;
  h.quads.add(m,f(x0,low,out),f(x1,low,out),f(x1,high,out),f(x0,high,out),x0,low,x1-x0,high-low);
}

// The three visible faces of a folded bronze glazing bar. Its two ends are
// socketed into the jamb, and its back is set against the pane.
function glazingBar(h: House, f: Face, m: Material, t: number, length: number,
  x: number, y: number, back: number, face: number, horizontal=false) {
  const at=(u:number,v:number,z:number) => horizontal ? f(x+v,y-u,z) : f(x+u,y+v,z);
  const a=t/2,b=length/2;
  const corners=[[ -a,back ],[ -a,face ],[ a,face ],[ a,back ]];
  for (let i=0;i<3;i++) {
    const [u,z]=corners[i], [v,d]=corners[i+1];
    h.quads.add(m,at(u,-b,z),at(v,-b,d),at(v,b,d),at(u,b,z));
  }
}

export function opening(h: House, f: Face, bay: Bay, bottom: number, top: number, floor: number,
  kind: 'room' | 'hall' | 'shop' | 'door' | 'slit' = 'room', paired=false) {
  const {g,quads,bronze,frame,ledge,reveal} = h;
  const [x,w,count=1] = bay;
  const left=x-w/2, right=x+w/2, y=(bottom+top)/2, height=top-bottom;
  const narrow=kind==='slit', shop=kind==='shop' || kind==='door', guest=kind==='room';
  const depth=shop ? .227 : narrow ? .17 : guest ? .282 : .316;
  const inset=shop || narrow ? 0 : .048;
  const jamb=shop ? bronze : reveal;
  for (const dir of sides) {
    const a=x+dir*w/2, b=dir===1?top-inset:bottom;
    const u=a-dir*inset;
    const far=dir===1?-inset:-depth, near=dir===1?-depth:-inset;
    quads.add(jamb,f(u,bottom,near),f(u,bottom,far),f(u,top-inset,far),f(u,top-inset,near));
    quads.add(jamb,f(left+inset,b,near),f(right-inset,b,near),f(right-inset,b,far),f(left+inset,b,far));
    if (!inset) continue;
    const outerBottom=f(a,bottom), outerTop=f(a,top);
    const innerBottom=f(u,bottom,-inset), innerTop=f(u,top-inset,-inset);
    if (dir>0) quads.add(h.brick,innerBottom,outerBottom,outerTop,innerTop);
    else quads.add(h.brick,outerBottom,innerBottom,innerTop,outerTop);
  }
  if (inset) {
    quads.add(h.brick,f(left+inset,top-inset,-inset),f(right-inset,top-inset,-inset),
      f(right,top),f(left,top));
  }
  const index=paired ? h.serial-1 : h.serial++;
  const surface=guest ? h.room : narrow ? h.lacquer : kind==='door' ? h.glass : h.restaurant;
  const a=left+inset, b=right-inset, head=top-inset;
  if (!guest || !suitePane(f, x, floor, depth, b - a)) {
    quads.add(surface,f(a,bottom,-depth),f(b,bottom,-depth),f(b,head,-depth),f(a,head,-depth),
      index+.012,floor+.01,.976,.98);
  }
  if (narrow) return;
  const metal=guest ? frame : bronze;
  const border=guest ? .057 : .078;
  for (const u of [a,b-border]) cladding(h,f,metal,u,u+border,bottom,head,-depth+.043);
  for (const v of [bottom,head-border]) cladding(h,f,metal,a+border,b-border,v,v+border,-depth+.043);
  for (let j=1;j<count;j++) {
    const u=a+j*(b-a)/count;
    glazingBar(h,f,metal,guest?.058:.082,height-inset,u,y-inset/2,-depth,-depth+.078);
  }
  if (guest) {
    glazingBar(h,f,frame,.061,b-a,x,head-.402,-depth+.021,-depth+.088,true);
    // The short return under the projecting sill stays visible from below.
    panel(g,f,[w+.094,.091,depth+.121],[x,bottom-.036,-depth/2+.059],ledge);
    quads.add(reveal,f(left-.019,bottom-.124,.008),f(right+.019,bottom-.124,.008),
      f(right+.019,bottom-.08,.064),f(left-.019,bottom-.08,.064));
  } else if (!shop) {
    panel(g,f,[w+.09,.083,depth+.104],[x,bottom-.026,-depth/2+.049],h.copper);
    glazingBar(h,f,metal,.039,b-a,x,head-.129,-depth+.018,-depth+.096,true);
  }
}

// Left-to-right bays. This leaves a real rebate behind the outer brick face
// and a continuous spandrel, rather than an opaque skin over the windows.
export function storeys(h: House, f: Face, span: number, from: number, to: number, bays: Bay[],
  style: 'shaft' | 'wing' | 'pier' | 'hall' = 'wing') {
  const hall=style==='hall', lo=-span/2, hi=span/2;
  const wall=(a: number,b: number,low: number,high: number) => cladding(h,f,h.brick,a,b,low,high);
  for (let n=from;n<=to;n++) {
    const base=storey(n-1), top=storey(n);
    const sill=base+(hall?.477:.816), head=top-(hall?.794:.913);
    wall(lo,hi,base,sill);
    let previous=lo;
    for (const bay of bays) {
      const [u,w]=bay, left=u-w/2;
      wall(previous,left,sill,head);
      opening(h,f,bay,sill,head,n,hall?'hall':'room',style==='shaft' && bays.indexOf(bay)%2===1);
      previous=u+w/2;
    }
    wall(previous,hi,sill,head);
    wall(lo,hi,head,top);
    if (style==='wing') panel(h.g,f,[span,.069,.084],[0,head+.027,.031],h.ledge);
  }
}
