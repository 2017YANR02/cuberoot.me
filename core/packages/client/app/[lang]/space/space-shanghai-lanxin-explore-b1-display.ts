import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ground, signs, type Finish, type Shop } from './space-shanghai-lanxin-explore-kit';

const pi = Math.PI;

// The venue changes exhibitions. Use original, removable colour studies
// instead of assigning an artist or reproducing an opening-day installation.
function study(k: Shop, x: number, y: number, z: number, yaw: number,
  w: number, h: number, series: number, hanger?: number) {
  const { add, box, rod, m } = k;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (u: number, v: number, d: number): Vec3 => [x + u * c + d * s, y + v, z + d * c - u * s];
  const bar = (u: number, v: number, d: number, width: number, height: number, depth: number, mat: Finish) =>
    box(...point(u, v, d), width, height, depth, mat, yaw);
  const palettes = [[m.clay, m.sand, m.ink, m.cream], [m.mist, m.teal, m.indigo, m.china],
    [m.sand, m.clay, m.teal, m.cream], [m.cream, m.mist, m.sand, m.indigo]];
  const [a, b, accent, paper] = palettes[series % palettes.length];
  const frame = series % 2 ? m.oak : m.black;
  bar(0, 0, .004, w - .14, h - .14, .012, m.walnut);
  bar(0, 0, .024, w - .023, h - .023, .033, frame);
  bar(0, 0, .046, w - .044, h - .044, .012, paper);
  for (const e of signs) {
    bar(e * (w / 2 - .012), 0, .033, .024, h, .066, frame);
    bar(0, e * (h / 2 - .012), .033, w - .048, .024, .066, frame);
    if (hanger !== undefined) {
      const u = e * w * .312;
      bar(u, h * .5 - .045, .008, .046, .06, .016, m.brass);
      rod(point(u, h * .5 - .046, .007), point(u, hanger - y, .007), .0064, m.steel);
      bar(u, hanger - y, .014, .047, .064, .039, m.black);
    }
  }
  // A cut paper motif spans the mat without touching its wooden rebate.
  const q = Math.min(w, h), d = .054, side = series % 2 ? -1 : 1;
  const arc = (u: number, v: number, out: number, inside: number, outside: number, start: number, angle: number, mat: Finish) => {
    const r = inside ? new THREE.RingGeometry(inside * q, outside * q, 29, 1, start, angle) :
      new THREE.CircleGeometry(outside * q, 30, start, angle);
    add(r, mat, point(u * q, v * q, d + out), yaw);
  };
  if (series % 3 === 0) {
    arc(-.101, .088, 0, 0, .293, 0, 2 * pi, a);
    arc(.157, -.121, .001, .119, .231, .055 * pi, 1.607 * pi, b);
    for (let j = 0; j < 4; j++)
      bar(-.099 * q, (-.356 + .036 * j) * q, .058, (.588 - .075 * j) * q, .012 * q, .002, accent);
  } else if (series % 3 === 1) {
    arc(.025, -.134, 0, 0, .309, pi, pi, a);
    for (let i = 0; i < 3; ++i) {
      const r = .133 + .104 * i;
      arc(-.039, .018, .001, r - .065, r, 0, pi, i === 1 ? b : accent);
      for (const e of signs)
        bar((-.039 + e * (r - .0325)) * q, -.04 * q, .055, .065 * q, .116 * q, .002, i === 1 ? b : accent);
    }
  } else {
    arc(side * .049, -.054, 0, .106, .355, .11 * pi, 1.44 * pi, b);
    arc(side * .167, .187, .001, 0, .14, 0, 2 * pi, a);
    arc(side * .049, -.054, .002, .129, .144, -.298 * pi, 1.159 * pi, accent);
    bar(.222 * q, -.262 * q, .058, .303 * q, .038 * q, .002, accent);
  }
}

