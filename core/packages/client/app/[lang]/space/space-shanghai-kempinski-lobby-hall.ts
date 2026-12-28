import { pair, pi, type Finish, type Frame, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import type { Vec3 } from './space-state';

const { sin, cos } = Math;

// Three courses of light behind hanging drops. The offset drums wrap a
// pier in the foyer and hang free in the transverse elevator gallery.
export function drum(k: Lobby, f: Frame, radius: number, aspect: number, low: number,
  height: number, pier: boolean) {
  const { m } = k;
  const end = low + height, q = radius - .098;
  f.lathe(m.silk, 0, 0, [[q, low], [q + .039, low + .1],
    [q + .039, end - .082], [q, end]], 44, aspect);
  for (const h of [low + .035, end - .048]) {
    f.lathe(m.gold, 0, 0, [[radius, h - .023], [radius, h + .023]], 44, aspect);
  }
  for (const t of [.14, .493, .864]) {
    const y = low + t * height;
    f.lathe(m.light, 0, 0, [[radius - .041, y - .06], [radius - .039, y + .064]], 40, aspect);
  }
  const n = pier ? 76 : 88;
  for (let i = 0; i < n; ++i) {
    const a = 2 * pi * i / n;
    const x = radius * cos(a), z = radius * aspect * sin(a);
    const w = .039 - .013 * (i % 2);
    const h = low - .047 * (1 + sin(i * 2.057));
    const l: Vec3 = [x - w * sin(a), h, z + w * cos(a)];
    const r: Vec3 = [x + w * sin(a), h, z - w * cos(a)];
    const p: Vec3 = [x * 1.015, h - .057, z * 1.015];
    const up = ([u,, v]: Vec3): Vec3 => [u, end, v];
    f.quad(i % 4 ? m.crystal : m.light, l, p, up(p), up(l));
    f.quad(i % 7 ? m.crystal : m.beam, p, r, up(r), up(p));
  }
  const core = pier ? radius * .52 : radius * .27;
  f.lathe(m.light, 0, 0, [[core, low + .016], [q, low + .016]], 40, aspect);
  f.lathe(m.bronze, 0, 0, [[core, end], [core, low + .013]], 36, aspect);
  if (!pier) {
    f.disc(m.bronze, 0, end + .066, 0, radius, .142, radius, 36, aspect);
    f.rod(m.bronze, [0, end + .124, 0], [0, 6.064, 0], .093, .093, 8);
    f.disc(m.beam, 0, low + .132, 0, core, .036, core * 1.1, 20, aspect);
    f.lamp(0, low - .16, 0);
  } else {
    f.lathe(m.gold, 0, 0, [[q, end - .041], [q, 6.56]], 44, aspect);
    for (const s of pair) f.lamp(s * radius * .81, low - .165, 0);
  }
}

function pier(k: Lobby, f: Frame, lit: boolean) {
  const { m } = k;
  f.contact(.822);
  f.disc(m.bronze, 0, .116, 0, .822, .232, .822, 32);
  f.lathe(m.lacquer, 0, 0, [[.795, .203], [.795, 5.71]], 40);
  for (const h of [.23, 2.84, 4.84])
    f.lathe(m.trim, 0, 0, [[.801, h], [.801, h + .011]], 36);
  if (lit) {
    const a = -pi * .425;
    const sweep = -.054 - 2 * a;
    f.lathe(m.opal, 0, 0, [[.818, .247], [.818, 5.162]], 24, 1, a, sweep);
    for (let j = 0; j < 48; ++j) {
      const t = a + sweep * (j + .5) / 48;
      const line = (s: number, y: number): Vec3 => [.821 * sin(s), y, .821 * cos(s)];
      f.quad(m.veil, line(t, .247), line(t + .006, .247), line(t + .006, 5.16), line(t, 5.16));
    }
    for (let i = 1; i < 6; i++) {
      const h = .238 + i * .757;
      f.lathe(m.trim, 0, 0, [[.824, h], [.824, h + .014]], 22, 1, a, -.054 - 2 * a);
    }
    for (const sign of pair) {
      const x = sign * .8;
      f.rod(m.gold, [x, .2, .19], [x, 5.08, .19], .046);
    }
  }
  drum(k, f.at(lit ? -.215 : .16, 0, .18), 1.56, .854, 4.884, 1.566, true);
}

// Curves in plan are laid in strips, with a shallow vertical reveal on
// each side. The visible floor inlays follow the same changing radius.
function band(f: Frame, material: Finish, points: Vec3[], width: number, ceiling = false) {
  let old: Vec3[] = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y, z] = points[i];
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const t = Math.atan2(b[2] - a[2], b[0] - a[0]);
    const next = pair.map((s): Vec3 => [x - s * width * .5 * sin(t), y, z + s * width * .5 * cos(t)]);
    if (i) {
      if (ceiling) f.quad(material, old[0], next[0], next[1], old[1]);
      else f.quad(material, old[1], next[1], next[0], old[0]);
    }
    old = next;
  }
}

