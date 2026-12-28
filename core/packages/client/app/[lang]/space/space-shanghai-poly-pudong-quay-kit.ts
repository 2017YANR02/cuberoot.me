import * as THREE from 'three';
import { block, between, counterclockwise, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The NW corner of Poly Plaza E is the common datum. The two assets
// share an edge at z=0 and the open plaza at y=6.01. All dimensions in m.
export const origin: Point = [1348.1, 874.1];
const a = Math.atan2(5.5, 43.1);
const c = Math.cos(a), s = Math.sin(a);
export const grade = .21, podium = 1.11, landing = 6.01, pitch = 4.36;
export const level = (i: number) => i === 0 ? podium : landing + (i-1)*pitch;
export const pt = (xz: Point, y: number): Vec3 => [xz[0], y, xz[1]];
export const compass = ([x,z]:Point):Point => [x*c-z*s, x*s+z*c];

export function quayKit(lots: Lot, material: MaterialFactory) {
  const site = block('Poly Plaza A-D', origin, lots, material);
  const { g, finish } = site;
  const batch = (m:THREE.Material) => new Members(g,m);
  const m = {
    cool: batch(curtain(finish('Folded silver glass',0x7798a1,.41,.16,.001),'crease')),
    dark: batch(curtain(finish('Grey blue double skin',0x405b64,.38,.16,.001),'laminate')),
    lobby: batch(regentGlass(finish('Low iron glazing',0xb2cdce,.1,.115,.001))),
    rail: batch(architecturalGlass(finish('Balustrades',0x97b9b3,.09,.14,.001))),
    bronze: batch(exteriorFinish(finish('Dark bronze transoms',0x4d413e,.49,.39,.055),'bronze')),
    reveal: batch(finish('Black shadow gap',0x202529,.24,.53,.035)),
    silver: batch(finish('Champagne alloy',0xa09688,.54,.28,.08)),
    steel: batch(finish('Brushed stainless steel',0xc7c7c1,.61,.29,.11)),
    grille: batch(exteriorFinish(finish('Louvred plant rooms',0x434648,.41,.54,.044),'louvre')),
    fascia: batch(exteriorFinish(finish('Pale stone skin',0xc5bca9,.085,.58,.19),'cladding')),
    step: batch(exteriorFinish(finish('Flamed granite',0x9e9a95,.09,.64,.12),'court')),
    trim: batch(finish('Basalt coping',0x62625d,.13,.43,.105)),
    deck: batch(exteriorFinish(finish('Timber terrace',0x9e7956,.055,.55,.113),'terrace')),
    soffit: batch(finish('Mineral ceilings',0xd4cec2,.06,.67,.19)),
    oak: batch(exteriorFinish(finish('Oak wall lining',0x967356,.1,.48,.14),'timber')),
    floor: batch(exteriorFinish(finish('Honed paving',0xbcb6aa,.08,.39,.182),'tile')),
    lamp: batch(finish('Warm recessed lamps',0xffe7bd,.025,.33,1.21)),
    pearl: batch(finish('Pearl glass soffit',0xe3edeb,.095,.38,.524)),
    bark: batch(finish('Bark and mulch',0x68503d,.01,.95,.104)),
    turf: batch(finish('Green courts',0x68814a,.01,.91,.095)),
    trees: batch(finish('Camphor canopies',0x365731,.012,.93,.116)),
    newLeaf: batch(finish('Fresh foliage',0x749545,.013,.86,.125)),
    shrub: batch(finish('Red leaf hedges',0x77513c,.033,.9,.092)),
  };
  function slab(mat:Members, points:Plan, lo:number, hi:number, holes:Plan[]=[]) {
    g.extrude({points,holes},lo,hi-lo,mat.material);
  }
  function box(mat:Members, cx:number, cz:number, w:number, d:number, lo:number, hi:number) {
    g.box([w,hi-lo,d],[cx,(lo+hi)/2,cz],mat.material);
  }
  function disk(mat:Members, p:Point, lo:number, hi:number, radius:number, seg=14) {
    g.add(new THREE.CylinderGeometry(radius,radius,hi-lo,seg),mat.material,pt(p,(lo+hi)/2));
  }
  function group() {
    for(const b of Object.values(m)) b.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) {
      const geo = child.geometry;
      geo.rotateY(a);
      geo.computeBoundingBox();
    }
    return result;
  }
  return {m,g,slab,box,disk,group,outline:(way:number) => site.outline(way).map(compass)};
}

export type QuayKit = ReturnType<typeof quayKit>;

