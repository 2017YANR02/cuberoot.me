import type { Material } from 'three';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import {
  qianshen, qianshenPoint, qianshenStrip, qianshenWall,
} from './space-shanghai-banks31-laobaidu-qianshen-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  block, front, length, localFace, panel, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Weifang West Road, lane 1, no. 15. Six bays on each side of a taller
// central arch. The front photograph and mapped arc constrain the eaves.
// https://you.ctrip.com/sight/shanghai2/1684351.html
const { key, way, anchor, heading, radius, half, centre } = qianshen;
const pitch = (half - centre) / 6;
const roof = 12.457;
const both = [-1, 1] as const;
const arc: Face = (u, y, d = 0) => {
  const [x, z] = qianshenPoint(u, d);
  return [x, y, z];
};
const tangent = (u: number, d = 0) =>
  localFace(...qianshenPoint(u, d), heading - Math.PI / 2 + u / radius);

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    stone: add(exteriorFinish(finish('Limestone', 0xc4b59c, .039, .729, .043), 'cladding')),
    rose: add(exteriorFinish(finish('Rose granite', 0x956c5a, .046, .648, .046), 'cladding')),
    pale: add(finish('Cornices', 0xe0ceb1, .059, .637, .071)),
    dark: add(finish('Door frames', 0x292522, .242, .417, .036)),
    bronze: add(finish('Bronze', 0x795333, .411, .377, .073)),
    pane: add(curtain(finish('Windows', 0x384145, .151, .303, .015), 'crease')),
    amber: add(finish('Amber glass', 0x925729, .178, .292, .911)),
    lamp: add(finish('Lanterns', 0xffd695, .069, .387, 1.873)),
    name: add(finish('White lettering', 0xe2e7dc, .098, .426, 1.18)),
    green: add(bedding(finish('Hedges', 0x405937, .015, .862, .024))),
  };
  const trees = courtyardTrees(site, 'Trees', 0x624f7b, .013, .592);
  function box(m: Members, f: Face, u: number, d: number, y: number, w: number, depth: number, h: number) {
    panel(g, f, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, y: number, h: number) {
    g.extrude({ points: plan }, y, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, slab, done, trees };
}
type Kit = ReturnType<typeof kit>;

// The curved stone face, the inside of the arch and the mouldings meet
// along exactly the same points. The central bay is a half-cylinder canopy.
function arch(f: Face, y: number, n = 14) {
  const at = (i: number, r: number, d: number) => {
    const a = Math.PI * i / n;
    return f(-r * Math.cos(a), y + r * Math.sin(a), d);
  };
  function ring(m: Members, a: number, b: number, d: number) {
    for (let i = 0; i < n; i++) m.quad(at(i, a, d), at(i + 1, a, d), at(i + 1, b, d), at(i, b, d));
  }
  function curve(m: Members, r: number, back: number, front: number) {
    for (let i = 0; i < n; i++) m.quad(at(i, r, back), at(i + 1, r, back), at(i + 1, r, front), at(i, r, front));
  }
  function fill(m: Members, r: number, d: number, top: number) {
    const edge = (i: number) => f(-r * Math.cos(Math.PI * i / n), top, d);
    for (let i = 0; i < n; i++) m.quad(at(i, r, d), at(i + 1, r, d), edge(i + 1), edge(i));
  }
  function line(m: Members, r: number, d: number, w: number) {
    m.chain(Array.from({ length: n + 1 }, (_, i) => at(i, r, d)), w);
  }
  return { at, ring, curve, fill, line };
}

function column(k: Kit, u: number) {
  const { box, stone, bronze, pale, lamp, dark } = k;
  const f = tangent(u);
  box(stone, f, 0, .19, -.432, .793, 1.126, 1.877);
  box(pale, f, 0, .186, 1.442, .963, 1.209, .176);
  box(pale, f, 0, .179, 1.613, .842, 1.191, .108);
  box(stone, f, 0, -.042, 1.708, .762, 1.526, 5.833);
  for (let i = 1; i <= 6; i++) {
    const y = 1.726 + i * .815;
    sheet(bronze, f, y, y + .017, -.348, .348, .723);
  }
  box(pale, f, 0, .179, 7.398, .806, 1.16, .137);
  box(pale, f, 0, .193, 7.532, .927, 1.217, .126);
  box(stone, f, 0, -.044, 7.656, .767, 1.532, 4.127);
  box(bronze, f, 0, .756, 4.091, .084, .113, 2.505);
  box(k.amber, f, 0, .742, 4.672, .427, .089, 1.398);
  box(dark, f, 0, .834, 4.637, .252, .161, 1.522);
  box(lamp, f, 0, .881, 4.792, .288, .222, 1.211);
  for (const s of both) box(bronze, f, .099 * s, 1.007, 4.717, .04, .056, 1.386);
  sheet(lamp, f, 7.587, 7.625, -.277, .277, .811);
  for (const s of both) {
    const x = .308 * s;
    box(pale, f, x, .734, 1.728, .073, .082, 5.677);
    box(pale, f, x, .753, 7.7, .066, .123, 2.729);
  }
}

function bay(k: Kit, u: number) {
  const { box, pane, stone, rose, bronze, dark, lamp, pale } = k;
  const f = tangent(u), w = pitch / 2;
  const index = Math.round(u / pitch) * 3;
  sheet(pane, f, .419, 9.623, -w, w, -.626, index, 0, index + 3, 2);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.063;
    box(rose, f, x, -.219, 3.892, 1.041, .698, 1.478);
    for (const y of [4.316, 4.877]) {
      sheet(bronze, f, y, y + .021, x - .52, x + .52, .133);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.064;
    box(bronze, f, x, -.58, .382, .074, .117, 8.746);
    if (i < 3) box(dark, f, x + .532, -.565, 3.371, .052, .097, .513);
  }
  for (const y of [3.346, 5.441, 7.595, 8.727]) box(bronze, f, 0, -.575, y, pitch - .488, .128, .077);
  box(pale, f, 0, -.222, 5.352, pitch - .534, .838, .121);
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * .368;
    bronze.strut(f(x, 5.465, .071), f(x, 6.232, .071), .038);
  }
  box(bronze, f, 0, .071, 6.231, pitch - .713, .061, .071);
  const a = arch(f, 7.651);
  const r = w - .44;
  a.curve(pale, r, -.636, .706);
  a.ring(pale, r, r + .159, .709);
  a.ring(bronze, r + .159, r + .191, .709);
  a.ring(stone, r + .191, r + .287, .704);
  a.fill(stone, r + .287, .679, 11.842);
  a.line(bronze, r, -.132, .053);
  a.line(lamp, r, .533, .025);
  a.curve(k.amber, r - .014, .285, .432);
  for (let j = 1; j < 14; j++) {
    bronze.strut(a.at(j, r + .04, .711), a.at(j, r + .28, .711), .014);
    if (j % 2 === 0) bronze.strut(a.at(j, r, -.577), a.at(j, r, .55), .057);
  }
  box(pale, f, 0, .733, 9.203, .293, .173, .557);
  box(pale, f, 0, .737, 9.762, .367, .203, .119);
  // Paired brackets under the top ledge.
  for (const s of both) box(bronze, f, s * .417, .732, 10.645, .144, .252, .33);
  box(pale, f, 0, .766, 10.976, 1.139, .256, .108);
}

