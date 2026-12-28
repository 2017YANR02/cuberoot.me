import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, planPoint, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { outlineLight } from './space-shanghai-outline-light';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bedding } from './space-shanghai-garden';
import { plantMaterial } from './space-shanghai-planting';

export const pi = Math.PI, pair = [-1, 1] as const;
export const pavement = .21, hall = .32, upper = 7.46, pitch = 4.02;
export const storey = (n: number) => upper + (n - 2) * pitch;
export const westLevel = storey(7), eastLevel = storey(5);
// Only the levels *above* the tall public ground floor belong to the
// repeated curtain system. Shanghai Zhujian records 14 storeys in total.
const floors = { head: 14, west: 9, east: 13 };
export const headRows = floors.head - 1, westRows = floors.west - 1, eastRows = floors.east - 1;
export const roof = (rows: number) => upper + rows * pitch;
export type { Face, Plan, Point, Vec3, Members };

// Coordinates are metres in the given facade frame. Its positive depth
// points outside and its positive abscissa runs right from the street.
export function axis(f: Face, x: number, z: number, a = 0, y = 0): Face {
  const c = Math.cos(a), s = Math.sin(a);
  return (u, h, d = 0) => f(x + c * u - s * d, y + h, z + s * u + c * d);
}

export function box(b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, t: number) {
  const l = x - w / 2, r = x + w / 2, lo = y - h / 2, hi = y + h / 2, front = z + t / 2, back = z - t / 2;
  const a = f(l, lo, front), e = f(l, lo, back), c = f(r, hi, front), g = f(r, hi, back);
  const d = f(l, hi, front), k = f(l, hi, back), u = f(r, lo, front), v = f(r, lo, back);
  b.quad(a, u, c, d);
  b.quad(e, k, g, v);
  b.quad(a, d, k, e);
  b.quad(u, v, g, c);
  b.quad(d, c, g, k);
  b.quad(a, e, v, u);
}

export function pane(b: Members, f: Face, l: number, r: number, lo: number, hi: number, z = 0,
  u = 0, v = 0, width = 1, rows = 1) {
  b.quad(f(r, lo, z), f(r, hi, z), f(l, hi, z), f(l, lo, z), u, v, u + width, v + rows);
}

export function surface(b: Members, f: Face, l: number, r: number, back: number, front: number, y: number) {
  b.quad(f(l, y, front), f(r, y, front), f(r, y, back), f(l, y, back));
}

// Round posts, raked tumblers and seat bases share a vertical lathe.
// The axis never collapses to a point in the wall strips.
export function drum(b: Members, f: Face, x: number, z: number, lo: number, hi: number,
  bottom: number, top = bottom, n = 10, base = false, cap = true) {
  let p = f(x + bottom, lo, z), q = f(x + top, hi, z);
  const a = f(x, lo, z), e = f(x, hi, z);
  for (let i = 1; i <= n; i++) {
    const t = 2 * pi * i / n, c = Math.cos(t), s = Math.sin(t);
    const r = f(x + bottom * c, lo, z + bottom * s), k = f(x + top * c, hi, z + top * s);
    b.quad(p, q, k, r);
    if (base) b.triangle(a, p, r);
    if (cap) b.triangle(e, k, q);
    p = r; q = k;
  }
}