// Positive offset faces out on a counterclockwise ring. Curtain shader UVs
// use one horizontal unit per real pane and one vertical unit per floor.
export function edge(a:Point, b:Point) {
  const span = length(a,b), dx=(b[0]-a[0])/span, dz=(b[1]-a[1])/span;
  const at = (u:number, d=0):Point => [a[0]+dx*u+dz*d,a[1]+dz*u-dx*d];
  const v = (u:number, y:number, d=0):Vec3 => pt(at(u,d),y);
  function pane(mat:Members, l:number, r:number, low:number, high:number, d=0,
      u=0, y=0, cols=1, count=1) {
    mat.quad(v(l,low,d),v(l,high,d),v(r,high,d),v(r,low,d),u,y,u+cols,y+count);
  }
  function band(mat:Members, l:number, r:number, low:number, high:number, back:number,
      out:number, ends=true, inside=true) {
    pane(mat,l,r,low,high,out,0,low,r-l,high-low);
    if(inside) pane(mat,r,l,low,high,back,0,low,r-l,high-low);
    mat.quad(v(l,high,out),v(l,high,back),v(r,high,back),v(r,high,out));
    mat.quad(v(l,low,out),v(r,low,out),v(r,low,back),v(l,low,back));
    if(!ends) return;
    mat.quad(v(l,low,out),v(l,low,back),v(l,high,back),v(l,high,out));
    mat.quad(v(r,low,back),v(r,low,out),v(r,high,out),v(r,high,back));
  }
  return {span,at,v,pane,band};
}
export type QuayEdge = ReturnType<typeof edge>;

export function balustrade(k: QuayKit, a:Point, b:Point, start:number, end=start, roof=false) {
  const {m}=k, f=edge(a,b), count=Math.ceil(f.span/1.57);
  const at=(u:number,h:number) => f.v(u*f.span,start+(end-start)*u+h);
  m.trim.strut(at(0,.054),at(1,.054),.103,4,.107);
  m.steel.strut(at(0,1.094),at(1,1.094),roof?.031:.061,4,.029);
  for(let i=0;i<count;i++) {
    const l=(i+.001)/count, r=(i+.999)/count;
    m.rail.quad(at(l,.085),at(l,1.083),at(r,1.083),at(r,.085));
    if(i) {
      m.reveal.strut(at(i/count,.105),at(i/count,1.078),.012);
      if (!roof) m.bronze.strut(at(i/count,.918),at(i/count,.993),.063);
    }
  }
}

export const buildings = [
  {letter:'D',way:959064094,floors:7,mirror:false},
  {letter:'C',way:959064096,floors:5,mirror:true},
  {letter:'B',way:959064097,floors:7,mirror:false},
  {letter:'A',way:959064095,floors:9,mirror:true},
] as const;

// The seven corners of each way are distinct. Never replace them with a
// shared outline. The service core changes sides in alternating blocks.
export function building(k:QuayKit, item:typeof buildings[number]) {
  const {letter,way,floors,mirror}=item;
  const ring=k.outline(way);
  if(ring.length!==7)throw Error('Poly Plaza outline changed: '+way);
  const corners=mirror?ring.slice().reverse():ring;
  const north=between(corners[0],corners[6],.5);
  const south=between(corners[3],corners[4],.5);
  const span=length(north,south);
  const dx=(south[0]-north[0])/span, dz=(south[1]-north[1])/span;
  const at=(u:number,t:number):Point => {
    const w=mirror?-u:u;
    return [north[0]+dx*t+dz*w,north[1]+dz*t-dx*w];
  };
  const plan=(points:Plan)=>points.map(([u,v])=>at(u,v));
  const terraceA=between(corners[2],corners[3],.69);
  const terraceB=between(corners[5],corners[4],.426);
  const crown=[corners[0],corners[1],corners[2],terraceA,terraceB,corners[5],corners[6]];
  const terrace=[terraceA,corners[3],corners[4],terraceB];
  const storey=level(floors-1), roof=level(floors);
  // D and B have the deeper east service bay. In A and C it faces west.
  const lobby = plan([
    [-9.47,.31],[-7.91,10.6],[-11.74,22.32],[-9.02,44.46],
    [3.62,44.52],[9.77,37.08],[12.17,31.89],[9.58,8.03],[3.62,.35],
  ]);
  return {letter,way,floors,mirror,at,plan,lobby,north,south,
    ring:counterclockwise(ring),crown:counterclockwise(crown),terrace,storey,roof};
}
export type Pavilion = ReturnType<typeof building>;