function arcade(k: Kit) {
  const { slab, pale, lamp, stone, bronze } = k;
  for (const s of both) {
    for (let j = 0; j <= 6; j++) {
      column(k, s * (centre + j * pitch));
      if (j < 6) bay(k, s * (centre + (j + .5) * pitch));
    }
  }
  for (const [m, y, depth, h] of [
    [stone, 11.781, .706, .335], [bronze, 11.787, .832, .087],
    [lamp, 11.862, .853, .138], [pale, 11.997, .923, .226],
    [stone, 12.216, .783, .146], [pale, 12.357, .998, .167],
  ] as const) slab(m, qianshenStrip(-half - .387, half + .387, -.953, depth, 32), y, h);
}
function canopy(k: Kit, f: Face) {
  const { box, dark, bronze, lamp, amber, pale } = k;
  const spring = 5.432, r = 3.217, n = 24;
  const a = arch(f, spring, n);
  const back = 1.031, end = 3.704;
  a.curve(amber, r, back, end);
  a.curve(bronze, r + .047, end, back);
  for (let i = 0; i <= 4; i++) {
    const d = back + (end - back) * i / 4;
    a.line(dark, r - .025, d, i === 4 ? .113 : .061);
    a.line(dark, r + .091, d, .096);
  }
  for (let i = 0; i <= n; i++) {
    const t = i * Math.PI / n;
    dark.strut(a.at(i, r - .053, back), a.at(i, r - .053, end), .069);
    dark.strut(a.at(i, r + .081, back), a.at(i, r + .081, end), .098);
    if (i % 2 !== 0) continue;
    const remote = a.at(i, r - .104, end);
    bronze.strut(f(0, spring, end), remote, .041);
    if (i < n && i > 0) {
      const x = -Math.cos(t) * 1.392, y = spring + Math.sin(t) * 1.392;
      const dot = f(x, y, end);
      bronze.strut(f(x - .079, y, end), f(x + .079, y, end), .154, 6);
      lamp.strut(dot, f(x, y, end + .075), .079, 7);
    }
  }
  a.ring(dark, r - .109, r + .147, end + .061);
  a.ring(pale, r + .147, r + .196, end + .062);
  a.line(bronze, 1.089, end, .073);
  a.line(bronze, 1.712, end, .05);
  a.line(bronze, 2.892, end, .064);
  box(dark, f, 0, end, spring - .171, 6.743, .236, .239);
  box(bronze, f, 0, end, spring - .232, 6.629, .254, .064);
  for (const s of both) {
    const x = s * 3.246;
    box(dark, f, x, (end + back) / 2, spring - .266, .314, end - back + .401, .287);
    bronze.strut(f(x, spring - 1.808, 1.375), f(x, spring - .278, end - .135), .123);
    for (let j = 0; j < 4; j++)
      box(bronze, f, x, 1.494 + j * .563, spring - .291, .428, .053, .357);
  }
}

