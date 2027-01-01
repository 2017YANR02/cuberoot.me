import { at, both, palette, type Kit } from './space-shanghai-banks31-laobaidu-baifuda-kit';
import { baifuda } from './space-shanghai-banks31-laobaidu-baifuda-plan';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, front, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// 1658 Pudong South Road. The southern neighbour is a three-storey
// day care centre. The two entrances have separate ramps and landings.
// https://mzj.sh.gov.cn/2022bsmz/20220211/d89a0f019a9947058742779c8814f572.html
// https://wenhui.whb.cn/third/baidu/202201/02/442211.html
const { care } = baifuda;
const east = at(...care.front, care.angle);
const half = care.across / 2;
const roof = 11.976;
const title = '潍坊新村街道综合为老服务中心';

function fascia(k: Kit) {
  const { ivory, gold, charcoal, box, stone, aluminium } = k;
  const f = east;
  const low = 3.384, high = 5.376, l = -half + .043, r = half - .037;
  const left = 1.689, right = 4.286;
  box(charcoal, f, 0, low - .081, -.167, 2 * half, high - low + .179, 1.864);
  stone.quad(f(l, low, .834), f(left, low, .834), f(right, high, .834), f(l, high, .834));
  aluminium.quad(f(left + .296, low, .766), f(r, low, .766), f(r, high, .766), f(right + .294, high, .766));
  charcoal.strut(f(left + .082, low, .864), f(right + .083, high, .864), .156, 4, .249);
  box(ivory, f, (l + right) / 2, high + .019, .846, right - l, .081, .248);
  function write(m: Members, text: string, x: number, y: number, d: number, h: number, spacing: number) {
    [...text].forEach((ch, i) => {
      const u = x + (i - (text.length - 1) / 2) * spacing;
      if (ch === '潍' || ch === '坊' || ch === '为' || ch === '照' || ch === '者' ||
        ch === '养' || ch === '慧' || ch === '医' || ch === '结' || ch === '助' || ch === '餐' || ch === '浴')
        glyph(m, f, ch, u, y, d, h);
      else k.label(m, f, ch, u, y, d, h * .981, h);
    });
  }
  write(charcoal, title, -7.251, 4.018, .861, .826, 1.037);
  write(gold, title, -7.289, 4.076, .919, .826, 1.037);
  // The service list is represented by the programmes named in the
  // city's account. The small words in the photographs are not a survey.
  for (const [y, row] of [
    [4.967, ['日间照护', '长者照护之家', '智慧养老']],
    [4.354, ['医养结合', '养老咨询', '助餐', '助浴']],
  ] as const) {
    const gap = 12.12 / row.length;
    row.forEach((text, i) => write(gold, text, 4.393 + gap * (i + .5), y, .804, .391, .453));
  }
  for (let i = 0; i < 7; i++) {
    const a = 3.554 + i * 1.839;
    sheet(stone, f, 3.708, 3.791, a, a + 1.179, .804);
  }
}

function grade(k: Kit) {
  const { box, ivory, stone, strip, gold, aluminium, red, pane, charcoal, dark, lamp } = k;
  const f = east, wall = -1.062;
  box(stone, f, 0, -.377, -.035, 2 * half - .316, .455, 2.414);
  for (const [a, b, door] of [
    [-14.653, -10.552, false], [-8.296, -3.432, true], [-2.061, 1.574, false],
    [3.167, 6.288, true], [7.914, 10.993, true], [12.533, 14.716, false],
  ] as const) {
    const h = door ? .519 : .842;
    box(charcoal, f, (a + b) / 2, h, wall + .072, b - a + .171, 2.928 - h, .178);
    sheet(pane, f, h + .041, 2.846, a, b, wall + .196, 0, 0, 3, 1);
    for (const t of [a, b]) box(dark, f, t, h, wall + .218, .069, 2.898 - h, .209);
    box(dark, f, (a + b) / 2, h - .019, wall + .183, b - a + .144, .128, .218);
    for (let i = 1; i <= 2; i++) box(dark, f, a + (b - a) * i / 3, h + .039, wall + .267, .079, 2.817 - h, .164);
    if (door) {
      const x = (a + b) / 2;
      box(gold, f, x, 2.741, wall + .294, b - a, .076, .116);
      for (const s of both) {
        const u = x + s * .119;
        box(gold, f, u, .952, wall + .374, .059, 1.019, .053);
        for (const y of [.981, 1.853]) box(gold, f, u, y, wall + .302, .048, .048, .183);
        box(ivory, f, x + s * ((b - a) / 2 + .177), .466, -.823, .271, 2.681, .618);
      }
      box(charcoal, f, x, .557, wall + .285, .053, 2.171, .068);
      box(lamp, f, x, 3.239, -.154, 1.729, .077, .287);
      for (const s of both) {
        const u = x + s * (b - a) / 4;
        sheet(gold, f, 1.432, 1.465, u - (b - a) / 4 + .118, u + (b - a) / 4 - .118, wall + .217);
      }
    }
  }
  for (const [a, b] of [[-9.586, -2.933], [5.079, 16.503]]) {
    const x = (a + b) / 2;
    box(red, f, x, .067, -.549, b - a, .422, 1.204);
    for (let j = 0; j < 4; j++) {
      const d = .143 + .269 * j, height = .419 - j * .103;
      box(red, f, x, .072, d, b - a, height, .278);
      sheet(ivory, f, height + .031, height + .063, a, b, d + .156);
    }
  }
  function ramp(l: number, r: number) {
    const a = .107, b = .512, rear = -.381, front = 1.059;
    stone.quad(f(l, a, front), f(r, b, front), f(r, b, rear), f(l, a, rear));
    ivory.quad(f(l, .06, front), f(r, .06, front), f(r, b, front), f(l, a, front));
    for (const d of [rear, front]) {
      const p = (t: number, h: number) => f(l + t * (r - l), h + a + (b - a) * t, d);
      for (const h of [.374, .774, .963])
        gold.strut(p(0, h), p(1, h), h < .872 ? .043 : .066, 6);
      for (let j = 0; j <= 14; j++)
        aluminium.strut(p(j / 14, 0), p(j / 14, .998), j % 7 ? .044 : .073);
    }
  }
  ramp(-16.477, -9.496);
  ramp(-1.756, 5.094);
  for (const [a, b] of [[-8.494, -4.826], [5.564, 9.679]]) {
    for (const u of [a, b]) {
      gold.strut(f(u, 1.393, -.041), f(u, 1.005, 1.037), .061, 6);
      gold.strut(f(u, .452, -.041), f(u, 1.393, -.041), .062, 6);
      gold.strut(f(u, .152, 1.037), f(u, 1.005, 1.037), .061, 6);
    }
  }
  strip(aluminium, f, -16.599, 16.517, .173, 14.689, -.039);
  for (let i = 0; i <= 11; i++) {
    const x = -15.738 + i * 2.856;
    strip(ivory, f, x, x + .096, 5.697, 10.506, -.021);
    strip(ivory, f, x - .383, x + .511, 5.579, 5.692, -.018);
  }
}

