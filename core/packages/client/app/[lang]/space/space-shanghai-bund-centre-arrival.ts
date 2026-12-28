import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { east, floor, north, pi, podium, signs, south, type Kit } from './space-shanghai-bund-centre-kit';
import type { Vec3 } from './space-state';

// Stacked bilingual lettering under the cast bronze flower at the entrance
// and over the low bench opposite the outer doors.
export function insignia(k: Kit, f: Face, u: number, bottom: number, out: number, w: number) {
  const { m, sign } = k;
  sign(m.black, f, '外滩中心', [u, bottom + w * .094, out], .858 * w, .178 * w);
  sign(m.black, f, 'CENTER', [u, bottom + w * .297, out], .917 * w, .115 * w);
  sign(m.black, f, 'BUND', [u, bottom + w * .479, out], .884 * w, .125 * w);
  for (let i = -2; i <= 2; i++) {
    const x = i * .138;
    const t = 1.274 - .135 * Math.abs(i);
    const pt = (a: number, b: number, depth = 0) => f(u + a * w, bottom + b * w, out + depth * w);
    for (const s of signs) {
      const flare = x + i * .065 + s * .055;
      const path = [pt(x + .056 * s, .66), pt(x + .056 * s, .867 - .044 * Math.abs(i)),
        pt(x + .067 * s + .028 * i, .944 - .053 * Math.abs(i)),
        pt(flare, t - .114), pt(x + i * .104, t)];
      m.bronze.chain(path, .033 * w, 4, false, .069 * w);
      m.gold.chain(path.map(([px, py, pz]) => [px, py, pz + .031 * w]), .0092 * w);
    }
  }
}

function glazedCanopy(k: Kit) {
  const { m, box, sheet } = k;
  // Eight curved cantilevers project across the drop-off lane. The head
  // and the tilted glazing share the same elliptical leading edge.
  const rx = 8.12, rz = 9.44, base = 29.49;
  const surface = (x: number, d: number, lift = 0): Vec3 => [x, 9.31 + d * .087 + lift, base + d];
  const edge = (x: number) => rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
  const perimeter: Vec3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = pi * i / 32, x = -rx * Math.cos(t), d = rz * Math.sin(t);
    perimeter.push(surface(x, d));
    if (!i) continue;
    const a = perimeter[i - 1], b = perimeter[i];
    m.glass.triangle(surface(0, 0), a, b);
    m.steel.quad(a, b, surface(x, d, .302), surface(a[0], a[2] - base, .302));
  }
  m.steel.chain(perimeter, .143);
  m.warm.chain(perimeter.map(([x, y, z]) => [x, y - .093, z]), .061);
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 1.92;
    const d = edge(x);
    const arch: Vec3[] = [];
    for (let j = 0; j <= 7; j++) {
      const t = j / 7;
      arch.push(surface(x, d * t, -.097 - 2.688 * (1 - t) ** 2));
    }
    m.steel.chain(arch, .212, 4, false, .303);
    m.steel.strut(surface(x, 0, -.039), surface(x, d, -.039), .064);
    box(m.sash, x, 6.545, base + .076, .317, .671, .23);
    for (const t of [.34, .62]) {
      m.steel.strut(surface(x, d * t, -.085 - 2.68 * (1 - t) ** 2), surface(x, d * t, 0), .064);
    }
  }
  for (const d of [1.55, 3.16, 4.83, 6.51, 8.17]) {
    const r = rx * Math.sqrt(1 - (d / rz) ** 2);
    m.steel.strut(surface(-r, d), surface(r, d), .067);
  }
  // Entry tunnel, glazed screen with a walk-through centre and fixed
  // bronze side lights. The doors are parked against the side panels.
  box(m.facade, 0, 7.386, 26.807, 16.21, 3.996, 5.465);
  for (const s of signs) {
    const x = s * 6.452;
    box(m.facade, x, 2.744, 26.805, 3.306, 5.325, 5.474);
    box(m.facade, x, 5.085, 26.9, 3.517, .32, 5.622);
    box(m.steel, x, 5.268, 26.876, 3.469, .064, 5.564);
    box(m.facade, x, .349, 26.84, 3.426, .32, 5.523);
    box(m.reveal, x, 2.314, 29.576, 1.922, 2.289, .092);
    box(m.white, x, 2.314, 29.632, 1.768, 2.105, .045);
    for (const t of signs) box(m.sash, x + .309 * t, 2.31, 29.661, .058, 2.157, .061);
    box(m.sash, x, 2.293, 29.657, 1.845, .102, .055);
    box(m.black, s * 5.218, 2.047, 29.571, .613, .336, .065);
    box(m.gold, s * 5.218, 2.052, 29.609, .583, .305, .019);
    const mid = s * 3.184;
    sheet(m.glass, south, mid - 1.604, mid + 1.604, floor, 3.469, 24.229);
    for (const j of [1.586, 3.207, 4.759]) box(m.bronze, s * j, 1.852, 24.226, .085, 3.32, .113);
    for (const y of [.282, 3.399]) box(m.bronze, mid, y, 24.216, 3.2, .136, .151);
    box(m.gold, s * 1.731, 1.593, 24.41, .046, 1.717, .056);
    for (const y of [.901, 2.275]) box(m.bronze, s * 1.731, y, 24.333, .042, .048, .189);
    for (let j = 0; j < 3; j++) box(m.lamp, s * 3.187, 5.368, 25.09 + j * 1.64, .157, .059, .162);
  }
  box(m.bronze, 0, 3.819, 24.225, 9.613, .709, .28);
  box(m.gold, 0, 3.518, 24.374, 9.59, .042, .063);
  sheet(m.glass, south, -4.784, 4.784, 4.159, 5.4, 24.19);
  for (let j = -2; j <= 2; j++) box(m.steel, 1.867 * j, 4.771, 24.193, .069, 1.251, .104);
  box(m.leather, 0, floor + .009, 26.914, 6.58, .018, 6.178);
}

