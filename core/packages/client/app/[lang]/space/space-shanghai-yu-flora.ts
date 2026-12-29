import { frame, type Finish, type P, type V, type YuKit } from './space-shanghai-yu-kit';

const turn = Math.PI * 2;
type Random = () => number;
type Species = 'pine' | 'maple' | 'willow' | 'ginkgo' | 'camphor' | 'bamboo';

// Each plant has its own sequence. Neighbouring objects, the order of the
// gardens and the order in which detail tiles load must not move its limbs.
function source(seed: number): Random {
  let state = Math.imul(Math.round(seed * 65537), 0x45d9f3b);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function along(p: V, angle: number, reach: number, rise: number, side = 0): V {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [p[0] + c * reach - s * side, p[1] + rise, p[2] + s * reach + c * side];
}

function mix(a: V, b: V, t: number): V {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Broken ledges along the water. The receding foot leaves a dark band
// below the lip at ordinary water level, even when the sun is low.
function bankStone(k: YuKit, [x, y, z]: V, [w, h, d]: V, rand: Random) {
  const n = 9, phase = rand() * turn, slope = rand() * .62 - .31;
  const foot: V[] = [], belt: V[] = [], edge: V[] = [], crest: V[] = [];
  const bottom: V = [x, y - h, z], top: V = [x + w * slope, y + h, z + d * (rand() - .5) * .53];
  const ledge = -.17 + rand() * .59, joint = Math.floor(rand() * n);
  for (let i = 0; i < n; i++) {
    const a = phase + (i + rand() * .39) * turn / n;
    const seam = i === joint || (i + 5) % n === joint;
    const level = ledge + slope * Math.cos(a) + rand() * .14;
    const p = (r: number, t: number, twist: number): V => {
      const u = Math.cos(a + twist), v = Math.sin(a + twist);
      const distance = r / Math.max(.8, Math.abs(u), Math.abs(v));
      return [x + w * u * distance, y + h * t, z + d * v * distance];
    };
    foot.push(p(.65 + rand() * .24, -.96 + rand() * .17, -.09));
    belt.push(p((seam ? .4 : .62) + rand() * .26, level - .14 - rand() * .13, 0));
    edge.push(p((seam ? .58 : .85) + rand() * .15, level, .03));
    crest.push(p(.39 + rand() * .36, level + (.98 - level) * (seam ? .23 : .56 + rand() * .39), .1));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.tri('rockDark', bottom, foot[i], foot[j]);
    k.quad(rand() < .64 ? 'rockDark' : 'rock', foot[i], belt[i], belt[j], foot[j]);
    k.quad('rockDark', belt[i], edge[i], edge[j], belt[j]);
    k.quad(i === joint ? 'rockDark' : 'rock', edge[i], crest[i], crest[j], edge[j]);
    k.tri(rand() < .31 ? 'rockLight' : 'rock', crest[i], top, crest[j]);
  }
}

// The two lips follow the same irregular web. A throat connects them
// through the body so that the negative shapes survive an orbit at eye level.
function tunnel(k: YuKit, front: V[], back: V[], rand: Random) {
  const mouth = (q: V[], side: number) => {
    const centre = mix(mix(q[0], q[1], .45 + rand() * .1), mix(q[3], q[2], .46 + rand() * .08), .4 + rand() * .18);
    const rim: V[] = [];
    for (let i = 0; i < 4; i++) {
      const sample = mix(q[i], q[(i + 1) % 4], .38 + rand() * .24);
      rim.push(mix(centre, q[i], .38 + rand() * .26), mix(centre, sample, .56 + rand() * .29));
    }
    const face = (m: Finish, a: V, b: V, c: V) => side > 0 ? k.tri(m, a, b, c) : k.tri(m, a, c, b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, m = rim[2 * i + 1];
      face('rock', q[i], q[j], m);
      face(i === 2 ? 'rockDark' : 'rock', q[i], m, rim[2 * i]);
      face(i === 0 ? 'rockLight' : 'rock', q[j], rim[2 * j], m);
    }
    return rim;
  };
  const near = mouth(front, 1), far = mouth(back, -1);
  const axis = mix(mix(near[0], far[0], .5), mix(near[4], far[4], .5), .5);
  const waist = near.map((p, i) => mix(axis, mix(p, far[i], .36 + rand() * .25), .65 + rand() * .27));
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const m = i < 2 && rand() > .35 ? 'rock' : 'rockDark';
    k.quad(m, near[i], near[j], waist[j], waist[i]);
    k.quad(m, waist[i], waist[j], far[j], far[i]);
  }
}

export function rock(k: YuKit, center: V, radii: V, seed: number, detail: 0 | 1 | 2 = 1): void {
  const rand = source(seed);
  if (detail === 0) return bankStone(k, center, radii, rand);
  // Bore across the thinner dimension. The narrow, twisted waist and the
  // stepped edges follow successive beds of limestone.
  const [w, h, d] = radii, across = w < d;
  const world = (u: number, v: number, t: number): V =>
    [center[0] + w * (across ? -t : u), center[1] + h * v, center[2] + d * (across ? u : t)];
  const tall = h > Math.max(w, d), nx = detail === 1 ? 3 : tall ? 4 : 5, ny = detail === 1 ? 3 : tall ? 6 : 4;
  const index = (i: number, j: number) => i + (nx + 1) * j;
  const near: V[] = [], far: V[] = [], seam: V[] = [];
  const lean = (rand() - .5) * .26, phase = rand() * turn;
  for (let j = 0; j <= ny; j++) {
    const y = 2 * j / ny - 1, waist = .7 + rand() * .18 - y * y * .22;
    const shift = lean * y + Math.sin(phase + j * 1.58) * .088;
    for (let i = 0; i <= nx; i++) {
      const x = 2 * i / nx - 1;
      const u = shift + waist * (x + (rand() - .5) * .54 / nx);
      const v = y * (.86 - .11 * x * x) + (rand() - .5) * .53 / ny;
      const depth = .93 - .39 * x * x - .3 * y * y;
      const lip = (sign: number) => world(u, v, sign * depth * (.57 + .5 * rand()));
      near.push(lip(1));
      far.push(lip(-1));
      const du = Math.abs(x) === 1 ? x * (.1 + rand() * .11) : 0;
      const dv = Math.abs(y) === 1 ? y * (.07 + rand() * .1) : 0;
      const foot = -1 + .06 * Math.max(0, Math.abs(x) - .35);
      seam.push(world(u + du, j === 0 ? foot : v + dv, (rand() - .5) * .21));
    }
  }
  // Preserve the caller's footprint even on a stone leaning into a path.
  const nodes = [...near, ...far, ...seam];
  for (let axis = 0; axis < 3; axis++) {
    let lo = Infinity, hi = -Infinity;
    for (const p of nodes) {
      lo = Math.min(lo, p[axis]);
      hi = Math.max(hi, p[axis]);
    }
    for (const p of nodes) p[axis] = center[axis] + ((p[axis] - lo) * 2 / (hi - lo) - 1) * radii[axis];
  }
  const rim = (a: number, b: number, m: Finish) => {
    k.quad(m, near[b], near[a], seam[a], seam[b]);
    k.quad(m, seam[b], seam[a], far[a], far[b]);
  };
  for (let i = 0; i < nx; i++) {
    rim(index(i, 0), index(i + 1, 0), 'rockDark');
    rim(index(i + 1, ny), index(i, ny), rand() < .3 ? 'moss' : 'rockLight');
  }
  for (let j = 0; j < ny; j++) {
    rim(index(0, j + 1), index(0, j), 'rock');
    rim(index(nx, j), index(nx, j + 1), 'rock');
  }
  // Alternate full apertures with blind pockets, preserving solid stone
  // at the foot. A pocket's apex is recessed towards the opposite face.
  const parity = rand() < .5 ? 0 : 1;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [index(i, j), index(i + 1, j), index(i + 1, j + 1), index(i, j + 1)];
    const a = q.map(n => near[n]), b = q.map(n => far[n]);
    const extra = detail === 2 && j > 0 && ((i === nx - 2 && j === ny - 2) || ((i + j) % 2 === parity && rand() < .47));
    if ((i === 1 && j === 1) || extra) {
      tunnel(k, a, b, rand);
      continue;
    }
    const face = (f: V[], opposite: V[], floor: number) => {
      if (rand() < .22 * detail) {
        const mid = (q: V[]) => mix(mix(q[0], q[2], .24 + .5 * rand()), mix(q[1], q[3], .3 + .4 * rand()), .53);
        const tip = mix(mid(f), mid(opposite), .16 + .21 * rand());
        for (let s = 0; s < 4; s++) k.tri(s === floor ? 'rockLight' : 'rockDark', f[s], f[(s + 1) % 4], tip);
      } else {
        const start = rand() > .5 ? 0 : 1;
        k.quad(rand() < .17 ? 'rockLight' : 'rock', f[start], f[start + 1], f[start + 2], f[(start + 3) % 4]);
      }
    };
    face(a, b, 0);
    face(b.reverse(), a, 2);
  }
}

