import { tree } from './space-shanghai-planting';
import { axis, box, drum, pair, pavement, pi, surface, type Cssc, type Face, type Members, type Plan, type Vec3 } from './space-shanghai-bund-cssc-kit';

// The common typeface has 船 but no 舶. Draw only that character as metal
// strokes in the same local frame. Do not mutate or extend the shared font.
function bo(ink: Members, f: Face, x: number, y: number, z: number, size: number) {
  function stroke(p: Plan) {
    const path = p.map(([u, v]) => f(x + (u - 5) * size / 10, y + (v - 5) * size / 10, z));
    // Open strokes. Closing a two-point path doubles every face.
    ink.chain(path, size * .083, 4, false, .034);
  }
  stroke([[2.88, 9.83], [2.17, 8.23]]);
  stroke([[.41, .53], [1.07, 2.67], [1.19, 8.19], [4.13, 8.19], [4.13, .81], [2.85, .81]]);
  stroke([[1.98, 7.4], [2.94, 5.95]]);
  stroke([[.07, 4.81], [4.9, 5.33]]);
  stroke([[1.98, 3.98], [2.96, 2.45]]);
  stroke([[7.64, 9.88], [6.84, 8.14]]);
  stroke([[5.73, .2], [5.73, 8.16], [9.39, 8.16], [9.39, .2]]);
  stroke([[5.8, 4.78], [9.36, 4.78]]);
  stroke([[5.82, 1.05], [9.42, 1.05]]);
}

function monument(k: Cssc, f: Face) {
  const { m, script } = k;
  const edge: Plan = [[-5.98, .239], [-5.95, .87], [-5.63, 1.456], [-5.09, 1.922], [.11, 2.213],
    [5.06, 1.925], [5.74, 1.33], [6.01, .79], [6.06, .239]];
  const point = (i: number, d: number) => f(edge[i][0], edge[i][1], d);
  const center = f(.07, 1.064, .54), rear = f(.07, 1.064, -.54);
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length;
    m.marble.triangle(center, point(j, .54), point(i, .54));
    m.marble.triangle(rear, point(i, -.54), point(j, -.54));
    m.marble.quad(point(i, .54), point(j, .54), point(j, -.54), point(i, -.54));
  }
  box(m.graphite, f, 0, .232, 0, 12.21, .091, 1.17);
  script(m.bronze, f, 'CSSC', [-3.69, 1.28, .543], 3.06, .855, .061, .24);
  script(m.bark, f, '中国船', [-1.07, 1.353, .545], 2.012, .59, .045);
  bo(m.bark, f, .252, 1.353, .569, .597);
  script(m.bark, f, '集团有限公司', [2.567, 1.353, .544], 3.958, .59, .045);
  script(m.bark, f, 'CHINA STATE SHIPBUILDING CORPORATION LIMITED', [1.203, .804, .546], 6.584, .146, .025);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.72;
    box(m.graphite, f, x, .246, .912, .448, .093, .152);
    box(m.lamp, f, x, .296, .91, .386, .022, .067);
  }
}

function flags(k: Cssc, f: Face) {
  const { m } = k;
  for (const i of [-1, 0, 1]) {
    const x = i * 2.35, high = i === 0 ? 15.97 : 15.24, depth = -.27;
    drum(m.chrome, f, x, depth, .211, .73, .248, .205, 12);
    drum(m.chrome, f, x, depth, .686, high + .084, .109, .056, 10);
    drum(m.metal, f, x, depth, high + .041, high + .181, .081, .039, 8);
    m.metal.strut(f(x + .127, .579, depth), f(x + .06, high - .06, depth), .012);
    const cloth = !i ? m.red : i < 0 ? m.blue : m.ivory;
    const reach = i ? 1.96 : 2.22;
    function point(u: number, v: number, offset = 0): Vec3 {
      const wave = Math.sin(9 * u + .63 * v + i * .71);
      return f(x + .077 + reach * (.787 * u + .033 * u * wave),
        high - .071 - reach * (v * 2 / 3 + .43 * u ** 1.34 + .046 * u * Math.cos(6.28 * u + i)),
        depth + .134 * Math.sin(6.21 * u + .51 * i) + .141 * u * wave + offset);
    }
    for (let col = 0; col < 16; col++) for (let row = 0; row < 5; row++) {
      const a = col / 16, b = (col + 1) / 16, u = row / 5, v = (row + 1) / 5;
      cloth.quad(point(a, u), point(a, v), point(b, v), point(b, u));
    }
    if (i === 0) {
      // 30 x 20 construction grid. The four smaller stars face the large one.
      for (const [u, v, r] of [[5, 5, 3], [10, 2, 1], [12, 4, 1], [12, 7, 1], [10, 9, 1]]) {
        const angle = r === 3 ? -pi / 2 : Math.atan2(5 - v, 5 - u);
        const star = (j: number) => {
          const a = angle + j * pi / 5, s = r * (j % 2 ? .382 : 1);
          return point((u + s * Math.cos(a)) / 30, (v + s * Math.sin(a)) / 20, .014);
        };
        for (let j = 0; j < 10; j++) m.gold.triangle(point(u / 30, v / 20, .014), star(j + 1), star(j));
      }
    } else {
      const print = i < 0 ? m.ivory : m.blue;
      // Small, folded block letters printed directly on the two house flags.
      for (let n = 0; n < 4; n++) {
        const u = .138 + n * .177;
        const stroke = (a: number, b: number, c: number, d: number) => {
          const p = (x: number, y: number) => point(u + x * .145 + .039 * (1 - y), .403 + y * .181, .012);
          print.quad(p(a, b), p(a, d), p(c, d), p(c, b));
        };
        stroke(0, 0, 1, .18); stroke(0, .82, 1, 1);
        const s = n === 1 || n === 2;
        stroke(0, .18, .21, s ? .422 : .82);
        if (s) { stroke(0, .422, 1, .58); stroke(.79, .58, 1, .82); }
      }
    }
  }
}

