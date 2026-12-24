import * as THREE from 'three';
import { block, localFace, onFace, panel, removeCollinearCaps, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { unionFinish, unionHeading } from './space-bund-union-finish';

export const north = -14.45, south = 9.98, centre = .42, crossing = .31;
export const nave = 4.86, half = nave + 5, eaves = 9.69, peak = 16.05;
export const threshold = 1.035, tower = centre - nave - 2.5, porch = centre + nave + 2.5;
export const ground = localFace(0, 0, 0);
export const street = localFace(centre, north, Math.PI);
export const back = localFace(centre, south, 0);
export const side = (s: number) => localFace(centre + s * half, crossing, -s * Math.PI / 2);
export const offset = (f: Face, x: number, z = 0): Face => (u, y, v = 0) => f(x + u, y, z + v);
export const both = [-1, 1];
export const each = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Mat = THREE.Material;
export type Studio = ReturnType<typeof workshop>;

// Two compass arcs sharing their crown, tangent to the jambs at the spring.
// Reuse the very same profile on through-openings, stepped moulds and glass.
export type Light = { x: number; r: number; sill: number; spring: number; rise: number };
export function arch({ x, r, spring, rise }: Light, margin = 0, steps = 7): Plan {
  const halfWidth = r + margin, height = rise + margin;
  const radius = .5 * (height * height / halfWidth + halfWidth);
  const angle = Math.atan2(height, radius - halfWidth);
  const points: Plan = each(steps).map(i => {
    const q = angle * i / steps;
    return [x - halfWidth + radius * (1 - Math.cos(q)), spring + radius * Math.sin(q)];
  });
  return [...points, [x, spring + height], ...points.slice().reverse().map(([a, y]): Point => [2 * x - a, y])];
}
export function opening(w: Light, margin = 0, steps = 7): Plan {
  return [[w.x - w.r - margin, w.sill], ...arch(w, margin, steps), [w.x + w.r + margin, w.sill]];
}
export function rect(cx: number, halfWidth: number, bottom: number, top: number): Plan {
  return [[cx - halfWidth, bottom], [cx + halfWidth, bottom], [cx + halfWidth, top], [cx - halfWidth, top]];
}
export function circle(x: number, y: number, r: number, steps = 20): Plan {
  return each(steps).map(i => [x + r * Math.cos(Math.PI * 2 * i / steps), y + r * Math.sin(Math.PI * 2 * i / steps)]);
}

export function workshop(lots: Lot, material: MaterialFactory) {
  const { g, finish, group } = block('Union Church', [-1453.58, 921.93], lots, material);
  function paint(role: Parameters<typeof unionFinish>[1], part: string, color: number,
    metal = .032, rough = .843, light = .028) {
    return unionFinish(finish(part, color, metal, rough, light), role);
  }
  const m = {
    blue: paint('brick', 'grey bond', 0x898786),
    red: paint('brick', 'vermilion dressings', 0xb96746),
    rust: paint('brick', 'soot brick', 0x98523c),
    stone: paint('stone', 'cut limestone', 0xcac0ae),
    edge: paint('stone', 'pale caps', 0xe2d5bf),
    base: paint('stone', 'stone plinths', 0x988d7d),
    silver: paint('slate', 'fish scale slate', 0x58626a, .135, .612),
    dark: finish('recesses', 0x222325, .018, .893, .033),
    iron: finish('wrought iron', 0x303036, .56, .422, .073),
    lead: finish('standing seams', 0x626669, .38, .467, .095),
    brass: finish('warm brass', 0xe3b272, .54, .366, .59),
    glass: paint('glass', 'leaded lights', 0x335470, .203, .219, .012),
    frame: paint('oak', 'ebonised oak', 0x48261d, .13, .48, .103),
    timber: paint('oak', 'stained timber', 0x70412b, .063, .54, .188),
    window: paint('sash', 'office glass', 0x334753, .244, .284, .018),
    shades: paint('sash', 'lit rooms', 0x646262, .17, .414, .32),
    nave: paint('nave', 'inner brick', 0x997961),
    tile: paint('parquet', 'concert floor', 0xb47e54, .077, .509),
    velvet: paint('drape', 'acoustic drapes', 0x3a2827, .022, .976, .128),
    lamp: paint('lamp', 'pendant bulbs', 0xffe2ae, .04, .39, 1.44),
    linen: finish('canvas seating', 0xf4e6d0, .034, .854, .37),
    wood: finish('beech seating', 0xca8855, .092, .554, .385),
    piano: finish('lacquer', 0x171921, .411, .219, .19),
    paving: paint('paving', 'paving slabs', 0x959391),
  };

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const rod = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, d = w, round = false) =>
    g.beam(f(...a), f(...b), w, mat, d, round);
  const lathe = (f: Face, x: number, z: number, base: number, top: number, r: number, mat: Mat,
    r1 = r, n = 12) => g.add(new THREE.CylinderGeometry(r1, r, top - base, n), mat, f(x, (base + top) * .5, z));
  const ring = (f: Face, x: number, y: number, z: number, r: number, t: number, mat: Mat, n = 16) =>
    onFace(g, f, new THREE.TorusGeometry(r, t, 5, n).translate(x, y, z), mat);
  function slab(f: Face, path: Plan, z: number, depth: number, mat: Mat, holes: Plan[] = []) {
    const vector = ([x, y]: Point) => new THREE.Vector2(x, y);
    const s = new THREE.Shape(path.map(vector));
    for (const p of holes) s.holes.push(new THREE.Path(p.map(vector)));
    const shape = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    removeCollinearCaps(shape);
    onFace(g, f, shape.translate(0, 0, z), mat);
  }
  function mould(f: Face, w: Light, inner: number, outer: number, z: number, depth: number, mat: Mat,
    legs = true, steps = 7) {
    const profile = legs ? opening : arch;
    slab(f, [...profile(w, inner, steps), ...profile(w, outer, steps).reverse()], z, depth, mat);
  }
  function pane(f: Face, w: Light, z: number, bars: number, rows: number, mat = m.glass) {
    slab(f, opening(w, .008), z - .013, .026, mat);
    mould(f, w, -.036, .038, z - .056, .109, m.frame);
    const h = w.spring - w.sill;
    for (const i of each(rows + 1)) {
      box(f, w.x, w.sill + h * i / rows, z, w.r * 2 + .04, i ? .046 : .104, .073, m.frame);
    }
    for (const i of each(bars)) {
      const dx = w.r * ((i + 1) * 2 / (bars + 1) - 1);
      const r = (w.r ** 2 + w.rise ** 2) / (w.r * 2);
      const top = w.spring + Math.sqrt(r * r - (r - w.r + Math.abs(dx)) ** 2);
      box(f, w.x + dx, (w.sill + top) / 2, z, .037, top - w.sill, .067, m.frame);
    }
  }

  // Freeze the rotation once after batching. Coordinates stay small for
  // tracery, and both the GLB loader and the live builder see the same frame.
  function finishSite() {
    const result = group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-unionHeading);
      child.geometry.computeBoundingSphere();
    }
    return result;
  }
  return { g, m, box, rod, ring, lathe, slab, pane, mould, finishSite };
}
