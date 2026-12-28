import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face } from './space-shanghai-block';
import { east, level, north, pi, sides, south, west, type Exchange } from './space-shanghai-sse-tower-kit';

const floor = level[4], mid = 9;

// A period interpretation of the former floor at 528 Pudong South Road.
// The central pit, CRT desks and suspended boards are based on photographs
// taken before the move to the Yanggao South Road building.
export function tradingHall(k: Exchange) {
  const { g, m, box, pane, rect, strip, drum } = k;
  box(m.rug, 0, floor - .065, mid, 61.68, .13, 42.92);
  box(m.wood, 0, 19.852, -12.549, 61.61, 4.097, .337);
  box(m.wood, 0, 19.852, 30.552, 61.61, 4.097, .337);
  box(m.white, 0, 31.119, mid, 61.74, .398, 43.32);
  for (const d of sides) {
    const side = d < 0 ? west : east, out = d < 0 ? south : north;
    // The north-side crossover continues below the first board.
    for (const sign of sides) {
      box(m.wood, d * 30.94, 19.958, mid + sign * 11.529, .372, 4.367, 20.014);
      box(m.brass, d * 30.719, 18.012, mid + sign * 11.529, .11, .23, 20.006);
      box(m.white, d * 30.743, 19.497, mid + 1.514 * sign, .241, 3.224, .136);
    }
    if (d > 0) {
      box(m.dark, 30.973, 19.472, mid, .343, 3.271, 3.049);
      for (const s of sides) box(m.wood, 30.762, 19.29, mid + .681 * s, .117, 2.88, 1.344);
    }
    box(m.wood, d * 30.94, 24.367, mid, .413, 6.26, 43.198);
    for (const s of sides) for (let i = 1; i <= 7; i++) {
      pane(m.brass, out, d * (mid + 3 * i * s), 19.582, -30.733, .042, 3.113);
    }
    for (let i = -9; i <= 9; i++) {
      pane(m.brass, side, i * 3.173, 19.806, -mid * d - 21.349, .039, 3.372);
    }
    box(m.white, d * 30.945, 27.187, mid, .813, .575, 43.305);
    pane(m.band, out, mid * d, 29.147, -30.784, 43.2, 3.479, 26, 1, d * 71, 8);
    for (const s of sides) {
      const v = mid + s * 18.32;
      box(m.trim, d * 30.747, 23.222, v, .529, .278, .571);
      box(m.honey, d * 30.577, 23.364, v, .526, .263, .541);
    }
    const w = -mid * d - 21.537;
    rect(m.brass, side, 0, 18.027, w + .192, 61.58, .24, .138);
    for (let j = 0; j < 2; j++) {
      const y = 21.84 + 4.389 * j;
      rect(m.white, side, 0, y, w + .117, 61.628, .498, .664);
      if (d > 0 || j > 0) pane(m.band, side, 0, y + 2.33, w, 61.73, 4.05, 41, 1, 27 * d, 6 + j);
      for (let i = -3; i <= 3; i++) {
        const x = 8.695 * i;
        rect(m.white, side, x + 4.267, y + 2.21, w + .135, .511, 3.99, .471);
        if (d > 0) strip(m.white, side, x - 4.124, y + .093, x - .981, y + 4.225, w + .116, .487, .328);
      }
      rect(m.light, side, 0, y + .241, w + .355, 61.63, .087, .189);
    }
    scoreboard(k, localFace(d * 30.142, mid, d * pi / 2), d);
  }
  // Repeated light wells hang inside the structural ceiling bays.
  box(m.white, 0, 30.463, mid, 61.634, .977, 2.658);
  for (const d of sides) box(m.dark, 0, 30.086, mid + d * 1.284, 61.601, .236, .098);
  for (let i = -3; i <= 3; i++) {
    const x = i * 8.54;
    drum(m.white, x, 29.817, mid, .34, .41);
    drum(m.light, x, 29.594, mid, .281, .067);
    for (const d of sides) for (const j of [0, 1]) {
      const z = mid + d * (6.4 + 9.72 * j);
      box(m.white, x, 30.762, z, 7.733, .536, 8.647);
      box(m.dark, x, 30.414, z, 7.393, .25, 8.112);
      box(m.light, x, 30.277, z, 7.244, .19, 7.869);
      for (let l = -2; l <= 2; l++) box(m.trim, x, 30.144, z + 1.381 * l, 7.27, .113, .056);
    }
  }
  for (let i = -6; i <= 6; i++) {
    for (const s of sides) g.add(new THREE.PlaneGeometry(.531, 2.05).rotateX(-pi / 2), m.trim,
      [1.897 * i, floor + .012, mid + s * 5.031]);
    g.add(new THREE.PlaneGeometry(.477, .477).rotateX(-pi / 2), m.trim,
      [1.897 * i, floor + .015, mid]);
  }
  for (const d of sides) {
    // Four banks face inwards across the open centre. Gaps between banks
    // line up with the two doors and the long cross aisles.
    for (let i = 0; i < 7; i++) {
      const x = d * (16.524 + i * 1.826);
      for (const s of sides) {
        terminals(k, localFace(x, mid + s * 13.66, d * pi / 2), 8, 1.074, i === 0 && s === d);
        terminals(k, localFace(x, mid + s * 4.759, d * pi / 2), 6, 1.01, i === 0);
      }
    }
    for (let i = 0; i < 5; i++) for (const s of sides) {
      terminals(k, localFace(s * 7.045, mid + d * (11.162 + 1.878 * i), d < 0 ? 0 : pi), 11, 1.037, !i);
    }
  }
  consolePit(k);
  openingGong(k);
}

