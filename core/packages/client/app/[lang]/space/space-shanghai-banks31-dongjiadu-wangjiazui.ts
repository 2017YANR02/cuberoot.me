import { spray } from './space-shanghai-banks31-dongjiadu-planting';
import { cornerKey, lawnEdges, northCorner, streetOffice } from './space-shanghai-banks31-dongjiadu-wangjiazui-plan';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The two windows on either side of the projecting loggia face the
// short chamfer, with a single narrow bay on the next street frontage.
// https://wenhui.whb.cn/u/cms/www/202010/0301252717t9.jpg
const origin: Point = [-175.857, 3726.342];
const local = ([x, z]: Point): Point => [x - origin[0], z - origin[1]];
type Paint = Wharf['m'];

function lights(m: Paint, f: Face, u: number, y: number, w: number, h: number, count: number) {
  panel(m.iron, u, y + h / 2, .047, w + .143, h + .126, f);
  sheet(m.glass, f, y, y + h, u - w / 2, u + w / 2, .077, 0, 0, count, 1);
  for (let i = 1; i < count; i++)
    panel(m.iron, u + w * (i / count - .5), y + h * .394, .107, .078, h * .788, f);
  panel(m.iron, u, y + h * .774, .134, w, .078, f);
  for (const s of both) jamb(m.pale, f, u + s * (w / 2 + .116), y - .132, y + h + .158, .078, .163);
  box(m.pale, u, y - .119, .121, w + .334, .119, .341, f);
}

function loggia(m: Paint, f: Face) {
  const w = 3.718;
  sheet(m.iron, f, .091, 3.987, -1.165, 1.165, .071);
  for (const s of both) {
    panel(m.zinc, s * .558, 2.106, .098, .983, 3.387, f);
    jamb(m.pale, f, s * 1.262, .047, 4.116, .159, .147);
  }
  box(m.pale, 0, 5.549, .519, w + .133, .232, 1.134, f);
  for (let i = -9; i <= 9; i++)
    box(m.ochre, i * .195, 5.41, .996, .083, .158, .096, f);
  sheet(m.zinc, f, 11.377, 15.171, -1.566, 1.566, .069);
  box(m.pale, 0, 10.974, .921, w, .855, 1.973, f);
  top(m.blue, -w / 2 + .112, w / 2 - .112, .107, 1.826, 11.416, f);
  for (const [y, d] of [[5.679, .933], [11.41, 1.817]]) {
    for (const h of [.167, 1.033]) {
      const q = w / 2 - .077;
      box(m.iron, 0, y + h, d, 2 * q, .051, .058, f);
      for (const s of both) box(m.iron, s * q, y + h, d / 2, .057, .051, d, f);
    }
    for (let i = -10; i <= 10; i++)
      box(m.iron, i * (w - .154) / 20, y + .524, d, .033, 1.076, .034, f);
    for (const s of both)
      for (let i = 1; i < 6; i++)
        box(m.iron, s * (w / 2 - .077), y + .526, i * d / 6, .034, 1.067, .033, f);
  }
}

function corner(k: Wharf) {
  const { m } = k;
  const p = k.outline(northCorner.way), h = northCorner.h;
  k.g.extrude({ points: p }, -.374, h - .145, m.pale.material);
  k.g.extrude({ points: p }, h - .527, .193, m.ochre.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    const n = [7, 4, 9, 1, 3][i], span = (w - .766) / n;
    for (const [y, height, depth] of [[.324, .976, .271], [5.108, .246, .178],
      [10.903, .256, .183], [15.802, .118, .236], [16.019, .367, .377],
      [16.292, .181, .521], [h - .313, .214, .337], [h - .099, .201, .445]]) {
      if (i !== 4 || y >= 15) {
        box(y < .5 ? m.ochre : m.pale, 0, y, depth / 2 - .085, w + .193, height, depth, f);
      } else {
        for (const s of both)
          box(m.ochre, s * (span + .197), y, .049, span + .276, height, depth, f);
      }
    }
    for (const s of both)
      jamb(m.pale, f, s * (w / 2 - .367), .131, h - .381, .746, .174);
    for (let j = 0; j < n; j++) {
      const u = span * (j + .5 - n / 2);
      if (i === 4 && j === 1) {
        loggia(m, f);
        continue;
      }
      if (i === 3) {
        box(m.pale, 1.31, 3.263, .262, 2.287, .189, .971, f);
        sheet(m.zinc, f, .148, 3.132, .569, 2.067, .079);
      }
      if (j > 0 && (n < 6 || j % 2)) jamb(m.pale, f, u - span / 2, .293, h - .366, .523, .157);
      const width = i === 3 ? 1.171 : 1.61;
      for (let r = 0; r < 3; r++) {
        if (i === 3 && !r || i === 2 && j % 2 && r !== 1) continue;
        lights(m, f, i === 3 ? -.329 : u, [1.435, 7.172, 12.673][r], width, r === 2 ? 1.766 : 2.107, 2);
      }
      if (i === 4 && j === 2)
        panel(m.zinc, u, 9.877, .092, 1.467, .823, f);
      for (const y of [2.429, 8.194, 13.598]) {
        const strip = (span - width) / 2 - .293;
        for (const s of both)
          panel(m.ochre, u + s * ((width + strip) / 2 + .214), y, .024, strip, .026, f);
      }
    }
    if (i === 4) jamb(m.pale, f, -span / 2, .293, h - .366, .523, .157);
  });
}

