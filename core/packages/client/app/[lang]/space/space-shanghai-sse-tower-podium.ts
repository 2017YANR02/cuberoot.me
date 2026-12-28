import * as THREE from 'three';
import {
  between, front, length, onFace, ribbon, type Face, type Plan,
} from './space-shanghai-block';
import { east, grade, level, pi, sides, west, type Exchange } from './space-shanghai-sse-tower-kit';

const floor = level[0], entry = 16.3;

// The east eyebrow only bows out a few metres. The west half follows the
// much deeper, asymmetric survey arc, including both straight returns.
export function exchangePodium(k: Exchange) {
  const { m, arc, box, rect, pane, slab, drum } = k;
  const brow: Plan = Array.from({ length: 25 }, (_, i) => {
    const x = 3 * (i - 12);
    return [x, -17.83 - 3.47 * (1 - (x / 36) ** 2)];
  });
  const tail = arc.slice(1, -1);
  const back: Plan = [arc[arc.length - 1], ...tail.slice().reverse(), arc[0]];
  const plan: Plan = [...brow, [31.5, -16.2], [31.5, 17.86], ...back, [-31.5, 17.8], [-31.5, -16.2]];
  slab(m.alloy, plan, 17.113, .673);
  slab(m.trim, plan, 31.312, .341);
  // A double band of recessed windows, inboard of the silver parapets.
  for (const [frontage, d] of [[brow, -1], [back, 1]] as const) {
    const curve = (h: number, off: number): [number, number, number][] =>
      frontage.map(([x, z]) => [x, h, z + off * d]);
    const sweep = (mat: THREE.Material, low: number, high: number, v: number, t: number) => {
      ribbon(k.g, curve(low, v), curve(high, v), mat);
      ribbon(k.g, curve(low, v - t), curve(low, v), mat);
      ribbon(k.g, curve(high, v), curve(high, v - t), mat);
    };
    sweep(m.strut, 17.34, 17.54, .168, .41);
    sweep(m.alloy, 17.56, 18.835, -.087, 1.27);
    sweep(m.alloy, 18.78, 23.44, .394, 1.87);
    for (let j = 0; j < 2; j++) {
      const low = 23.34 + j * 3.94, high = low + 3.96;
      ribbon(k.g, curve(low, -.68), curve(high, -.68), m.band,
        (u, v) => [u / 1.577, 6 + j + v]);
      sweep(m.trim, high - 1.12, high - .95, -.21, .532);
      sweep(m.alloy, high - .91, high + .24, .21, 1.43);
      sweep(m.strut, high + .16, high + .264, .33, .45);
    }
    const n = d < 0 ? 8 : 10;
    const line = d < 0 ? brow : tail;
    for (let i = 0; i <= n; i++) {
      const at = (line.length - 1) * i / n;
      const j = Math.min(line.length - 2, Math.floor(at));
      const [x, z] = between(line[j], line[j + 1], at - j);
      box(m.alloy, x, 27.382, z - d * .312, 1.134, 7.84, 1.083);
    }
    const end = frontage[0];
    const other = frontage[frontage.length - 1];
    for (const [x, z] of [end, other]) box(m.alloy, x, 24.417, z - .772 * d, .734, 13.79, 1.792);
  }

  // Low service lantern, inset roof walk and the row of tubs visible
  // through the gate. The mast base lands on the central slab.
  box(m.dark, 0, 31.984, 2.27, 52.8, .696, 35.26);
  box(m.alloy, 0, 37.358, 2.37, 52.51, .55, 24.79);
  for (const d of sides) {
    const f = d < 0 ? east : west, z = 2.37 * d + 12.24;
    pane(m.skin, f, 0, 34.696, z, 52.47, 5.381, 35, 1, 43 * d, 9);
    rect(m.strut, f, 0, 37.418, z + .173, 52.35, .44, .468);
    rect(m.alloy, f, 0, 32.266, z + 4.97, 52.42, 1.18, .24);
    rect(m.trim, f, 0, 32.882, z + 4.97, 52.44, .073, .279);
    for (let i = -5; i <= 5; i++) {
      const x = i * 4.74, pz = d * (z + 3.85);
      drum(m.stone, x, 32.74, pz, .432, .821, .313, 7);
      k.g.add(new THREE.IcosahedronGeometry(.578, 0), m.green, [x, 33.519, pz]);
    }
  }

  // Ground-floor stone and the recessed, three-storey glazed entrance.
  box(m.marble, 0, .314, .299, 72.3, .332, 38.744);
  const porch: Plan = [[-40, 19.486], [38.899, 19.486], [39.096, 26.127],
    [27.4, 30.79], [12.12, 34.95], [10.5, 35.2], [-10.5, 35.2],
    [-22.17, 34.36], [-32.82, 30.69], [-39.845, 27.81]];
  slab(m.marble, porch, .097, .38);
  for (const d of sides) {
    const f = d < 0 ? east : west, z = d < 0 ? entry : 35.2;
    const count = d < 0 ? 2 : 1;
    const half = 5.25 * count;
    for (let j = 0; j < count; j++) {
      const u = (j - (count - 1) / 2) * 10.5;
      portal(k, f, u, z);
    }
    const end = d < 0 ? 31.5 : 10.5;
    for (const s of sides) {
      pane(m.clear, f, s * (end + half) / 2, 1.795, z, end - half, 2.63);
      rect(m.trim, f, s * (end + half) / 2, 1.387, z + .018, end - half, .067, .045);
      rect(m.trim, f, s * (end + half) / 2, .596, z + .02, end - half, .247, .146);
    }
    pane(m.clear, f, 0, 10.118, z, 2 * end, 14.035);
    for (let i = -end; i < end + .01; i += 2.625) {
      const start = Math.abs(i) < half ? 3.135 : floor;
      rect(m.trim, f, i, (17.11 + start) / 2, z + .042, .067, 17.11 - start, .124);
    }
    for (let i = 0; i < 6; i++) rect(m.strut, f, 0, 3.14 + 2.33 * i, z + .075, end * 2, .081, .155);
    for (let x = d < 0 ? -end : -5.25; x <= end + .01; x += 10.5) {
      drum(m.alloy, x, 8.763, d * (z + .236), .58, 16.712, .58, 20);
      drum(m.dark, x, .603, d * (z + .236), .593, .25, .593, 20);
    }
  }
  for (const i of [1, 2, 3, 4, 6, 7, 8, 9]) {
    const a = porch[i], b = porch[(i + 1) % porch.length], w = length(a, b);
    const f = front(a, b);
    pane(i === 1 || i === 9 ? m.alloy : m.band, f, 0, 8.785, 0, w, 16.67, Math.ceil(w / 2.1), 4, i * 7, 1);
    rect(m.tile, f, 0, 8.778, -.166, w + .039, 16.664, .2);
    rect(m.alloy, f, 0, 8.756, -.144, .728, 16.74, .826);
    for (let j = 1; j < 4; j++) rect(m.strut, f, 0, .51 + 4.16 * j, .026, w, .16, .211);
  }
  for (const s of sides) {
    box(m.alloy, s * 36.25, 8.648, 18.556, 10.02, 17.296, 2.12);
  }
  forecourts(k);
}

