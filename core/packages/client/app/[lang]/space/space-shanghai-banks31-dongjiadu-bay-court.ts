import { manorWindow } from './space-shanghai-banks31-dongjiadu-bay-lodges';
import { courtKey, laneRows, lu, northernVilla, south } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { shenHouse } from './space-shanghai-banks31-dongjiadu-bay-shen';
import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { ridge } from './space-shanghai-banks31-dongjiadu-oil-yard';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, sides, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, turn } from './space-shanghai-raffles-one-kit';

// The red-tiled north house, restored Shen residence and rows of modern
// shikumen are separate. Do not replace the service route between the
// school and these blocks. The isolated north villa faces the east pond.
type Paint = Wharf['m'];
const anchor: Point = [-13, 3768];
const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
const outline = (b: Survey) => bayRect(b).map(local);

function door(m: Paint, f: Face, high: number, grey: boolean) {
  const t = high - .519;
  const stone = grey ? m.pale : m.ochre;
  for (const sign of both) {
    const u = sign * .502;
    box(m.wood, u, t / 2, .092, .978, t, .194, f);
    panel(m.iron, u, t - .657, .203, .813, .784, f);
    panel(m.bronze, sign * .166, 1.213, .221, .066, .605, f);
    for (const y of [.671, 1.583]) panel(m.bronze, u, y, .193, .813, .038, f);
    jamb(stone, f, sign * 1.154, .016, t, .356, .257);
    box(stone, sign * 1.154, .317, .211, .415, .646, .248, f);
    box(m.iron, sign * 1.597, 2.241, .238, .222, .514, .248, f);
    box(m.light, sign * 1.598, 2.226, .297, .161, .35, .161, f);
  }
  box(stone, 0, t + .14, .216, 2.698, .346, .524, f);
  box(m.slate, 0, high - .136, .234, 3.041, .194, .658, f);
  box(m.pale, 0, .023, .249, 2.906, .183, .682, f);
}

// Lu Bohong's surviving north house. The south verandas have three
// storeys of columns, the rear has segmental red brick arches and
// horizontal red courses against the cooler grey face brick.
const luBase = .334;
const luPitch = 3.587;
const luRoof = luBase + 3 * luPitch;
function verandas(m: Paint, f: Face) {
  const span = (lu.w - .916) / 5;
  for (let i = 0; i < 3; i++) {
    const y = luBase + i * luPitch;
    box(m.ochre, 0, y - .107, -.954, lu.w, .274, 2.102, f);
    box(m.red, 0, y - .275, -.176, lu.w + .184, .119, .489, f);
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) * span;
      post(m.ochre, u, y + .361, -.217, .406, .689, 8, .363, f);
      post(m.pale, u, y + 1.892, -.217, .238, 2.481, 8, .199, f);
      for (const [h, r] of [[.735, .302], [3.127, .244], [3.32, .353], [3.485, .424]])
        post(m.ochre, u, y + h, -.217, r, .169, 8, r + .049, f);
      if (j === 5 || i === 0 && j === 2) continue;
      box(m.pale, u + span / 2, y + 1.011, -.217, span - .331, .134, .215, f);
      for (let q = 1; q <= 7; q++)
        box(m.pale, u + q * span / 8, y + .499, -.217, .134, 1.034, .136, f);
    }
  }
  for (const s of both)
    for (const y of [luPitch, 2 * luPitch])
      box(m.pale, s * (lu.w / 2 - .458), luBase + y + 1.011, -.978, .208, .182, 1.597, f);
}

function luHouse(k: Wharf) {
  const { m } = k, p = outline(lu);
  const body = bayRect(lu, 0, -.929, lu.w, lu.d - 1.858).map(local);
  k.g.extrude({ points: p }, -.338, .516, m.ochre.material);
  k.g.extrude({ points: body }, .178, luRoof - .178, m.blue.material);
  sides(body, (a, b, i, w) => {
    const f = front(a, b), count = i % 2 ? 3 : 5;
    for (let j = 0; j < count; j++) {
      const u = (j + .5 - count / 2) * (w - .564) / count;
      for (let row = 0; row < 3; row++) {
        const y = .918 + row * luPitch;
        if (row === 0 && i === 2 && j === 2) {
          door(m, turn(f, u, 0, 0), 3.592, false);
          continue;
        }
        const width = i === 2 ? 1.813 : 1.331;
        manorWindow(m, f, u, y, width, 2.019);
        arc(m.red, f, u, y + 2.161, .181, width * .621, .267, .158, 10);
      }
    }
    for (let r = 0; r < 3; r++) {
      panel(m.red, 0, 1.17 + r * luPitch, .039, w, .142, f);
      panel(m.red, 0, 3.687 + r * luPitch, .039, w, r === 1 ? .32 : .142, f);
    }
    for (const s of both) {
      const u = s * (w / 2 - .236);
      jamb(m.red, f, u, .149, luRoof, .451, .133);
      if (i % 2)
        for (let j = 0; j <= 17; j++) panel(m.pale, u, .514 + j * .601, .142, .478, .282, f);
    }
  });
  verandas(m, front(p[2], p[3]));
  k.g.extrude({ points: p }, luRoof - .134, .163, m.ochre.material);
  ridge(m, p, 1, luRoof, lu.h - luRoof - .112);
}

