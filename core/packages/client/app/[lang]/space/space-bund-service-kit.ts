import * as THREE from 'three';
import {
  block, length, onFace, panel, planPoint, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';

export const pavement = -.525;
export const roof = 27.32 + pavement;
export const levels = [0, 6.3, 10.5, 14.7, 18.9, 23.1] as const;
const siteId=178405874;
export const way = 'way/'+siteId;
export type Service = ReturnType<typeof serviceKit>;
type Mat = THREE.Material;

// Warm bounce off the arcade paving and lobby under the deep overhangs.
// The city's outdoor probe alone turns the undersides blue-black.
export const serviceSoffit = {
  color: 0xdecfbd, metalness: .078, roughness: .59, emissive: 0xffd8a1, emissiveIntensity: .152,
};

// Local plan coordinates are metres to the right from the entrance (north)
// and metres into the block (west). Heights start at the gallery landing.
export function serviceKit(lots: Lot, material: MaterialFactory) {
  const polygon = lots.get(way)!;
  const a = polygon.points[6], b = polygon.points[7];
  const anchor: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const width = length(a, b), ux = (b[0] - a[0]) / width, uz = (b[1] - a[1]) / width;
  const {g, finish, outline, group} = block('Bund Public Service Center 15-1', anchor, lots, material);
  const datum = -.44 - g.group.position.y - pavement;
  const east: Face = (u, y, out = 0) => [u*ux - out*uz, datum+y, u*uz + out*ux];
  const plan: Plan = outline(siteId).map(([x,z]) => [x*ux + z*uz, x*uz - z*ux]);
  const point = ([u,d]: Point) => planPoint(east, u, -d);
  const line = (from: Point, to: Point) => {
    const w = length(from, to);
    const x = (to[0]-from[0])/w, z = (from[1]-to[1])/w;
    const f: Face = (s,y,out=0) => east(from[0]+x*s-z*out, y, -from[1]+z*s+x*out);
    return { f, w };
  };
  // 'out' denotes the visible face, and depth extends back into the wall.
  const box = (f: Face, x: number, low: number, high: number, out: number, w: number, depth: number, m: Mat) =>
    panel(g, f, [w, high-low, depth], [x, (low+high)/2, out-depth/2], m);
  const pane = (f: Face, x: number, low: number, high: number, out: number, w: number, m: Mat) =>
    onFace(g, f, new THREE.PlaneGeometry(w, high-low).translate(x,(low+high)/2,out), m);
  const slab = (path: Plan, low: number, high: number, m: Mat) =>
    g.extrude({points: path.map(point)}, datum+low, high-low, m);
  const rod = (f: Face, x: number, low: number, high: number, out: number, r: number, m: Mat, n = 12) =>
    g.add(new THREE.CylinderGeometry(r, r, high-low, n), m, f(x,(low+high)/2,out));

  const granite = (name: string, color: number) => heritageFinish(finish(name,color,.038,.78,.034), 'granite');
  const soffit = finish('satin soffits', serviceSoffit.color, serviceSoffit.metalness, serviceSoffit.roughness, .243);
  if (soffit instanceof THREE.MeshStandardMaterial) soffit.setValues(serviceSoffit);
  const m = {
    stone: granite('rose granite',0xd1cac6),
    pale: granite('pearl granite',0xdad5ce),
    grey: granite('grey granite',0xc7bfb9),
    joints: finish('recessed joints',0x82796e,.045,.85,.078),
    plaster: heritageFinish(finish('Jiujiang stucco',0xc9c3b5,.037,.83,.058),'trim'),
    trim: heritageFinish(finish('sculpted stucco',0xddd4bf,.044,.82,.086),'trim'),
    bronze: heritageFinish(finish('patinated bronze',0x6b523d,.43,.405,.072),'bronze'),
    black: finish('manganese frames',0x28282a,.42,.34,.031),
    metal: finish('nickel caps',0x988f82,.52,.36,.069),
    glass: heritageFinish(finish('office glass',0x5f7080,.27,.234,.038),'window'),
    lit: heritageFinish(finish('occupied offices',0x62727e,.24,.26,.358),'window'),
    clear: architecturalGlass(finish('low iron panels',0x8097a2,.25,.185,.005)),
    rail: regentGlass(finish('clear fins',0xabc5c7,.153,.154,.004)),
    transom: finish('smoked transom',0x414246,.28,.28,.067),
    gold: finish('gold characters',0xfddc91,.48,.27,.726),
    light: finish('ivory light strips',0xffe7c4,.046,.36,2.29),
    lobby: finish('travertine lobby',0xc5b99f,.11,.44,.219),
    polished: heritageFinish(finish('polished stone',0x989284,.235,.193,.039),'granite'),
    soffit,
    floor: heritageFinish(finish('flamed paving',0x9da1a0,.062,.75,.062),'granite'),
    roof: finish('zinc and rooftop plant',0x868582,.25,.63,.046),
    greyGreen: finish('planting',0x30492e,.025,.856,.044),
    leaf: finish('new shoots',0x697838,.027,.78,.043),
    flowers: finish('terrace flowers',0xcc4836,.033,.75,.082),
    enamel: finish('number plaque',0x074232,.097,.567,.145),
  };
  m.leaf.side=m.flowers.side=THREE.DoubleSide;

  // Vertical cap first, recessed glass second. Each face owns a single set
  // of jambs so the long courtyard runs do not overlay coincident mullions.
  function curtain(f: Face, start: number, end: number, low: number, high: number, out: number,
    count: number, row: number, clear = false) {
    const span = end-start, pitch = span/count;
    const cap = clear ? .045 : .068;
    const centre = (end+start)/2;
    for (let i=0; i<=count; i++) {
      const x = start + i*pitch;
      // Stagger the cut ends where two runs meet at right angles.
      const joint=i===count ? (clear ? .026 : .017) : .004;
      box(f,x,low+joint,high-joint,out+.074,cap,.154,m.black);
      if (i===count) continue;
      const isLit = (i*5+row*7+Math.floor(i/4))%11<3;
      pane(f,x+pitch/2,low+.021,high-.021,out,pitch-.009,clear ? m.clear : isLit ? m.lit : m.glass);
    }
    if (!clear) {
      box(f,centre,low+.003,low+.54,out+.018,span,.044,m.black);
      box(f,centre,low+.094,low+.472,out+.031,span-.035,.024,m.transom);
      box(f,centre,low+.526,low+.558,out+.055,span-.014,.069,m.metal);
      box(f,centre,high-.19,high-.003,out+.042,span-.007,.088,m.black);
    }
    const rail = clear ? low+(high-low)*.68 : low+1.255;
    box(f,centre,rail-.03,rail+.03,out+.068,span,.092,m.black);
  }
  return {g, group, finish, m, width, east, plan, point, line, box, pane, slab, rod, curtain, datum};
}