function coves(k: Lobby) {
  const { m, frame } = k, f = frame();
  for (let row = 0; row < 14; row++) {
    const z = -1.157 - row * 2.411, length = row < 3 ? 43.2 : 25.72;
    const n = row < 3 ? 44 : 28;
    const pts: Vec3[] = [];
    for (let j = 0; j <= n; j++) {
      const x = -23.4 + length * j / n;
      const w = z + .634 * sin(.486 * x + row * .467) + .213 * cos(.806 * x + .34);
      pts.push([x, 6.413, w]);
      if (j > 0 && j < n && j % 2 === 0) {
        const t = j % 4;
        const r = t ? .076 : .095;
        for (let l = 0; l < 7; l++) {
          const a = 2 * pi * l / 7, b = a + 2 * pi / 7;
          k.batch(m.beam).triangle(f.p(x, 6.399, w), f.p(x + r * cos(a), 6.399, w + r * sin(a)),
            f.p(x + r * cos(b), 6.399, w + r * sin(b)));
        }
      }
    }
    band(f, m.bronze, pts, .265, true);
    f.stroke(m.wood, pts.map(([x,, z]) => [x, 6.485, z]), .237, .132);
  }
  for (const [x, z, r, depth] of [[-8.656, -14.23, 3.4, 1.34], [-16.15, -24.88, 3.92, 1.13]]) {
    const loop = frame(x, z);
    loop.lathe(m.wood, 0, 0, [[r - .34, 6.55], [r - .34, 6.245],
      [r, 6.245], [r, 6.55]], 48, depth);
    loop.lathe(m.light, 0, 0, [[r - .35, 6.391], [r - .35, 6.297]], 48, depth);
  }
}

type Dye = [x: number, z: number, value: number];
function split(poly: Dye[], level: number, keep: number): Dye[] {
  const out: Dye[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a[2] - level) * keep >= 0) out.push(a);
    if ((a[2] - level) * (b[2] - level) < 0) {
      const t = (level - a[2]) / (b[2] - a[2]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, level]);
    }
  }
  return out;
}