function unit(x: number, y: number, z: number): V {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function normal([x, y, z]: V, [u, v, w]: V): V {
  return unit(y * w - z * v, z * u - x * w, x * v - y * u);
}

// Transport the section down the branch. Adjacent bends share a ring, so
// the inside of a crook stays closed as the outer limb tapers to a twig.
function limb(k: YuKit, points: V[], radii: number[], n = 4) {
  // Insert Catmull-Rom half steps on the main axes only. Keep all the
  // branch attachment points fixed, including the old trees' cut stubs.
  if (points.length > 3 && n >= 6) {
    const fitted: V[] = [], widths: number[] = [];
    for (let i = 0; i < points.length; i++) {
      fitted.push(points[i]);
      widths.push(radii[i]);
      if (i + 1 === points.length) break;
      const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(i + 2, points.length - 1)];
      const value = (s: number) => (9 * (b[s] + c[s]) - a[s] - d[s]) / 16;
      fitted.push([value(0), value(1), value(2)]);
      widths.push((radii[i] + radii[i + 1]) / 2);
    }
    points = fitted;
    radii = widths;
  }
  let previous: V[] = [], axis: V = [1, 0, 0];
  for (let j = 0; j < points.length; j++) {
    const a = points[Math.max(0, j - 1)], b = points[Math.min(points.length - 1, j + 1)];
    const t = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (Math.abs(axis[0] * t[0] + axis[1] * t[1] + axis[2] * t[2]) > .995) {
      axis = Math.abs(t[2]) < .8 ? [0, 0, 1] : [0, 1, 0];
    }
    const v = normal(t, axis), u = normal(v, t), c = points[j];
    axis = u;
    const ring: V[] = [];
    for (let i = 0; i < n; i++) {
      const theta = turn * i / n + j * .054;
      const r = radii[j] * (1 + (n >= 12 ? .081 : .036) * Math.cos(i * 2.95 + .28 * j));
      const x = r * Math.cos(theta), y = r * Math.sin(theta);
      ring.push([c[0] + x * u[0] + y * v[0], c[1] + x * u[1] + y * v[1], c[2] + x * u[2] + y * v[2]]);
    }
    if (j > 0) for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      k.quad(n >= 12 && i % 7 === 1 ? 'rockDark' : 'bark', previous[i], previous[next], ring[next], ring[i]);
    }
    if (j === 0 || j === points.length - 1) for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      if (j === 0) k.tri('bark', c, ring[next], ring[i]);
      else k.tri('bark', c, ring[i], ring[next]);
    }
    previous = ring;
  }
}