function portal(k: Kit) {
  const { box, rose, stone, pale, dark, bronze, amber, lamp, pane } = k;
  const f = tangent(0);
  box(rose, f, 0, .29, -.428, 11.076, 1.136, 13.061);
  box(stone, f, 0, .615, 8.816, 10.657, 1.089, 4.334);
  for (const s of both) {
    const x = s * 4.231;
    box(stone, f, x, .819, -.424, 1.481, 1.079, 12.391);
    box(pale, f, x, .831, 1.913, 1.731, 1.234, .187);
    box(pale, f, x, .836, 2.087, 1.563, 1.139, .173);
    box(pale, f, x, .812, 11.653, 1.632, 1.289, .184);
    box(pale, f, x, .773, 11.834, 1.974, 1.569, .289);
    box(pale, f, x, .761, 12.12, 2.057, 1.64, .188);
    for (let i = 0; i < 8; i++)
      sheet(rose, f, 2.241 + i * .713, 2.268 + i * .713, x - .731, x + .731, 1.363);
    for (let i = -4; i <= 4; i++) box(pale, f, x + i * .151, 1.365, 8.718, .073, .161, 2.907);
    box(dark, f, x, 1.432, 5.374, .349, .206, 2.114);
    box(lamp, f, x, 1.506, 5.683, .354, .292, 1.547);
    for (const t of both) box(bronze, f, x + t * .134, 1.684, 5.581, .049, .081, 1.758);
    const board = x - s * .24;
    box(bronze, f, board, 1.493, .315, .991, .291, 1.689);
    sheet(k.name, f, .417, 1.926, board - .432, board + .432, 1.647);
    for (const a of both) {
      box(k.name, f, board + a * .459, 1.636, .417, .027, .04, 1.509);
      box(dark, f, board, 1.649, 1.137 + a * .579, .72, .029, .035);
    }
    for (let i = 0; i < 5; i++) {
      const y = .763 + i * .159;
      sheet(rose, f, y, y + .042, board - .216, board + .247, 1.662);
    }
  }
  sheet(pane, f, .411, 5.407, -3.443, 3.443, .932, 0, 0, 6, 1);
  sheet(amber, f, 3.491, 5.268, -2.009, 2.009, .947);
  for (const s of both) {
    box(amber, f, 1.619 * s, .944, .457, .875, .094, 2.928);
    box(bronze, f, 1.619 * s, 1.033, .472, .647, .073, .677);
    for (let i = 0; i < 3; i++) {
      const x = 1.609 * s + (i - 1) * .184;
      bronze.strut(f(x, 1.146, 1.071), f(x, 3.448, 1.071), .044);
    }
    box(bronze, f, s * .561, 1.067, .486, 1.069, .057, .26);
    for (const y of [1.658, 1.812]) box(pale, f, s * .566, .974, y, 1.057, .031, .062);
  }
  for (const x of [-3.261, -2.089, -1.151, 0, 1.151, 2.089, 3.261])
    box(bronze, f, x, 1.021, .337, .106, .179, 4.963);
  for (const y of [.409, 3.42, 4.79, 5.253]) box(bronze, f, 0, 1.051, y, 6.583, .18, .13);
  for (const s of both) {
    const x = s * .159;
    for (const y of [1.081, 2.255]) bronze.strut(f(x, y, 1.069), f(x, y, 1.284), .043, 6);
    bronze.strut(f(x, .963, 1.28), f(x, 2.369, 1.28), .069, 8);
  }
  box(lamp, f, 0, 1.178, 3.434, 4.12, .199, .123);
  const d = arch(f, 5.432, 24);
  d.ring(pale, 3.337, 3.541, 1.223);
  d.ring(bronze, 3.541, 3.601, 1.223);
  d.fill(stone, 3.601, 1.217, 11.768);
  d.curve(stone, 3.337, .858, 1.221);
  d.ring(amber, .011, 3.335, .948);
  for (let i = 0; i <= 24; i += 2) bronze.strut(f(0, 5.432, .964), d.at(i, 3.346, .964), .047);
  for (let i = -6; i <= 6; i++) {
    const x = i * .457;
    const y = 5.463 + Math.sqrt(3.605 ** 2 - x ** 2);
    box(rose, f, x, 1.219, y, .364, .172, 11.767 - y);
    for (let j = y + .281; j < 11.62; j += .256) box(bronze, f, x, 1.302, j, .349, .083, .057);
  }
  box(dark, f, 0, 1.386, 9.136, 1.108, .343, 2.507);
  box(bronze, f, 0, 1.545, 9.164, .934, .15, 2.42);
  sheet(pane, f, 9.252, 11.518, -.394, .394, 1.624);
  glyph(k.name, f, '浅', 0, 10.864, 1.641, .537);
  glyph(k.name, f, '深', 0, 9.901, 1.641, .537);
  canopy(k, f);
  for (let i = 0; i < 4; i++) {
    const deep = 2.937 - i * .409;
    box(rose, f, 0, 1.079 + deep / 2, -.426, 6.961 - i * .208, deep, .579 + .092 * i);
    box(dark, f, 0, 1.074 + deep, .095 + i * .092, 6.956 - i * .208, .084, .063);
  }
}

