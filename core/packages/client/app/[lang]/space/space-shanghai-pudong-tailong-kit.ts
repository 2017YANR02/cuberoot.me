import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, roundedPlan, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';

export const pi = Math.PI, sides = [-1, 1] as const;
export const grade = .21, level = .25, third = 8.58, pitch = 3.83;
export const office = third + 9 * pitch, roof = third + 14 * pitch;
export const frontStart = 1.72, frontWidth = 50.52, bay = frontWidth / 34;
export const windowA = frontStart + 7 * bay, windowB = frontStart + 25 * bay;
export const doorLine = 26.46, axis = 24.3, core = 6.35, liftA = 20.56, liftB = 28.04;
export const west = localFace(0, 0, pi / 2);
export const east = localFace(29.2, axis, -pi / 2);
const plain = localFace(0, 0, 0);

export function tailongKit(lots: Lot, material: MaterialFactory, font: Font) {
  const parcel = lots.get('relation/19600212')!;
  // The survey starts at the NW corner. Work in metres along the continuous
  // river wall, then bake this datum into vertices before returning the site.
  const [x0,z0] = parcel.points[0], [x1,z1] = parcel.points[1];
  const angle = Math.atan2(x0 - x1, z1 - z0), c = Math.cos(angle), s = Math.sin(angle);
  const local = ([x,z]:Point):Point => [(x-x0)*c+(z-z0)*s, (z-z0)*c-(x-x0)*s];
  const outline = parcel.points.slice(0, -1).map(local);
  const court = parcel.holes![0].slice(0, -1).map(local);
  const site = block('Tailong Bank Tower', [890, 3654], lots, material);
  const { g, finish } = site;
  const batch = (m:THREE.Material) => new Members(g, m);
  const m = {
    skin: batch(curtain(finish('River glazing', 0x658697, .35, .228), 'laminate')),
    shade: batch(curtain(finish('Recessed glass', 0x425e70, .29, .212), 'crease')),
    clear: batch(regentGlass(finish('Vision glass', 0xc7e0e7, .12, .14))),
    spandrel: batch(finish('Frit', 0x293e4e, .354, .32, .044)),
    silver: batch(finish('Brushed aluminium', 0xc0c7ca, .404, .318, .216)),
    bronze: batch(heritageFinish(finish('Pale bronze', 0xb39978, .341, .34, .314), 'bronze')),
    stone: batch(exteriorFinish(finish('Stone fins', 0xd7c9b6, .083, .506, .114), 'cladding')),
    amber: batch(finish('Apricot reveal', 0xffc587, .082, .34, 1.21)),
    white: batch(regentFinish(finish('Opal letters', 0xfff7e9, .044, .289, 1.54), 'shade')),
    yellow: batch(finish('Golden tail', 0xffb315, .183, .272, 1.12)),
    orange: batch(finish('Carp', 0xed601a, .099, .29, 1.23)),
    basalt: batch(heritageFinish(finish('Black stone', 0x39383b, .165, .218, .228), 'granite')),
    marble: batch(regentFinish(finish('Honey marble', 0xe8dece, .056, .255, .494), 'calacatta')),
    wood: batch(heritageFinish(finish('Walnut veneers', 0x86573b, .06, .41, .322), 'wood')),
    ink: batch(finish('Shadow joints', 0x252b32, .173, .414, .167)),
    moss: batch(regentFinish(finish('Jade cloth', 0x456563, .033, .734, .352), 'cloth')),
    flax: batch(regentFinish(finish('Flax upholstery', 0xcfc1ab, .028, .826, .429), 'linen')),
    plaster: batch(regentFinish(finish('Chalk', 0xeeeae3, .044, .55, .498), 'solid')),
    carpet: batch(regentFinish(finish('Steel grey broadloom', 0x7a7e80, .022, .887, .427), 'cloth')),
    paving: batch(exteriorFinish(finish('Paving', 0xaaa9a5, .078, .625, .119), 'court')),
    pool: batch(reflectivePool(finish('Reflecting basin', 0x364854, .231, .143, .024))),
    green: batch(finish('Camellia leaves', 0x426648, .065, .603, .159)),
    lime: batch(finish('New leaves', 0x879c52, .036, .62, .197)),
    bloom: batch(finish('Orchids', 0xbc639f, .033, .489, .493)),
  };
  for (const b of [m.green, m.lime, m.bloom, m.flax, m.silver, m.moss, m.ink, m.white]) {
    b.material.side = THREE.DoubleSide;
  }

  // Create the whole set of members in one batch per finish. Suppress caps
  // only for strips whose ends disappear into a return or a soffit.
  function panel(mat: Members, f: Face, u: number, y: number, d: number,
    width: number, height: number, depth: number, open = false) {
    const l = u - width / 2, r = u + width / 2;
    const b = y - height / 2, t = y + height / 2;
    const p = d - depth / 2, q = d + depth / 2;
    const A = f(l,b,p), B = f(l,t,p), C = f(r,t,p), D = f(r,b,p);
    const E = f(l,b,q), F = f(l,t,q), G = f(r,t,q), H = f(r,b,q);
    mat.quad(A,B,C,D); mat.quad(H,G,F,E);
    mat.quad(B,F,G,C); mat.quad(E,A,D,H);
    if (!open) { mat.quad(E,F,B,A); mat.quad(D,C,G,H); }
  }
  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    if (yaw) panel(mat, localFace(x,z,yaw), 0,y,0,w,h,d);
    else panel(mat,plain,x,y,z,w,h,d);
  }
  function pane(mat: Members, f: Face, a: number, b: number, y: number, top: number, d: number,
    u = 0, v = 0, count = 1, rows = 1) {
    mat.quad(f(b,y,d),f(b,top,d),f(a,top,d),f(a,y,d),u+count,v,u,v+rows);
  }
  function flat(mat: Members, x: number, z: number, y: number, w: number, d: number) {
    const l = x-w/2, r=x+w/2, n=z-d/2, s=z+d/2;
    mat.quad([l,y,s],[r,y,s],[r,y,n],[l,y,n]);
  }
  function slab(mat: Members, points:Plan, bottom:number, h:number, holes?:Plan[]) {
    g.extrude({points,holes},bottom,h,mat.material);
  }
  function cushion(mat:Members, x:number, y:number, z:number, w:number, h:number, d:number, yaw = 0, p = 4, samples = 16) {
    slab(mat, roundedPlan(localFace(x,z,yaw), w/2, d/2, p, samples), y-h/2,h);
  }
  function drum(mat: Members, x: number, y: number, z: number, r: number, h: number, bottom = r, n = 16) {
    g.add(new THREE.CylinderGeometry(r,bottom,h,n),mat.material,[x,y,z]);
  }
  function group() {
    for (const b of Object.values(m)) b.flush();
    const result = site.group();
    const transform = new THREE.Matrix4().makeRotationY(-angle);
    transform.setPosition(x0-result.position.x,0,z0-result.position.z);
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(transform);
    return result;
  }
  return { g, m, font, group, panel, pane, box, slab, flat, cushion, drum, court, outline };
}

export type Tailong = ReturnType<typeof tailongKit>;