function lobby(m: Paint, f: Face) {
  sheet(m.shop, f, .143, 3.549, -3.423, 3.423, .192, 0, 0, 4, 1);
  for (const s of both) {
    jamb(m.ochre, f, s * 3.691, .071, 3.872, .468, .479);
    for (const x of [1.446, 3.367])
      jamb(m.iron, f, s * x, .084, 3.59, .118, .248);
    box(m.bronze, s * .233, 1.247, .512, .077, 1.253, .093, f);
    for (const y of [.687, 1.812]) box(m.bronze, s * .233, y, .352, .075, .065, .336, f);
  }
  panel(m.iron, 0, 1.844, .237, .078, 3.472, f);
  panel(m.iron, 0, 2.832, .266, 6.834, .127, f);
  box(m.iron, 0, 3.661, 1.26, 8.431, .193, 2.657, f);
  box(m.ochre, 0, 3.72, 2.598, 8.586, .348, .258, f);
  box(m.light, 0, 3.557, 2.227, 7.981, .051, .168, f);
  box(m.blue, 0, .032, 1.037, 7.823, .229, 2.511, f);
}

// Two dark roof fields share the same pale projecting coping. Keep
// the one surveyed ground outline even where the two roof volumes step.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439087
function office(k: Wharf) {
  const { m } = k, p = k.outline(streetOffice.way);
  k.g.extrude({ points: p }, -.342, 10.413, m.ochre.material);
  k.g.extrude({ points: p }, 9.987, .129, m.slate.material);
  const face = front(p[2], p[3]);
  for (const s of both) {
    const x = s * 11.22;
    box(m.pale, x, 10.282, -11.973, 21.981, .419, 23.527, face);
    box(m.slate, x, 10.497, -11.973, 21.219, .135, 22.814, face);
    box(m.pale, s * 7.313, 11.131, -15.379, 5.129, 1.335, 6.393, face);
    box(m.blue, s * 7.313, 11.904, -15.379, 5.317, .192, 6.56, face);
    panel(m.zinc, s * 7.313, 11.221, -12.139, 3.984, .633, face);
  }
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = i % 2 === 1 ? 6 : 10, span = (w - .793) / n;
    for (let j = 0; j < n; j++) {
      const x = span * (j + .5 - n / 2);
      const gate = i === 3 && Math.abs(x) < span || i === 0 && j <= 1;
      lights(m, f, x, 6.184, span * .652, 2.321, 3);
      if (!gate) lights(m, f, x, 1.241, span * .724, 2.423, 3);
    }
    if (i === 3 || i === 0) lobby(m, turn(f, i === 3 ? 0 : -4 * span, 0, 0));
    if (i % 2 === 0) jamb(m.pale, f, 0, .164, 10.138, .879, .419);
    box(m.pale, 0, 5.183, .097, w + .246, .264, .557, f);
    box(m.pale, 0, 9.961, .186, w + .317, .477, .592, f);
    box(m.blue, 0, .269, .048, w + .116, .572, .228, f);
  });
}

function grounds(k: Wharf) {
  const { m } = k;
  const paving = exteriorFinish(k.finish('Front court', 0x9b9b95, .046, .748, .092), 'promenade');
  const plaza: Plan = [[-202.986, 3682.041], [-146.321, 3689.912], [-147.5, 3760.307],
    [-177.27, 3758.295], [-202.051, 3756.047], [-200.597, 3737.16], [-198.546, 3705.6]];
  k.g.extrude({ points: plaza.map(local) }, -.394, .387, paving);
  for (const [i, { centre, angle, w, h }] of lawnEdges.entries()) {
    const f = localFace(...local(centre), angle);
    box(m.ochre, 0, h / 2 - .181, 0, w, h + .238, .248, f);
    box(m.pale, 0, h - .074, 0, w + .061, .142, .355, f);
    const n = Math.ceil(w / 4.61);
    for (let j = 0; j <= n; j++) {
      const x = w * (j / n - .5);
      if (j < n) panel(m.blue, -x - w / n / 2, 1.062, .139, w / n - .741, .127, turn(f, 0, 0, Math.PI));
      if (i && j === 0) continue;
      box(m.pale, x, .877, 0, .421, 2.21, .427, f);
      box(m.blue, x, 1.992, 0, .492, .133, .477, f);
    }
  }
  for (const [a, b] of [[[-195.694, 3715.89], [-157.41, 3720.87]],
    [[-193.372, 3729.27], [-170.49, 3730.21]]] as [Point, Point][]) {
    const f = front(local(a), local(b)), width = Math.hypot(a[0] - b[0], a[1] - b[1]);
    box(m.pale, 0, .154, 0, width, .462, 1.679, f);
    top(m.blue, .12 - width / 2, width / 2 - .12, -.734, .734, .393, f);
    const n = Math.ceil(width / 1.173);
    for (let j = 0; j < n; j++)
      spray(m.foliage, f, width * ((j + .5) / n - .5), .38, 0, 1.12, .715, 9);
  }
}

export const wangjiazuiSite: ShanghaiSite = {
  key: cornerKey, ways: [northCorner.way, streetOffice.way],
  build(lots, material, font) {
    const k = wharf('Wangjiazui Street', origin, lots, material, font);
    corner(k);
    office(k);
    grounds(k);
    return k.complete();
  },
};
