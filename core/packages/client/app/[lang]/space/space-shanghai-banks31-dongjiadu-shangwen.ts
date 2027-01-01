import { printSign } from './space-bund-chen-square-inscriptions';
import { spray } from './space-shanghai-banks31-dongjiadu-planting';
import { schoolExtras, schoolWindow } from './space-shanghai-banks31-dongjiadu-shangwen-edges';
import {
  schoolKey, schoolOrigin, schoolPlan, schoolTop, schoolWay, undercroft,
} from './space-shanghai-banks31-dongjiadu-shangwen-plan';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The 2019 audit puts the cornice at 20 m and shows the north elevation,
// east name panel and the facade steps. Each bank of windows belongs to
// one of five upper rows; the recessed public-facing arcade is separate.
// https://image.thepaper.cn/depository/image/13/890/388.jpg
type Paint = Wharf['m'];
const level = 3.586, pitch = (schoolTop - level - .499) / 5;

function unit(m: Paint, f: Face, u: number, y: number) {
  box(m.blue, u, y - .115, .352, 1.395, .111, .749, f);
  box(m.pale, u, y + .226, .348, 1.127, .581, .504, f);
  panel(m.zinc, u - .121, y + .229, .619, .708, .471, f);
  panel(m.blue, u + .347, y + .231, .611, .102, .381, f);
}

function end(k: Wharf, f: Face, w: number, east: boolean) {
  const { m } = k;
  const x = east ? .215 : 1.717;
  const tower = turn(f, x, .483, 0);
  box(m.red, x, 11.981, .196, 3.453, 17.107, .571, f);
  box(m.pale, x, 20.543, .154, 3.741, .342, .928, f);
  for (let j = 0; j < 5; j++) {
    const y = level + j * pitch + .58;
    schoolWindow(m, tower, 0, y, 1.712, 1.673, 2);
    schoolWindow(m, f, -.297 * w, y, 3.832, 1.733, 4);
    if (!east) schoolWindow(m, f, .344 * w, y, 2.826, 1.737, 3);
  }
  if (!east) return;
  const u = w * .293, span = w * .375;
  for (const v of [20.147, 20.74])
    box(m.iron, u, v, -.077, span, .073, .086, f);
  for (let i = -5; i <= 5; i++)
    box(m.iron, u + span * i / 10, 20.342, -.077, .074, .864, .078, f);
  for (const [i, glyph] of Array.from('尚文中学').entries())
    printSign(k.g, f, k.font, glyph, [u, 15.544 - i * 2.467, .084], 1.335, 1.549, m.pale.material);
}

function teaching(k: Wharf, f: Face, span: number, north: boolean) {
  const { m } = k;
  const units = north ? 16 : 15, w = (span - 1.521) / units;
  for (let j = 0; j < units; j++) {
    const x = (j + .5 - units / 2) * w;
    const stair = north ? j === 4 || j === 12 : j === 1 || j === 9;
    const outward = !north ? .031 : (j >= 1 && j < 4 || j > 12 ? .548 : .011);
    const frame = turn(f, x, outward, 0);
    if (outward > .1) {
      box(m.red, x, (level + 19.683) / 2, outward / 2 - .013, w, 19.683 - level, outward + .026, f);
      box(m.pale, 0, 19.811, -.223, w, .547, .826, frame);
    }
    if (stair) {
      const d = w * .368;
      sheet(m.shop, frame, level, 19.211, -d, d, .062, 0, 0, 4, 5);
      for (const s of both) jamb(m.red, frame, s * (d + .209), level - .024, 19.645, .451, .271);
      for (const u of [-d / 2, 0, d / 2])
        panel(m.iron, u, 11.128, .136, .092, 15.851, frame);
      for (let r = 0; r < 5; r++) {
        const y = level + r * pitch;
        box(m.pale, 0, y - .114, .211, 2 * d, .319, .491, frame);
        if (!north) continue;
        box(m.iron, 0, y + .944, .355, 2 * d, .067, .071, frame);
        for (let i = -6; i <= 6; i++)
          panel(m.iron, i * d / 6.5, y + .457, .323, .062, .964, frame);
      }
    } else {
      for (let r = 0; r < 5; r++) {
        const y = level + r * pitch + .576;
        const split = north && (j < 4 || j === 8 || j === 11);
        schoolWindow(m, frame, 0, y, w * (split ? .856 : .769), 1.722, split ? 6 : 5, split);
        if ((j * 5 + r * 3) % 7 <= 1 || j % 5 === 0)
          unit(m, frame, (r % 3 === 1 ? -.184 : .221) * w, y - .57);
      }
    }
    if (!north && (j % 2 === 0 || j === 1 || j === 9))
      jamb(m.pale, frame, w / 2 - .09, level - .223, 19.574, .358, .277);
    if (north) {
      const wing = turn(frame, 0, -outward, 0);
      schoolWindow(m, wing, .15, .706, 4.215, 1.637, 4);
      box(m.blue, 0, .216, .074, w, .717, .271, wing);
    }
  }
}

