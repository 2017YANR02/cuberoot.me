import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, offsetPoint, panel, planPoint, wordmark,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { Members } from './space-shanghai-tower-members';
import { outlineLight } from './space-shanghai-outline-light';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The north canopy and the main curtain wall share two survey points.
// Work in the resulting horizontal frame and turn the buffers once at export.
export const centre: Point = [-741.3, 559.45];
export const apron = .21;
export const hall = .394;
export const canopyY = 10.26;
export const doorZ = -18.48;
export const spring = 13.15;
export const courses = 24;
export const pitch = 4.92;
export const level = (i: number) => spring + pitch * i;
export const roomRow = 14;
export const meeting = level(roomRow) + .09;
export const roomStart = 6;
export const roomEnd = 26;
export const roomClear = 3.16;
export const pairs = [-1, 1] as const;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const point = ([x, z]: Point, y: number): Vec3 => [x, y, z];
export const straight: Face = (x, y, z = 0) => [x, y, z];

export function arc(plan: Plan, n: number): Plan {
  const spline = new THREE.CatmullRomCurve3(plan.map(([x,z]) => new THREE.Vector3(x,0,z)));
  spline.arcLengthDivisions = n * 16;
  return spline.getSpacedPoints(n).map(v => [v.x,v.z]);
}

// A rounded rectangle with true circular corners. Keep the tangent runs
// straight on the gate plinths, desk tops and office seating.
export function softRect(f: Face, x: number, z: number, w: number, d: number, r: number, steps = 3): Plan {
  return seq(4).flatMap(i => seq(steps+1).map(j => {
    const angle = (i + j / steps) * Math.PI / 2;
    return planPoint(f, x+(i===0 || i===3 ? 1 : -1)*(w/2-r)+r*Math.cos(angle),
      z+(i<2 ? 1 : -1)*(d/2-r)+r*Math.sin(angle));
  }));
}