type Foliage = 'leaf' | 'pine' | 'bamboo';

// The atlas stem follows the actual growth axis, even for hanging willow
// shoots. Roll leaves around that axis so no camera sees a row of edges.
function shoot(k: YuKit, m: Foliage, p: V, q: V, width: number, roll: number) {
  const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2];
  const t = Math.atan2(z, x), slope = Math.atan2(y, Math.hypot(x, z));
  // A very short axial shoot still has slender leaves. Capping its breadth
  // also keeps the nearly horizontal parts of a pine from becoming blades.
  const breadth = Math.min(width, .76 * Math.hypot(x, y, z));
  const offset = (c: V, scale: number) => along(c, t, -scale * Math.sin(slope) * Math.sin(roll),
    scale * Math.cos(slope) * Math.sin(roll), scale * Math.cos(roll));
  k.spray(m, offset(p, -.38 * breadth), offset(q, -.5 * breadth), offset(q, .5 * breadth), offset(p, .38 * breadth));
}

// Only the deep leaves are opaque. Overlapping tufts give a continuous
// shadow and a fallback silhouette if the fine branches have faded out.
function tuft(k: YuKit, p: V, a: number, w: number, d: number, h: number, m: Foliage, rand: Random) {
  const upper = along(p, a, -.23 * w, h * .59, d * .098);
  const lower = along(p, a, -.14 * w, -h * .31, -.14 * d);
  const phase = rand() * turn;
  const rim = Array.from({ length: 7 }, (_, i) => {
    const t = phase + (i + .41 * rand()) * turn / 7;
    const r = .67 + .43 * rand();
    return along(p, a, r * Math.cos(t) * w, h * (.46 * rand() - .11), r * Math.sin(t) * d);
  });
  for (let i = 0; i < rim.length; i++) {
    const next = rim[(i + 1) % rim.length];
    k.tri(m === 'bamboo' ? 'leaf' : 'pine', lower, rim[i], next);
    k.tri(m, upper, next, rim[i]);
  }
}