function terminals({ g, m, rect, pane }: Exchange, f: Face, count: number, width: number, close: boolean) {
  const w = count * width, h = floor + .785;
  rect(m.oak, f, 0, floor + .616, -.41, w + .094, 1.22, .114);
  rect(m.white, f, 0, h - .042, -.013, w, .085, .731);
  rect(m.white, f, 0, h + .153, -.337, w, .48, .058);
  for (const end of sides) rect(m.oak, f, end * w / 2, floor + .605, -.036, .091, 1.204, .819);
  // A single folded profile carries the seat, the back and the narrow
  // central support. Widths taper independently of the long desk runs.
  const chair = [[.568, .377, .216], [.568, .447, .216], [.943, .456, .216],
    [.987, .823, .194], [1.074, .807, .194], [1.036, .395, .216],
    [.849, .365, .049], [.849, .063, .049], [.994, .003, .207]];
  for (let j = 0; j < count; j++) {
    const u = (j - (count - 1) / 2) * width;
    const edge = (s: number) => chair.map(([v, y, w]) => f(u + s * w, floor + y, v));
    ribbon(g, edge(1), edge(-1), m.black);
    onFace(g, f, new THREE.PlaneGeometry(.091, .336).rotateY(pi).translate(u, floor + .207, .787), m.black);
    // Tapered CRT housing with a separate charcoal inset and keyboard.
    const tube = new THREE.BoxGeometry(.378, .337, .361);
    const p = tube.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) {
      p.setXY(i, p.getX(i) * .733, p.getY(i) * .769 - .037);
    }
    onFace(g, f, tube.translate(u - .024, h + .168, -.078), m.white);
    pane(m.dark, f, u - .024, h + .188, .109, .308, .221);
    onFace(g, f, new THREE.PlaneGeometry(.357, .144).rotateX(-pi / 2).translate(u - .017, h + .005, .257), m.trim);
    if (close) {
      rect(m.white, f, u + .322, h + .039, .054, .166, .078, .229);
      rect(m.black, f, u + .362, h + .092, .061, .065, .042, .21);
      pane(j % 2 ? m.mint : m.amber, f, u - .104, h + .115, .114, .071, .012);
      rect(m.trim, f, u + width / 2 - .016, h + .177, -.151, .032, .354, .411);
    }
  }
}

function scoreboard({ g, m, rect, pane }: Exchange, f: Face, d: number) {
  rect(m.trim, f, 0, 24.019, -.13, 30.816, 5.72, 1.18);
  rect(m.black, f, 0, 24.031, .492, 30.478, 5.325, .128);
  const chart = d < 0 ? 5.166 : -5.166;
  // Abstract, static marks echo the historic ticker, without displaying
  // current quotes or suggesting a live data feed.
  for (let j = 0; j < 3; j++) {
    const x = chart + 6.374 * (j - 1);
    for (let l = 0; l < 5; l++) pane(m.dark, f, x, 22.342 + .735 * l, .573, 5.724, .036);
    for (let l = 0; l < 7; l++) pane(m.dark, f, x + .913 * (l - 3), 23.86, .579, .026, 3.39);
    pane(m.amber, f, x, 26.039, .598, 1.62, .112);
    const trace = (dy: number) => Array.from({ length: 39 }, (_, n) => {
      const y = Math.sin(n * .222 + j) * .655 + Math.sin(n * .607) * .252 + .117 * Math.cos(n * 2.93 + d);
      return f(x + (n - 19) * .144, 23.982 + y + dy, .627);
    });
    ribbon(g, trace(.047), trace(-.047), j === 2 ? m.mint : m.amber);
    for (let n = 0; n < 29; n++) {
      const h = .137 + Math.abs(Math.sin(2.01 * n + j)) * .42;
      pane(n % 4 ? m.rose : m.mint, f, x + (n - 14) * .192, 22.232 + h / 2, .611, .134, h);
    }
  }
  for (let col = 0; col < 7; col++) for (let row = 0; row < 11; row++) {
    const u = d * (4.784 + col * 1.545), y = 25.994 - .409 * row;
    const ink = row === 0 || !col ? m.amber : Math.cos(row * col * 1.621) > .07 ? m.mint : m.rose;
    for (let j = 0; j < 4; j++) {
      const h = .102 + .117 * Math.abs(Math.sin(col * .128 + j * 1.7 + row));
      pane(ink, f, u + .223 * (j - 1.5), y, .621, .151, h);
    }
  }
}

