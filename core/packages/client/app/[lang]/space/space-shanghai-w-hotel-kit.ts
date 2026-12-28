import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, localFace, offsetPoint, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { outlineLight } from './space-shanghai-outline-light';
import { paving } from './space-shanghai-plaza';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// One datum for the hotel, its bridge and the restaurant below the mall garden.
// Local ordinates are measured from the city block datum at world Y = -.65.
const anchor: Point = [-676.2, 274.8];
export const ground = .21;
export const wet = ground + 18;
export const soffit = 23.65;
export const guestBase = ground + 24;
export const storey = 3.9;
export const guestLevel = 27;
export const guestY = guestBase + storey * guestLevel;
export const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
export const mapped = (x: number, z: number, a = 0) => localFace(x - anchor[0], z - anchor[1], a);
// The axis through the atrium is perpendicular to the chord of the guest wing.
// Positive depth is towards the Bund. The street entrance is at the west tip.
export const axis = mapped(-678.4, 269.9, -.861);
export const point = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
export const at = (f: Face, u: number, v: number, yaw = 0): Face => {
  const [x, base, z] = f(u, 0, v);
  const [a, b] = planPoint(f, u + 1, v);
  const turned = localFace(x, z, Math.atan2(b - z, a - x) + yaw);
  return base === 0 ? turned : (w, y, d) => turned(w, y + base, d);
};
export const spline = (knots: Plan, steps: number, closed = true): Plan => {
  const curve = new THREE.CatmullRomCurve3(knots.map(p => new THREE.Vector3(...point(p, 0))), closed);
  return curve.getPoints(steps).slice(0, closed ? steps : steps + 1).map(p => [p.x, p.z]);
};

export function perimeter(plan: Plan, out: number, closed = true) {
  const p = closed ? [plan[plan.length - 1], ...plan, plan[0]] : plan;
  return plan.map((_, i) => offsetPoint(p, i + Number(closed), -out));
}

function paints(finish: ReturnType<typeof block>['finish']) {
  return {
    windows: curtain(finish('Guest bay IGUs', 0x4f7486, .37, .22, .001), 'guestbay'),
    frit: curtain(finish('Ceramic backpan', 0x273f4a, .4, .22, .001), 'laminate'),
    clear: regentGlass(finish('Low iron vision glass', 0xabbfc6, .24, .16, .001)),
    swimming: reflectivePool(finish('Turquoise pool', 0x078eac, .24, .138, .37)),
    mirror: reflectivePool(finish('Obsidian mirror pool', 0x241e23, .53, .137, .024)),
    silver: exteriorFinish(finish('Anodised sunshades', 0xb9c7c9, .44, .36, .067), 'aluminium'),
    blue: finish('Acid etched spandrels', 0x6f8c95, .25, .37, .07),
    vent: exteriorFinish(finish('Plant screens', 0x49585b, .4, .56, .025), 'louvre'),
    ink: finish('Graphite frames', 0x26272e, .42, .32, .038),
    gold: heritageFinish(finish('Champagne steel', 0xe7b85e, .56, .233, .246), 'bronze'),
    bronze: heritageFinish(finish('Burnished copper', 0xad7955, .45, .284, .172), 'bronze'),
    porcelain: exteriorFinish(finish('White marble', 0xe2d9cc, .077, .49, .192), 'marble'),
    paving: paving(finish),
    sand: exteriorFinish(finish('Deck stone', 0xd9cbb3, .067, .61, .13), 'terrace'),
    timber: exteriorFinish(finish('Deck boards', 0x705447, .061, .578, .128), 'timber'),
    oak: heritageFinish(finish('Limed oak', 0xc49570, .057, .633, .206), 'wood'),
    ivory: finish('Plaster and glazed china', 0xf2eae1, .046, .464, .247),
    linen: regentFinish(finish('Cotton pique', 0xfffcfa, .015, .823, .44), 'bed'),
    charcoal: regentFinish(finish('Graphite textile', 0x443642, .015, .875, .232), 'cloth'),
    red: finish('Red lacquer and cushions', 0xd32238, .036, .48, .24),
    violet: regentFinish(finish('Lounge velvet', 0x943e9d, .027, .796, .331), 'velvet'),
    leaves: bedding(finish('Cycad leaves', 0x385537, .018, .799, .087)),
    lime: finish('Young foliage', 0x708535, .023, .772, .092),
    opal: finish('Luminous opal', 0xfff1d4, .12, .325, 1.983),
    led: finish('Brass cove lighting', 0xffbe67, .138, .39, 1.18),
    ruby: finish('Ruby glass neon', 0xff2442, .19, .209, 2.25),
    pink: finish('Orchid insert', 0xff6896, .11, .387, 1.38),
    wash: outlineLight(finish('Cornice LEDs', 0x7398ff, .18, .332, 1.23)),
  };
}