function spray(k: YuKit, p: V, a: number, w: number, d: number, h: number, m: Foliage, sourceRand: Random,
  density: 3 | 4 | 5 | 6 | 7, conifer = false) {
  const rand = source(sourceRand() * 32768);
  const clusters = density < 5 ? 2 : density === 7 ? 4 : 3;
  const phase = rand() * turn;
  tuft(k, p, a, .59 * w, .57 * d, .64 * h, m, rand);
  for (let i = 1; i < clusters; i++) {
    const t = phase + i * 2.4;
    const centre = along(p, a, Math.cos(t) * w * .39, (.062 + rand() * .18) * h, Math.sin(t) * d * .34);
    tuft(k, centre, a + t, .44 * w, .41 * d, .48 * h, m, rand);
  }
  // Distribute stems over the lower skirt and upper dome. Outer groups
  // lean away from the branch. Inner shoots rise through the canopy.
  const count = density === 3 ? 22 : density === 4 ? 34 : 46 + (density - 5) * 9;
  for (let i = 0; i < count; i++) {
    const angle = 2.4 * i + phase + .48 * rand(), rise = (i + rand()) / count;
    const radius = (.88 + .33 * rand()) * Math.sqrt(1 - .96 * rise ** 2);
    const x = w * Math.cos(angle), z = d * Math.sin(angle);
    const root = along(p, a, .18 * x, h * (.15 * rand() - .072), .21 * z);
    const end = along(p, a, x * radius, h * (rise * 1.09 - .31 + rand() * .129), z * radius);
    const width = (conifer ? .44 : .56) * (w + d) * (.39 + rand() * .29);
    const roll = (rand() - .5) * (conifer ? 1.37 : 2.89);
    const tone = i % 7 === 0 && m !== 'leaf' ? 'leaf' : m;
    shoot(k, tone, root, end, width, roll);
  }
}

export function shrub(k: YuKit, base: V, h: number, spread: number, seed: number): void {
  const rand = source(seed), a = turn * rand(), r = spread / 2;
  const leaf = rand() < .32 ? 'pine' : 'leaf';
  const heart = along(base, a, 0, .265 * h);
  k.beam('bark', base, heart, r * .16, 4);
  spray(k, heart, a, .94 * r, .8 * r, .89 * h, leaf, rand, 5);
}

function pine(k: YuKit, base: V, h: number, r: number, rand: Random) {
  const a = turn * rand(), curl = rand() > .5 ? 1 : -1;
  const width = Math.min(.039 * h, .095 * r);
  const trunk = [
    base,
    along(base, a, .09 * r, .15 * h, -.06 * r * curl),
    along(base, a, .18 * r, .32 * h, .04 * r * curl),
    along(base, a, -.04 * r, .48 * h, .12 * r * curl),
    along(base, a, .12 * r, .68 * h, .04 * r * curl),
    along(base, a, .19 * r, .82 * h, -.09 * r * curl),
    along(base, a, .12 * r, .91 * h, -.07 * r * curl),
  ];
  limb(k, trunk, [1.39, 1, .86, .62, .41, .24, .08].map(t => t * width), 8);
  // Long lowest branch, then alternating shorter shelves. A second spray
  // grows from the wrist, beside and a little above the first one.
  for (let i = 0; i < 7; i++) {
    const j = 1 + Math.floor(i / 2), foot = mix(trunk[j], trunk[j + 1], .68 + .27 * (i % 2));
    const t = a + Math.PI + (i * 2.43 + rand() * .36) * curl;
    const reach = r * (.63 - .05 * i + .081 * rand());
    const tip = along(base, t, reach, h * (.38 + .078 * i + rand() * .035));
    const elbow = along(foot, t, reach * .45, (tip[1] - foot[1]) * .52, .068 * curl * r);
    const w = width * (.46 - .036 * i);
    const wrist = along(mix(elbow, tip, .62), t, .037 * r, -.038 * h, -.036 * r * curl);
    limb(k, [foot, elbow, wrist, tip], [w, w * .72, w * .46, w * .17], 5);
    const next = t + (i % 2 ? .92 : -.95) * curl;
    const fork = along(elbow, next, reach * .31, tip[1] - elbow[1] + h * .045);
    k.beam('bark', elbow, fork, w * .74, 4);
    const size = r * (.39 + rand() * .061 - .012 * i);
    spray(k, tip, t, size, size * 1.19, h * (.101 + .04 * rand()), 'pine', rand, 5, true);
    spray(k, fork, next, size * .86, size * .92, .092 * h, i % 3 === 1 ? 'leaf' : 'pine', rand, 3, true);
    for (let j = 0; j < 7; j++) {
      const foot = mix(elbow, wrist, j / 7);
      const end = along(foot, t + (j % 2 ? .99 : -.93), size * (.46 + rand() * .32), h * (.043 + .047 * rand()));
      shoot(k, 'pine', foot, end, size * .43, 1.43 * rand() - .69);
    }
  }
  spray(k, trunk[6], a, .41 * r, .37 * r, .108 * h, 'pine', rand, 6, true);
}