function upper(k: Kit) {
  const { box, paint, ivory, dark, aluminium, charcoal, pane } = k;
  const f = east;
  const divisions = [-16.241, -10.273, -4.299, 1.626, 6.502, 11.239, 16.262];
  for (let j = 0; j < divisions.length - 1; j++) {
    const l = divisions[j], r = divisions[j + 1], x = (l + r) / 2;
    for (const s of both) {
      const u = x + s * ((r - l) / 2 - 1.259);
      box(paint, f, u, 5.488, .073, .413, 6.474, .181);
    }
    for (const y of [5.613, 9.175]) {
      for (const [a, b, panes] of [[l + .182, l + .922, 1], [l + 1.544, r - 1.546, 3],
        [r - .917, r - .192, 1]]) {
        const top = y + 1.906, width = b - a;
        sheet(charcoal, f, y, top, a, b, .035);
        sheet(pane, f, y + .022, top - .043, a + .027, b - .027, .057, j * 5, 0, j * 5 + panes, 1);
        for (let i = 1; i < panes; i++)
          box(dark, f, a + width * i / panes, y, .073, .036, top - y, .073);
        sheet(dark, f, top - .415, top - .372, a, b, .126);
        box(ivory, f, (a + b) / 2, y - .079, .089, width + .111, .096, .193);
        if (panes === 3 && y > 8 && (j === 0 || j === 4)) {
          const p = a + width / 3;
          pane.quad(f(a, y, .541), f(p, y, .541), f(p, top - .415, .116), f(a, top - .415, .116));
          for (const u of [a, p]) dark.strut(f(u, y, .541), f(u, top - .415, .116), .046);
          box(aluminium, f, (a + p) / 2, y, .541, p - a, .072, .073);
        }
      }
    }
  }
  for (let j = 0; j < 94; j++) {
    const x = -half + .186 + j * (half * 2 - .372) / 93;
    box(ivory, f, x, 11.579, .204, .223, .247, .357);
  }
  for (const [y, h, d] of [[11.814, .212, .401], [12.013, .411, .586], [12.411, .146, .792]])
    box(ivory, f, 0, y, .286, half * 2 + .617, h, d);
}