function podiumWindows(k: Kit) {
  const { m, rect, sheet, box } = k;
  function upper(f: Face, left: number, right: number, d: number, bays: number) {
    const width = (right - left) / bays;
    const step = (podium - 8.393) / 3;
    sheet(m.vision, f, left, right, 8.366, podium - .169, d - .314, Math.round(left + 32), 1, bays * 3, 3);
    for (let i = 0; i <= bays; i++) {
      const x = left + width * i;
      const w = i === 0 || i === bays ? .68 : 1.375;
      const p = x + (i === 0 ? w * .5 : i === bays ? -w * .5 : 0);
      rect(m.facade, f, p, 14.828, d - .195, w, 12.99, .657);
      if (i === bays) continue;
      for (const j of [-1, 1]) m.steel.strut(f(x + width * (.5 + j * .135), 8.37, d - .27),
        f(x + width * (.5 + j * .135), podium - .16, d - .27), .097);
    }
    for (let i = 0; i < 3; i++) {
      const y = 8.117 + i * step;
      rect(m.facade, f, (left + right) / 2, y, d - .135, right - left, .996, .459);
      m.sash.strut(f(left, y + 1.47, d - .263), f(right, y + 1.47, d - .263), .117);
    }
    rect(m.facade, f, (left + right) / 2, podium - .539, d - .141, right - left, .967, .594);
  }
  // Stone plinth windows have a ladder grille between the two panes.
  function window(f: Face, u: number, d: number, width: number, opaque = false) {
    const left = u - width / 2, right = u + width / 2;
    sheet(opaque ? m.vision : m.glass, f, left, right, 1.026, 7.673, d - .29, Math.round(u + 32), 0, 3, 2);
    rect(m.facade, f, u, .556, d - .173, width, .974, .511);
    for (const t of [-.285, -.114, .114, .285]) m.steel.strut(f(u + t * width, .98, d - .124),
      f(u + t * width, 7.729, d - .124), .103);
    for (const y of [3.61, 5.61]) m.steel.strut(f(left, y, d - .128), f(right, y, d - .128), .094);
    if (!opaque) for (let j = 0; j < 21; j++) {
      const y = 1.135 + j * .315;
      sheet(m.steel, f, u - width * .111, u + width * .111, y, y + .083, d - .122);
    }
  }
  function street(f: Face, start: number, end: number, d: number, n: number, transparent: boolean) {
    const w = (end - start) / n;
    upper(f, start, end, d, n);
    for (let i = 0; i < n; i++) {
      const u = start + w * (i + .5);
      window(f, u, d, w - 1.61, !(transparent && (f !== east || u < -8)));
      const edge = i === 0 ? .806 : 1.61;
      rect(m.facade, f, start + w * i + (i === 0 ? edge / 2 : 0), 3.96, d - .185, edge, 7.929, .684);
    }
    rect(m.facade, f, end - .403, 3.96, d - .185, .806, 7.929, .684);
  }
  street(north, -25.48, 25.6, 26.27, 9, false);
  street(east, -26.28, 26.27, 25.48, 9, true);
  upper(south, -23.85, 25.48, 26.28, 9);
  for (const s of signs) {
    window(south, s * 10.79, 26.28, 3.34);
    box(m.facade, s * 8.59, 3.96, 26.083, 1.085, 7.937, .678);
    box(m.facade, s * 13.36, 3.96, 26.084, 1.861, 7.93, .68);
    sheet(m.glass, south, s * 15.083 - .842, s * 15.083 + .842, floor, 7.656, 26.019);
    m.sash.strut([s * 15.083, floor, 26.11], [s * 15.083, 7.638, 26.11], .097);
    for (const y of [2.724, 5.177]) box(m.steel, s * 15.083, y, 26.12, 1.76, .089, .107);
    for (const x of [18.25, 21.82]) window(south, s * x, 26.28, 2.326);
    for (const x of [16.51, 20.035, 23.47]) box(m.facade, s * x, 3.94, 26.078, 1.239, 7.882, .671);
  }
  box(m.facade, 24.736, 3.937, 26.069, 1.49, 7.88, .679);
  box(m.facade, 20.048, 11.683, 26.322, 8.391, 8.365, .423);
  insignia(k, south, 20.043, 8.04, 26.553, 4.529);
}

