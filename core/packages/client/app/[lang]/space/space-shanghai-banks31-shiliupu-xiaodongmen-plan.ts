import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The setbacks used to live only in the three facade builders. At the
// west side of Renji that left the old wall halfway across 116982870.
function along(a: Point, b: Point, run: number): Point {
  const dx = b[0] - a[0], dz = b[1] - a[1], f = run / Math.hypot(dx, dz);
  return [a[0] + dx * f, a[1] + dz * f];
}

export const bankPlan = {
  key: 'shiliupuNanshiBank', way: 495102640, top: 16.123,
  ring([a, b, c, d, e, f]: Plan): Plan {
    const sw = along(a, b, .94), nw = along(f, e, 1.037);
    const south = along(b, a, 2.817), east = along(b, c, 2.817);
    return [sw, nw, e, d, c, east, south];
  },
};
export const renjiPlan = {
  key: 'shiliupuRenji', way: 495101833, top: 12.864,
  ring([a, b, c, d]: Plan): Plan {
    const sw = along(d, c, 1.938), nw = along(along(a, b, 1.61), sw, .183);
    return [nw, along(b, a, .599), along(b, c, .488), c, sw];
  },
};
export const lianyiPlan = {
  key: 'shiliupuLianyi', way: 495101843, top: 14.74,
  ring([a, b, c, d]: Plan): Plan {
    return [a, along(d, a, 1.337), along(c, b, .958), b];
  },
};

export function bindXiaodongmenGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const { key, way, top, ring } of [bankPlan, renjiPlan, lianyiPlan]) {
    if (!keys.has(key)) continue;
    const index = ground.findIndex(p => p.kind === 'building' && p.id === 'way/' + way);
    if (index < 0) continue;
    const lot = ground[index], points = ring(lot.points);
    ground[index] = { ...lot, id: 'xiaodongmen-building-' + way, points: [...points, points[0]],
      minHeight: -1.074, height: top - .65 };
  }
}
