import { half, seq } from './space-bund-yuanming-kit';
import type { Plan, Point } from './space-shanghai-block';
import {
  chamfered, ellipse, jadeX, jadeZ, lower, pi, rectangle, sideLights, signs, type Atelier,
} from './space-shanghai-yuanming-explore-kit';

// The two squarish rear openings are the only pair on the north return
// with the spacing of the scroll, the green side cases and the desk.
function gourd(x: number, y: number, w: number, h: number): Plan {
  const side: Plan = [[0, -1], [.43, -.98], [.63, -.92], [.78, -.812], [.809, -.721],
    [.906, -.708], [.976, -.616], [1, -.46], [.972, -.23], [.889, -.07], [.778, 0]];
  const right = [...side, ...side.slice(0, -1).reverse().map(([u, v]): Point => [u, -v])];
  const loop = [...right, ...right.slice(1, -1).reverse().map(([u, v]): Point => [-u, v])];
  return loop.map(([u, v]) => [x + u * w / 2, y + v * h / 2]);
}

function bamboo(k: Atelier, x: number, z: number, base: number, h: number, radius = .042) {
  const { m, disc } = k;
  disc(m.jade, x, base + h / 2, z, radius, h, radius, 1, 8);
  for (const t of [.035, .31, .592, .908]) {
    disc(m.cloud, x, base + t * h, z, radius * 1.12, .037, radius * 1.12, .91, 8);
    disc(m.brass, x, base + t * h - .021, z, radius * 1.05, .011, radius * 1.05, 1, 8);
  }
}

function cloudScroll(k: Atelier) {
  const { m, box, motif } = k;
  box(m.ink, 0, 2.306, .528, .95, 2.43, .021);
  box(m.linen, 0, 2.314, .55, .851, 1.92, .029);
  box(m.plaster, 0, 2.3, .568, .785, 1.593, .014);
  box(m.red, .283, 1.621, .58, .07, .083, .006);
  for (const s of signs) box(m.brass, 0, 2.306 + 1.207 * s, .551, .991, .04, .051);
  // A few broad, tapered ink cuts on the vertical Penglai scroll. The
  // shared typeface does not have the first character in this inscription.
  const stroke = (y: number, pts: Plan, thick = .035) => {
    for (let i = 1; i < pts.length; ++i) {
      const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
      const d = Math.hypot(x2 - x1, y2 - y1), a = thick * (y2 - y1) / d, b = thick * (x1 - x2) / d;
      motif(m.ink, [[x1 + a, y + y1 + b], [x1 - a, y + y1 - b],
        [x2 - a * .37, y + y2 - b * .37], [x2 + a * .37, y + y2 + b * .37]], .581 + .00011 * i);
    }
  };
  for (const y of [2.678, 1.988]) {
    stroke(y, [[-.267, .21], [.268, .241]]);
    stroke(y, [[-.13, .30], [-.092, .14]]);
    stroke(y, [[.117, .302], [.066, .135]]);
  }
  const a = 2.678;
  stroke(a, [[.004, .167], [-.062, .082]]);
  stroke(a, [[-.012, .119], [.195, .14], [-.122, -.021]], .03);
  stroke(a, [[-.015, .077], [.283, -.021]], .024);
  for (const t of [-.021, -.093, -.169]) stroke(a, [[-.108, t], [.222, t + .031]], .025);
  stroke(a, [[.065, .013], [.042, -.256]]);
  stroke(a, [[-.222, .125], [-.158, .069]]);
  stroke(a, [[-.279, -.013], [-.155, .012], [-.227, -.118], [-.186, -.203]], .03);
  stroke(a, [[-.302, -.25], [-.172, -.206], [.298, -.269]]);
  const b = 1.988;
  stroke(b, [[-.204, .09], [.227, .116]]);
  stroke(b, [[-.16, .031], [-.094, -.031]]);
  stroke(b, [[.162, .07], [.1, -.018]]);
  stroke(b, [[-.26, -.092], [.27, -.05]]);
  stroke(b, [[0, .146], [-.021, -.3]]);
  stroke(b, [[-.031, -.093], [-.284, -.271]]);
  stroke(b, [[.02, -.098], [.286, -.262]]);
}

