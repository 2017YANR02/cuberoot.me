import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { frame } from './space-shanghai-banks31-dongjiadu-sino-court';
import {
  basinR, courtWay, disk, fan, mirror, pavilion, porchLights, roundel, statue, waterKey,
} from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { centre } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, top, turn } from './space-shanghai-raffles-one-kit';

function finish(k: Landscape) {
  const water = k.paint('Reflecting pool', 0x344240, .348, .182, .001);
  reflectivePool(water.material);
  return {
    water,
    stone: k.paint('Black granite', 0x353537, .123, .318, .027, 'promenade'),
    cream: k.paint('Stone columns', 0xdac9b6, .058, .738, .098, 'cladding'),
    brass: k.paint('Brushed brass', 0xb68c50, .495, .322, .091),
    bronze: k.paint('Cast bronze', 0x62483b, .429, .386, .076),
  };
}

type Paint = ReturnType<typeof finish>;

function basin(k: Landscape, m: Paint, outer: Plan, inside: Plan) {
  const p = outer.map(k.project), lip = inside.map(k.project);
  k.pad(m.stone, p, .697);
  // A single planar face above the dark backing, shared by both parts of
  // the central pool. Coping and vertical washes stay below the surface.
  k.fill(m.water, lip, .728);
  sides(p, (a, b, _i, w) => {
    const f = front(a, b);
    box(m.stone, 0, .676, .036, w + .131, .173, .212, f);
    panel(k.light, 0, .527, .041, w + .022, .035, f);
    box(m.brass, 0, .482, .036, w + .036, .036, .132, f);
    box(k.granite, 0, .174, .041, w + .085, .162, .333, f);
  });
}

function centrepiece(k: Landscape, m: Paint) {
  const f = frame(k, statue);
  const r = statue.w / 2;
  post(k.granite, 0, .044, 0, r, .526, 32, r, f);
  post(k.paving, 0, .331, 0, r - .073, .083, 32, r - .073, f);
  loft(m.stone, f, 0, 0, ellipse(3.906, 3.906, 32), [
    [.349, 1], [.529, 1], [.625, .911], [.681, .893], [.738, .978], [.841, .973],
  ]);
  post(m.brass, 0, .827, 0, 1.923, .073, 36, 1.923, f);
  loft(m.bronze, f, 0, 0, ellipse(1.873, 1.873, 24), [
    [.847, 1], [1.174, .744], [1.692, .433], [1.738, .585],
    [1.957, .614], [2.227, 1.228], [2.325, 1.262], [2.376, 1.19],
  ]);
  post(m.brass, 0, 2.284, 0, 1.192, .063, 32, 1.193, f);
  post(m.stone, 0, 2.376, 0, 1.003, .063, 32, 1.003, f);
  for (let i = 0; i < 16; i++) {
    const g = turn(f, 0, 0, i / 8 * Math.PI);
    box(m.brass, 0, .896, 1.421, .143, .079, .236, g);
    box(k.light, 0, .937, 1.421, .079, .026, .169, g);
  }
  const spot = frame(k, roundel);
  loft(m.bronze, spot, 0, 0, ellipse(2.153, 2.153, 26), [
    [.71, 1], [.912, 1], [1.006, .924], [1.216, .772], [1.276, .841], [1.377, .792],
  ]);
  post(m.brass, 0, 1.393, 0, .795, .061, 24, .776, spot);
  for (let i = 0; i < 28; i++) {
    const g = turn(spot, 0, 0, i / 14 * Math.PI);
    box(m.bronze, 0, .728, 3.499, .154, .116, .238, g);
    box(k.light, 0, .781, 3.499, .097, .042, .189, g);
  }
}

function sconce(k: Landscape, m: Paint, f: Face) {
  box(m.bronze, 0, 2.669, .042, .291, 1.441, .232, f);
  box(k.light, 0, 2.669, .217, .33, 1.214, .252, f);
  for (const s of both) {
    box(m.bronze, s * .166, 2.669, .323, .038, 1.254, .052, f);
    box(m.bronze, s * .071, 2.669, .36, .027, 1.254, .033, f);
    box(m.bronze, 0, 2.669 + .642 * s, .2, .468, .146, .409, f);
    box(m.brass, 0, 2.669 + .541 * s, .196, .441, .043, .395, f);
    box(m.bronze, 0, 2.669 + .771 * s, .164, .271, .156, .286, f);
  }
}

