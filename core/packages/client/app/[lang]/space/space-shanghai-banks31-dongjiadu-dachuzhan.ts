import { printSign } from './space-bund-chen-square-inscriptions';
import { dachuzhan, depotKey, northWing } from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// No 574, Waima Road. Five bays of dark infill, high steel casements,
// a narrow arched door on the fourth bay and two tall windows on the
// final one. The concrete frame is continuous around the corner.
// https://www.meipian.cn/3xvf1tzw
type Paint = Wharf['m'];
const first = 5.817, pitch = 5.274, cornice = first + 2 * pitch;

function door(k: Wharf, f: Face) {
  const { m } = k;
  const h = 3.442, r = 1.066;
  sheet(m.shop, f, .162, h, -r, r, .089, 0, 0, 2, 3);
  const at = (j: number) => f(r * Math.cos(j * Math.PI / 12), h + r * Math.sin(j * Math.PI / 12), .089);
  for (let j = 0; j < 12; j++) m.glass.triangle(f(0, h, .089), at(j), at(j + 1));
  arc(m.blue, f, 0, h, .236, r, r, .228, 12);
  arc(m.iron, f, 0, h, .139, r - .086, r - .086, .086, 12);
  for (const s of both) {
    jamb(m.blue, f, s * (r + .114), .112, h, .228, .236);
    jamb(m.iron, f, s * (r - .046), .138, h, .092, .137);
    panel(m.iron, .524 * s, 2.316, .157, .059, 4.077, f);
    box(m.bronze, s * .193, 1.147, .247, .076, .796, .114, f);
    for (const y of [.861, 1.441]) box(m.iron, s * .193, y, .159, .08, .067, .131, f);
  }
  for (const y of [1.221, 2.411, 3.384])
    panel(m.iron, 0, y, .141, 2 * r, .089, f);
  panel(m.iron, 0, 2.279, .172, .079, 4.37, f);
  box(m.ochre, 0, .099, .185, 2.748, .212, .489, f);
  box(m.iron, -1.653, 2.173, .138, .595, .465, .217, f);
  printSign(k.g, f, k.font, '574', [-1.653, 2.172, .257], .526, .243, m.pale.material);
  box(m.iron, -1.656, 2.931, .32, .073, .082, .664, f);
  box(m.iron, -1.649, 2.856, .608, .339, .142, .186, f);
  box(m.light, -1.649, 2.761, .607, .217, .056, .113, f);
}

function casement(m: Paint, f: Face, x: number, y: number, w: number, high = false) {
  const h = high ? 2.828 : 1.158, n = high ? 2 : Math.round(w / .564);
  panel(m.iron, x, y + h / 2, .036, w + .151, h + .161, f);
  sheet(m.glass, f, y, y + h, x - w / 2, x + w / 2, .068, 0, 0, n, high ? 5 : 3);
  for (let j = 1; j < n; j++)
    panel(m.iron, x + (j / n - .5) * w, y + h / 2, .113, .044, h, f);
  const rows = high ? 5 : 3;
  for (let j = 1; j < rows; j++)
    panel(m.iron, x, y + h * j / rows, .126, w, .041, f);
  box(m.blue, x, y - .103, .159, w + .249, .147, .332, f);
}

// A few leaves of the old steel casements are pivoted out over the
// sill. The opening is only one division wide.
function awning(m: Paint, f: Face, u: number, y: number) {
  const a = f(u - .278, y, .146), b = f(u + .278, y, .146);
  const c = f(u + .278, y - .29, .429), d = f(u - .278, y - .29, .429);
  m.glass.quad(d, c, b, a);
  m.iron.chain([a, d, c, b], .034, 3);
  m.iron.strut(f(u - .251, y - .326, .142), d, .027, 3);
}

function frame(k: Wharf, f: Face, width: number, i: number) {
  const { m } = k;
  const n = i % 2 ? 15 : 5, span = (width - .333) / n;
  for (let j = 0; j <= n; j++) {
    const x = (j - n / 2) * span;
    jamb(m.ochre, f, x, -.18, cornice, .472, .213);
    if (j === n) continue;
    const u = x + span / 2;
    for (const y of [first, first + pitch]) {
      casement(m, f, u, y + pitch - 1.617, span - .632);
      if (i === 2 && j === (y === first ? 1 : 4) || i % 2 && j % 4 === (y === first ? 1 : 3))
        awning(m, f, u, y + pitch - 1.231);
      if (i % 2 ? j % 3 !== 0 : j > 0)
        panel(m.iron, u - .124, y + .569, .036, .468, .417, f);
    }
    if (i === 2 && j === 3) door(k, turn(f, u, 0, 0));
    if (i === 2 && j === 4) {
      for (const s of both) casement(m, f, u + s * .922, 1.584, 1.161, true);
    } else if (i !== 2 && (i % 2 ? j % 5 === 1 : j === 2)) {
      panel(m.iron, u, 2.013, .061, 3.31, 4.178, f);
      panel(m.zinc, u, 1.929, .094, 3.106, 3.997, f);
      box(m.blue, u, 4.164, .297, 3.862, .208, .701, f);
    }
    if (i === 2 && j === 3) continue;
    box(m.blue, u, .293, .104, span - .419, .729, .368, f);
  }
  for (const y of [first, first + pitch, cornice]) {
    box(m.ochre, 0, y, .107, width + .251, .563, .288, f);
    panel(m.blue, 0, y + .178, .254, width + .244, .033, f);
  }
  box(m.pale, 0, cornice + .379, .164, width + .76, .226, .872, f);
  box(m.ochre, 0, cornice + .617, .062, width + .431, .264, .511, f);
  box(m.blue, 0, dachuzhan.top - .086, .056, width + .471, .183, .517, f);
  for (const s of both) {
    const x = s * (width / 2 - .51);
    box(m.iron, x, 8.313, .261, .106, 16.573, .113, f);
    for (let j = 1; j < 7; j++) box(m.blue, x, j * 2.519, .261, .162, .097, .212, f);
  }
}