export function hotelKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group, outline } = block('W Shanghai The Bund', anchor, lots, material);
  const m = paints(finish);
  const metal = new Map<THREE.Material, Members>();
  function batch(paint: THREE.Material) {
    let rods = metal.get(paint);
    if (!rods) { rods = new Members(g, paint); metal.set(paint, rods); }
    return rods;
  }
  const disk = (p: Vec3, r: number, h: number, paint: THREE.Material, n = 12, foot = r) =>
    g.add(new THREE.CylinderGeometry(r, foot, h, n), paint, p);
  const box = (f: Face, [w, h, d]: Vec3, [u, y, v]: Vec3, paint: THREE.Material) => {
    const [x,height,z] = f(u, y, v);
    const [a,,b] = f(u + 1, y, v);
    g.add(new THREE.BoxGeometry(w, h, d).rotateY(-Math.atan2(b - z, a - x)), paint, [x,height,z]);
  };
  function pane(a: Point, b: Point, low: number, high: number, paint: THREE.Material,
    u = 0, v = 0, end = 1, top = 1) {
    batch(paint).quad(point(a, low), point(a, high), point(b, high), point(b, low), u, v, end, top);
  }
  function profile(plan: Plan, y: number, start: Point, strokes: [number, number, THREE.Material][],
    closed = true) {
    // Return, lip and underside share the same miter at each joint.
    let row = perimeter(plan, start[0], closed), level = y + start[1];
    for (const [d, h, paint] of strokes) {
      const next = perimeter(plan, d, closed), section = batch(paint);
      for (let i = 0; i < plan.length - Number(!closed); i++) {
        const j = (i + 1) % plan.length;
        section.quad(point(row[i], level), point(next[i], y + h), point(next[j], y + h), point(row[j], level));
      }
      row = next;
      level = y + h;
    }
  }
  const done = () => {
    for (const part of metal.values()) part.flush();
    const ready = group();
    // Three cloth finishes use the existing city shader's UV convention
    // (occlusion, warm bounce). This survives both GLB and worker rebuilds.
    for (const mesh of ready.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      if (![m.linen, m.charcoal, m.violet].includes(mesh.material)) continue;
      const { position, uv, normal } = mesh.geometry.attributes;
      for (let i=0; i<position.count; i++) {
        const h=position.getY(i), floor=h>guestY-1 ? guestY : h>wet-1 ? wet : ground;
        const off=Math.min(1,Math.abs(h-floor)*3.7);
        const facing=normal.getY(i);
        const sky=.743+.126*off+.114*facing;
        const fabric=mesh.material===m.linen;
        const bounce=(fabric?.194:.092)+.066*off+.042*facing;
        uv.setXY(i,sky,bounce);
      }
    }
    return ready;
  };
  return { g, m, font, outline, batch, disk, box, pane, profile, done };
}

export type Hotel = ReturnType<typeof hotelKit>;

// The two deep V cuts run through the sign, including the freestanding glass
// monolith in the forecourt. The top of the central stroke is pointed.
export function monogram({ g }: Hotel, f: Face, y: number, width: number, h: number,
  depth: number, paint: THREE.Material) {
  const points: Plan = [[0,1],[.162,1],[.307,.358],[.5,1.026],[.693,.358],[.838,1],[1,1],
    [.709,0],[.662,0],[.5,.623],[.338,0],[.291,0]];
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(width * (u - .5), v * h)));
  const body = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const [x,,z] = f(0, y), [a,,b] = f(1, y);
  g.add(body.translate(0, 0, -depth / 2).rotateY(-Math.atan2(b - z, a - x)), paint, [x, y, z]);
}

export function railing({ batch, m, pane }: Hotel, path: Plan, y: number, h = 1.12) {
  const trim = batch(m.silver);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const bays = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.75);
    for (let j = 0; j < bays; j++) {
      const p = between(a, b, j / bays), q = between(a, b, (j + 1) / bays);
      pane(p, q, y + .06, y + h, m.clear);
      trim.strut(point(p, y + .037), point(p, y + h), .035, 4, .059);
    }
    trim.strut(point(a, y + h), point(b, y + h), .047, 4, .036);
    trim.strut(point(a, y + .04), point(b, y + .04), .086, 4, .08);
  }
}
