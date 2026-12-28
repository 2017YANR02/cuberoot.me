import * as THREE from 'three';
import { pi, both, samples, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { fitting, fabric } from './space-shanghai-kempinski-suite-detail';

// Pleated blackout and voile stack on separate tracks. A short hem follows
// the folds. Let each gather relax towards the carpet, without closing off
// the open corner of the façade.
function hang(k: Studio, left: number, w: number, back: boolean) {
  const { m } = k, folds = Math.max(2, Math.round(w / (back ? .057 : .098)));
  const panel = (u: number, v: number): Vec3 => {
    const turn = 2 * pi * folds * u + .28 * Math.sin(1.7 * v + 9 * u);
    const drop = .018 * v * Math.sin(u * pi * 2 + .27);
    return [left + w * u + (u - .5) * .038 * v + drop,
      2.737 - v * (2.702 + .009 * Math.sin(turn + .3)),
      (back ? .136 : .262) + (back ? .025 : .056) *
        (1 + .12 * v) * (Math.cos(turn) + .18 * Math.sin(turn * 2))];
  };
  const textile = back ? m.silk : m.grey;
  fabric(k, textile, folds * 7, 5, panel);
  fabric(k, textile, folds * 7, 2, (u, v) => {
    const [x, y, z] = panel(1 - u, v);
    return [x, y, z - .0035];
  });
  if (!back) {
    k.strip(m.walnut, folds * 7, (u, high) => {
      const [x, y, z] = panel(u, high ? .954 : .967);
      return [x, y, z + .002];
    });
    for (let i = 0; i < folds; i++) {
      const [x, y, z] = panel((i + .25) / folds, 0);
      fitting(k, m.gold, x, y + .015, z, .018, .049, .036);
    }
  }
}

function curtainWall(k: Studio, stations: Plan, span: number) {
  const { m, place, pane } = k;
  const [[width], , [, joint], [, depth]] = stations;
  // Each replacement plane follows the two original loft endpoints,
  // including the slight difference in bearing between the west bays.
  for (let i = 0; i < 3; ++i) {
    k.span(stations[i + 1], stations[i], w => {
      pane(0, .5 * span - .109, 0, w, span);
      fitting(k, m.wenge, 0, 3.088, .091, w, .571, .159);
      fitting(k, m.silver, 0, 2.801, .057, w, .019, .073);
      fitting(k, m.wenge, 0, .001, .057, w, .218, .107);
      fitting(k, m.silver, 0, .109, .071, w, .019, .123);
      fitting(k, m.wenge, 0, .086, .134, w, .078, .046);
      const n = [6, 4, 6][i], jamb = i === 0 ? .072 : 0;
      for (let j = 1; j < n; j++) {
        const x = (w - jamb * 2) * (j / n - .5);
        fitting(k, m.piano, x, 1.456, .029, .075, 2.696, .052);
        fitting(k, m.silver, x, 1.459, .063, .059, 2.694, .024);
      }
    });
  }
  for (const [x, z] of [[.088, .088], [.072, joint], [.073, depth - .05], [width - .061, .073]])
    fitting(k, m.wenge, x, 1.414, z, .144, 2.832, .147);
  function rail(w: number) {
    fitting(k, m.plaster, w * .5, 2.855, .248, w, .134, .471);
    for (const z of [.139, .267]) fitting(k, m.piano, .5 * w, 2.766, z, w - .08, .045, .035);
    fitting(k, m.wenge, .5 * w, 2.701, .376, w, .183, .044);
    fitting(k, m.gold, .5 * w, 2.618, .41, w, .016, .029);
  }
  rail(width);
  hang(k, .477, .38, false);
  hang(k, .762, .231, true);
  hang(k, 6.789, .492, false);
  hang(k, 6.62, .277, true);
  place(0, 0, depth, -pi / 2, () => {
    rail(depth - .38);
    for (const [z, w] of [[.139, .416], [4.264, .45], [6.804, .373], [7.389, .376], [12.178, .524]])
      hang(k, depth - z - w, w, false);
    for (const [z, w] of [[.464, .201], [6.695, .204], [7.657, .241], [12.009, .297]])
      hang(k, depth - z - w, w, true);
  });
}

function ceiling(k: Studio, w: number, d: number, end: number, split: number) {
  const { m, slab, add, rod } = k;
  const { spotlight } = furniture(k);
  add(m.plaster, new THREE.PlaneGeometry(w, d, 27, 45).rotateX(pi / 2), w / 2, 2.92, d / 2);
  add(m.plaster, new THREE.PlaneGeometry(end - w, split - 2.2, 6, 17).rotateX(pi / 2),
    (w + end) / 2, 2.92, (2.2 + split) / 2);
  // Shallow bed tray, a separate curling slot over the second lounge
  // and a larger, continuous scroll over the entrance and drinks cabinet.
  const tray = (x: number, z: number, sx: number, sz: number) => {
    k.coving(x, z, 2.783, sx, sz, m.plaster, .125, .174);
    k.coving(x, z, 2.845, sx - .148, sz - .148, m.glow, .018, .027);
    k.coving(x, z, 2.704, sx + .101, sz + .101, m.linen, .041, .022);
  };
  tray(3.541, 3.922, 3.428, 4.277);
  const scroll = (path: Point[], closure: Point[]) => {
    slab(m.plaster, [...path, ...closure], 2.63, .157);
    for (let i = 1; i < path.length; ++i) {
      const [a, b] = path[i - 1], [x, z] = path[i];
      rod(m.glow, [a, 2.806, b], [x, 2.806, z], .029, .029, false);
    }
  };
  scroll(samples<Point>(29, t => {
    const a = -pi * .5 + 1.34 * pi * t;
    return [1.74 + .84 * Math.cos(a), 6.07 + .622 * Math.sin(a)];
  }), [[.617, 6.982], [.614, 7.254], [3.629, 7.247], [3.626, 5.449]]);
  scroll(samples<Point>(26, t => [4.27 - .7 * Math.sin(1.58 * pi * t) + .096 * Math.sin(3 * pi * t), split + t * (d - split)]),
    [[w, d], [w, split]]);
  // The outer shadow gap is open on the underside of the luminous reveal.
  for (const [x, z, span] of [[.569, 10.032, 5.454], [5.309, 3.441, 5.881]]) {
    fitting(k, m.plaster, x, 2.754, z, .343, .227, span);
    fitting(k, m.glow, x + (x < 1 ? .179 : -.179), 2.849, z, .017, .029, span);
  }
  for (const z of [7.527, 12.565]) {
    fitting(k, m.plaster, 2.476, 2.763, z, 3.455, .234, .347);
    fitting(k, m.glow, 2.476, 2.851, z + (z < 10 ? .185 : -.185), 3.455, .024, .019);
  }
  for (const [x, z] of [[1.337, 1.041], [3.943, 1.029], [6.266, 1.212], [4.506, 6.572],
    [6.486, 3.142], [8.19, 3.117], [7.071, 4.627], [7.191, 6.391], [8.492, 5.606],
    [1.166, 8.491], [3.102, 9.923], [1.229, 11.755], [3.581, 11.876]]) spotlight(x, 2.92, z);
  for (const [x, z] of [[4.999, 8.232], [6.46, 8.607], [4.576, 10.481], [6.31, 10.575], [5.86, 12.198]])
    spotlight(x, 2.63, z);
  for (const [x, z, len] of [[3.815, 7.195, 1.448], [6.304, 7.383, 1.831]]) {
    fitting(k, m.piano, x, 2.61, z, len, .114, .038);
    for (let i = 0; i < 5; ++i)
      fitting(k, m.silver, x, 2.569 + .021 * i, z + (z < 7.27 ? -.023 : .023), len, .007, .016, .25);
  }
}

function thresholds(k: Studio) {
  const { m, place } = k;
  // The three lined openings join dressing, dining and bath to the bedroom.
  // All jambs are outside the walking path and stop at the tile finish.
  for (const [x, z, angle, w] of [[4.256, 7.278, 0, 1.636], [5.484, 6.442, pi / 2, 1.271], [5.484, 1.127, pi / 2, 1.364]]) {
    place(x, 0, z, angle, () => {
      for (const s of both) {
        fitting(k, m.wenge, s * w * .5, 1.178, 0, .093, 2.356, .181);
        for (const side of both) {
          fitting(k, m.walnut, s * w * .5, 1.171, .093 * side, .084, 2.342, .014);
          fitting(k, m.gold, s * (.5 * w - .039), 1.171, .102 * side, .008, 2.342, .006);
        }
      }
      fitting(k, m.wenge, 0, 2.363, .001, w + .111, .098, .189);
      fitting(k, m.walnut, 0, 2.411, .002, w + .129, .036, .213);
      fitting(k, m.gold, 0, .001, 0, w - .088, .0025, .092);
    });
  }
}

export function enclosure(k: Studio, stations: Plan, span: number) {
  const { m, add } = k;
  const [[w], , [, joint], [, d]] = stations;
  // The separating wall abuts the second fin of the long bay. A recessed
  // wet core occupies the remaining floor area behind the bed.
  const split = joint + (d - joint) / 3;
  const end = w + (104 - w * d) / (split - 2.2);
  const plan: Plan = [[.064, .063], [w, .063], [w, 2.2], [end, 2.2], [end, split], [w, split], [w, d], [.064, d]];
  // The finish planes below form the top of the slab itself. Close the
  // perimeter and underside without a second coplanar surface underneath.
  const soffit = new THREE.ShapeGeometry(new THREE.Shape(plan.map(([a, b]) => new THREE.Vector2(a, b))));
  add(m.wenge, soffit.rotateX(pi / 2), 0, -.109, 0);
  plan.forEach(([x, z], i) => {
    const [u, v] = plan[(i + 1) % plan.length];
    k.strip(m.wenge, 1, (t, high) => [u + (x - u) * t, high ? 0 : -.109, v + (z - v) * t]);
  });
  function floor(mat: THREE.Material, left: number, right: number, back: number, front: number) {
    const sx = right - left, sz = front - back;
    add(mat, new THREE.PlaneGeometry(sx, sz, Math.ceil(sx / .212), Math.ceil(sz / .212)).rotateX(-pi / 2),
      (left + right) / 2, 0, (back + front) / 2);
  }
  floor(m.pearl, .064, 5.484, .063, split);
  floor(m.pearl, .064, 4.87, split, d);
  floor(m.walnut, 5.484, w, .063, 2.2);
  floor(m.tile, 5.484, end, 2.2, split);
  floor(m.shell, 4.87, w, split, d);
  for (const x of [4.881, 5.009, w - .158])
    fitting(k, x === 5.009 ? m.wenge : m.gold, x, .001, 10.06, .018, .003, 5.424);
  for (const z of [7.513, 12.551])
    fitting(k, m.wenge, 6.15, .001, z, 2.306, .003, .022);
  // Each broad leaf gets an independent light grid but keeps one finish.
  function wall(mat: THREE.Material, x1: number, z1: number, x2: number, z2: number, lo = 0) {
    const w = x2 - x1, d = z2 - z1;
    add(mat, new THREE.BoxGeometry(w, 2.926 - lo, d, Math.ceil(w / .372), Math.ceil((2.926 - lo) / .353), Math.ceil(d / .372)),
      .5 * (x1 + x2), .5 * (lo + 2.926), .5 * (z1 + z2));
  }
  wall(m.linen, w - .103, .049, w, 2.211);
  wall(m.shell, 5.441, 2.155, end, 2.269);
  wall(m.shell, end - .112, 2.256, end, split + .041);
  wall(m.linen, 5.422, .052, 5.546, .443);
  wall(m.linen, 5.422, .442, 5.546, 1.811, 2.36);
  wall(m.linen, 5.422, 1.804, 5.546, 5.817);
  wall(m.linen, 5.422, 5.808, 5.546, 7.076, 2.362);
  wall(m.linen, 5.422, 7.068, 5.546, split);
  wall(m.linen, .055, split - .068, 3.443, split + .068);
  wall(m.linen, 3.44, split - .068, 5.078, split + .068, 2.355);
  wall(m.shell, 5.071, split - .068, end - .086, split + .068);
  wall(m.linen, w - .117, split + .065, w, d);
  wall(m.linen, .059, d - .112, w - .09, d);
  for (const [x, z, sx, sz] of [[5.402, 3.784, .052, 3.883], [1.812, 7.192, 3.184, .056],
    [3.737, 12.716, 7.192, .052], [7.325, 10.05, .058, 5.37]]) fitting(k, m.wenge, x, .056, z, sx, .112, sz);
  thresholds(k);
  curtainWall(k, stations, span);
  ceiling(k, w, d, end, split);
}