function elevator(m: Paint, f: Face, x: number, z: number, w: number, d: number, y: number, cap: number) {
  box(m.ochre, x, (cap + y) / 2 - .084, z, w, cap - y, d, f);
  box(m.blue, x, cap - .069, z, w + .281, .138, d + .29, f);
  panel(m.zinc, x, cap - .611, z + d / 2 + .012, w * .748, .658, f);
}

function storage(k: Wharf) {
  const { m } = k, p = k.outline(dachuzhan.way);
  k.g.extrude({ points: p }, -.372, cornice + .372, m.red.material);
  k.g.extrude({ points: p }, cornice - .038, dachuzhan.top - cornice - .111, m.ochre.material);
  k.g.extrude({ points: p }, dachuzhan.top - .172, .097, m.blue.material);
  sides(p, (a, b, i, w) => frame(k, front(a, b), w, i));
  const f = front(p[3], p[0]);
  for (const s of both) {
    elevator(m, f, 32.218, -11.21 + 6.428 * s, 7.922, 5.982, dachuzhan.top - .115, dachuzhan.head);
    elevator(m, f, -31.217, -11.21 + 6.473 * s, 6.973, 6.353, dachuzhan.top - .115, 20.072);
  }
  for (let i = -3; i <= 3; i++)
    box(m.slate, i * 8.314, dachuzhan.top - .04, -11.221, .127, .141, 21.77, f);
}

// The lower west block has a pale coping and a cluster of flat roof
// screens. The rear and Zhongshan Road elevations are approximations.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214243/439093
function wing(k: Wharf) {
  const { m } = k, p = k.outline(northWing.way), h = northWing.top;
  k.g.extrude({ points: p }, -.362, h + .215, m.blue.material);
  k.g.extrude({ points: p }, h - .171, .114, m.pale.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = i % 2 ? 6 : 5;
    box(m.ochre, 0, .227, .077, w + .147, .721, .263, f);
    for (let j = 0; j <= n; j++) {
      const u = (j / n - .5) * (w - .511);
      jamb(m.ochre, f, u, .267, h - .245, .571, .198);
      if (j === n) break;
      const x = u + (w - .511) / (2 * n);
      const gate = i === 0 && j === 2 || i === 3 && j === 4;
      if (gate) {
        sheet(m.shop, f, .127, 3.853, x - 1.781, x + 1.781, .24, 0, 0, 2, 1);
        for (const s of [-1, 0, 1]) jamb(m.iron, f, x + s * 1.766, .106, 3.93, .151, .295);
        box(m.blue, x, 4.033, .963, 4.212, .316, 2.187, f);
        box(m.light, x, 3.862, 1.336, 3.611, .089, .146, f);
      } else casement(m, f, x, 2.49, 3.197);
      casement(m, f, x, 7.231, 3.417);
    }
    for (const y of [4.932, 9.674])
      box(m.pale, 0, y, .114, w + .372, .358, .452, f);
    box(m.ochre, 0, h - .108, .082, w + .531, .211, .564, f);
  });
  const f = front(p[3], p[0]);
  elevator(m, f, 11.059, -11.192, 6.683, 10.747, h - .08, northWing.head);
  for (let j = -2; j <= 2; j++) {
    box(m.zinc, j * 3.021 - 2.714, h + .37, -18.91, 2.169, .878, 3.823, f);
    box(m.pale, j * 3.021 - 2.714, h + .841, -18.91, 2.29, .099, 3.93, f);
  }
}

export const dachuzhanSite: ShanghaiSite = {
  key: depotKey, ways: [dachuzhan.way, northWing.way],
  build(lots, material, font) {
    const k = wharf('Dachuzhan depot', [256, 3711], lots, material, font, 0x56605e);
    storage(k);
    wing(k);
    return k.complete();
  },
};