export function csscCourt(k: Cssc) {
  const { hq: f, m, slab, g } = k;
  // Drive 1547907792 is skewed 2.4 degrees to the curtain wall. Keep
  // the six-metre asphalt strip and its traffic lane at the original grade.
  const curb = (x: number) => 18.167 + .04192 * x;
  const front = (x: number) => 24.314 + .04192 * x;
  slab(m.court, f, [[-22.74, curb(-22.74)], [-22.74, -23.4], [22.45, -23.4], [22.45, curb(22.45)]], .001, pavement);
  const edge = axis(f, 0, curb(0) - .096, Math.atan(.04192));
  box(m.stone, edge, -.13, .12, 0, 45.12, .212, .152);
  for (const side of pair) {
    box(m.graphite, f, side * 11.32, .219, 17.01, 10.32, .02, .167);
    for (let i = 0; i < 19; i++) box(m.metal, f, side * (6.42 + i * .538), .235, 17.01, .033, .016, .16);
    box(m.court, f, side * 20.554, .343, 1.57, 2.45, .272, 25.6);
    box(m.lawn, f, side * 20.554, .564, 1.57, 2.2, .36, 25.37);
    for (let i = 0; i < 3; i++) {
      const x = side * 20.664, z = 12.12 - i * 9.32;
      tree(g, f(x, .674, z), 6.78 + .43 * i + side * .18, 1.36 + i * .092, m.bark.material, m.leaf.material);
      for (let j = 0; j < 3; j++) {
        const a = 2 * pi * j / 3;
        m.bark.strut(f(x + Math.cos(a) * .884, .726, z + Math.sin(a) * .884), f(x, 2.89, z), .063, 5);
      }
    }
  }
  // The inscribed stone and mast footings stand on the inside edge of
  // the planted verge. The existing park and its trees remain in place.
  slab(m.court, f, [[-13, front(-13)], [12.8, front(12.8)], [12.8, 39.1], [-13, 39.1]], .003, pavement);
  box(m.lawn, f, -.1, .244, 31.83, 13.09, .081, 7.628);
  box(m.lawn, f, -.1, .246, 24.2 + 1.277, 13.09, .087, .453);
  for (const side of pair) {
    box(m.lawn, f, side * 11.63, .284, 30.86, 1.62, .152, 10.73);
    box(m.stone, f, side * 6.74, .264, 31.92, .162, .109, 7.824);
    for (let i = 0; i < 4; i++) {
      const x = side * (7.54 + i * 1.48);
      drum(m.metal, f, x, 38.64, .206, 1.047, .057, .057, 8);
      drum(m.chrome, f, x, 38.64, .993, 1.098, .079, .067, 8);
    }
    // Low pedestrian crossings bridge the paving in the site collision
    // mesh, leaving all mapped road geometry and vehicles intact.
    const a = side * 8.834;
    const crossing = axis(f, a, curb(a), Math.atan(.04192));
    surface(m.graphite, crossing, -1.71, 1.71, -.066, 6.212, .027);
    for (let i = 0; i < 8; i++) surface(m.court, crossing, -1.586, 1.586, i * .74 + .26, i * .74 + .628, .039);
  }
  monument(k, axis(f, 0, 26.951));
  flags(k, axis(f, 0, 26.274));
}