function consolePit({ g, m, drum, box, pane, rect }: Exchange) {
  const x = 3.35, z = 15.59;
  for (let i = 0; i < 3; i++) drum(m.rug, x, floor + .086 + i * .156, z, 3.145 - i * .337, .169, 3.145 - i * .337, 28);
  for (const [r, y, h, mat] of [
    [2.141, .995, 1.058, m.white], [2.18, 1.461, .113, m.brass],
    [2.23, 1.55, .089, m.oak], [1.771, 1.028, 1.075, m.trim],
  ] as const) {
    const arc = new THREE.CylinderGeometry(r, r, h, 30, 1, true, -.462, 1.789 * pi);
    if (r < 2) {
      arc.rotateY(.018);
      const index = arc.index!;
      for (let j = 0; j < index.count; j += 3) {
        const point = index.getX(j);
        index.setX(j, index.getX(j + 1)); index.setX(j + 1, point);
      }
      arc.computeVertexNormals();
    }
    g.add(arc, mat, [x, floor + y, z]);
  }
  g.add(new THREE.RingGeometry(1.77, 2.23, 30, 1, -.462 - pi / 2, 1.789 * pi).rotateX(-pi / 2),
    m.oak, [x, floor + 1.595, z]);
  // Line the two exposed ends of the console and recess a lower work
  // surface behind the raised circular counter.
  for (const a of [-.462, -.462 + 1.789 * pi]) {
    rect(m.oak, localFace(x, z, pi / 2 - a), 1.97, floor + 1.028, 0, .423, 1.085, .079);
  }
  box(m.oak, x, floor + 1.215, z - 1.351, 2.27, .086, .748);
  for (const d of sides) {
    box(m.trim, x + 1.076 * d, floor + .846, z - 1.173, .103, .763, .35);
    const u = x + .503 * d;
    box(m.black, u, floor + 1.764, z - 1.871, .537, .336, .177);
    box(m.dark, u, floor + 1.632, z - 1.873, .142, .12, .238);
    pane(m.dark, west, u, floor + 1.77, z - 1.777, .464, .253);
    for (let i = 0; i < 4; i++) pane(i === 2 ? m.mint : m.amber, west, u - .045 * i,
      floor + 1.858 - .054 * i, z - 1.77, .387 - .09 * i, .017);
    box(m.white, u, floor + 1.283, z - 1.173, .467, .049, .164);
    for (let i = 0; i < 3; i++) box(m.trim, u, floor + 1.308, z - 1.226 + .053 * i, .398, .01, .028);
  }
  drum(m.black, x, floor + .54, z - .449, .217, .119, .293, 8);
  drum(m.trim, x, floor + .717, z - .449, .06, .409, .071, 8);
  box(m.dark, x, floor + .955, z - .449, .478, .123, .444);
  box(m.black, x, floor + 1.197, z - .241, .469, .562, .091);
}

function openingGong({ g, m, box, rect, strip }: Exchange) {
  const centre = -6.41, stage = floor + .288, y = stage + 1.036;
  const f = localFace(centre, mid, -pi / 2);
  box(m.crimson, centre + .493, floor + .073, mid, 3.198, .146, 8.055);
  box(m.crimson, centre + .423, floor + .215, mid, 2.492, .146, 7.412);
  const lathe = [[.024, .161], [.095, .157], [.117, .141], [.14, .063], [.205, .042],
    [.229, .062], [.41, .024], [.458, .012], [.473, .065], [.488, .058], [.49, -.047], [.02, -.049]];
  onFace(g, f, new THREE.LatheGeometry(lathe.map(([r, z]) => new THREE.Vector2(r, z)).reverse(), 36)
    .rotateX(pi / 2).translate(0, y, 0), m.brass);
  for (const r of [.206, .459, .482]) {
    onFace(g, f, new THREE.TorusGeometry(r, r > .45 ? .019 : .029, 5, 32)
      .translate(0, y, .057), m.wood);
  }
  onFace(g, f, new THREE.CircleGeometry(.103, 24).translate(0, y, .161), m.wood);
  for (const d of sides) {
    rect(m.bronze, f, d * .736, stage + .888, 0, .118, 1.765, .155);
    rect(m.bronze, f, d * .734, stage + .095, 0, .185, .19, .815);
    rect(m.brass, f, d * .736, stage + .907, .083, .023, 1.392, .026);
    strip(m.bronze, f, d * .792, stage + 1.653, 0, stage + 1.997, 0, .115, .155);
    strip(m.red, f, d * .79, stage + 1.737, 0, stage + 2.035, .059, .096, .147);
    strip(m.red, f, d * .232, y + .362, d * .289, stage + 1.829, -.018, .026, .026);
    strip(m.red, f, d * .049, stage + 2.093, d * .287, stage + 1.859, .115, .079, .078);
    for (let i = 0; i < 4; i++) {
      const angle = d * (i + .5) * pi / 4;
      onFace(g, f, new THREE.OctahedronGeometry(1).scale(.062, .139, .094)
        .translate(0, .081, .141).rotateZ(angle).translate(0, stage + 2, 0), m.red);
    }
  }
  rect(m.bronze, f, 0, stage + .165, 0, 1.437, .183, .124);
}