// Branchlets arch out over the water and descend on different planes.
// The slender core continues into the last spray of pendant leaves.
function hanging(k: YuKit, root: V, t: number, h: number, r: number, rand: Random) {
  const drop = h * (.23 + .25 * rand()), reach = r * (.22 + .26 * rand());
  const sway = (rand() - .5) * r * .24, width = r * (.025 + .039 * rand());
  const shoulder = along(root, t, reach * .71, -.067 * drop);
  const elbow = along(root, t, reach, -.32 * drop, .53 * sway);
  const end = along(root, t, reach * .97, -.78 * drop, sway);
  k.line('grass', [root, shoulder, elbow, end], Math.min(.016, .0017 * h), 3);
  const m = rand() < .52 ? 'bamboo' : 'leaf';
  const tip = along(end, t + .67, r * .048, -.22 * drop);
  shoot(k, m, root, elbow, width * 1.68, rand() * 2.4);
  shoot(k, m, elbow, tip, width * .77, rand() * 2.4);
  for (let i = 0; i < 6; i++) {
    const p = i < 3 ? mix(shoulder, elbow, i * .34) : mix(elbow, end, (i - 3) * .397);
    const a = t + (i % 2 ? 1.36 : -1.27) + rand() * .68;
    const q = along(p, a, r * (.06 + .164 * rand()), -drop * (.17 + .35 * rand()));
    shoot(k, i % 3 ? m : 'bamboo', p, q, width * (.78 + rand() * .62), rand() * 3.12);
  }
}

