import type { Point } from './space-shanghai-block';
import { blend, levelEdge, type Lift } from './space-shanghai-loft';
import { axes, floorY, ground, hotel, pair, pi, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import type { Vec3 } from './space-state';

// The four openings share the podium's surveyed breaks. The three original
// bronze drums remain in the shell. The second opening is the passage beside
// the drums, with both leaves parked open under the illuminated header.
export function street(k: Lobby) {
  const { batch, m } = k;
  const wall = ground as unknown as Lift;
  const rail = hotel.trim.find(p => p.id === 'kh-entrance-transoms')!.lines[0] as Vec3[];
  const [x0, z0] = axes(...wall.base[4]), [x1, z1] = axes(...wall.base[5]);
  const mid = (x0 + x1) / 2, span = Math.hypot(x1 - x0, z1 - z0);
  const pass = k.frame(mid, (z0 + z1) / 2, Math.atan2(z1 - z0, x1 - x0));
  const rotors = hotel.parts.filter(p => p.id.startsWith('kh-lobby-door-')).map(q => {
    const center = q.base.reduce((sum, [x, z]) => sum + axes(x, z)[0] / q.base.length, 0);
    return [center - 1.57, center + 1.57];
  });
  if (rotors.length !== 3 || Math.abs(span - 4.663) > .01 ||
      wall.front.slice(0, 10).some(p => p[4] !== 'khLobby')) {
    throw new Error('Grand Kempinski street bays changed');
  }
  const glass = batch(m.pane), trim = batch(m.trim), gasket = batch(m.bronze);
  const gap = (x1 - x0) / 4;
  const portals = [...rotors, [mid - gap, mid + gap]];
  const head = 3.34;
  for (let i = 0; i < 10; i++) {
    const { a, b, c, d, out, panes } = levelEdge(wall, i);
    const left = axes(a[0], a[2])[0], right = axes(b[0], b[2])[0];
    const opening = portals.find(([u, v]) => u < right && v > left);
    if (!opening) {
      glass.quad(a, b, d, c);
      continue;
    }
    // Refit the original transom, spandrel and four upright positions. Only
    // posts over a door start at its head. The two end panes straddle drum 3.
    const lo = Math.max(0, (opening[0] - left) / (right - left));
    const hi = Math.min(1, (opening[1] - left) / (right - left));
    const high = (u: number, y: number) => blend(blend(a, b, u), blend(c, d, u), y / 7.52);
    glass.quad(high(0, head), high(1, head), d, c);
    trim.strut(out(c, .0594), out(d, .0594), .1503, 4, .06318);
    gasket.strut(out(high(0, 7.313), .019), out(high(1, 7.313), .019), .062, 4, .26);
    for (let j = 0; j < panes; j++) {
      const t = j / panes;
      const sill = t > lo + .0001 && t < hi - .0001 || t === 0 && lo === 0 ? head : 0;
      trim.strut(out(high(t, sill), .04797), out(high(t, 7.52), .04797), .073, 4, .1449);
    }
    for (const [u, v] of [[0, lo], [hi, 1]]) {
      if (v - u < .0001) continue;
      glass.quad(high(u, 0), high(v, 0), high(v, head), high(u, head));
      gasket.strut(blend(rail[i], rail[i + 1], u), blend(rail[i], rail[i + 1], v), .092, 4, .087);
      trim.strut(out(high(u, .285), .055), out(high(v, .285), .055), .092, 4, .112);
    }
    trim.strut(high(lo, head), high(hi, head), .18, 4, .135);
  }
  pass.box(m.bronze, 0, 2.947, -.058, span - .062, .304, .368);
  pass.box(m.gold, 0, 3.021, .133, span - .12, .025, .024);
  pass.box(m.light, 0, 2.786, -.022, 2.26, .02, .116);
  pass.box(m.lacquer, 0, 2.878, .153, .285, .067, .043);
  pass.box(m.gold, 0, .005, 0, 2.29, .01, .161);
  for (const side of pair) {
    const x = side * (span / 4 - .048), y = 1.394, door = pass.at(x, 0, -side * .483 * pi);
    pass.box(m.bronze, x, y, 0, .109, y * 2, .216);
    door.quad(m.pane, [0, .105, 0], [side * 1.053, .105, 0],
      [side * 1.053, 2.705, 0], [0, 2.705, 0]);
    for (const h of [.09, 2.708]) door.box(m.trim, side * .528, h, 0, 1.056, .127, .078);
    door.box(m.trim, side * 1.061, y, 0, .071, 2.742, .083);
    for (const sign of pair) {
      const u = side * .916, w = sign * .094;
      door.rod(m.gold, [u, .689, w], [u, 1.798, w], .037, .037, 8);
      for (const h of [.791, 1.719]) door.rod(m.gold, [u, h, 0], [u, h, w], .034);
    }
  }
  // Two inlaid runners span the curb and swing clearances.
  for (const side of pair) {
    pass.pad(m.gold, 1.415 * side - .026, 1.415 * side + .026, -2.23, 4.87, .006);
  }
  for (const [z, y] of [[2.63, .007], [-1.89, .009]]) {
    pass.box(m.indigo, 0, y, z, 2.48, .015, 1.08);
    for (const side of pair) pass.box(m.straw, 0, y + .01, z + side * .47, 2.36, .004, .024);
  }
}

export function slabs(k: Lobby) {
  const { m, frame } = k, f = frame();
  const plane = (pts: Point[]) => pts.map(([u, w]): Point => {
    const [x,, z] = f.p(u, 0, w);
    return [x, z];
  });
  const outline: Point[] = [
    [-25.71, 1.06], [-14.4, 1.06], [-14.4, 6.3], [20.21, 6.3],
    [20.21, 1.06], [20.83, 1.06], [20.83, -8.61], [2.82, -8.61],
    [2.82, -33.73], [-.22, -33.73], [-.22, -38.94], [16.02, -38.94],
    [16.02, -52.47], [-24.36, -52.47], [-24.36, -33.6], [-25.19, -33.6],
  ];
  k.g.extrude({ points: plane(outline) }, .009, floorY - .026, m.dark);
  // Cut the five fields at the cross-corridor and office return. Joints
  // reveal a continuous subfloor, including under the carpet and threshold.
  const field = (l: number, r: number, b: number, t: number, pitch: number, entry = false) => {
    const nx = Math.ceil((r - l) / pitch), nz = Math.ceil((t - b) / pitch);
    const w = (r - l) / nx, d = (t - b) / nz;
    for (let i = 0; i < nx; ++i) for (let j = 0; j < nz; ++j) {
      const x = l + i * w, z = b + j * d;
      f.pad(entry ? m.taupe : m.stone, x, x + w - .003, z, z + d - .003, 0);
    }
  };
  field(-25.3, 20.69, -8.61, 1.05, 1.12);
  field(-14.4, 20.21, 1.05, 6.3, 1.31, true);
  field(-24.53, 2.81, -33.7, -8.61, 1.07);
  field(-24.35, -.23, -38.94, -33.7, 1.23);
  field(-24.35, 16, -52.46, -38.94, 1.06);
  f.box(m.bronze, 2.905, -.043, 6.31, 34.61, .09, .036);
  // Follow the raked glass back to the perimeter of the ceiling rather
  // than letting the ceiling extend into the marquee.
  const wall = ground as unknown as Lift;
  const sky: Point[] = wall.base.slice(0, 11).map(([x, z], i) => {
    const [a, b] = wall.top![i];
    return [x + (a - x) * .903, z + (b - z) * .903];
  });
  k.g.extrude({ points: [...sky, ...plane(outline.slice(6))] }, 6.79, .12, m.milk);
  // At the lounge end the glass leans out by over four metres. Scribe
  // the triangular return to the raked pane at both jamb faces.
  const [a, b, c, d] = [...wall.base.slice(0, 2), ...wall.top!.slice(0, 2)]
    .map(([x, z]) => axes(x, z));
  const jamb = (x: number) => {
    // The two triangles of this pane meet on a-d. The sill and head
    // are not parallel, so the mullion also has a break on that line.
    const cut = (x - a[0]) / (d[0] - a[0]);
    const points = [0, cut * 7.52 - floorY, 6.56].map((h): Vec3 => {
      const r = (h + floorY) / 7.52;
      const [p, q] = r < cut ? [a, b] : [c, d];
      const dx = x - (a[0] + r * (d[0] - a[0]));
      return [x, h, a[1] + r * (d[1] - a[1]) + dx * (q[1] - p[1]) / (q[0] - p[0])];
    });
    for (let i = 1; i < points.length; i++) {
      const lo = points[i - 1], hi = points[i];
      f.quad(m.wood, [x, lo[1], .8], [x, hi[1], .8], hi, lo);
      f.rod(m.bronze, lo, hi, .078);
    }
    return points;
  };
  f.box(m.wood, -24.23, 3.28, -25.84, .42, 6.56, 53.28);
  const left = jamb(-24.44), right = jamb(-24.02);
  for (let i = 0; i < 2; i++) {
    const inset = ([x, y, z]: Vec3): Vec3 => [x, y, z - .021];
    f.quad(m.wood, inset(right[i]), inset(right[i + 1]), inset(left[i + 1]), inset(left[i]));
  }
  f.box(m.wood, 20.56, 3.28, -4.376, .38, 6.56, 8.415);
}