export type Port = ReturnType<typeof portSite>;
export function portSite(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, outline, finish, group } = block('SIPG Tower', centre, lots, material);
  const awning = outline(177714739), body = outline(177714724);
  if (body.length !== 25 || awning.length !== 15 || length(awning[1],body[5]) > .12 ||
      length(awning[8],body[10]) > .12) throw Error('Review the SIPG roof and canopy survey');
  const bearing = Math.atan2(body[10][1]-body[5][1],body[10][0]-body[5][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const unturn = ([x,z]: Point): Point => [c*x+s*z,c*z-s*x];
  const p = body.map(unturn);
  const shade = awning.map(unturn);
  const seam = between(p[0],p[1],.65);
  // The diamond screen wraps continuously round the sharp river bow.
  // At both ends it meets the unbraced, round-backed street elevation.
  const bow = arc([...p.slice(15),p[0],seam],64);
  const street = arc([seam,...p.slice(1,16)],44);
  const river = (i: number, out: number) => offsetPoint(bow,i,-out);
  const inset = (i: number) => -1.11 * Math.min(1,i/3,(64-i)/3);
  const sash = bow.map((_,i) => river(i,inset(i)));
  const footprint = bow.slice(0,-1).concat(street.slice(0,-1));
  const batches: Members[] = [];
  function member(m: THREE.Material) {
    const batch = new Members(g,m);
    batches.push(batch);
    return batch;
  }
  // Keep a low intensity spill behind the LED lines. Near the meeting
  // room the existing clear-glass shader still controls the river view.
  const spill = outlineLight(finish('Blue wash',0x236afd,.01,.68,.86));
  spill.opacity = .139;
  const m = {
    spill: member(spill),
    office: member(curtain(finish('River inner wall',0x7796a4,.251,.284,.006),'laminate')),
    back: member(curtain(finish('North glazing',0x426c8a,.371,.196,.008),'bluecap')),
    lowIron: member(regentGlass(finish('Low iron glazing',0xa9c7d1,.163,.128,.002))),
    skin: member(regentGlass(finish('Second skin',0xb9d3d8,.317,.16,.001))),
    silver: member(finish('Pearl aluminium',0xc4c9ca,.54,.33,.067)),
    edge: member(finish('Brushed steel',0x899394,.605,.317,.078)),
    slate: member(finish('Spandrel shadow',0x1f323d,.477,.32,.038)),
    white: member(finish('Porcelain white',0xf2f2e8,.115,.254,.36)),
    blue: member(finish('Cobalt enamel',0x184183,.343,.264,.325)),
    cyan: member(outlineLight(finish('Lower cyan',0x02b3fa,.03,.2,2.06))),
    azure: member(outlineLight(finish('Mid facade blue',0x0e5afa,.03,.2,2.12))),
    iris: member(outlineLight(finish('Crown violet',0x7e33f1,.03,.2,1.97))),
    lamp: member(finish('Cool white light',0xf1f6ff,.06,.28,2.62)),
    warm: member(finish('Warm recessed light',0xffdfac,.047,.31,2.39)),
    pavers: member(heritageFinish(finish('Setts',0x9a9792,.027,.759,.067),'paving')),
    basalt: member(heritageFinish(finish('Basalt',0x595758,.049,.562,.09),'granite')),
    marble: member(exteriorFinish(finish('Cream marble',0xe2dfd4,.06,.358,.257),'marble')),
    satin: member(finish('Satin champagne',0xa69f8c,.438,.362,.21)),
    dark: member(finish('Gunmetal',0x272b2e,.343,.401,.105)),
    shadow: member(finish('Elevator reveal',0x151a1c,.249,.426,.038)),
    oak: member(heritageFinish(finish('White oak',0xcba778,.025,.538,.3),'wood')),
    bronze: member(heritageFinish(finish('Coffee bronzes',0x695448,.434,.37,.157),'bronze')),
    plaster: member(finish('Porcelain ceiling',0xeff1ed,.012,.796,.371)),
    carpet: member(finish('Wool tiles',0x928f88,.016,.886,.197)),
    textile: member(finish('Graphite fabric',0x465057,.048,.72,.186)),
    foliage: member(finish('Ficus',0x345941,.014,.844,.155)),
    bud: member(finish('New leaves',0x77924e,.021,.767,.151)),
  };

  function slab(points: Plan, low: number, high: number, mat: Members) {
    g.extrude({points},low,high-low,mat.material);
  }
  function cap(points: Plan, y: number, mat: Members, down = false) {
    // Reflect the contour before triangulation for a downward-facing
    // soffit, keeping face winding and vertex normals in agreement.
    const contour: Plan = down ? points.map(([x,z])=>[x,-z]) : points;
    const geo = new THREE.ShapeGeometry(shanghaiShape({ points: contour }));
    geo.rotateX(down ? Math.PI/2 : -Math.PI/2);
    g.add(geo,mat.material,[0,y,0]);
  }
  function box(mat: Members, at: Vec3, size: Vec3, face: Face = straight) {
    if (face === straight) g.box(size,at,mat.material);
    else panel(g,face,size,at,mat.material);
  }
  function drum(mat: Members, at: Vec3, radius: number, height: number, top = radius, n = 12) {
    g.add(new THREE.CylinderGeometry(top,radius,height,n),mat.material,at);
  }
  function ball(mat: Members, at: Vec3, radii: Vec3, yaw = 0, n = 8, lean = 0) {
    const geo = new THREE.SphereGeometry(1,n,Math.max(4,Math.ceil(n*.6)));
    g.add(geo.scale(...radii).rotateZ(lean).rotateY(yaw),mat.material,at);
  }
  function sign(face: Face, text: string, at: Vec3, w: number, h: number, thickness: number, mat: Members) {
    // A coarser arc on small counter letters avoids sub-millimetre slivers
    // in their end caps when the buffers are converted to float32.
    wordmark(g,face,font,text,at,w,h,mat.material,{weight:0,depth:thickness,spacing:.043,curveSegments:h<.4 ? 2 : 3});
  }
  function build() {
    for (const batch of batches) batch.flush();
    const result = group();
    for (const child of result.children as THREE.Mesh[]) child.geometry.rotateY(-bearing);
    return result;
  }
  return { g, m, bow, street, sash, river, footprint, shade, cap, slab, box, ball, drum, sign, build };
}