function pediment(k: Kit) {
  const { box, dark, stone, pale, bronze, lamp, name } = k;
  const f = tangent(0);
  box(stone, f, 0, -2.934, 11.782, 11.137, 8.343, 1.622);
  for (const [m, y, w, d, h] of [
    [pale, 12.296, 11.39, 1.544, .231], [lamp, 12.489, 11.486, 1.626, .141],
    [stone, 12.614, 11.558, 1.701, .337], [pale, 12.933, 11.793, 1.819, .189],
    [bronze, 13.114, 11.902, 1.894, .094],
  ] as const) box(m, f, 0, d / 2 - .337, y, w, d + .674, h);
  const arc = (i: number, y: number, d: number) => {
    const x = 5.16 * (i / 12 - 1);
    return f(x, 13.079 + 1.478 * (1 - (x / 5.16) ** 2) + y, d);
  };
  for (let j = 0; j < 24; j++) {
    const x = (i: number) => 5.16 * (i / 12 - 1);
    stone.quad(f(x(j), 13.052, 1.249), f(x(j + 1), 13.052, 1.249), arc(j + 1, .428, 1.249), arc(j, .428, 1.249));
    stone.quad(f(x(j + 1), 13.053, -1.323), f(x(j), 13.053, -1.323), arc(j, .428, -1.323), arc(j + 1, .428, -1.323));
    pale.quad(arc(j, .428, 1.589), arc(j + 1, .428, 1.589), arc(j + 1, .428, -1.527), arc(j, .428, -1.527));
    bronze.strut(arc(j, .418, 1.563), arc(j + 1, .418, 1.563), .137);
    pale.strut(arc(j, .268, 1.482), arc(j + 1, .268, 1.482), .238);
    lamp.strut(arc(j, .049, 1.367), arc(j + 1, .049, 1.367), .108);
  }
  for (const s of both) {
    const x = s * 1.861;
    for (const t of both) {
      const u = x + t * .734;
      dark.strut(f(u, 13.272, -.135), f(u, 17.619, -.135), .111);
      dark.strut(f(u, 13.272, -2.997), f(u, 16.967, -.144), .11);
    }
    for (const y of [15.817, 17.481]) dark.strut(f(x - .884, y, -.13), f(x + .884, y, -.13), .092);
    const ch = s > 0 ? '深' : '浅';
    glyph(dark, f, ch, x, 16.667, -.017, 2.073);
    glyph(name, f, ch, x, 16.667, .021, 1.976);
  }
}
function rear(k: Kit, plan: Plan) {
  const { box, pale, bronze, stone, rose, dark, pane } = k;
  for (let i = 0; i < plan.length; i++) {
    if (i >= 6 && i < plan.length - 5) continue;
    const a = plan[i], b = plan[(i + 1) % plan.length];
    const f = front(b, a), w = length(a, b);
    const count = Math.max(1, Math.round(w / 4.557));
    const pitch = w / count;
    box(rose, f, 0, .037, -.432, w, .149, 1.273);
    box(pale, f, 0, .076, .836, w + .157, .249, .117);
    box(pale, f, 0, .034, 4.876, w + .211, .233, .181);
    box(pale, f, 0, .045, 10.419, w + .263, .298, .149);
    box(stone, f, 0, .06, 11.868, w + .367, .397, .289);
    box(pale, f, 0, .086, 12.133, w + .419, .449, .328);
    box(stone, f, 0, -.049, 12.46, w + .069, .236, .313);
    box(pale, f, 0, -.046, 12.769, w + .147, .346, .118);
    for (let j = 0; j <= count; j++) {
      const x = -w / 2 + pitch * j;
      box(stone, f, x, .063, .947, .498, .317, 9.478);
      if (j === count || w < 3.77) continue;
      const c = x + pitch / 2, s = pitch * .339;
      const loading = i === 0 && j === Math.floor(count / 2);
      for (const y of [1.259, 6.283]) {
        const lo = loading && y < 5 ? .23 : y;
        sheet(pane, f, lo, y + 2.914, c - s, c + s, .045, j * 3, 0, j * 3 + 3, 1);
        for (const a of [-1, -.333, .333, 1]) box(bronze, f, c + s * a, .076, lo, .089, .126, y - lo + 2.98);
        for (const h of [lo, y + 2.045, y + 2.914]) box(dark, f, c, .065, h, s * 2, .118, .098);
        box(pale, f, c, .088, lo - .172, s * 2 + .611, .337, .197);
        if (loading && y < 5) box(bronze, f, c, .617, 4.398, s * 2 + .812, 1.344, .158);
      }
    }
  }
}