function newLane(k: Wharf, plot: Survey, block: number) {
  const { m } = k, p = outline(plot);
  const floors = block === 3 ? 2 : 3;
  const roof = plot.h - (floors === 2 ? 2.079 : 1.633);
  const pitch = (roof - 3.641) / (floors - 1);
  const houses = Math.max(1, Math.round(plot.w / 12.198));
  k.g.extrude({ points: p }, -.447, .76, m.ochre.material);
  k.g.extrude({ points: p }, .313, roof - .313, block === 1 ? m.blue.material : m.red.material);
  sides(p, (a, b, i, w) => {
    const f = front(a, b), long = !(i % 2);
    const n = long ? houses : 1;
    for (let j = 0; j < n; j++) {
      const width = w / n;
      const e = turn(f, width * (j + .5 - n / 2), 0, 0);
      for (let q = -1; q <= 1; q++) {
        const u = q * width * .296;
        if (i === 2 && q === 0) door(m, e, 3.674, (j + block) % 2 === 0);
        else manorWindow(m, e, u, .831, 1.292, 2.069);
        for (let r = 1; r < floors; r++) {
          const y = 4.172 + (r - 1) * pitch;
          manorWindow(m, e, u, y, 1.312, 1.946);
          if (i === 2 && r === 1 && Math.abs(q) === 1)
            for (const s of both) panel(m.wood, u + s * 1.034, y + .973, .139, .413, 1.996, e);
        }
      }
      if (long && j > 0) jamb(m.blue, e, -width / 2, .231, roof + .135, .434, .217);
    }
    const alternate = block === 1 ? m.red : m.blue;
    for (const y of [1.178, 3.725, 4.171, roof - .654])
      panel(alternate, 0, y, .039, w, .153, f);
    box(m.ochre, 0, roof - .116, .064, w + .223, .209, .417, f);
    if (long) {
      for (let j = 0; j < n * 3; j++)
        box(m.wood, w * ((j + .5) / (n * 3) - .5), roof - .273, .183, .155, .168, .369, f);
    }
  });
  ridge(m, p, 1, roof, plot.h - roof, 0, true);
  const axis = front(p[2], p[3]);
  for (let j = 0; j <= houses; j++) {
    const u = (j / houses - .5) * plot.w;
    m.blue.chain([axis(u, roof + .139, .209), axis(u, plot.h + .116, -plot.d / 2),
      axis(u, roof + .139, -plot.d - .215)], .276);
  }
}

function northHouse(k: Wharf) {
  const { m } = k, p = outline(northernVilla);
  k.g.extrude({ points: p }, -.399, .703, m.blue.material);
  k.g.extrude({ points: p }, .304, 8.613, m.ochre.material);
  sides(p, (a, b, i, w) => {
    const n = i % 2 ? 5 : 3, f = front(a, b);
    for (let j = 0; j < n; j++) {
      const u = (j + .5 - n / 2) * w / n;
      if (j === Math.floor(n / 2) && (i === 0 || i === 3)) {
        door(m, turn(f, u, 0, 0), 3.997, true);
        box(m.pale, u, 4.071, .476, 4.223, .137, 1.098, f);
        for (const s of both) m.iron.strut(f(u + s * 1.571, 3.448, .147), f(u + s * 1.571, 4.011, .947), .046);
      } else manorWindow(m, f, u, .948, 1.654, 2.393);
      manorWindow(m, f, u, 5.136, 1.564, 2.435);
      arc(m.blue, f, u, 7.707, .146, .886, .554, .169, 10);
    }
    for (const y of [.408, 4.382, 8.577]) box(m.pale, 0, y, .11, w + .176, .189, .438, f);
  });
  ridge(m, p, 0, 8.917, northernVilla.h - 9.427, .131, true);
  const f = front(p[2], p[3]), d = length(p[0], p[3]);
  for (const z of [0, -d]) {
    const end = turn(f, 0, z, z ? Math.PI : 0);
    for (const s of both) {
      for (let j = 0; j < 4; j++) {
        const step = northernVilla.w / 8;
        const x = s * (j + .5) * step, h = northernVilla.h - .085 - j * .898;
        box(m.ochre, x, (8.811 + h) / 2, -.013, step, h - 8.811, .318, end);
        box(m.slate, x, h, -.018, step + .129, .169, .542, end);
      }
    }
  }
}

export const bayCourt: ShanghaiSite = {
  key: courtKey, ways: [], requires: [south[0].way, 501429424, 293563954],
  build(lots, material, font) {
    const k = wharf('Huangpu Bay historic lanes', anchor, lots, material, font);
    luHouse(k);
    shenHouse(k, anchor);
    laneRows.forEach((row, i) => newLane(k, row, i));
    northHouse(k);
    return k.complete();
  },
};