export function exhibitionPanel(k: Shop, font: Font) {
  const { g, box, m, rod } = k;
  const cx = 16.039, y = ground + 1.632;
  // The board is fixed to the rear tiled wall beside the downward portal.
  box(cx, y, -12.368, 2.357, 1.792, .075, m.teal);
  for (const s of signs) {
    box(cx, y + .883 * s, -12.327, 2.371, .037, .039, m.brass);
    box(cx + 1.169 * s, y, -12.326, .034, 1.737, .04, m.brass);
  }
  study(k, cx + .533, y, -12.331, 0, 1.065, 1.429, 0);
  const face = localFace(cx - .574, -12.326, 0);
  lettering(g, face, font, 'B1', [0, y + .225, 0], .626, .334, m.china, .013);
  lettering(g, face, font, 'GALLERY', [0, y - .114, 0], .846, .121, m.china, .011);
  rod([cx - .967, y - .495, -12.315], [cx - .164, y - .495, -12.315], .015, m.brass);
  for (const s of signs)
    rod([cx - .968, y - .495, -12.315], [cx - .859, y - .495 + s * .081, -12.315], .018, m.brass);
}

export function hangingRoom(k: Shop, y: number) {
  const { box, m } = k;
  const rail = y + 2.854;
  box(20.627, rail, -12.395, 12.29, .043, .044, m.black);
  box(26.844, rail, -7.214, .045, .043, 10.269, m.black);
  box(9.125, rail, -5.515, .044, .043, 6.936, m.black);
  for (const [x, w, h, n] of [[16.382, 1.544, 1.045, 1], [18.906, 1.153, 1.524, 4],
    [21.806, 2.334, 1.582, 3], [24.821, 1.443, 1.769, 2]]) {
    study(k, x, y + 1.542, -12.407, 0, w, h, n, rail);
  }
  for (const [index, z] of [-10.862, -8.432, -6.002].entries())
    study(k, 26.855, y + 1.524, z, -pi / 2, 1.668, 1.661, 5 + index, rail);
  for (const [index, z] of [-7.519, -5.513, -3.507].entries())
    study(k, 9.115, y + 1.535, z, pi / 2, 1.442, 1.857, 9 + index, rail);
  // Paired works hang on opposite faces of a movable exhibition wall.
  study(k, 16.937, y + 1.369, -7.672, pi, 2.416, 1.497, 11);
  for (const [i, x] of [16.123, 17.751].entries())
    study(k, x, y + 1.359, -7.53, 0, 1.278, 1.634, i + 3);
}

export function textileRoom(k: Shop, y: number) {
  const { g, box, m, rod } = k;
  // A continuous pole carries three textile lengths per bay. Gentle
  // scallops modify both the silhouette and the depth of each folded hem.
  for (const [i, x] of [12.059, 17.268, 22.184].entries()) {
    const h = y + 2.506, z = -2.148;
    rod([x - 1.789, h, z], [x + 1.789, h, z], .043, m.oak);
    for (const s of signs) {
      const end = x + s * 1.648;
      box(end, h, -1.988, .097, .143, .086, m.black);
      rod([end, h, -1.975], [end, h, z], .037, m.black);
      rod([x + s * 1.747, h, z], [x + s * 1.798, h, z], .06, m.brass);
    }
    const colour = [[m.mist, m.indigo, m.teal], [m.sand, m.clay, m.olive], [m.teal, m.mist, m.indigo]][i];
    for (let t = 0; t < 3; t++) {
      const u = x + (t - 1) * 1.055, drop = 1.843 + .195 * Math.sin(i * 2.4 + t * 3.069);
      for (const off of [-.398, -.134, .134, .398]) {
        k.add(new THREE.TorusGeometry(.047, .009, 5, 10), m.brass, [u + off, h - .035, z], pi / 2);
        box(u + off, h - .067, z - .038, .041, .025, .066, m.brass);
      }
      function seam(v: number): Vec3[] {
        return Array.from({length: 27}, (_, j) => {
          const a = j / 26, wave = Math.sin(8 * pi * a + .49 * v);
          return [u + (a - .5) * (.934 + .042 * v), h - .067 - v * (drop + .048 * Math.sin(2 * pi * a)),
            z - .046 - (.014 + .042 * v) * wave - .015 * Math.sin(v * pi)];
        });
      }
      const slots = [0, .033, .317, .583, .721, .76, .835, .898, .972, 1];
      const seams = slots.map(seam);
      for (let a = 0; a < seams.length - 1; a++) {
        const cloth = a === 4 || a === 6 ? m.cream : a === 8 ? m.ink : colour[t];
        ribbon(g, seams[a + 1], seams[a], cloth);
      }
    }
  }
}
