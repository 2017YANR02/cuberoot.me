import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { onFace, planPoint, ribbon, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import { bankKit, bays, half, landing, length, ridgeY, series, shafts, soffit, type Bank, type Mat } from './space-bund-taiwan-bank-kit';
import { elevations } from './space-bund-taiwan-bank-windows';
import { porticoOrder } from './space-bund-taiwan-bank-order';
import { entrances, riverSign } from './space-bund-taiwan-bank-doors';
import { terrace } from './space-bund-taiwan-bank-roof';

// ECADI's 2025 restoration of No. 16, Zhongshan East First Road.
// https://m.thepaper.cn/newsDetail_forward_31964787 (works and SFAP views)
// https://www.sohu.com/a/945125996_121123854 (dimensions and capital detail)
// Metres above pavement. Side bays, passage returns and roof plant are
// photo estimates. The east leaves open into bundTaiwanHall.
function podium(b: Bank) {
  const { g, m, east, south, deck } = b;
  const slab = (d: number): Plan => {
    const [se, ne, ...rest] = deck(d, d, 0);
    const x = bays[6];
    return [
      se, planPoint(east, -1.574, d), planPoint(east, -1.574, -3.264),
      planPoint(east, 1.574, -3.264), planPoint(east, 1.574, d), ne, ...rest,
      planPoint(south, x - 1.748, d), planPoint(south, x - 1.748, -.793),
      planPoint(south, x - 1.238, -.793), planPoint(south, x - 1.238, -2.743),
      planPoint(south, x + 1.238, -2.743), planPoint(south, x + 1.238, -.793),
      planPoint(south, x + 1.748, -.793), planPoint(south, x + 1.748, d),
    ];
  };
  // Continuous bevels also run down the two stair returns. A stack of
  // extrusions would double the caps inside the back of each opening.
  const base = slab(0).reverse(), neck = slab(.041).reverse(), coping = slab(.061).reverse();
  wall(g, base, -.26, landing - .246, m.base);
  wall(g, base, landing - .246, landing - .229, m.shaft, neck);
  wall(g, neck, landing - .229, landing - .098, m.shaft);
  wall(g, neck, landing - .098, landing - .086, m.cut, coping);
  wall(g, coping, landing - .086, landing, m.cut);
  g.add(new THREE.ShapeGeometry(shanghaiShape({ points: coping })).rotateX(-Math.PI / 2), m.cut, [0, landing, 0]);
  const floor = new THREE.Shape(base.map(([x, z]) => new THREE.Vector2(x, z)));
  g.add(new THREE.ShapeGeometry(floor).rotateX(Math.PI / 2), m.base, [0, -.26, 0]);
}

// Wrap the soffit, fascia and coping around the obtuse corner as a single
// sweep. The uppermost line has a very low rise only over the middle bays.
function cornices(b: Bank) {
  const { g, m, east, south, box, run, depth } = b;
  const north = (d: number) => -depth - .441 * (d + .145);
  const ring = (y: number, d: number, gable = false) => {
    const z = gable ? d - .164 : d;
    const a = run(z, d), c = run(z, north(d));
    const middle = gable ? [east(-5.854, y, z), east(0, y + ridgeY - 22.634, z), east(5.854, y, z)] : [];
    return [south(-length - .034, y, d), east(a, y, z), ...middle, east(c, y, z), south(-.623, y, north(d))];
  };
  const sweep = (profile: [number, number, Mat][], gable = false) => {
    for (let i = 1; i < profile.length; i++) {
      const [lo, near] = profile[i - 1], [hi, far, mat] = profile[i];
      ribbon(g, ring(hi, far, gable), ring(lo, near, gable), mat);
    }
    if (gable) {
      const back = ring(21.899, -.516, true);
      back[3][1] = 21.899;
      ribbon(g, back, ring(21.907, -.526, true), m.base);
    }
    for (const end of [-length - .034, -.623]) {
      const plane: Face = (u, y, z = 0) => south(end - z, y, u);
      const points = profile.map(([y, d]) => new THREE.Vector2(end === -.623 ? north(d) : d, y));
      onFace(g, plane, new THREE.ShapeGeometry(new THREE.Shape(points)), m.cut);
    }
  };
  g.extrude({ points: b.deck(-.075) }, soffit, .643, m.cut);
  sweep([
    [soffit, -.132, m.wall], [soffit, .089, m.cut], [13.991, .082, m.wall],
    [14.033, .171, m.recess], [14.087, .198, m.cut], [14.124, .162, m.recess],
    [14.208, .232, m.cut], [14.302, .286, m.cut], [14.399, .286, m.marble],
    [14.436, .106, m.recess], [14.581, .108, m.cut], [14.613, -.187, m.cut],
  ]);
  g.extrude({ points: b.deck(-.194) }, 18.177, .943, m.wall);
  sweep([
    [16.637, -.163, m.wall], [16.637, .031, m.recess], [16.708, .097, m.cut],
    [16.816, .095, m.marble], [16.868, .138, m.recess], [16.939, .174, m.cut],
    [17.016, .212, m.cut], [17.199, .211, m.recess], [17.254, .304, m.cut],
    [17.331, .31, m.cut], [17.424, .387, m.marble], [17.547, .496, m.cut],
    [17.612, .513, m.recess], [17.717, .594, m.cut], [17.825, 1.078, m.recess],
    [18.164, 1.077, m.cut], [18.208, 1.117, m.marble], [18.257, 1.112, m.recess],
    [18.449, 1.217, m.cut], [18.536, 1.238, m.cut], [18.59, 1.259, m.marble],
    [18.647, 1.257, m.cut], [18.686, -.211, m.base], [19.143, -.21, m.wall], [19.152, -.409, m.cut],
  ]);
  for (const [f, a, c] of [[east, -half - .267, half + .205], [south, -length, -.041]] as const) {
    const count = Math.round((c - a) / .168);
    for (const i of series(count))
      b.tooth(f, a + (i + .5) * (c - a) / count, 17.106, .257, .099, .166, .177, m.cut);
  }
  for (const [f, centers] of [[east, shafts], [south, [-44.709, ...bays.slice(1).map(x => x + 2.643), -3.967, -.947]]] as const) {
    for (const x of centers) {
      box(f, x, 17.673, .684, 1.028, .232, .668, m.cut);
      box(f, x, 17.564, .684, .907, .088, .57, m.marble);
    }
  }

  sweep([
    [21.568, -.239, m.wall], [21.593, -.118, m.cut], [21.639, -.084, m.cut],
    [21.677, -.041, m.recess], [21.723, .062, m.marble], [21.802, .081, m.cut],
    [21.847, .182, m.cut], [22.097, .186, m.cut], [22.151, .201, m.marble],
    [22.186, -.233, m.base], [22.566, -.231, m.wall], [22.581, -.182, m.cut],
    [22.634, -.182, m.marble], [22.634, -.531, m.cut], [21.907, -.526, m.base],
  ], true);
  // Linear lamps tucked into the undersides of the stone lips.
  for (const [y, d] of [[14.112, .23], [17.289, .329], [21.722, .083]]) {
    const gable = y > 20;
    ribbon(g, ring(y + .029, d, gable), ring(y, d, gable), m.light);
  }
  for (const x of series(18).map(i => -3.117 - i * 2.368))
    box(south, x, 21.656, .029, .374, .198, .181, m.recess);
  for (const x of [-4.873, 0, 4.873]) {
    box(east, x, 13.344, -1.445, 2.92, .107, 1.594, m.recess);
    box(east, x, 13.287, -1.445, 2.735, .04, 1.419, m.wall);
  }
}

export function taiwanBank(lots: Lot, material: MaterialFactory, font: Font) {
  const bank = bankKit(lots, material, font);
  podium(bank);
  elevations(bank);
  porticoOrder(bank);
  cornices(bank);
  entrances(bank);
  riverSign(bank);
  terrace(bank);
  return bank.group();
}