function broadleaf(k: YuKit, base: V, h: number, r: number, kind: Species, rand: Random) {
  const a = turn * rand(), maple = kind === 'maple', willow = kind === 'willow', fan = kind === 'ginkgo';
  const bend = r * (fan ? .035 : maple ? .14 : .095), low = maple ? .23 : fan ? .38 : .32;
  const root = Math.min(h * (willow ? .029 : .025), r * .078);
  const trunk = [base, along(base, a, bend, h * low * .57), along(base, a, bend * 1.55, h * low),
    along(base, a, bend * .73, h * .49, -.62 * bend), along(base, a, -.48 * bend, h * .69), along(base, a, .52 * bend, h * .83)];
  limb(k, trunk, [1.36, 1, .86, .59, .38, .14].map(v => v * root), 9);
  for (let i = 0; i < 5; i++) {
    const s = a + i * turn / 5 + rand() * .36;
    const foot = along(base, s, 1.24 * root, root * .56);
    const tip = along(base, s + .24, root * (1.9 + rand() * .91), -.14 * root);
    limb(k, [mix(base, trunk[1], .26), foot, tip], [.59 * root, .37 * root, .093 * root]);
  }
  const crown = (i: number): Foliage => fan ? (i % 3 ? 'bamboo' : 'leaf')
    : willow ? 'leaf' : maple ? (i % 3 ? 'leaf' : 'bamboo') : (i % 4 ? 'leaf' : 'pine');
  for (let i = 0; i < 8; i++) {
    const j = 2 + Math.floor(i / 3);
    const fork = mix(trunk[j], trunk[j + 1], .28 * (i % 3));
    const t = a + i * 2.398 + .46 * rand();
    const reach = r * (.62 + .08 * rand() - (fan ? .038 : .026) * i);
    const rise = willow ? .577 + .024 * i : (fan ? .53 : .44) + i * (fan ? .036 : .049);
    const tip = along(base, t, reach, h * (rise + .048 * rand()));
    const wrist = along(mix(fork, tip, .53), t, 0, h * (willow ? .088 : -.026), r * (.21 * rand() - .105));
    const crook = along(mix(wrist, tip, .59), t, 0, h * (willow ? .021 : .006), r * (.11 * rand() - .055));
    const s = root * (.51 - .041 * i);
    limb(k, [fork, wrist, crook, tip], [s, .66 * s, .38 * s, .145 * s]);
    const w = (.35 + rand() * .084) * r;
    const height = h * (willow ? .186 : maple ? .191 : .225);
    spray(k, tip, t, w, 1.23 * w, height, crown(i), rand, willow ? 4 : 5);
    for (let j = 0; j < 7; j++) {
      const p = mix(wrist, tip, .1 + .129 * j);
      const angle = t + (j % 2 ? 1.29 : -1.13) + rand() * .48;
      const q = along(p, angle, (.41 + .57 * rand()) * w, height * (.54 * rand() - .17));
      shoot(k, crown(i + 1), p, q, .45 * w, 2.96 * rand());
    }
    if (willow) {
      for (let p = 0; p < 5; p++) {
        const az = t + (p - 2) * .78 + rand() * .38;
        hanging(k, mix(crook, tip, p === 2 ? 1 : .31 + rand() * .63), az, h, r, rand);
      }
    } else if (i < 6) {
      const next = t + (i % 2 ? 1.08 : -1.16);
      const end = along(wrist, next, r * .32, .054 * h);
      const branch = along(mix(wrist, end, .62), next, 0, -.027 * h, .04 * r);
      limb(k, [wrist, branch, end], [.4 * s, .26 * s, .12 * s], 3);
      spray(k, end, next, .34 * r, .33 * r, .81 * height, crown(i + 2), rand, 3);
    }
  }
  spray(k, trunk[5], a, .55 * r, .58 * r, .209 * h, crown(1), rand, 6);
}

function bamboo(k: YuKit, base: V, h: number, r: number, rand: Random) {
  const a = rand() * turn;
  for (let i = 0; i < 5; i++) {
    const t = a + 2.4 * i, height = h * (i ? .64 + .28 * rand() : .93);
    const start = along(base, t, i ? .29 * r : 0, 0);
    const end = along(start, t, (i ? .24 : .08) * r, height);
    const w = Math.min(h * .013, .044);
    k.beam(i % 2 ? 'grass' : 'bamboo', start, end, w, 5);
    for (let j = 1; j <= 7; j++) {
      const p = mix(start, end, j / 7);
      if (j < 7) k.beam('leaf', p, mix(p, end, .21 * w / (end[1] - p[1])), w * 1.23, 4);
      if (j < 3) continue;
      const q = a + j * 2.71 + i * .83, reach = r * (.34 + rand() * .12);
      const tip = along(p, q, reach * .74, .049 * h);
      k.beam('grass', p, tip, .28 * w, 3);
      for (let s = -4; s <= 4; s++) {
        const axis = q + s * .36, fork = mix(p, tip, 1 - Math.abs(s) * .17);
        const leaf = along(fork, axis, reach * (.47 + rand() * .49), h * (.084 * rand() - .064));
        shoot(k, s % 2 ? 'leaf' : 'bamboo', fork, leaf, reach * (.28 + .24 * rand()), 2.74 * rand());
        if (s % 2 === 0) {
          const vein = along(mix(fork, leaf, .48), axis, 0, h * .009);
          k.quad('leaf', fork, along(vein, axis, 0, 0, -.027 * reach), leaf, along(vein, axis, 0, 0, .027 * reach));
        }
      }
    }
  }
}

export function tree(k: YuKit, base: V, h: number, spread: number, kind: Species, seed: number): void {
  const rand = source(seed);
  if (kind === 'bamboo') bamboo(k, base, h, spread / 2, rand);
  else if (kind === 'pine') pine(k, base, h, spread / 2, rand);
  else broadleaf(k, base, h, spread / 2, kind, rand);
}