// Interpolate neighbouring dyes across each triangle. The contour between
// two wools is shared exactly, so the whole pile is one continuous surface.
function carpet(k: Lobby, f: Frame, oval: boolean) {
  const { m } = k;
  const rings = 8, sectors = 42;
  const y = .014;
  const cuts: [number, Finish][] = [[-.87, m.indigo], [-.04, m.azure], [.79, m.mist],
    [1.42, m.ecru], [20, m.straw]];
  function dye(u: number, w: number): Dye {
    const a = u * (oval ? 1.65 : 1.279), b = w * (oval ? 1.72 : 1.331);
    const value = .74 * sin(1.62 * a + .79 * cos(1.704 * b)) + .83 * cos(b * 1.846 + sin(a * 2.3)) +
      .58 * sin(3.62 * a - .721 * b) + .377 * sin(3.379 * b + .97 * a) + .34 * cos(1.99 * a + b);
    return [u, w, value];
  }
  function patch(pts: Dye[]) {
    let poly = pts;
    for (const [cut, material] of cuts) {
      if (!poly.length) break;
      const fragment = split(poly, cut, -1);
      const xyz = ([x, z]: Dye) => f.p(x, y, z);
      for (let i = 2; i < fragment.length; i++) {
        const a = fragment[0], b = fragment[i - 1], c = fragment[i];
        if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < .000001) continue;
        k.batch(material).triangle(xyz(a), xyz(c), xyz(b));
      }
      poly = split(poly, cut, 1);
    }
  }
  if (!oval) {
    // Keep the sample spacing even across the long rug. Polar samples
    // in a rectangle give stretched triangles near the short edges.
    const rows = 49, cols = 17;
    let prev: Dye[] = [];
    const hem = ([x, z]: Dye, [u, v]: Dye) =>
      f.quad(m.taupe, [x, 0, z], [x, y, z], [u, y, v], [u, 0, v]);
    for (let i = 0; i <= rows; i++) {
      const z = (i / rows - .5) * 26.94;
      const radius = 2.138, end = Math.max(0, Math.abs(z) - 13.47 + radius);
      const w = 4.425 - radius + Math.sqrt(Math.max(0, radius * radius - end * end));
      const row = Array.from({ length: cols + 1 }, (_, j) => {
        const u = (j / cols - .5) * 2;
        const shift = j && j < cols && i && i < rows;
        return dye(w * u + (shift ? .141 * sin(i + j * 2.343) : 0), z + (shift ? .118 * cos(j + i * 2.77) : 0));
      });
      for (let j = 0; j < cols; ++j) {
        if (i) {
          patch([prev[j], prev[j + 1], row[j + 1]]);
          patch([prev[j], row[j + 1], row[j]]);
        }
        if (i === 0) hem(row[j], row[j + 1]);
        else if (i === rows) hem(row[j + 1], row[j]);
      }
      if (i) { hem(row[0], prev[0]); hem(prev[cols], row[cols]); }
      prev = row;
    }
    return;
  }
  let prev: Dye[] = [];
  const center = dye(0, 0);
  for (let i = 1; i <= rings; i++) {
    const row = Array.from({ length: sectors }, (_, j) => {
      const t = 2 * pi * j / sectors, r = i / rings;
      return dye(2.94 * cos(t) * r, 3.57 * sin(t) * r);
    });
    for (let j = 0; j < row.length; j++) {
      const a = (j + 1) % row.length;
      patch([i === 1 ? center : prev[j], row[j], row[a]]);
      if (i > 1) patch([prev[j], row[a], prev[a]]);
      if (i === rings) {
        const [x, z] = row[j], [u, v] = row[a];
        f.quad(m.taupe, [x, 0, z], [x, y, z], [u, y, v], [u, 0, v]);
      }
    }
    prev = row;
  }
}

export function atrium(k: Lobby) {
  const { frame, m } = k;
  carpet(k, frame(-8.713, -14.23), true);
  carpet(k, frame(-16.355, -17.693), false);
  for (const s of pair) for (const j of [0, 1, 2]) {
    const path: Vec3[] = [];
    for (let i = 0; i <= 74; ++i) {
      const z = -1.785 - i * .419;
      const dr = 1.37 * Math.cos((z + 14.23) * .391);
      path.push([-8.713 + s * (2.437 + dr + j * .49), .0052, z]);
    }
    band(frame(), m.cream, path, .116);
  }
  for (const x of [-4.49, -12.937]) {
    for (const z of [-8.547, -16.827, -25.22]) pier(k, frame(x, z, x > -5 ? 3.252 : .08), x > -5);
  }
  coves(k);
  const pin = frame(-8.713, -14.63);
  pin.disc(m.bronze, 0, 6.429, 0, .165, .262, .14, 12);
  pin.disc(m.beam, 0, 6.286, 0, .11, .035, .12, 12);
  pin.lamp(0, 6.205, 0);
}
