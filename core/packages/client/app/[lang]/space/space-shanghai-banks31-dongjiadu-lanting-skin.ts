import {
  first, floors, pitch, radius, roof, rounded, type Tower,
} from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export type Paint = Record<'stone' | 'pale' | 'bronze' | 'iron' | 'gold' | 'glass' |
  'lobby' | 'rail' | 'louvre' | 'slab' | 'light' | 'glow', Members>;
export type Layer = [inset: number, height: number, material: Members];
const recess = .731;
const point = (p: Point, y: number): Vec3 => [p[0], y, p[1]];

// Loft every corner on the same section as the straight eaves. In plan
// the four arc centres stay fixed through all changes of sill depth.
export function course(t: Pick<Tower, 'w' | 'd'>, h: number, r: number, n: number, layers: Layer[],
  centre: Point = [0, 0]) {
  let p: Plan = [];
  let low = 0;
  for (const [inset, y, material] of layers) {
    const q = rounded(t.w, t.d, r, n, inset);
    for (const v of q) { v[0] += centre[0]; v[1] += centre[1]; }
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      material.quad(point(p[j], low), point(p[i], low), point(q[i], h + y), point(q[j], h + y),
        0, 0, length(p[i], p[j]), Math.max(.022, Math.abs(h + y - low)));
    }
    p = q;
    low = h + y;
  }
}

// Corner balconies are open to the south. Their glass guard follows
// the round outer slab. The interior glass steps back behind it.
// https://static.goa.com.cn/a6595eac4b8f42a8805f2e928a97e94e.jpg
function screens(m: Paint, t: Tower) {
  const p = rounded(t.w, t.d, radius, 4, .185);
  const z = t.d / 2 - .185;
  const a = t.w / 2 - t.loggia;
  const railing = (plan: Plan) => {
    for (let i = 1; i < plan.length; i++) {
      const f = front(plan[i - 1], plan[i]), w = length(plan[i - 1], plan[i]);
      const r = w / 2;
      for (let j = 0; j < floors; j++) {
        const y = first + pitch * j;
        sheet(m.rail, f, y + .256, y + 1.364, -r, r, 0, i, j, i + (w > 1.795 ? 2 : 1), j + 1);
        box(m.bronze, 0, y + 1.388, 0, w + .012, .061, .081, f);
        if (i % 2 === 0 || w > 1.8) panel(m.iron, r, y + .798, .018, .048, 1.099, f);
      }
    }
  };
  const u = t.w / 2 - recess, v = t.d / 2 - radius;
  railing([[u, v], ...p.slice(5, 10), [a, z], [a, t.d / 2 - recess]]);
  railing([[-a, t.d / 2 - recess], [-a, z], ...p.slice(10, 15), [-u, v]]);
}

function shaft(m: Paint, t: Tower) {
  const p = rounded(t.w, t.d, radius, 4, recess);
  const back = t.d / 2 - radius, z = t.d / 2 - recess;
  const u = t.w / 2 - t.loggia, v = t.w / 2 - recess;
  const glass: Plan = [...p.slice(0, 5), [v, back], [u, back], [u, z],
    [-u, z], [-u, back], [-v, back], ...p.slice(15)];
  let start = Math.abs(Math.floor(t.x * 79)) % 43;
  for (let i = 0; i < glass.length; i++) {
    const a = glass[i], b = glass[(i + 1) % glass.length];
    const f = front(a, b), w = length(a, b);
    const count = Math.max(1, Math.round(w / 1.43));
    sheet(m.glass, f, first, roof, -w / 2, w / 2, 0, start, 0, start + count, floors);
    for (let j = 0; j < count; j++) {
      const x = w * (j / count - .5);
      panel(m.iron, x, (first + roof) / 2, .033, j % 4 ? .043 : .093, roof - first, f);
    }
    start += count;
    if (w < 2.7) continue;
    for (let j = 0; j < floors; j++) {
      const y = first + j * pitch;
      const daylight = 2.5;
      const lo = y + .446;
      panel(m.bronze, 0, (lo + y + .209) / 2, .086, w, lo - y - .209, f);
      panel(m.iron, 0, lo + daylight + .058, .079, w, .116, f);
    }
  }
}

// The bright fillets are concave arcs between adjacent window runs.
// https://static.goa.com.cn/88687230a00646b098e6eccf86eadacd.jpg
function cross(m: Paint, f: Face, x: number, index: number) {
  const a = turn(f, x, 0, 0), width = .128, bottom = first - .127, top = roof + .103;
  const h = top - bottom, mid = (bottom + top) / 2, out = .029;
  panel(m.pale, 0, mid, out, width * 2, h, a);
  for (const sx of both) {
    const g = turn(a, sx * width, out, -sx * Math.PI / 2);
    panel(m.bronze, sx * (recess + out) / 2, mid, 0, recess + out, h, g);
    panel(m.iron, sx * .151, mid, .013, .055, h, g);
    for (let j = 1; j < floors; j++) {
      const y = first + pitch * j;
      for (const sy of both) {
        const u = width * sx, v = y + .094 * sy, root = a(u, v, out);
        const r = index % 2 ? .269 : .243;
        const sample = (t: number) => a(u + sx * r * (1 - Math.cos(t)), v + sy * r * (1 - Math.sin(t)), out);
        let prev = sample(0);
        for (let k = 1; k <= 3; k++) {
          const next = sample(k * Math.PI / 6);
          if (sx * sy > 0) m.pale.triangle(root, next, prev);
          else m.pale.triangle(root, prev, next);
          prev = next;
        }
      }
    }
  }
}

function ribs(m: Paint, t: Tower) {
  for (const s of both) {
    const wide = front([s * t.w / 2, s * t.d / 2], [-s * t.w / 2, s * t.d / 2]);
    const end = front([s * t.w / 2, -s * t.d / 2], [s * t.w / 2, s * t.d / 2]);
    for (const [index, x] of t.rib.entries()) {
      cross(m, wide, x, index);
      if (x > 0) cross(m, wide, -x, index);
    }
    cross(m, end, t.flank, 1);
    const vent = s * -t.flank * .734;
    for (let i = 0; i < floors; i++) {
      const y = first + pitch * (i + .5);
      panel(m.iron, vent, y, -.601, 1.197, 2.804, end);
      panel(m.louvre, vent, y, -.573, 1.035, 2.67, end);
    }
  }
}

export function towerSkin(m: Paint, t: Tower) {
  shaft(m, t);
  for (let j = 0; j <= floors; j++) {
    const edge = j === 0 || j === floors;
    const light = j === 0 ? m.light : m.pale;
    course(t, first + j * pitch, radius, 4, [
      [2.16, -.268, m.slab], [.223, -.268, m.slab], [.084, -.172, m.iron],
      [.016, -.099, m.gold], [.016, .101, light], [.12, .194, m.bronze],
      [.181, .265, edge ? m.light : m.gold], [2.16, .265, m.bronze],
    ]);
  }
  screens(m, t);
  ribs(m, t);
}