function plaque(k: Exchange, face: Face, x: number, y: number, z: number, scale: number, ink: THREE.Material) {
  const { g, sign } = k;
  // Fold the two silver lozenges above a shallow V-shaped opening.
  const left = x - 4.85 * scale;
  for (const d of sides) {
    const at = (u: number, h: number, v: number) => face(left + d * u * scale, y + h * scale, z + v * scale);
    const outer = [at(.179, -.166, .008), at(.179, -.021, .041), at(.179, .008, .012)];
    const inner = [at(.014, -.011, .009), at(.014, .036, .048), at(.014, d < 0 ? .182 : .117, .015)];
    if (d < 0) ribbon(g, outer, inner, ink);
    else ribbon(g, inner, outer, ink);
  }
  sign(ink, face, '上海证券大厦', [x - 2.821 * scale, y, z], 3.49 * scale, .388 * scale);
  sign(ink, face, 'SHANGHAI STOCK EXCHANGE BUILDING', [x + 2.008 * scale, y, z], 5.95 * scale, .234 * scale);
}

function portal(k: Exchange, f: Face, x: number, z: number) {
  const { g, m, rect, pane } = k;
  const front = z + 1.823;
  rect(m.dark, f, x, 3.477, z + .482, 10.5, .634, 2.767);
  for (const y of [3.183, 3.776]) rect(m.strut, f, x, y, front + .064, 10.418, .063, .093);
  plaque(k, f, x, 3.485, front + .063, .989, m.light);
  for (const d of sides) {
    const u = x + d * 2.231;
    // Each pair flanks a clear sliding-door gap on the bay axis.
    pane(m.clear, f, x + d * 4.264, 1.86, z, 1.975, 2.76);
    rect(m.trim, f, x + d * 1.057, 1.829, z, .065, 2.73, .098);
    rect(m.crimson, f, u, .49, z + 2.39, 3.068, .022, 2.15);
    if (f === east) {
      const xCone = x + d * 4.114;
      rect(m.black, f, xCone, .522, z + .857, .467, .084, .469);
      for (let j = 0; j < 6; j++) {
        const r = .189 - j * .026;
        const cone = new THREE.CylinderGeometry(r - .026, r, .101, 8, 1, true);
        onFace(g, f, cone.translate(xCone, .614 + .101 * j, z + .857), j % 2 ? m.white : m.red);
      }
    }
    for (const sd of sides) {
      const shell = new THREE.CylinderGeometry(1.214, 1.214, 2.556, 11, 1, true, sd * pi / 2 - .86, 1.72);
      onFace(g, f, shell.translate(u, 1.835, z + .135), m.clear);
    }
    for (const y of [.536, 3.106]) {
      onFace(g, f, new THREE.CylinderGeometry(1.239, 1.239, .093, 24).translate(u, y, z + .135), m.trim);
    }
    g.beam(f(u, .526, z + .135), f(u, 3.147, z + .135), .104, m.trim, .104, true);
    for (let j = 0; j < 4; j++) {
      const angle = .521 + j * pi / 2;
      const a = Math.cos(angle), b = Math.sin(angle);
      const leaf: Face = (dx, y, v = 0) => f(u + dx * a - v * b, y, z + .135 + b * dx + v * a);
      pane(m.clear, leaf, .601, 1.815, 0, 1.143, 2.554);
      rect(m.trim, leaf, 1.178, 1.807, 0, .049, 2.579, .069);
      for (const y of [.624, 1.404, 3.022]) rect(m.trim, leaf, .585, y, .009, 1.16, .051, .076);
      rect(m.strut, leaf, .942, 1.467, .081, .072, .529, .067);
    }
  }
}

