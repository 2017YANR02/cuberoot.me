import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bays, half, landing, porch } from './space-bund-taiwan-bank-kit';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, front, localFace, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The historic 120 by 50 ft banking room has been altered several times.
// Fit the public portion to the six tall windows in the existing angled shell.
// Local x goes west along Jiujiang Rd, z north, y starts at the finished floor.
export const pitch = bays[0] - bays[1];
export const axis = bays.slice(0, 6).map(x => -x);
export const grid = bays.map(x => -x - pitch / 2);
export const south = 1.365;
export const counter = 5.57;
export const gallery = 9.77;
export const end = grid[6] + .21;
export const deck = 4.485;
export const ceiling = 25 * .3048;
export const soffit = 6.943;
export const faceDepth = -porch + .428;
export const stone = .027;
export const tau = Math.PI * 2;
export const both = [-1, 1] as const;
export const at = localFace;
export const turn = (face: Face, x: number, z: number, a = 0): Face => {
  const local = at(x, z, a);
  return (u, y, d = 0) => face(...local(u, y, d));
};

type Mat = THREE.Material;

export function room(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 1196704496;
  const p = lots.get('way/' + way)!.points;
  const anchor: Point = [(p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2];
  const { g, finish, group, outline } = block('Bund 16 banking hall', anchor, lots, material);
  const [, sw, se, ne] = outline(way);
  const [x0, z0] = planPoint(front(ne, se), -half);
  const heading = Math.atan2(sw[1] - se[1], sw[0] - se[0]);
  const skew = Math.atan2(ne[1] - se[1], ne[0] - se[0]) - heading;
  const a = Math.cos(skew), b = Math.sin(skew);
  const river: Face = (x, y, d = 0) => [(half - x) * a + d * b, y, (half - x) * b - d * a];
  const jamb = (z: number, d = faceDepth) => (d + z * a) / b;
  const floorY = landing + .21 + stone;

  const internal = (name: string, role: PeaceInteriorRole, colour: number, metal = .045, rough = .58) =>
    peaceInteriorFinish(finish(name, colour, metal, rough, .116), role);
  const m = {
    marble: internal('white veined marble', 'marble', 0xe4e4e2, .073, .238),
    relief: internal('carved stone', 'marble', 0xd3d0ca, .062, .387),
    plaster: internal('coffer plaster', 'plaster', 0xf5f1e9),
    inset: internal('recesses', 'plaster', 0xc7c4bc),
    white: internal('ivory moulding', 'plaster', 0xfffaf0),
    nero: internal('polished black marble', 'nero', 0x191b1b, .132, .201),
    verde: internal('green ledger stone', 'nero', 0x192f2b, .14, .206),
    steel: internal('stainless steel', 'plaster', 0xa4abae, .52, .2),
    rim: internal('blackened brass', 'brass', 0x3c332a, .45, .301),
    bronze: internal('weathered bronze', 'brass', 0x906c43, .51, .413),
    gold: internal('cast brass', 'brass', 0xc99d63, .48, .25),
    ebony: internal('ebonised frames', 'walnut', 0x282624, .112, .255),
    walnut: internal('American walnut', 'walnut', 0x805339, .084, .32),
    clear: regentGlass(finish('indoor plate', 0xc2dae0, .112, .142, .017)),
    privacy: regentFinish(finish('reeded partition', 0xd2d4d1, .108, .366, .142), 'frost'),
    opal: internal('alabaster bowls', 'opal', 0xffdc9c, .086, .253),
    porcelain: internal('white alabaster', 'opal', 0xe6e3d9, .073, .318),
    wick: internal('warm filament', 'wick', 0xffdda1),
    linen: internal('dove grey leather', 'silk', 0xc1bab1, .039, .521),
    hide: internal('charcoal leather', 'silk', 0x393633, .064, .404),
    screen: internal('smoked glass', 'plaster', 0x20313c, .142, .122),
    frost: internal('satin plate', 'silk', 0xdce3e0, .104, .41),
    leaf: internal('foliage', 'silk', 0x476038, .013, .65),
  };
  m.privacy.transparent = true;
  m.privacy.opacity = .933;
  m.privacy.depthWrite = false;
  m.privacy.side = m.leaf.side = THREE.DoubleSide;
  const bins = new Map<Mat, Members>();
  function parts(mat: Mat) {
    let out = bins.get(mat);
    if (!out) { out = new Members(g, mat); bins.set(mat, out); }
    return out;
  }

  function panel(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    const left = x - w / 2, right = x + w / 2, lo = y - h / 2, hi = y + h / 2;
    const back = z - d / 2, fore = z + d / 2;
    const u = f(left, lo, back), v = f(right, lo, back), s = f(right, lo, fore), t = f(left, lo, fore);
    const U = f(left, hi, back), V = f(right, hi, back), S = f(right, hi, fore), T = f(left, hi, fore);
    const part = parts(mat);
    part.quad(t, s, S, T);
    part.quad(v, u, U, V);
    part.quad(s, v, V, S);
    part.quad(u, t, T, U);
    part.quad(U, T, S, V);
    part.quad(u, v, s, t);
  }
  const flat = at(0, 0, 0);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(flat, x, y, z, w, h, d, mat);
  const sheet = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    parts(mat).quad(f(x - w / 2, y - h / 2, z), f(x + w / 2, y - h / 2, z),
      f(x + w / 2, y + h / 2, z), f(x - w / 2, y + h / 2, z));
  const cap = (plan: Plan, y: number, mat: Mat, down = false) => {
    const geo = new THREE.ShapeGeometry(down ? new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, z))) : shanghaiShape({ points: plan }));
    g.add(geo.rotateX(down ? Math.PI / 2 : -Math.PI / 2), mat, [0, y, 0]);
  };
  const bar = (a: Vec3, b: Vec3, w: number, mat: Mat, n = 4, d = w) => parts(mat).strut(a, b, w, n, d);
  function disc(f: Face, x: number, y: number, z: number, r: number, mat: Mat, count = 12, depth = 0) {
    const bin = parts(mat);
    let p = f(x + r, y, z);
    const c = f(x, y, z);
    for (let i = 1; i <= count; i++) {
      const a = tau * i / count;
      const q = f(x + r * Math.cos(a), y + r * Math.sin(a), z);
      bin.triangle(c, p, q);
      p = q;
    }
    if (depth) bar(f(x, y, z - depth), c, 2 * r, mat, count);
  }
  function spin(x: number, y: number, z: number, profile: Point[], mat: Mat, n = 16) {
    g.add(new THREE.LatheGeometry(profile.map(([r, v]) => new THREE.Vector2(r, v)), n), mat, [x, y, z]);
  }
  function print(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    for (const letter of text) if (!font.data.glyphs[letter]) throw new Error('Missing Bund 16 glyph ' + letter);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.computeBoundingBox();
    const c = geo.boundingBox!.getCenter(new THREE.Vector3()), size = geo.boundingBox!.getSize(new THREE.Vector3());
    const p = geo.attributes.position, index = geo.index!.array, bin = parts(mat);
    const vertex = (i: number): Point => [(p.getX(i) - c.x) * w / size.x, (p.getY(i) - c.y) * h / size.y];
    // Small lettering can generate slivers that flip when exported as
    // rotated float32 vertices. Test the altitude before the transform.
    for (let i = 0; i < index.length; i += 3) {
      const [ax, ay] = vertex(index[i]), [bx, by] = vertex(index[i+1]), [cx, cy] = vertex(index[i+2]);
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const edge = Math.max(Math.hypot(bx-ax, by-ay), Math.hypot(cx-bx, cy-by), Math.hypot(ax-cx, ay-cy));
      if (area <= .00004 * edge) continue;
      bin.triangle(f(x+ax, y+ay, z), f(x+bx, y+by, z), f(x+cx, y+cy, z));
    }
    geo.dispose();
  }

  // Interior materials read baked openness and warm bounce from UV.
  // Use a local grid for the pendants so this stays linear in vertex count.
  function build() {
    for (const bin of bins.values()) bin.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const geo = mesh.geometry;
      if (mesh.material !== m.clear) {
        const { position: p, normal: n, uv } = geo.attributes;
        for (let i = 0; i < p.count; ++i) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const bay = Math.max(0, Math.min(5, Math.round((x - axis[0]) / pitch)));
          const dx = axis[bay] - x;
          const lower = z > gallery - .03 && y < deck - .25;
          const dz = (z > gallery ? 11.646 : z < counter ? 3.47 : 7.67) - z;
          const dy = (lower ? 2.827 : z > gallery ? 6.99 : 5.755) - y;
          const d = dx * dx + dy * dy + dz * dz;
          const lit = Math.max(0, dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i));
          const glow = .38 * lit / (1.01 + d) + .142 * Math.exp(-d * .5);
          const side = Math.max(0, 1 - Math.abs(z - 1.45) / 5) * Math.max(0, 1 - Math.abs(dx) / 2.1);
          const plinth = Math.max(0, 1 - Math.min(Math.abs(y), Math.abs(y - deck)) / .26);
          const above = Math.max(0, y - soffit);
          const light = .89 + .084 * side + .051 * n.getY(i) - .171 * plinth - .147 * above;
          uv.setXY(i, Math.min(1, light - (lower ? .09 : 0)), Math.min(.51, glow + .027));
        }
      }
      if (mesh.material.transparent || mesh.material === m.wick || mesh.material === m.opal || mesh.material === m.porcelain) {
        mesh.castShadow = false;
      }
      geo.rotateY(-heading).translate(x0, floorY, z0);
    }
    return result;
  }
  return { g, m, parts, panel, box, sheet, cap, bar, disc, spin, print, river, jamb, build };
}
export type Hall = ReturnType<typeof room>;
