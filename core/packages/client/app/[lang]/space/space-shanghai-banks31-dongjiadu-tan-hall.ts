import { spray } from './space-shanghai-banks31-dongjiadu-planting';
import {
  hallCrest, hallFronts, hallKey, hallRoof, hallWay, ring,
} from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The older oblique plan between the two residential rows. The garden
// photograph resolves the roof terrace and windows on one side only.
// https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg
type Paint = Wharf['m'];
const first = 4.106, pitch = (hallRoof - first) / 4;

function entrance(m: Paint, f: Face) {
  box(m.ochre, 0, -.166, 1.184, 6.912, .518, 2.544, f);
  sheet(m.shop, f, .067, 3.234, -2.474, 2.474, .289, 0, 0, 6, 1);
  box(m.bronze, 0, 2.716, .324, 4.99, .151, .171, f);
  box(m.pale, 0, 3.729, 1.273, 7.069, .432, 2.722, f);
  box(m.iron, 0, 3.945, 1.281, 7.147, .083, 2.791, f);
  box(m.bronze, 0, 3.611, 1.292, 7.128, .068, 2.736, f);
  for (const s of both) {
    const x = s * 2.955;
    box(m.ochre, x, 1.838, 1.994, .472, 3.512, .472, f);
    box(m.pale, x, .378, 1.994, .591, .574, .591, f);
    box(m.pale, x, 3.276, 1.994, .691, .489, .691, f);
    box(m.iron, x, 2.413, 2.284, .229, .894, .217, f);
    box(m.light, x, 2.427, 2.387, .152, .736, .163, f);
    for (const y of [2.132, 2.635]) box(m.bronze, x, y, 2.403, .204, .042, .171, f);
    jamb(m.ochre, f, s * 2.662, .071, 3.458, .485, .419);
    for (const u of [.062, 1.014, 1.784]) box(m.bronze, s * u, 1.637, .313, .112, 3.17, .119, f);
    box(m.iron, s * .217, 1.452, .428, .053, .873, .079, f);
    post(m.light, s * 1.731, 3.491, 1.671, .138, .064, 8, .138, f);
    for (let j = 0; j < 4; j++)
      box(m.bronze, s * (j + .5) * .611, 3.056, .321, .043, .624, .087, f);
  }
}

function windows(m: Paint, f: Face, w: number, short: boolean) {
  const pane = (y: number, h: number, bars: number) => {
    sheet(m.glass, f, y, y + h, -w / 2, w / 2, .074, 0, 0, bars, 1);
    for (let i = 1; i < bars; i++) panel(m.iron, (i / bars - .5) * w, y + h / 2, .092, .077, h, f);
    panel(m.iron, 0, y + h * .683, .108, w, .063, f);
    for (const s of both) jamb(m.pale, f, s * (w + .102) / 2, y, y + h, .106, .164);
    box(m.pale, 0, y - .096, .116, w + .461, .221, .372, f);
    box(m.ochre, 0, y + h + .061, .076, w + .308, .125, .236, f);
  };
  pane(.851, 2.349, short ? 2 : 3);
  for (let i = 0; i < 4; i++) pane(first + i * pitch + .704, 2.079, short ? 2 : 3);
}

function stairWindows(m: Paint, f: Face, w: number) {
  const r = w * .276, y = hallRoof + .586;
  jamb(m.ochre, f, 0, .504, y, 2 * r + .587, .217);
  for (const s of both) {
    jamb(m.pale, f, s * (r + .261), .326, y + .484, .416, .432);
    jamb(m.red, f, s * (r + .526), .419, y + .241, .192, .279);
  }
  sheet(m.glass, f, .974, y - .581, -r, r, .246, 0, 0, 4, 9);
  for (let j = 1; j < 10; j++)
    box(m.ochre, 0, 1.337 + (j - .4) * 1.548, .309, 2 * r + .154, .187, .163, f);
  for (let i = -1; i <= 1; i++)
    box(m.bronze, r * .47 * i, 9.021, .333, .091, 15.861, .074, f);
}

function upperFront(m: Paint, f: Face, north: boolean) {
  const height = north ? hallCrest - .294 : hallRoof + 1.56;
  const y = first + .184;
  sheet(m.glass, f, y, hallRoof - .469, -2.569, 2.569, .147, 0, 0, 6, 4);
  for (let j = 1; j <= 3; j++) {
    box(m.pale, 0, first + j * pitch, .216, 5.841, .556, .184, f);
    panel(m.ochre, 0, first + j * pitch, .318, 5.843, .221, f);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * .861, top = height - 1.566 - Math.abs(i) * .283;
    jamb(m.ochre, f, x, y, top, .166, .346);
    jamb(m.pale, f, x, y + .113, top + .164, .093, .433, .292);
  }
  for (const s of both) {
    jamb(m.pale, f, s * 2.794, first - .247, height - .462, .455, .529);
    jamb(m.ochre, f, s * 3.177, first - .146, height - .898, .329, .406);
    windows(m, turn(f, s * 5.458, 0, 0), 2.081, false);
    box(m.pale, s * 5.448, first, .109, 4.359, .252, .253, f);
  }
  box(m.red, 0, (height + hallRoof) / 2, -.479, 6.683, height - hallRoof + .143, 1.131, f);
  for (const [w, bottom, h] of [[6.31, height - .556, .181], [5.47, height - .383, .257],
    [4.12, height - .12, .344]]) {
    box(m.ochre, 0, bottom + h / 2, -.252, w, h, .921, f);
    box(m.pale, 0, bottom + h, -.243, w + .122, .066, .992, f);
  }
}