// Derive each local frame from its own measured south edge. The west
// origin lies on the lot line. Its facade turns back from the drive.
export function csscKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('CSSC Zhonghua Road', [-877, 3994], lots, material);
  const { g, finish } = site;
  function map(id: number, sw: number, se: number, edge = false) {
    const plan = site.outline(id), a = plan[sw], b = plan[se];
    const x = edge ? (a[0] + b[0]) / 2 : plan.reduce((v, p) => v + p[0], 0) / plan.length;
    const z = edge ? (a[1] + b[1]) / 2 : plan.reduce((v, p) => v + p[1], 0) / plan.length;
    return localFace(x, z, Math.atan2(b[1] - a[1], b[0] - a[0]));
  }
  const hq = map(859488901, 0, 3);
  const west = map(859488902, 5, 0, true);
  const east = map(859488900, 0, 3);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    glass: batch(curtain(finish('Mist blue insulating units', 0x7692a2, .38, .15, .001), 'laminate')),
    clear: batch(regentGlass(finish('Clear lobby and gallery glazing', 0xb4d5dc, .11, .13, .001))),
    stone: batch(exteriorFinish(finish('Limestone mullion covers', 0xc8bca7, .132, .365, .133), 'cladding')),
    metal: batch(finish('Brushed steel', 0xb0b3b3, .55, .28, .178)),
    graphite: batch(finish('Anodised graphite rebates', 0x343b42, .355, .34, .106)),
    glassBand: batch(finish('Ceramic frit aprons', 0x344853, .395, .17, .087)),
    bronze: batch(finish('Satin bronze doors', 0x9c6841, .426, .277, .232)),
    vents: batch(exteriorFinish(finish('Screened mechanical plant', 0x657078, .319, .55, .096), 'louvre')),
    court: batch(exteriorFinish(finish('Grey granite paving', 0xa6a399, .02, .81, .065), 'court')),
    lawn: batch(bedding(finish('Planted verges', 0x609042, .01, .84, .13))),
    leaf: batch(plantMaterial(finish('Street tree branches', 0xc2cca4, .01, .85, .116))),
    bark: batch(finish('Wood and bark', 0x60452e, .04, .74, .183)),
    ivory: batch(regentFinish(finish('Ivory enamel', 0xf0e9dc, .048, .54, .362), 'solid')),
    marble: batch(regentFinish(finish('Honed marble', 0xdacfc0, .089, .29, .32), 'calacatta')),
    walnut: batch(regentFinish(finish('Cherry veneer', 0xa15938, .075, .32, .279), 'walnut')),
    sand: batch(regentFinish(finish('Acoustic wall cloth', 0xb89e81, .036, .77, .278), 'linen')),
    carpet: batch(regentFinish(finish('Woven carpet', 0x635e5c, .018, .88, .216), 'cloth')),
    leather: batch(regentFinish(finish('Charcoal leather', 0x25272c, .124, .44, .241), 'solid')),
    lamp: batch(regentFinish(finish('Frosted warm light', 0xffefce, .02, .41, 1.46), 'shade')),
    wash: batch(outlineLight(finish('Warm mullion uplights', 0xffe4b5, .081, .452, 1.34))),
    blue: batch(finish('Ocean blue identity', 0x1358b7, .11, .34, .654)),
    red: batch(finish('Signal red', 0xd32e32, .05, .46, .287)),
    gold: batch(finish('Gold inlays', 0xefbb54, .36, .33, .502)),
    green: batch(finish('Green tinted glass', 0x52967b, .134, .157, .188)),
    chrome: batch(finish('Polished steel', 0xbaccda, .68, .146, .18)),
  };
  for (const b of [m.blue, m.red, m.gold, m.lawn, m.ivory]) b.material.side = THREE.DoubleSide;
  m.wash.material.opacity = .58;

  function slab(b: Members, f: Face, profile: Plan, lo: number, hi: number) {
    g.extrude({ points: profile.map(([x, z]) => planPoint(f, x, z)) }, lo, hi - lo, b.material);
  }

  function script(b: Members, f: Face, label: string, p: Vec3, w: number, h: number, depth = .044, slant = 0) {
    wordmark(g, f, font, label, p, w, h, b.material, { weight: 0, depth, slant, spacing: .042, curveSegments: 2 });
  }

  function finishSite() {
    Object.values(m).forEach(b => b.flush());
    const root = site.group();
    // The shared interior shader uses UV for sky access and warm spill.
    // It must not receive the facade shader's normalised floor numbers.
    for (const mesh of root.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      const role = mesh.material.userData.spaceShaderKey;
      if (!role?.startsWith('bund-regent-') || mesh.material === m.clear.material) continue;
      const { position: p, normal: n, uv } = mesh.geometry.attributes;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const floor = y > westLevel - .3 ? westLevel : y > eastLevel - .3 ? eastLevel : hall;
        const contact = Math.max(0, 1 - Math.abs(y - floor) * 3.7) * (1 - Math.abs(n.getY(i)));
        const along = .1648 * x - .9863 * z;
        const daylight = floor === hall ? Math.max(0, Math.min(1, (1 - along) / 16)) : .4;
        uv.setXY(i, .768 + .194 * daylight - .183 * contact,
          .068 + .074 * Math.max(0, n.getY(i)) + .042 * Math.min(2.8, Math.max(0, y - floor - 1.9)));
      }
    }
    return root;
  }
  return { g, hq, west, east, m, slab, script, finishSite };
}
export type Cssc = ReturnType<typeof csscKit>;