// The forecourt has two freestanding stone enclosures. Each side is a
// slab with a pierced lozenge, lifted slightly clear of the paving.
function surround(k: YuKit, base: V, r: number) {
  const half = r * Math.sin(Math.PI / 8), distance = r * Math.cos(Math.PI / 8);
  const phi = -.066;
  const corner = (i: number, d: number) => along(base, phi + (i + .5) * Math.PI / 4, d, 0);
  k.slab('moss', Array.from({ length: 8 }, (_, i): P => {
    const [x, , z] = corner(i, r - .035);
    return [x, z];
  }), base[1] - .028, .107);
  for (let i = 0; i < 8; i++) {
    const t = phi + i * Math.PI / 4;
    const [x, y, z] = along(base, t, distance, 0);
    const f = frame(x, z, t - Math.PI / 2, y);
    const w = half - .054, bottom = .201, top = .775, middle = .488;
    const border = (d: number) => [f(-w, bottom, d), f(w, bottom, d), f(w, top, d), f(-w, top, d)];
    const hole = (d: number, scale: number) => [f(0, middle - .091 * scale, d), f(.46 * w * scale, middle, d),
      f(0, middle + .091 * scale, d), f(-.46 * w * scale, middle, d)];
    const outside = border(.051), inside = border(-.051);
    const front = hole(.051, 1.12), lip = hole(.038, 1), back = hole(-.051, 1);
    for (let j = 0; j < 4; j++) {
      const l = (j + 1) % 4;
      // Split at the nearer vertex of the diamond. The other diagonal
      // would run across the opening on the long sides.
      k.quad('marble', outside[l], front[l], front[j], outside[j]);
      k.quad('stone', inside[l], inside[j], back[j], back[l]);
      k.quad('marble', front[j], front[l], lip[l], lip[j]);
      k.quad('stone', lip[j], lip[l], back[l], back[j]);
      k.quad('stone', outside[l], outside[j], inside[j], inside[l]);
    }
    k.panel('stone', f, [0, .054, 0], [2 * w, .123, .165]);
    k.panel('marble', f, [0, .197, 0], [2 * w, .054, .128]);
    k.panel('marble', f, [0, .778, 0], [2 * w, .055, .128]);
    const post = corner(i, r);
    k.box('marble', along(post, 0, 0, .438), [.154, .912, .154], t);
    k.box('stone', along(post, 0, 0, .873), [.172, .044, .172], t);
    k.box('marble', along(post, 0, 0, .963), [.18, .143, .18], t);
  }
}

type Bough = [joint: number, bearing: number, reach: number, tipHeight: number, radius: number];