function windows(k: Atelier) {
  const { m, box, plaque, motif, place, lettering, pane } = k;
  place(half, 0, 0, pi / 2, () => {
    box(m.jade, jadeZ, .967, .437, 6.055, 1.259, .117);
    box(m.jade, jadeZ, 4.149, .433, 6.05, .477, .115);
    let last = -18.73;
    for (const u of [-sideLights[5], -sideLights[4]]) {
      box(m.jade, (u - .72 + last) / 2, 2.766, .426, u - .72 - last, 2.362, .137);
      last = u + .72;
      pane(u, 2.76, .257, 1.455, 2.336);
      const opening = gourd(u, 2.563, 1.044, 1.672);
      plaque(m.jade, rectangle(u, 2.753, 1.467, 2.347), .309, .141, [opening]);
      // Continuous cut-out with a separate brass lip, readable on both sides.
      for (const s of signs) {
        place(u, 0, s > 0 ? .452 : .307, s > 0 ? 0 : pi, () => {
          motif(m.cloud, gourd(0, 2.563, 1.181, 1.82), 0, 'front', [gourd(0, 2.563, 1.042, 1.67)]);
          motif(m.brass, gourd(0, 2.563, 1.084, 1.715), .003, 'front', [gourd(0, 2.563, 1.039, 1.669)]);
          for (const t of signs) for (const f of signs) {
            const x = t * .56, y = 2.565 + f * .766;
            motif(m.cloud, ellipse(x, y, .12, .084, 10, t * f * .41), .005);
            motif(m.plaster, ellipse(x + t * .057, y - f * .093, .05, .073, 9), .006);
            motif(m.brass, ellipse(x, y, .053, .047, 10), .007, 'front', [ellipse(x, y, .035, .032, 9)]);
          }
          box(m.brass, 0, 3.677, .015, 1.209, .201, .019);
          if (s < 0) lettering(m.glow, 'BEAST', 0, 3.677, .029, .783, .128);
          else box(m.glow, 0, 3.677, .028, 1.159, .149, .017);
        });
      }
      for (const s of signs) {
        box(m.ink, u + s * .714, 2.758, .243, .061, 2.345, .122);
        box(m.ink, u, 2.76 + s * 1.132, .245, 1.357, .076, .116);
        bamboo(k, u + s * .762, .52, .616, 3.087);
      }
      box(m.dark, u, 1.557, .453, 1.629, .099, .333);
      box(m.cloud, u, 3.876, .48, 1.659, .093, .219);
      box(m.brass, u, 3.818, .488, 1.661, .028, .203);
    }
    box(m.jade, (last - 12.556) / 2, 2.766, .432, -12.556 - last, 2.362, .137);
    place(jadeZ, 0, 0, 0, () => cloudScroll(k));
  });
}

function wallCases(k: Atelier) {
  const { box, m, motif, plaque, place, pane, disc, bead } = k;
  box(m.jade, 4.156, 2.459, jadeZ, .22, 4.041, 6.272);
  box(m.dark, 7.911, 2.46, -18.616, 7.731, 4.026, .19);
  box(m.dark, 7.928, .595, -18.451, 7.514, .276, .162);
  box(m.jade, 7.875, 4.295, jadeZ, 7.774, .312, 6.276);
  for (const s of signs) {
    const x = s > 0 ? 10.195 : 5.259;
    box(m.jade, x, 2.432, -12.704, s > 0 ? 3.327 : 2.171, 3.976, .174);
  }
  // The back wall has broad, flush green panels. Keep the two lantern
  // strips inside the chamfer, clear of the individual tall object cases.
  for (const x of [5.248, 7.875, 10.505]) {
    box(m.jade, x, 2.283, -18.491, 2.359, 3.403, .12);
    motif(m.cloud, chamfered(2.095, 2.818, .228, x, 2.172), -18.423, 'front',
      [chamfered(2.04, 2.763, .213, x, 2.172)]);
    box(m.glow, x, 3.756, -18.392, 2.276, .119, .068);
  }
  for (const s of signs) {
    const x = 7.877 + s * 1.314;
    box(m.glow, x, 2.194, -18.39, .233, 3.044, .181);
    for (const t of signs) bamboo(k, x + t * .138, -18.304, .597, 3.291, .032);
  }
  place(4.27, 0, jadeZ, -pi / 2, () => {
    box(m.dark, 0, .633, .23, 5.17, .368, .493);
    box(m.jade, 0, 3.921, .241, 5.299, .334, .548);
    box(m.brass, 0, 3.766, .496, 5.201, .032, .127);
    for (const i of seq(4)) {
      const x = (i - 1.5) * 1.244;
      box(m.dark, x, 2.344, .211, 1.235, 3.038, .427);
      const niche = gourd(x, 2.587, .742, 1.565);
      const small = gourd(x, 1.494, .666, .464);
      // Set the actual luminous backing behind the carved reveal, with
      // a transparent guard and a supported stone under every object.
      box(m.glow, x, 2.446, .424, .792, 2.402, .026);
      plaque(m.jade, rectangle(x, 2.278, 1.219, 2.94), .441, .137, [niche, small]);
      pane(x, 2.354, .592, 1.081, 2.7);
      for (const [y, w, h] of [[2.587, .742, 1.565], [1.494, .666, .464]]) {
        motif(m.cloud, gourd(x, y, w + .073, h + .073), .58, 'front', [gourd(x, y, w - .002, h - .002)]);
      }
      box(m.glow, x, 3.699, .574, 1.111, .144, .057);
      box(m.cloud, x, 2.126, .516, .633, .056, .153);
      disc(m.marble, x, 2.186, .519, .12, .085, .066, .83, 8);
      disc(m.brass, x, 2.411, .526, .018, .409, .018, .87, 7);
      bead([m.ochre, m.rose, m.red, m.amber][i], x, 2.678, .517, .157, .178, .058);
      for (const s of signs) bead(m.chalk, x + .105 * s, 2.637, .533, .066, .147, .045, .81 * s);
      bead(m.cloud, x, 1.5, .511, .178, .093, .059);
    }
    for (const i of seq(5)) bamboo(k, (i - 2) * 1.245, .574, .786, 2.991);
  });
  for (const x of [4.611, 11.293]) for (const z of [-18.156, -13.109]) {
    const s = Math.sign(x - jadeX), t = Math.sign(z - jadeZ);
    place(x, 0, z, -Math.atan2(-s, -t), () => {
      box(m.jade, 0, 2.27, -.103, 1.387, 3.693, .232);
      box(m.glow, 0, 2.235, .053, .225, 3.076, .079);
      for (const v of signs) bamboo(k, .155 * v, .091, .61, 3.24, .032);
      box(m.brass, 0, .65, .047, .484, .078, .173);
    });
  }
}

