import type { Point } from './space-shanghai-block';
import { blend, levelEdge, type Lift } from './space-shanghai-loft';
import { axes, floorY, ground, hotel, pair, pi, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import type { Vec3 } from './space-state';

// Keep the drum centres and fixed leaves of the original ground plan
// (Architecture Design Data Set 5, p. 121). The shell's bottom rails are
// below the lobby paving. Fit folded shoes to the glass, leaving both
// openings and the swept circle of the three rotating wings clear.
function drumJoinery(k: Lobby, door: Lift, cx: number, cz: number) {
  const { batch, m } = k;
  const cap = hotel.trim.find(t => t.id === door.id.replace('lobby-door', 'door-cap'))!;
  const radius = cap.size[0] / 2, top = cap.lines[0][0][1] + cap.size[1] / 2;
  const bottom = top - cap.size[1];
  // Match the fixed-glass cutoff in revolvingDoor, using the surveyed
  // entrance normal for its axis. The metal depths are estimates.
  const [nx, nz] = ground.front[7] as Lift['front'][number];
  const fixed = door.front.map(([x, z]) => Math.abs(nx * x + nz * z) <= .768);
  const n = door.base.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [x, z] = door.base[i];
    // Straight lengths of fascia stop at their own perpendicular cuts.
    // Close only the exposed wedge at each bend with a chamfered joint.
    const corner = (edge: number, y: number): Vec3 => {
      const [u, v] = door.front[edge];
      return [x + u * radius, y, z + v * radius];
    };
    const prev = (i + n - 1) % n;
    const a = corner(prev, bottom), b = corner(i, bottom);
    const c = corner(prev, top), d = corner(i, top);
    batch(m.trim).quad(a, c, d, b);
    batch(m.gold).triangle([x, top, z], d, c);
    batch(m.bronze).triangle([x, bottom, z], a, b);

    const at = (index: number, offset: number, y: number): Vec3 => {
      const [u, v] = door.base[index], f = offset / Math.hypot(u - cx, v - cz);
      return [u + (u - cx) * f, y, v + (v - cz) * f];
    };
    const fold = (mat: typeof m.trim, r0: number, y0: number, r1: number, y1: number) =>
      batch(mat).quad(at(i, r0, y0), at(i, r1, y1), at(j, r1, y1), at(j, r0, y0));
    fold(m.bronze, 0, bottom - .095, .043, bottom - .075);
    fold(m.gold, .043, bottom - .075, .043, bottom - .034);
    fold(m.trim, .043, bottom - .034, .069, bottom);
    if (!fixed[i]) continue;
    fold(m.bronze, .065, floorY, .065, floorY + .107);
    fold(m.gold, .065, floorY + .107, .041, floorY + .139);
    fold(m.trim, .041, floorY + .139, -.016, floorY + .139);
    fold(m.bronze, -.016, floorY + .139, -.016, floorY);
    for (const end of [i, j]) {
      if (end === i ? fixed[prev] : fixed[j]) continue;
      const edge = [at(end, -.016, floorY), at(end, .065, floorY),
        at(end, .065, floorY + .107), at(end, .041, floorY + .139), at(end, -.016, floorY + .139)];
      if (end === i) edge.reverse();
      for (let t = 1; t < 4; t++) batch(m.trim).triangle(edge[0], edge[t], edge[t + 1]);
    }
    // The shell supplies a stile only at the start of each fixed pane.
    if (!fixed[j]) {
      batch(m.trim).strut(at(j, .024, floorY), at(j, .024, door.y[1] - .344), .082, 8);
    }
  }
}

// The existing octagonal light barrels are open on the underside and
// stop short of the canopy. Seat each one against the soffit and finish
// its lower lip with a recessed lens, without adding any light sources.
function marqueeLights({ batch, m }: Lobby) {
  const lights = hotel.trim.find(t => t.id === 'kh-marquee-dots')!;
  const ceiling = hotel.parts.find(p => p.id === 'kh-marquee')!.y[0];
  const r = lights.size[0] / 2;
  for (const [[x, top, z], [, bottom]] of lights.lines) {
    const rim = (i: number, radius: number, y: number): Vec3 =>
      [x + radius * Math.cos(i * pi / 4), y, z + radius * Math.sin(i * pi / 4)];
    const lens = bottom + .016;
    for (let i = 0; i < 8; i++) {
      const j = i + 1;
      batch(m.bronze).quad(rim(i, r, top), rim(i, r + .036, ceiling),
        rim(j, r + .036, ceiling), rim(j, r, top));
      const a = rim(i, r - .019, lens), b = rim(j, r - .019, lens);
      batch(m.gold).quad(rim(i, r, bottom), rim(j, r, bottom), b, a);
      batch(m.beam).triangle([x, lens, z], a, b);
    }
  }
}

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
  marqueeLights(k);
  const rotors = hotel.parts.filter(p => p.id.startsWith('kh-lobby-door-')).map(q => {
    const [cx, cz] = q.base.reduce(([u, v], [x, z]) =>
      [u + x / q.base.length, v + z / q.base.length], [0, 0]);
    drumJoinery(k, q as unknown as Lift, cx, cz);
    const center = axes(cx, cz)[0];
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