function roofPlant(k: Kit) {
  const { box, slab, dark, stone, bronze, pale } = k;
  const f = tangent(0);
  slab(stone, qianshenStrip(-half, half, -.936, -.67, 29), 12.423, .345);
  slab(pale, qianshenStrip(-half, half, -1.001, -.598, 29), 12.757, .126);
  for (const s of both) {
    // Cable trays and service walks stop at each end of the roof.
    box(pale, f, 18.817 * s, -6.986, 12.45, 24.472, 1.473, .124);
    box(pale, f, 11.637 * s, -12.693, 12.452, 1.415, 10.231, .119);
    for (const a of both) {
      box(bronze, f, 18.817 * s, -6.986 + a * .671, 12.548, 24.472, .059, .137);
      box(bronze, f, 11.637 * s + a * .657, -12.693, 12.549, .066, 10.231, .126);
    }
    for (let i = 0; i < 8; i++) {
      box(stone, f, s * (8.336 + i * 3.047), -6.986, 12.566, 2.983, 1.26, .035);
    }
    for (let i = -2; i <= 2; i++) {
      box(bronze, f, 24.753 * s, .316 + i * .267, 12.466, 5.294, .154, .123);
    }
    for (let i = 0; i < 3; i++) {
      const u = s * (22.457 + 2.242 * i);
      box(dark, f, u, .316, 12.461, .13, 1.994, .164);
    }
    for (let j = 0; j < 4; j++) {
      const u = s * (15.147 + j * 2.663);
      box(k.rose, f, u, -4.279, 12.457, .088, 3.123, .061);
    }
  }
}

