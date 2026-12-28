import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ground, shopKit, signs, upper, type Shop } from './space-shanghai-lanxin-explore-kit';
import { stairFace, stairRuns, stairTop } from './space-shanghai-lanxin-explore-stair';
import { hangingRoom, textileRoom, exhibitionPanel } from './space-shanghai-lanxin-explore-b1-display';
import { displayFurniture, focusTracks } from './space-shanghai-lanxin-explore-b1-fittings';

// UNiTN., 185 Yuanmingyuan Road. CU describes a dedicated B1 gallery
// and a notice wall before the descent. The room dimensions, displays,
// and basement structure are estimates within the existing shop footprint.
const floor = ground - (upper - ground);
const lid = -.682;
export function lanxinExploreB1(lots: Lot, material: MaterialFactory, font: Font) {
  const k = shopKit(lots, material);
  k.g.group.name = 'Lyceum lower gallery';
  for (const m of Object.values(k.m)) m.name = m.name.replace('Lyceum shop interior', k.g.group.name);
  enclosure(k);
  stairRuns(k, floor - ground);
  turnAndNotices(k, font);
  displayFurniture(k, floor);
  hangingRoom(k, floor);
  textileRoom(k, floor);
  focusTracks(k, lid);
  return k.build();
}

function enclosure(k: Shop) {
  const { m, slab, box, courses } = k;
  const x0 = 9.036, x1 = 26.934, z0 = -12.484, z1 = -1.874;
  const span = x1 - x0, depth = z1 - z0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const h = lid - floor, cy = (floor + lid) / 2;
  slab(x0, x1, z0, z1, floor, .212, m.mint);
  // Stay entirely below the city plane. Its single cut follows the
  // interior of the well and stops beneath the four lining walls.
  slab(x0, x1, stairFace, z1, lid + .109, .109, m.chalk);
  slab(stairTop, x1, z0, stairFace, lid + .109, .109, m.chalk);
  for (const x of [x0, x1]) {
    box(x, cy, cz, .158, h + .176, depth + .147, m.chalk);
    box(x + (x === x0 ? .085 : -.085), floor + .056, cz, .035, .125, depth, m.walnut);
  }
  for (const z of [z0, z1]) {
    box(cx, cy, z, span, h + .166, .154, m.chalk);
    box(cx, floor + .061, z + (z === z0 ? .084 : -.084), span, .128, .031, m.walnut);
  }
  const mid = (x0 + stairTop) / 2;
  box(mid, cy, stairFace, stairTop - x0 + .263, h + .061, .139, m.biscuit);
  courses(9.116, 14.382, floor + .112, lid, stairFace + .0695, 53, 7);
  box(11.756, floor + .078, stairFace + .079, 5.278, .157, .04, m.green);
  // Cantilever portals sit under the original piers. A recessed channel
  // interrupts the toe of each pier so the floor reads continuously.
  for (const x of [14.708, 19.759, 24.631]) {
    box(x, cy, -4.066, .423, h + .027, .416, m.chalk);
    box(x, floor + .073, -4.066, .442, .155, .435, m.green);
    box(x, lid - .09, -4.066, .537, .195, .526, m.biscuit);
    box(x, lid - .077, cz, .284, .17, depth, m.chalk);
    slab(x - .007, x + .007, -12.407, -1.965, floor + .0012, .006, m.brass);
  }
  for (const z of [-4.066, -8.576]) {
    box(cx, lid - .066, z, span, .154, .257, m.chalk);
    slab(9.118, 26.854, z - .007, z + .007, floor + .0025, .007, m.brass);
  }
}

function turnAndNotices(k: Shop, font: Font) {
  const { g, box, m, rod } = k;
  const cap = 3.498;
  // The visible cut through the suspended ceiling has a full lining.
  // None of these pieces spans the two flights.
  const bridge = (lid + .102) / 2;
  box(9.041, bridge, -10.778, .148, .812, 3.416, m.green);
  box(11.714, bridge, -12.475, 5.395, .821, .15, m.green);
  box(11.725, bridge, stairFace, 5.35, .816, .131, m.green);
  box(14.327, bridge, -10.748, .147, .815, 3.35, m.biscuit);
  box(14.346, (ground + cap) / 2, -10.744, .148, cap - ground, .031, m.walnut);
  const z = -9.937;
  box(14.341, (floor + lid) / 2, -11.563, .158, lid - floor + .022, 1.665, m.biscuit);
  box(14.343, (floor + 2.47 + lid) / 2, z, .152, lid - floor - 2.455, 1.684, m.chalk);
  box(14.345, floor + 2.459, z, .194, .107, 1.653, m.oak);
  box(14.422, floor + .074, -11.564, .038, .149, 1.661, m.green);
  for (const s of signs) {
    box(14.346, floor + 1.228, z + s * .764, .189, 2.458, .092, m.oak);
    box(14.446, floor + 1.202, z + s * .732, .021, 2.404, .022, m.brass);
    box(10.082, ground + 1.647, -10.769 + s * 1.507, .456, .036, .079, m.steel);
    box(10.082, ground + 1.614, -10.769 + s * 1.507, .433, .036, .058, m.lamp);
  }
  for (const dx of [9.761, 10.467]) {
    rod([dx, ground + 1.69, -10.747], [dx, ground + 1.777, -10.747], .031, m.black);
  }
  box(10.114, ground + 1.677, -10.747, .874, .078, .123, m.steel);
  box(10.114, ground + 1.622, -10.747, .846, .036, .1, m.vellum);
  // The short floor labels are navigation aids, not a reconstruction
  // of the permanent identity or an artist's temporary exhibition poster.
  for (const [id, center, level] of [['2F', -9.937, ground], ['B1', -11.551, ground], ['1F', -9.937, floor]] as const) {
    const x = 14.431, y = level + 2.725;
    box(x, y, center, .038, .241, .546, m.green);
    lettering(g, localFace(x + .019, center, -Math.PI / 2), font, id, [0, y, .003], .242, .132, m.china, .009);
    const dy = id === 'B1' ? -1 : 1;
    for (const s of signs)
      rod([x + .029, y + dy * .034, center - .185], [x + .029, y - dy * .024, center - .185 + s * .037], .012, m.china);
  }
  exhibitionPanel(k, font);
}
