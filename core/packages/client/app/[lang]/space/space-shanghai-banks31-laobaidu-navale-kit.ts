import { ShapeUtils, Vector2 } from 'three';
import { navale } from './space-shanghai-banks31-laobaidu-navale-plan';
import { length, localFace, panel, planPoint, type block, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';

export const both = [-1, 1] as const;
export const frame = localFace(0, 0, navale.heading);
export const point = (p: Point, y: number) => frame(p[0], y, -p[1]);
export const at = (x: number, t: number, angle = 0) =>
  localFace(...planPoint(frame, x, -t), navale.heading + angle);
export function segment(p: Point, q: Point): Face {
  const span = length(p, q);
  const dx = (q[0] - p[0]) / span, dt = (q[1] - p[1]) / span;
  return (u, y, d = 0) => frame(p[0] + dx * u + d * dt, y, -p[1] - dt * u + dx * d);
}

export function lid(m: Members, plan: Plan, y: number, up = true) {
  for (const triangle of ShapeUtils.triangulateShape(plan.map(([x, t]) => new Vector2(x, t)), [])) {
    const [p, q, r] = (up ? triangle : triangle.reverse()).map(i => plan[i]);
    m.triangle(point(p, y), point(q, y), point(r, y), p[0], p[1], q[0], q[1], r[0], r[1]);
  }
}

export function belt(m: Members, ring: Plan, low: number, high: number) {
  let arc = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], next = arc + length(p, q);
    m.quad(point(q, low), point(q, high), point(p, high), point(p, low), next, low, arc, high);
    arc = next;
  });
}

export function navaleKit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const materials = {
    band: new Members(g, finish('Grey white ribbon', 0xe2e6e7, .283, .401, .081)),
    nose: new Members(g, finish('Street corners', 0xe3e6e7, .269, .397, .082)),
    turn: new Members(g, finish('Terrace returns', 0xe2e6e6, .271, .402, .079)),
    lining: new Members(g, finish('Balcony soffit', 0xc2c7c9, .185, .539, .056)),
    granite: new Members(g, exteriorFinish(finish('Grey granite', 0x4b4545, .108, .672, .037), 'cladding')),
    bronze: new Members(g, finish('Bronze frames', 0x483b35, .364, .419, .034)),
    metal: new Members(g, finish('Steel rails', 0xa4a3a2, .438, .336, .044)),
    shade: new Members(g, finish('Shadow gaps', 0x1e2024, .211, .526, .015)),
    glass: new Members(g, curtain(finish('Low E glass', 0x516372, .253, .188, .009), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('Balustrades', 0x879d9f, .196, .162, .011))),
    wood: new Members(g, exteriorFinish(finish('Terrace timber', 0xa46c4b, .068, .741, .031), 'timber')),
    privet: new Members(g, bedding(finish('Planters', 0x485e3f, .018, .874, .014))),
    lamp: new Members(g, finish('Soffit lighting', 0xffda9b, .112, .437, 1.391)),
  };
  function box(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, box, site, done };
}
export type NavaleKit = ReturnType<typeof navaleKit>;