function turntable(k: Kit) {
  const { m, box, drum, slab, g } = k;
  // Local centre of the circular portion of way/1417984067.
  const x = .696, z = 47.732;
  slab(m.court, [[-30.5, 26.069], [26.49, 26.069], [26.49, 33.08], [11, 33.08], [7, 34.94],
    [-7, 34.94], [-11, 33.08], [-30.5, 33.08]], -.022, .176);
  box(m.court, 0, .095, 32.2, 8.181, .213, 4.4);
  slab(m.court, [[-10.7, 32.98], [13.915, 32.98], [17.859, 45.517], [15.891, 48.94],
    [10.82, 49.263], [7.663, 41.19], [-7.957, 40.53]], -.013, .073);
  drum(m.court, x, .04, z, 12.03, .086, 12.03, 64);
  g.add(new THREE.RingGeometry(5.214, 5.753, 48).rotateX(-pi / 2), m.sash.material, [x, .094, z]);
  drum(m.wood, x, .18, z, 1.481, .262, 1.492, 20);
  drum(m.bronze, x, .317, z, 1.513, .089, 1.491, 20);
  drum(m.leaf, x, .438, z, 1.263, .203, 1.452, 16);
  drum(m.black, x, .868, z, .461, .774, .251, 10);
  drum(m.bronze, x, 1.248, z, .473, .061, .468, 10);
  // The planter is in the foreground on approach. Stagger broad leaf
  // clusters and use folded new leaves at the silhouette, above a double
  // row of rosettes set into the rim of the pot.
  for (let j = 0; j < 36; j++) {
    const a = j * pi / 18, r = j % 2 ? 1.241 : .868;
    const u = x + r * Math.sin(a), d = z + r * Math.cos(a);
    const h = .548 + .064 * Math.sin(3.831 * j);
    for (let n = 0; n < 11; n++) {
      const t = a + n * 2 * pi / 11;
      const leaf = n % 2 === 0, radius = leaf ? .231 : .154;
      const stalk = (r: number, y: number, side = 0): Vec3 => [
        u + r * Math.cos(t) - side * Math.sin(t), h + y, d + r * Math.sin(t) + side * Math.cos(t),
      ];
      const mat = leaf ? m.bud : j % 3 ? m.white : m.amber;
      const centre = stalk(0, -.068), point = stalk(radius, leaf ? .019 : .138);
      mat.quad(centre, stalk(radius * .67, .067, .081), point, stalk(radius * .67, .054, -.081));
    }
    g.add(new THREE.IcosahedronGeometry(.082), m.gold.material, [u, h + .032, d]);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = .72 * (1 - i / 11);
    const u = x + Math.sin(a) * r, d = z + Math.cos(a) * r, h = 1.595 + .106 * i;
    m.wood.strut([x, 1.15, z], [u, h, d], .056);
    g.add(new THREE.DodecahedronGeometry(.353).scale(1, .78, 1), m.leaf.material, [u, h, d]);
    for (let j = 0; j < 33; j++) {
      const t = a + 2.4 * j, c = Math.cos(t), s = Math.sin(t), lift = .021 * j - .284;
      const radius = .519 - .668 * lift * lift;
      const p = (r: number, y: number, side = 0): Vec3 => [
        u + c * r * radius - s * side, h + y + r * lift, d + s * r * radius + c * side,
      ];
      const mat = j % 4 ? m.leaf : m.bud;
      for (const s of signs) {
        const flank = p(.764, .007, s * .088), crease = p(.791, .076);
        mat.triangle(p(.314, -.016), flank, crease);
        mat.triangle(crease, flank, p(1, -.017));
      }
    }
  }
  for (const s of signs) {
    for (let i = 0; i < 7; i++) {
      box(i % 2 ? m.gold : m.ink, s * (11.39 + .78 * i), .175, 33.07, .772, .14, .124);
    }
    for (let i = 0; i < 3; i++) {
      const u = s * (5.91 + 1.415 * i);
      drum(m.sash, u, .543, 33.603, .072, .798);
      drum(m.lamp, u, .88, 33.603, .081, .074);
    }
  }
}