function walkway(k: Wharf, p: ReturnType<typeof schoolPlan>) {
  const { m } = k;
  const walk = front(p.upper[2], p.upper[3]);
  const inner = front(p.inner[2], p.inner[3]);
  const w = length(p.inner[2], p.inner[3]), span = w / 16;
  box(m.blue, 0, -.191, -1.473, w, .47, 2.936, walk);
  box(m.pale, 0, undercroft + .027, -1.472, w, .104, 2.924, walk);
  for (const { u } of p.pillars) {
    box(m.red, u, 1.467, -.411, .462, 3.232, .486, walk);
    for (const s of both) panel(m.pale, u + s * .193, 1.541, -.154, .087, 2.997, walk);
    box(m.blue, u, .249, -.411, .491, .416, .514, walk);
    box(m.pale, u, 2.986, -.411, .59, .144, .643, walk);
  }
  for (let j = 0; j < 16; j++) {
    const u = (j - 7.5) * span;
    if (j % 5 === 2) {
      sheet(m.shop, inner, .132, 2.731, u - 1.48, u + 1.48, .074, 0, 0, 2, 1);
      for (const s of both) {
        jamb(m.pale, inner, u + s * 1.558, .039, 2.856, .159, .292);
        box(m.bronze, u + s * .167, 1.224, .167, .071, .727, .074, inner);
      }
      panel(m.iron, u, 1.386, .129, .097, 2.692, inner);
      box(m.pale, u, 2.825, .186, 3.299, .192, .473, inner);
    } else schoolWindow(m, inner, u, .779, span * .746, 1.37, 4);
    box(m.blue, u, undercroft - .033, -1.686, 1.376, .054, .253, walk);
    box(m.light, u, undercroft - .083, -1.686, 1.315, .051, .182, walk);
  }
}

function roof(k: Wharf, p: Plan) {
  const { m } = k;
  const f = front(p[2], p[3]);
  k.g.extrude({ points: p }, 19.611, .109, m.blue.material);
  for (const [u, w] of [[-40.186, 9.203], [-11.38, 7.337], [25.937, 6.44], [48.513, 6.817]]) {
    box(m.red, u, 20.055, -12.711, w, 1.198, 6.134, f);
    box(m.pale, u, 20.709, -12.707, w + .38, .145, 6.405, f);
    box(m.zinc, u, 20.861, -12.615, w * .627, .228, 3.114, f);
    panel(m.zinc, u, 20.227, -9.601, w * .77, .459, f);
  }
  for (const [a, b] of [[-51.322, -45.173], [-34.727, -16.286], [-6.921, 21.392], [30.287, 43.893]]) {
    const w = b - a, u = (a + b) / 2;
    box(m.ochre, u, 19.799, -14.011, w, .189, 6.571, f);
    top(m.wood, a + .163, b - .163, -17.055, -10.926, 19.914, f);
    for (let x = a + .867; x < b - .197; x += 2.186)
      spray(m.foliage, f, x, 19.903, -13.902, 1.783, .66, 9);
  }
  for (const s of both) {
    const u = s * 43.7;
    box(m.pale, u, 19.971, -4.28, 12.716, .626, 5.677, f);
    box(m.red, u, 20.394, -4.28, 12.987, .324, 5.896, f);
    for (let j = -5; j <= 5; j++) panel(m.pale, u + j * 1.069, 20.418, -1.298, .082, .287, f);
  }
}

export const shangwenSite: ShanghaiSite = {
  key: schoolKey, ways: [schoolWay],
  build(lots, material, font) {
    const k = wharf('Shangwen Middle School', schoolOrigin, lots, material, font, 0xc17267);
    const { m } = k, p = schoolPlan(k.outline(schoolWay));
    k.g.extrude({ points: p.inner }, -.369, undercroft + .369, m.red.material);
    k.g.extrude({ points: p.upper }, undercroft, 19.631 - undercroft, m.red.material);
    walkway(k, p);
    sides(p.upper, (a, b, i, w) => {
      const f = front(a, b);
      box(m.blue, 0, 3.211, .071, w + .155, .36, .529, f);
      box(m.pale, 0, 19.645, .102, w + .161, .683, .491, f);
      if (i % 2) end(k, f, w, i === 1);
      else teaching(k, f, w, i === 0);
    });
    roof(k, p.upper);
    schoolExtras(k);
    return k.complete();
  },
};