// Open pavilion north of the first short central block. Colonnade,
// lattice and concealed pool lights are taken from the estate photograph.
// https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/f9632059-62c4-4717-a91e-465b6685bc9a/1400x1050.jpg
function canopy(k: Landscape, m: Paint) {
  const f = frame(k, pavilion);
  const { w, d, h } = pavilion;
  const r = w / 2 - .552, t = d / 2 - .561;
  box(k.granite, 0, .099, 0, w, .156, d, f);
  for (const s of both) {
    const g = turn(f, 0, s * t, s > 0 ? 0 : Math.PI);
    for (const j of both) {
      const b = turn(g, j * r, 0, 0);
      box(m.cream, 0, 2.383, 0, .765, 5.081, .765, b);
      box(m.stone, 0, .337, 0, .947, .457, .947, b);
      box(m.brass, 0, .562, 0, .915, .056, .915, b);
      sconce(k, m, turn(b, 0, .391, 0));
      for (const l of both) {
        box(m.bronze, .351 * l, 2.493, .394, .052, 4.109, .073, b);
        box(m.bronze, .394 * j, 2.493, .351 * l, .073, 4.109, .052, b);
      }
    }
    top(m.brass, -r, r, -.117, .117, .189, g);
    box(m.bronze, 0, 4.487, .341, r * 2 + .14, .209, .114, g);
    box(k.light, 0, 4.551, .429, r * 2 + .281, .044, .081, g);
  }
  box(m.bronze, 0, 4.729, 0, w - .097, .485, d - .122, f);
  box(m.brass, 0, 4.982, 0, w + .098, .094, d + .028, f);
  box(m.cream, 0, 5.332, 0, w + .13, .678, d + .086, f);
  box(k.paving, 0, 5.667, 0, w + .291, .147, d + .258, f);
  box(m.stone, 0, h - .136, 0, w + .497, .218, d + .464, f);
  for (let i = 0; i < 6; i++) {
    const z = i * .611 - 1.526;
    box(m.brass, 0, 4.477, z, w - 1.136, .113, .125, f);
    box(k.light, 0, 4.426, z, w - 1.214, .056, .065, f);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * .647;
    box(m.brass, x, 4.211, 0, .051, .671, .051, f);
    post(k.light, x, 3.89, 0, .147, .338, 8, .17, f);
  }
  for (const t of both) {
    const g = turn(f, 0, 0, t > 0 ? 0 : Math.PI);
    // The two vertical lattices flank the clear view of the pool.
    const b = turn(g, r, 0, -Math.PI / 2);
    for (let j = -6; j <= 6; j++) {
      const x = .261 * j;
      box(m.bronze, x, 2.482, .119, .041, 3.836, .088, b);
      for (const s of both) {
        const u = x + s * .121;
        m.brass.strut(b(x, 1.441, .171), b(u, 2.432, .171), .019);
        m.brass.strut(b(u, 2.432, .171), b(x, 3.423, .171), .019);
      }
    }
    for (const y of [.562, 1.286, 3.611, 4.026])
      box(m.bronze, 0, y, .129, 3.781, .078, .129, b);
  }
}

function lamps(k: Landscape, m: Paint) {
  for (const p of porchLights) {
    const f = localFace(...k.project(p), .035);
    box(k.granite, 0, .374, 0, .819, .651, .819, f);
    box(m.cream, 0, .671, 0, .904, .119, .904, f);
    post(m.bronze, 0, .766, 0, .264, .108, 12, .199, f);
    post(k.light, 0, 1.029, 0, .137, .419, 10, .147, f);
    post(m.bronze, 0, 1.278, 0, .216, .101, 12, .187, f);
    post(m.brass, 0, 1.346, 0, .128, .112, 12, .028, f);
    for (let i = 0; i < 8; i++) {
      const g = turn(f, 0, 0, i * Math.PI / 4);
      box(m.bronze, 0, 1.01, .184, .026, .497, .027, g);
    }
  }
}

export const sinoWater: ShanghaiSite = {
  key: waterKey, ways: [], requires: [courtWay],
  build(lots, material, _font, roads) {
    const k = landscape('Sino Park pavilion', centre, 0, lots, material, roads);
    const m = finish(k);
    basin(k, m, fan(), fan(.291));
    basin(k, m, disk(roundel, basinR), disk(roundel, basinR - .279));
    basin(k, m, bayRect(mirror), bayRect(mirror, 0, 0, mirror.w - .717, mirror.d - .711));
    centrepiece(k, m);
    canopy(k, m);
    lamps(k, m);
    return k.build();
  },
};