export function arrival(k: Kit) {
  const { slab, box, m, rect } = k;
  const shape: Plan = [[-30.5, -22], [-25.6, -22], [-25.6, -26.27], [25.48, -26.27], [25.48, 26.28],
    [8.09, 26.28], [8.09, 30.038], [-8.09, 30.038], [-8.09, 26.28], [-23.85, 26.28],
    [-23.85, 30], [-30.5, 30]];
  slab(m.marble, shape, -.081, floor + .081);
  slab(m.white, shape, floor + 8, .202);
  slab(m.reveal, [[-30.5, -22], [-26.16, -22], [-26.16, -26.28], [26.16, -26.28],
    [26.16, 26.28], [-23.85, 26.28], [-23.85, 30], [-30.5, 30]], podium - .253, .253);
  // The west wall belongs to the office tower. Its 5 m opening is shared
  // with the hotel atrium and has the same floor datum on both sides.
  for (const [a, b] of [[-22, 4.75], [9.75, 30]]) {
    box(m.facade, -30.375, 2.134, (a + b) / 2, .25, 4.152, b - a);
  }
  box(m.facade, -30.375, 12.827, 4, .25, 17.234, 52);
  box(m.facade, -28.051, 10.621, -21.81, 4.897, 21.219, .38);
  box(m.facade, -25.387, 10.622, -24.108, .426, 21.22, 4.24);
  box(m.facade, -27.151, 10.624, 29.807, 6.699, 21.225, .386);
  box(m.facade, -24.057, 10.621, 28.021, .424, 21.213, 3.672);
  for (const z of [-21.83, 29.82]) box(m.facade, -28.035, podium + .342, z, 4.92, .816, .3);
  for (const z of [-15, -8, -1, 15.1, 22.7]) {
    const f = localFace(-30.226, z, -pi / 2);
    rect(m.bronze, f, 0, 2.39, .033, .079, 4.28, .093);
    rect(m.lamp, f, 0, 2.39, .09, .037, 4, .025);
  }
  podiumWindows(k);
  glazedCanopy(k);
  turntable(k);
}