function forecourts(k: Exchange) {
  const { g, m, box, slab, drum } = k;
  // The east walk meets way/166602817 without raising the carriageway.
  box(m.paving, 0, .105, -23.64, 117.71, .21, 13.89);
  for (let i = 0; i < 2; i++) {
    const h = .135 * (i + 1), z = -20.79 + i * .45;
    box(m.stone, 0, grade + h / 2, z + .636, 57.21, h, 1.272);
    box(m.trim, 0, grade + h - .033, z - .014, 57.22, .045, .064);
  }
  for (const d of sides) {
    box(m.stone, d * 43.69, .401, -19.454, 27.33, .433, 3.996);
    box(m.green, d * 43.69, .636, -19.474, 26.81, .197, 3.53);
    for (let i = 0; i < 6; i++) {
      const x = d * (32.84 + 4.32 * i);
      drum(m.wood, x, 1.996, -19.42, .092, 2.79, .167, 7);
      for (const t of sides) {
        g.beam([x, 2.4, -19.42], [x + .72 * t, 3.64, -19.83], .131, m.wood);
        g.add(new THREE.IcosahedronGeometry(1, 0).scale(1.43, 1.657, 1.351), t < 0 ? m.green : m.bud,
          [x + .756 * t, 4.387 - .248 * t, -19.35 + i % 2 * .251]);
      }
      g.add(new THREE.DodecahedronGeometry(1.37, 0), m.green, [x - .172, 5.386, -19.24]);
    }
    box(m.stone, 39.18 * d, .419, -27.11, 25.74, .472, 2.08);
    box(m.green, 39.18 * d, .76, -27.07, 25.23, .34, 1.71);
    for (let j = 0; j < 8; j++) {
      const x = d * (11.49 + j * 1.886);
      drum(m.trim, x, .606, -28.221, .102, .8);
      drum(m.light, x, .954, -28.221, .107, .05);
    }
  }
  box(m.black, 38.52, 1.442, -27.64, 17.84, 1.522, .457);
  plaque(k, east, -38.52, 1.596, 27.878, 1.625, m.brass);
  for (let i = 0; i < 3; i++) {
    const x = 34.66 + 3.61 * i;
    drum(m.trim, x, 6.356, -26.79, .06, 11.31, .131, 10);
    drum(m.brass, x, 12.075, -26.79, .131, .197, .134, 10);
  }
  // Allow for the western service lane on the outside of the concave
  // road junction. The stepping stones stop clear of its centreline.
  slab(m.paving, [[-42.72, 25.81], [39.41, 25.81], [39.41, 35.02],
    [15.11, 45.51], [-10.71, 45.516], [-42.72, 40.569]], 0, .21);
  box(m.stone, 0, .279, 37.177, 23.38, .132, 4.51);
  box(m.stone, 0, .386, 37.044, 21.74, .188, 3.874);
  for (const d of sides) {
    box(m.stone, 17.064 * d, .462, 38.242, 7.589, .537, 1.864);
    box(m.green, 17.064 * d, .859, 38.242, 7.118, .51, 1.45);
  }
}