function returns(k: Kit, plan: Plan) {
  const { paint, aluminium, box, charcoal, ivory } = k;
  const g = k.site.g;
  const part = plan.slice();
  const q = (x: number): [number, number] => {
    const [u, , v] = east(x, 0, -1.063);
    return [u, v];
  };
  part[4] = q(-half);
  part[5] = q(half);
  g.extrude({ points: part }, -.376, 3.826, paint.material);
  g.extrude({ points: plan }, 3.426, roof - 3.426, paint.material);
  g.extrude({ points: plan }, roof, .279, aluminium.material);
  function wall(f: Face, w: number, n: number, west: boolean) {
    box(ivory, f, 0, 3.374, .118, w, .318, .331);
    box(ivory, f, 0, 11.822, .116, w, .578, .379);
    for (let j = 0; j < n; j++) {
      const x = w * ((j + .5) / n - .5);
      for (const y of [.947, 5.628, 9.164])
        windowBay(k, f, x, y, w / n - 1.852, 1.898, 3, 3 * j, charcoal, true);
      if (west && j % 2 === 0) cooler(k, f, x, 4.277, j + 3);
    }
    for (const s of both) aluminium.strut(f(s * (w / 2 - .349), .081, .182),
      f(s * (w / 2 - .349), 11.873, .182), .142, 8);
  }
  wall(front(plan[3], plan[2]), length(plan[3], plan[2]), 5, true);
  const end = front(plan[4], plan[3]);
  wall(end, length(plan[4], plan[3]) - 2.391, 4, false);
  const rear = front(plan[2], plan[1]);
  box(charcoal, rear, .148, .041, .046, 1.651, 2.763, .106);
  box(ivory, rear, .148, 2.846, .407, 2.213, .164, .842);
  for (const u of [-11.233, -6.761, -.862, 5.616, 12.138]) {
    box(paint, east, u, 12.239, -1.152, .286, .561, 2.063);
    box(charcoal, east, u, 12.782, -1.152, .297, .127, 2.129);
  }
  for (const u of [-2.387, .276, 9.046, 11.325]) {
    for (const d of [-9.627, -4.123]) {
      box(paint, east, u, 12.246, d, 1.024, .296, 1.109);
      box(aluminium, east, u, 12.513, d, 1.133, .147, 1.224);
      box(charcoal, east, u, 12.647, d, .793, .072, .913);
    }
  }
  for (let j = 0; j < 4; j++) {
    const u = -11.341 + 3.129 * j;
    box(paint, east, u, 12.241, -13.134, 2.366, .987, 2.489);
    box(charcoal, east, u, 13.216, -13.134, 2.182, .047, 2.117);
    for (let l = -3; l <= 3; l++) {
      const x = u + .291 * l;
      aluminium.strut(east(x, 13.296, -14.243), east(x, 13.296, -12.024), .078);
    }
  }
  box(paint, east, 5.686, 12.274, -9.482, 5.073, 2.498, 5.313);
  box(ivory, east, 5.686, 14.749, -9.482, 5.299, .194, 5.576);
  sheet(charcoal, east, 12.396, 14.479, 5.063, 6.761, -6.779);
  for (const u of [-8.971, 6.072]) for (const d of [-4.619, -11.473])
    aluminium.strut(east(u, roof + .368, d), east(u, roof + .368, -7.119), .188, 6);
}

function planters(k: Kit) {
  const { box, charcoal, red, gold, ivory } = k;
  const tree = courtyardTrees(k.site, 'Entrance planters', 0x465936, .022, .743);
  const f = east;
  const [a, b] = care.tree;
  tree([...f(a, -.009, b), 3.527, 4.629, 1.938, 2.218, baifuda.heading, 2, 86752]);
  for (const [i, [x, z]] of care.plantBoxes.entries()) {
    box(red, f, x, -.362, z, 2.229, .967, 1.332);
    box(charcoal, f, x, .592, z, 2.119, .063, 1.214);
    for (const s of both) {
      box(red, f, x, .584, z + s * .634, 2.271, .112, .129);
      box(red, f, x + s * 1.097, .586, z, .113, .106, 1.241);
      for (const t of both) {
        box(charcoal, f, x + s * .973, .064, z + t * .671, .058, .452, .038);
        box(k.aluminium, f, x + s * .972, .512, z + t * .673, .084, .049, .062);
      }
      for (let n = -4; n <= 4; n++)
        box(charcoal, f, x + n * .202, .057, z + s * .671, .018, .496, .024);
    }
    const high = i >= 3;
    tree([...f(x, .509, z), high ? 2.169 : .228, high ? 3.716 : .562,
      high ? 1.124 : .826, high ? 1.437 : .592, baifuda.heading, high ? 8 : 1, 16791 + i]);
    for (let j = 0; j < 11; j++) {
      const u = x + Math.cos(2.4 * j) * .789, v = z + Math.sin(2.4 * j) * .439;
      const y = .911 + .116 * Math.sin(7.612 * j);
      const petals = (i + j) % 5 === 0 ? ivory : (i + j) % 4 === 0 ? gold : red;
      charcoal.strut(f(u, .471, v), f(u, y + .093, v), .026);
      for (const s of both) {
        const l = f(u - .097, y, v - s * .076), r = f(u + .097, y, v + s * .076);
        petals.triangle(r, f(u, y + .143, v), l);
        petals.triangle(l, f(u, y - .043, v), r);
      }
    }
  }
}

export const laobaiduWeifangCare: ShanghaiSite = {
  key: care.key, ways: [care.way],
  build(lots, material, font) {
    const site = block('Weifang Day Care Centre', baifuda.origin, lots, material);
    const plan = site.outline(care.way);
    if (plan.length !== 9 || Math.abs(length(plan[4], plan[5]) - care.across) > .078)
      throw Error('Recheck the shopfront at 1658 Pudong South Road');
    const k = palette(site, font, false);
    returns(k, plan);
    fascia(k);
    grade(k);
    upper(k);
    planters(k);
    return k.done();
  },
};