function terrace(m: Paint) {
  const f = localFace(0, 0, -.165);
  const y = hallRoof;
  // The north edge has a flat penthouse. Keep the west half open
  // for the planted terrace with a raised square bed in the middle.
  box(m.red, 2.17, y + 1.503, -14.148, 13.669, 3.163, 3.643, f);
  box(m.pale, 2.17, y + 3.114, -14.148, 13.946, .197, 3.881, f);
  box(m.iron, 2.17, y + 3.231, -14.148, 13.173, .084, 3.151, f);
  for (const x of [-2.961, .153, 3.516, 6.973]) {
    sheet(m.shop, f, y + .115, y + 2.486, x - 1.27, x + 1.27, -12.226, 0, 0, 3, 1);
    box(m.ochre, x, y + 2.583, -12.16, 2.756, .212, .589, f);
  }
  for (let j = 0; j < 14; j++) {
    const z = j * 1.198 - 10.976;
    box(m.ochre, 2.137, y + .049, z, 2.105, .127, 1.147, f);
    if (j < 3 || j > 8)
      box(m.pale, -1.296, y + .047, z, 4.565, .11, 1.162, f);
  }
  function planter(x: number, z: number, d: number, w: number) {
    box(m.ochre, x, y + .214, z, w, .562, d, f);
    box(m.pale, x, y + .528, z, w + .164, .124, d + .133, f);
    top(m.iron, x - w / 2 + .114, x + w / 2 - .114, z - d / 2 + .115, z + d / 2 - .115, y + .612, f);
    for (let u = x - w / 2 + .437; u < x + w / 2; u += .947)
      for (let v = z - d / 2 + .438; v < z + d / 2; v += .914)
        spray(m.foliage, f, u, y + .585, v, .853, .975 + .419 * Math.sin(u + 2 * v), 10);
  }
  planter(-1.681, -4.312, 4.286, 4.142);
  planter(-7.614, 7.394, 8.92, 3.526);
  planter(7.328, -.041, 19.214, 1.517);
  planter(-2.778, 12.52, 1.263, 3.267);
  box(m.red, -7.739, y + 1.337, 17.632, 4.152, 2.852, 5.39, f);
  box(m.pale, -7.739, y + 2.835, 17.632, 4.327, .185, 5.572, f);
  box(m.iron, -7.743, y + 2.943, 17.635, 3.588, .089, 4.822, f);
  for (let j = 0; j < 4; j++) {
    box(m.wood, .617 + j * 2.492, y + .957, 9.653, .192, 2.184, .197, f);
    box(m.wood, .617 + j * 2.492, y + .957, 14.045, .192, 2.184, .197, f);
    box(m.wood, .617 + j * 2.492, y + 2.12, 11.889, .159, .201, 5.231, f);
  }
  for (let j = 0; j < 17; j++) box(m.wood, 4.379, y + 2.288, 9.345 + j * .315, 8.106, .166, .112, f);
}

export const tanHall: ShanghaiSite = {
  key: hallKey, ways: [hallWay],
  build(lots, material, font) {
    const k = wharf('Shanghai Tan hall', [-309.48, 3617.78], lots, material, font, 0xa3654d);
    const { m } = k;
    const p = ring(k.outline(hallWay));
    k.g.extrude({ points: p }, -.434, hallRoof + .434, m.red.material);
    k.g.extrude({ points: p }, hallRoof - .056, .088, m.wood.material);
    sides(p, (a, b, i, w) => {
      const f = front(a, b);
      const entry = hallFronts.includes(i);
      box(m.ochre, 0, .097, .12, w + .171, .962, .259, f);
      box(m.pale, 0, .542, .13, w + .249, .142, .315, f);
      box(m.ochre, 0, hallRoof - .125, .127, w + .273, .268, .351, f);
      box(m.red, 0, hallRoof + .386, -.169, w + .087, .803, .347, f);
      box(m.pale, 0, hallRoof + .833, -.152, w + .191, .139, .468, f);
      if (entry) {
        entrance(m, f);
        upperFront(m, f, i === 1);
        return;
      }
      if (i === 5 || i === 7) stairWindows(m, f, w);
      else {
        const count = i === 2 ? 8 : i === 6 ? 6 : i === 0 ? 3 : 2;
        for (let j = 0; j < count; j++) {
          const x = w * ((j + .5) / count - .5);
          windows(m, turn(f, x, 0, 0), w / count * .524, count <= 2);
          if (j + 1 < count) {
            const u = x + w / (count * 2);
            jamb(m.ochre, f, u, .434, hallRoof + .126, .312, .197);
            jamb(m.pale, f, u, 4.028, hallRoof + .231, .129, .246);
          }
        }
      }
      box(m.ochre, 0, first, .086, w + .067, .22, .315, f);
    });
    terrace(m);
    return k.complete();
  },
};