// Individual, old trees on the south side of Wanhua Tower. Reserve the
// northern sector for the upper crown, which clears the raised eaves.
function veteran(k: YuKit, base: V, ginkgo: boolean) {
  const rand = source(ginkgo ? 21673 : 18342);
  const f = frame(base[0], base[2], 0, base[1]);
  const trunk = ginkgo ? [
    f(0, .02, 0), f(0, .39, 0), f(-.04, 1.65, .02), f(-.13, 3.45, .09),
    f(-.25, 5.71, .19), f(-.11, 7.83, .3), f(.11, 9.18, .15), f(-.27, 11.17, .18),
    f(-.45, 13.35, -.13), f(-.05, 15.46, -.41), f(-.29, 17.27, -.1), f(.12, 19.58, .05),
  ] : [
    f(0, .02, 0), f(0, .36, 0), f(.045, 1.68, -.035), f(.13, 2.4, -.04),
    f(.15, 3.53, .12), f(.28, 5.04, .23), f(.18, 6.69, .14), f(.54, 8.25, .18),
    f(.57, 9.88, .09), f(.38, 11.12, -.16),
  ];
  const radius = ginkgo ? [.56, .465, .409, .39, .371, .33, .294, .25, .209, .136, .087, .034]
    : [.388, .34, .3, .271, .224, .193, .164, .103, .067, .036];
  limb(k, trunk, radius, ginkgo ? 24 : 16);
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4 + rand() * .37;
    const foot = along(trunk[1], t, radius[1] * .75, .19);
    const knee = along(base, t, radius[0] + .024, .18);
    const root = along(base, t + .15, .7 + rand() * .13, .052);
    limb(k, [foot, knee, root], [.105, .084, .029], 5);
  }
  if (ginkgo) {
    // Pruned knots down the clear bole, visible from the west pavilion.
    for (const [at, t] of [[2, .28], [3, 1.27], [4, 2.95]]) {
      const cut = along(trunk[at], t, radius[at] + .126, .186);
      limb(k, [trunk[at], mix(trunk[at], cut, .72), cut], [.18, .153, .104], 9);
    }
  }
  const limbs: Bough[] = ginkgo ? [
    [4, 19, 4.62, 9.1, .228], [5, 156, 5.05, 10.33, .199], [5, 89, 4.9, 11.76, .165],
    [6, 2, 4.92, 12.67, .155], [7, 213, 4.82, 13.9, .18], [7, 301, 4.95, 14.16, .173],
    [8, 118, 4.85, 15.44, .13], [8, 28, 4.73, 16.1, .15], [8, 252, 4.48, 16.94, .139],
    [9, 178, 3.88, 17.61, .113], [9, 320, 3.31, 18.17, .101], [10, 64, 2.58, 19.09, .068],
  ] : [
    [3, 23, 2.49, 4.63, .158], [4, 162, 3, 4.74, .146], [4, 91, 2.61, 5.32, .122],
    [5, 192, 2.63, 6.36, .13], [5, 356, 2.24, 6.9, .106], [6, 51, 2.35, 7.52, .123],
    [6, 142, 2.73, 8.08, .119], [7, 213, 2.35, 9.11, .077], [7, 347, 1.84, 9.78, .069],
    [8, 105, 1.76, 10.49, .061], [8, 262, 1.54, 11.21, .052],
  ];
  const size = ginkgo ? 1.55 : 1.19;
  // Keep the smaller offshoots out in front of the tiled roof, allowing
  // the old ginkgo to extend back over the ridge only above the second floor.
  const shootTip = (p: V): V => {
    const z = p[1] - base[1] < 10.7 ? Math.max(p[2], base[2] - .78) : p[2];
    const y = Math.min(p[1], base[1] + (ginkgo ? 19.57 : 11.14));
    return [p[0], y, z];
  };
  const cluster = (p: V, t: number, w: number) => {
    const tone = ginkgo ? (rand() > .19 ? 'bamboo' : 'leaf') : (rand() > .46 ? 'leaf' : 'pine');
    spray(k, p, t, w, w * 1.18, w * 1.18, tone, rand, 7);
  };
  for (const [j, bearing, reach, y, width] of limbs) {
    const start = trunk[j], t = bearing * Math.PI / 180;
    const end = along(base, t, reach, y);
    const side = (rand() - .5) * reach * .39;
    const elbow = along(mix(start, end, .38), t, 0, width * 2, side);
    const wrist = along(mix(start, end, .72), t, 0, -.17 * size, -.3 * side);
    limb(k, [start, elbow, wrist, end], [width, .82 * width, .53 * width, .19 * width], 7);
    cluster(end, t, size * (.86 + .17 * rand()));
    for (let i = 0; i < 3; i++) {
      const q = t + (i === 0 ? 1.36 : i === 1 ? -.99 : .78);
      const foot = i === 0 ? elbow : mix(elbow, wrist, i * .48);
      const kink = shootTip(along(foot, q, .54 * size, (.21 + rand() * .31) * size));
      const tip = shootTip(along(kink, q + rand() * .68 - .34, size * (.61 + .35 * rand()), size * (.41 + .65 * rand())));
      limb(k, [foot, kink, tip], [.39 * width, .29 * width, .093 * width], 5);
      const twig = shootTip(along(kink, q - 1.2, .64 * size, .49 * size));
      k.beam('bark', kink, twig, .23 * width);
      spray(k, twig, q, size * .55, size * .58, size * .63, ginkgo ? 'leaf' : 'pine', rand, 3);
      cluster(tip, q, size * (.57 + .27 * rand()));
    }
  }
  cluster(trunk[trunk.length - 1], 0, size);
}

export function flora(k: YuKit): void {
  // Looking north at way 428179912 the ginkgo stands on the left.
  // Both stone wells fit between footways 428186440 and 428179941.
  const west: V = [-1083.5, 0, 2650.7], east: V = [-1074.05, 0, 2651.25];
  surround(k, west, 1.02);
  surround(k, east, 1.22);
  veteran(k, west, true);
  veteran(k, east, false);
}
