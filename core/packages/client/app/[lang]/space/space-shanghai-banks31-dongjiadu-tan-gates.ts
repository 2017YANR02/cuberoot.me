import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { carport, gateColours, roundel, type GateColours } from './space-shanghai-banks31-dongjiadu-tan-garage';
import { eastEnd, entries, north, south } from './space-shanghai-banks31-dongjiadu-tan-gates-plan';
import { tanWays } from './space-shanghai-banks31-dongjiadu-tan-paths';
import { clock, gateKey } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, turn } from './space-shanghai-raffles-one-kit';

function dial(k: Landscape, m: GateColours, f: Face) {
  const y = 4.079, front = clock.d / 2;
  roundel(m.iron, f, 0, y, front + .112, .527, .143, 40);
  roundel(k.granite, f, 0, y, front + .119, .426, 0, 40);
  const point = (i: number, r: number, dx = 0) => {
    const a = i * Math.PI / 6;
    return f(r * Math.sin(a), y + r * Math.cos(a), front + .132 + dx);
  };
  for (let i = 0; i < 12; i++) {
    m.brass.strut(point(i, i % 3 ? .352 : .312), point(i, .403), i % 3 ? .021 : .034);
  }
  m.iron.strut(point(9, -.078, .023), point(9, .367, .023), .051);
  m.iron.strut(point(12.75, -.087, .037), point(12.75, .283, .037), .058);
  roundel(m.brass, f, 0, y, front + .2, .051, .048, 12);
}

// The porter booth east of the north gate has a pale shallow
// dome, stepped dark stone base and a narrow ochre stringcourse.
// https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368848094_000/1400x1050.jpg
function portersLodge(k: Landscape, m: GateColours) {
  const { centre, angle, w, d, h } = clock;
  const f = localFace(...k.project(centre), angle);
  box(k.steel, 0, 2.145, 0, w - .134, 5.051, d - .083, f);
  box(k.paving, 0, .091, 0, w + .074, .376, d + .179, f);
  box(m.stone, 0, 3.269, 0, w - .024, .211, d + .013, f);
  box(m.white, 0, 4.717, 0, w + .093, .174, d + .164, f);
  loft(m.white, f, 0, 0, ellipse(2.712, 2.641, 24), [[4.787, 1], [5.016, .921],
    [5.204, .774], [5.339, .58], [5.398, .341], [h, .125]]);
  for (const s of both) {
    for (const t of both) {
      box(m.white, s * (w / 2 - .446), 4.117, t * (d / 2 - .272), .884, 1.108, .652, f);
    }
    const short = turn(f, 0, s * d / 2, s > 0 ? 0 : Math.PI);
    const side = turn(f, s * w / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const window of [short, side]) {
      panel(m.glass, 0, 1.907, .017, 1.101, 1.871, window);
      for (const t of both) {
        box(m.white, t * .665, 1.606, .062, .191, 2.914, .253, window);
        box(m.iron, t * .551, 1.911, .041, .057, 1.894, .091, window);
      }
      for (const y of [.97, 2.182, 2.851]) box(m.iron, 0, y, .052, 1.147, .074, .089, window);
      box(k.granite, 0, .931, .106, 1.438, .136, .417, window);
      box(k.steel, 0, 2.986, .091, 1.677, .267, .249, window);
      box(k.light, 0, 2.849, .144, .724, .031, .075, window);
      box(m.stone, 0, .563, .015, 1.134, .578, .157, window);
    }
  }
  dial(k, m, f);
}

function gateLeaf(k: Landscape, m: GateColours, b: Survey) {
  const f = localFace(...k.project(b.centre), b.angle);
  const w = b.w, h = b.h;
  for (const s of both) {
    box(m.iron, s * (w / 2 - .047), (h + .096) / 2, 0, .089, h - .096, .137, f);
    box(k.steel, s * (w / 2 - .052), .119, 0, .07, .165, .138, f);
  }
  for (const y of [.197, h - .399, h - .054]) box(m.iron, 0, y, 0, w - .127, .087, .111, f);
  const bars = Math.ceil(w / .171);
  for (let j = 1; j < bars; j++) box(m.iron, w * (j / bars - .5), h / 2 + .071, 0, .033, h - .207, .042, f);
  for (const s of both) {
    box(m.brass, -.337 * w, 1.082, s * .069, .07, .381, .053, f);
    box(m.iron, -.366 * w, 1.082, s * .059, .119, .452, .055, f);
  }
}

function portal(k: Landscape, m: GateColours, font: Font, b: Survey) {
  const f = localFace(...k.project(b.centre), b.angle);
  const { w, d, h } = b;
  box(m.stone, 0, h / 2 - .191, 0, w, h + .382, d, f);
  if (b === north.right.pier) box(m.stone, w / 2 + .031, h / 2, .064, .126, h, d - .141, f);
  box(k.granite, 0, .113, 0, w + .067, .301, d + .036, f);
  box(m.iron, 0, h + .034, 0, w + .139, .093, d + .151, f);
  box(k.steel, 0, h - .088, .007, w + .095, .158, d + .078, f);
  const face = d / 2, u = w - .352, y = h - .908;
  for (let j = 0; j < 3; j++) {
    const v = .296 + j * .083;
    box(m.stone, 0, v, face + .009, w - .013, .076, .055 - j * .008, f);
  }
  box(k.paving, 0, y, face + .021, u + .122, 1.199, .128, f);
  box(k.steel, 0, y, face + .079, u, 1.064, .067, f);
  box(k.light, 0, y + .567, face + .125, u * .874, .03, .046, f);
  // The north pair faces Baidu Road. The smaller east entrance near
  // Wailangjiaqiao Street shares the residential Zixia Road address.
  const atSouth = b === south.right.pier || b === eastEnd.left.pier;
  function print(text: string, high: number, width: number, height: number) {
    printSign(k.g, f, font, text, [0, high, face + .126], width, height, m.brass.material);
  }
  if (b === north.left.pier) {
    print('白渡路', y + .142, u * .826, .22);
    print('288号', y - .153, u * .798, .207);
  } else if (b === north.right.pier || atSouth) {
    const secondary = atSouth && Boolean(font.data.glyphs['霞']?.o);
    print('上海滩花园', y + (secondary ? .172 : 0), u * .849, secondary ? .341 : .412);
    if (secondary) print('紫霞路199弄', y - .247, u * .694, .19);
  } else {
    for (let j = 0; j < 3; j++) {
      const width = .578 - j * .11;
      box(m.brass, 0, y - .181 + .149 * j, face + .117, width, .064, .045, f);
    }
  }
}

export const tanGates: ShanghaiSite = {
  key: gateKey, ways: [], requires: tanWays,
  build(lots, material, font, roads) {
    const k = landscape('Shanghai Tan gates', [-352.761, 3564.289], 0, lots, material, roads);
    const m = gateColours(k);
    for (const { left, right, apron } of entries) {
      k.pad(k.granite, bayRect(apron).map(k.project), apron.h);
      for (const { pier, rail } of [left, right]) {
        portal(k, m, font, pier);
        gateLeaf(k, m, rail);
      }
    }
    portersLodge(k, m);
    carport(k, m, font);
    return k.build();
  },
};