function skylight(k: Kit) {
  const { box, bronze, amber, pale, dark, stone } = k;
  const dome = tangent(0, -12.574);
  const point = (i: number, j: number): Vec3 => {
    const a = Math.PI * i / 12, b = j * Math.PI / 10;
    const r = 3.467 * Math.cos(b);
    return dome(r * Math.cos(a), 12.638 + Math.sin(b) * 2.15, r * Math.sin(a));
  };
  for (let i = 0; i < 24; i++) {
    const low = (j: number) => {
      const [x, , z] = point(j, 0);
      return [x, 12.233, z] as Vec3;
    };
    bronze.quad(low(i), point(i, 0), point(i + 1, 0), low(i + 1));
    for (let j = 0; j < 4; j++) amber.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
    amber.triangle(point(i, 4), point(i, 5), point(i + 1, 4));
    if (i % 2 === 0) bronze.chain(Array.from({ length: 6 }, (_, j) => point(i, j)), .118);
    for (const j of [0, 2, 4]) bronze.strut(point(i, j), point(i + 1, j), .096);
  }
  const f = tangent(0);
  for (const s of both) {
    const x = s * 18.533;
    box(stone, f, x, -11.984, 12.282, 10.457, 5.794, 1.706);
    box(pale, f, x, -11.984, 13.986, 10.729, 6.062, .194);
    for (let i = 0; i < 3; i++) {
      const u = x + (i - 1) * 3.33;
      box(dark, f, u, -9.069, 12.612, 2.783, .115, 1.161);
      for (let j = 0; j < 6; j++) box(bronze, f, u, -9.014, 12.726 + j * .182, 2.759, .168, .051);
    }
    for (const a of [-1, 1]) {
      const u = s * 7.149 + a * 1.879;
      box(pale, f, u, -18.271, 12.279, 3.474, 2.714, .978);
      const fan = tangent(0, -18.271);
      const p = (i: number) => fan(u + 1.01 * Math.cos(Math.PI * i / 8), 13.264, 1.01 * Math.sin(Math.PI * i / 8));
      for (let i = 0; i < 16; i++) {
        dark.triangle(p(i), fan(u, 13.264), p(i + 1));
        if (i < 8) bronze.strut(p(i), p(i + 8), .056);
      }
    }
  }
}

function courtyard(k: Kit) {
  const { slab, green, lamp, rose, trees, stone } = k;
  const [l, r, near, out] = qianshen.beds;
  for (const s of both) {
    const strip = (a: number, b: number) => qianshenStrip(l * s, r * s, a, b);
    slab(rose, strip(near, out), -.435, .947);
    slab(lamp, strip(out - .118, out + .041), .409, .063);
    slab(stone, strip(near - .053, out + .099), .483, .131);
    slab(green, strip(near + .107, out - .122), .597, .269);
    for (let i = 0; i < 4; i++) {
      const u = s * (centre + (.5 + Math.round(i * 5 / 3)) * pitch);
      const h = 5.553 + 1.214 * Math.cos(u);
      trees([...arc(u, .433, (near + out) / 2), h * .507, h * .493, 1.52, 1.364, u * .218, 2]);
      k.box(lamp, tangent(u), 0, out - .201, .835, .278, .158, .099);
    }
  }
}

export const laobaiduQianshen: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Qianshen Riverside Club', anchor, lots, material);
    const plan = site.outline(way);
    if (plan.length !== 16 || length(plan[6], qianshenPoint(-half)) > .386 ||
      length(plan[11], qianshenPoint(half)) > .386)
      throw Error('Recheck the curved east elevation at 15 Weifang West Road');
    const k = kit(site), footprint = qianshenWall(plan, -.847);
    k.slab(k.stone, footprint, -.439, roof + .407);
    k.slab(k.stone, footprint, roof - .051, .073);
    rear(k, footprint);
    arcade(k);
    portal(k);
    pediment(k);
    roofPlant(k);
    skylight(k);
    courtyard(k);
    return k.done();
  },
};