function floorAndCanopy(k: Atelier) {
  const { m, box, place, disc, motif, rod, strip, bead } = k;
  place(jadeX, 0, jadeZ, 0, () => {
    motif(m.dark, chamfered(7.446, 5.992, .531), lower + .003, 'up');
    motif(m.cloud, chamfered(6.734, 5.278, .418), lower + .005, 'up');
    motif(m.marble, chamfered(6.532, 5.076, .362), lower + .007, 'up');
    for (let row = -6; row <= 6; ++row) for (let col = -8; col <= 8; ++col) {
      if (Math.abs(row) === 6 && Math.abs(col) === 8 || (row + col) % 2) continue;
      const tint = (row * 131 + col * 127 + 1400) % 7;
      motif(tint === 0 ? m.jade : m.cloud, rectangle(col * .376, row * .377, .371, .373), lower + .009, 'up');
    }
    for (const s of signs) for (const i of seq(8)) {
      const x = (i - 3.5) * .746, z = s * 2.806;
      const loop = ellipse(x, z, .217, .112, 13);
      motif(m.jade, loop, lower + .006, 'up', [ellipse(x, z, .162, .081, 12)]);
      motif(m.cloud, ellipse(x + s * .204, z, .068, .053, 8), lower + .007, 'up');
    }
    // Faceted, shallow light well. Short edges turn at 45 degrees and
    // scallops hang below each broad face. The two rosettes are solid.
    const rings = [chamfered(5.92, 4.97, .712), chamfered(5.747, 4.668, .68),
      chamfered(5.437, 3.993, .589), chamfered(4.874, 3.243, .536)];
    const heights = [3.623, 3.874, 4.082, 4.116];
    for (let i = 0; i < 8; ++i) {
      const j = (i + 1) % 8;
      const p = (level: number, t: number): Point => {
        const a = rings[level][i], b = rings[level][j];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      };
      const n = i % 2 ? 1 : i % 4 ? 2 : 3;
      for (let level = 0; level < 3; ++level) {
        const y = heights[level], h = heights[level + 1];
        strip(m.glow, n * (level ? 1 : 8), (t, inside) => {
          const [x, z] = p(level + Number(inside), t);
          return [x, inside ? h : y - (level ? 0 : .115 * Math.sin(t * n * pi) ** 2), z];
        });
        const [x, z] = p(level + 1, 0), [u, w] = p(level + 1, 1);
        rod(m.dark, [x, h - .008, z], [u, h - .008, w], .029, .031, false);
        for (let f = 0; f < n; ++f) {
          const t = f / n, [a, b] = p(level, t), [c, d] = p(level + 1, t);
          rod(m.dark, [a, y, b], [c, h, d], .033, .031, false);
          bead(m.jade, c, h - .012, d, .059, .051, .059);
          if (!level) {
            bead(m.cloud, a, y - .021, b, .131, .092, .115);
            bead(m.brass, a, y - .072, b, .084, .104, .077);
          }
        }
      }
    }
    motif(m.glow, rings[3], 4.119, 'down');
    for (const s of signs) {
      const x = 1.341 * s;
      disc(m.brass, x, 4.069, 0, .683, .106, .672, 1.063, 12);
      disc(m.cloud, x, 4.016, 0, .61, .074, .606, 1.019, 16);
      disc(m.glow, x, 3.969, 0, .484, .074, .483, 1.14, 16);
      for (const j of seq(12)) {
        const a = j * pi / 6;
        bead(m.dark, x + .559 * Math.cos(a), 3.967, .559 * Math.sin(a), .037);
      }
    }
    box(m.dark, 0, 4.087, 0, .034, .069, 3.302);
    box(m.brass, 0, 4.069, 0, 1.457, .053, .026);
    disc(m.glow, 0, 4.015, 0, .199, .082, .192, 1.22, 12);
  });
}

