import type { CourtKit } from './space-shanghai-banks31-laobaidu-navale-court';
import { grounds } from './space-shanghai-banks31-laobaidu-navale-court-plan';
import { at, both, frame, lid, point, segment } from './space-shanghai-banks31-laobaidu-navale-kit';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { length, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';

const { fence, opening, west, cover, hedge, trees } = grounds;

// The low slats on the ramp run behind a separate metal picket fence.
function shade(k: CourtKit) {
  const { box, iron, curb, white } = k;
  const [l, s, r, n] = cover;
  const w = r - l, d = n - s, x = (l + r) / 2, t = (s + n) / 2;
  for (const sign of both) {
    const z = -t + sign * (d / 2 - .151);
    box(curb, frame, x, -.361, z, w, 1.168, .327);
    box(iron, frame, x, .769, z, w, .156, .341);
    for (let j = 0; j <= 6; j++) {
      const u = l + .111 + (w - .222) * j / 6;
      box(iron, frame, u, .852, z, .197, 1.493, .25);
    }
    box(iron, frame, x, 2.232, z, w, .217, .301);
  }
  box(curb, frame, r - .176, -.357, -t, .337, 2.641, d - .339);
  box(k.glass, frame, x, 2.276, -t, w - .231, .082, d - .379);
  for (let i = 0; i < 41; i++)
    box(iron, frame, l + (i + .5) * w / 41, 2.356, -t, .278, .184, d - .021);
  box(white, frame, l + .118, 2.203, -t, .184, .281, d + .052);
}

function boundary(k: CourtKit) {
  const { curb, box, white, iron, lamp } = k;
  for (const [i, [x, t]] of fence.entries()) {
    box(curb, frame, x, -.376, -t, .794, 3.043, .476);
    box(white, frame, x, 2.644, -t, .852, .087, .523);
    box(iron, frame, x, .476, .258 - t, .133, 2.013, .055);
    box(lamp, frame, x, .592, .284 - t, .061, 1.791, .044);
    if (i === opening || i === fence.length - 1) continue;
    const w = fence[i + 1][0] - x, f = at(x, t);
    box(curb, f, w / 2, -.365, 0, w - .778, .737, .321);
    for (const y of [.422, 1.847, 2.271]) box(iron, f, w / 2, y, 0, w - .767, .077, .136);
    const n = Math.ceil((w - .884) / .163);
    for (let j = 0; j < n; j++) {
      const u = .442 + (j + .5) * (w - .884) / n;
      iron.strut(f(u, .337), f(u, 2.517), .049, 4, .077);
    }
  }
  for (let i = 1; i < west.length; i++) {
    const a = west[i - 1], b = west[i], f = segment(a, b), w = length(a, b);
    box(curb, f, w / 2, -.373, 0, w + .075, 2.543, .297);
    box(iron, f, w / 2, 2.146, 0, w + .118, .117, .392);
    const n = Math.ceil(w / 6.416);
    for (let j = 1; j <= n; j++) box(curb, f, w * j / n, -.37, 0, .41, 2.692, .442);
  }
}

function lawns(k: CourtKit) {
  k.slab(k.turf, [[-.428, -19.682], [31.292, -19.682], [31.292, -14.137], [35.469, -10.101],
    [40.418, -7.233], [41.751, -.822], [-.428, -.822]], -.377, .006);
  k.slab(k.turf, [[-12.241, -19.613], [-5.286, -19.613], [-5.286, -6.528],
    [-.265, -6.528], [-.265, -.221], [-12.906, 46.757], [.289, 53.711],
    [-.468, 57.839], [-19.383, 57.361], [-24.864, 56.803],
    [-31.642, 54.829], [-22.966, 26.271], [-15.195, 1.281]], -.379, .008);
  k.slab(k.turf, [[52.835, 3.487], [55.09, 3.536], [54.648, 12.824], [47.334, 23.412],
    [39.708, 28.954], [34.021, 39.616], [29.839, 39.198], [32.384, 30.561],
    [36.693, 25.79], [44.058, 20.717], [50.172, 12.17]], -.381, .009);
  for (const [l, s, r, n] of hedge) {
    const x = (l + r) / 2, t = (s + n) / 2, w = r - l, d = n - s;
    k.box(k.curb, frame, x, -.362, -t, w, .549, d);
    k.box(k.hedge, frame, x, .143, -t, w - .169, .593, d - .179);
    const count = Math.ceil(w / 1.361);
    for (let i = 0; i < count; i++) {
      const u = l + (i + .5) * w / count, h = .158 + .11 * Math.sin(i * 1.352);
      k.box(k.hedge, frame, u, .722, -t, w / count - .267, h, d - .451);
    }
  }
}

function westPath(k: CourtKit) {
  for (const [x, t] of [[-3.193, 3.734], [-7.831, 18.843], [-11.345, 30.761], [-14.704, 42.11]]) {
    const f = at(x, t, -.781);
    k.box(k.walk, f, -3.656, .006, 0, 7.312, .036, .976);
    k.box(k.curb, f, -5.366, .042, .592, .122, .749, .133);
    k.box(k.lamp, f, -5.366, .776, .592, .133, .097, .168);
  }
  k.box(k.walk, at(-13.74, 20.837, 1.287), 0, .007, 0, 41.973, .053, 1.053);
  k.box(k.walk, frame, -2.814, .007, 5.073, 1.529, .039, 3.793);
  k.box(k.walk, at(-2.817, -4.19, .168), -2.591, .007, 0, 5.386, .062, 1.384);
  k.box(k.walk, frame, -7.892, .007, 1.503, 1.223, .052, 5.179);
  // Two adjoining rounded areas at the end of the path.
  const mat = new Members(k.site.g, k.site.finish('Play surface', 0x9b5d48, .018, .868, .018));
  for (const s of both) {
    const edge: Plan = [];
    for (let j = 0; j < 17; j++) {
      const u = j * Math.PI * 2 / 17;
      edge.push([-25.651 + s * 1.462 + 2.616 * Math.cos(u), 50.421 - s * 1.672 + 3.171 * Math.sin(u)]);
    }
    const y = .086 + s * .019;
    lid(mat, edge, y);
    for (let j = 0; j < 4; j++) {
      const x = -25.819 + 1.852 * s + Math.cos(j * 2.173), t = 50.494 - s * 1.664 + Math.sin(j * 2.173);
      k.curb.quad(point([x - .341, t], y + .017), point([x, t - .328], y + .017),
        point([x + .34, t], y + .017), point([x, t + .384], y + .017));
    }
  }
  mat.flush();
}

export function garden(k: CourtKit) {
  lawns(k);
  shade(k);
  boundary(k);
  westPath(k);
  const tree = courtyardTrees(k.site, 'Plane trees', 0x485833, .018, .811);
  for (const [i, [x, t]] of trees.entries()) {
    const smaller = i === 6 || i === 7 || i === 8 || i === 19;
    const a = 3.92 + .671 * Math.sin(2.404 * i);
    const h = (smaller ? 5.194 : 8.119) + 1.043 * Math.cos(3.456 * i);
    const d = (smaller ? 2.378 : 3.327) + .48 * Math.sin(.746 * i);
    tree([...point([x, t], .011), a, h, d, d * .913, i * .486, i % 4 ? 2 : 1, 7265 + i]);
  }
}