function jadeFrog(k: Atelier) {
  const { m, ball, rod } = k;
  ball(m.marble, 0, .109, -.044, .184, .119, .193, 10, -.22);
  ball(m.marble, 0, .187, .091, .148, .103, .121, 10, -.23);
  ball(m.chalk, 0, .155, .125, .128, .066, .112, 8);
  for (const s of signs) {
    ball(m.marble, s * .15, .083, -.098, .087, .077, .127, 8);
    ball(m.plaster, s * .103, .25, .122, .041, .046, .039, 7);
    ball(m.rose, s * .105, .257, .146, .026, .029, .028, 7);
    rod(m.chalk, [s * .105, .165, .026], [s * .133, .027, .101], .039);
    ball(m.marble, s * .135, .019, .126, .041, .019, .066, 7);
  }
}

function counters(k: Atelier) {
  const { m, disc, place, slab, box, bead, rod, ring } = k;
  place(7.685, lower + .009, jadeZ, 0, () => {
    slab(m.dark, chamfered(.95, .761, .172), 0, .094);
    slab(m.jade, chamfered(.832, .675, .151), .087, .713);
    slab(m.dark, chamfered(2.079, 1.183, .256), .789, .089);
    slab(m.jade, chamfered(2.106, 1.215, .26), .865, .068);
    slab(m.cloud, chamfered(2.07, 1.177, .247), .93, .016);
    slab(m.jade, chamfered(1.977, 1.094, .216), .943, .011);
    disc(m.dark, 0, 1.213, 0, .302, .526, .248, .869, 8);
    disc(m.cloud, 0, 1.509, 0, .414, .089, .398, .83, 8);
    disc(m.marble, 0, 1.591, 0, .31, .089, .309, .763, 8);
    place(0, 1.636, 0, .552, () => jadeFrog(k));
    for (const s of signs) {
      const x = s * .666;
      slab(m.dark, chamfered(.48, .71, .066, x), .956, .045);
      slab(m.cloud, chamfered(.413, .638, .045, x), 1.002, .027);
      for (const i of seq(3)) {
        const z = (i - 1) * .198;
        disc(m.marble, x + .024, 1.051, z, .089, .043, .084, 1.091, 9);
        ring(m.brass, x + .024, 1.079, z, .061, .009, .061, false, 10);
        bead(i === 1 ? m.rose : m.turquoise, x + .087, 1.092, z, .022);
      }
    }
    disc(m.marble, 0, 1.009, .378, .149, .114, .102, .888, 12);
    disc(m.brass, 0, 1.071, .378, .124, .025, .092, .841, 12);
  });
  place(10.38, lower + .009, jadeZ, pi / 2, () => {
    slab(m.dark, chamfered(1.694, .72, .084), 0, .146);
    slab(m.jade, chamfered(1.86, .807, .113), .126, .765);
    slab(m.cloud, chamfered(1.907, .853, .122), .884, .034);
    slab(m.jade, chamfered(1.969, .897, .117), .909, .071);
    for (const s of signs) {
      disc(m.marble, s * .673, 1.017, .13, .116, .078, .099, 1.133, 10);
      for (const j of seq(5)) {
        const a = 2 * pi * j / 5;
        bead(s === 1 ? m.rose : m.turquoise, s * .673 + .055 * Math.cos(a), 1.071,
          .13 + .055 * Math.sin(a), .032, .048, .034);
      }
      for (const i of seq(3)) {
        disc(m.brass, s * (.533 + i * .121), 1.011, -.191, .051, .058, .051, 1.033, 8);
        bead(m.ochre, s * (.533 + i * .121), 1.046, -.191, .035, .021, .035);
      }
    }
    box(m.plaster, 0, .997, .089, .837, .034, .376);
    for (let j = 0; j < 6; ++j) {
      const x = (j - 2.5) * .127;
      box(j % 2 ? m.rose : m.linen, x, 1.027, .097, .117, .026, .32);
      box(m.brass, x, 1.045, .131, .114, .012, .036);
    }
    for (const s of signs) rod(m.brass, [s * .312, .011, -.694], [s * .221, .476, -.632], .026);
    disc(m.linen, 0, .473, -.67, .29, .084, .227, .948, 12);
    box(m.jade, 0, .732, -.828, .56, .488, .065);
  });
}

export function penglai(k: Atelier) {
  windows(k);
  wallCases(k);
  floorAndCanopy(k);
  counters(k);
}
