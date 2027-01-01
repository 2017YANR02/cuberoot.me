import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import { historic, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { silverDoors } from './space-shanghai-banks31-shiliupu-laoqingyun-entry';
import { silverOrder } from './space-shanghai-banks31-shiliupu-laoqingyun-order';
import { numberPlate, passage } from './space-shanghai-banks31-shiliupu-laoqingyun-passage';
import {
  hallPlan, hallTop, laoqingyunKey, oldShop, roomPlan, sideShop, silverPin,
} from './space-shanghai-banks31-shiliupu-laoqingyun-plan';
import { westShop } from './space-shanghai-banks31-shiliupu-laoqingyun-shop';

// Glass lantern above the former sales hall, with dedicated curb and
// glazing bars. The skylight proportions are inferred from the lot.
function skylight(k: Historic, f: Face) {
  const y = hallTop + .418;
  const a = 2.127, b = 3.191;
  box(f, k.plinth, 0, hallTop + .201, 0, 2 * a, .516, 2 * b);
  for (const side of [-1, 1]) {
    const x = side * a;
    const p = (u: number, z: number, h = 0) => f(u, y + .839 * (1 - Math.abs(u) / a) + h, z);
    k.glass.quad(p(0, -b * side), p(0, b * side), p(x, b * side), p(x, -b * side));
    k.trim.triangle(p(-x, b * side), p(x, b * side), p(0, b * side));
    for (let j = 0; j <= 8; j++) {
      const z = b * (j / 4 - 1);
      k.dark.strut(p(x, z, .036), p(0, z, .036), .078);
    }
    for (let j = 1; j <= 3; j++) {
      const u = x * j / 3;
      k.roof.strut(p(u, -b, .037), p(u, b, .037), .065);
    }
  }
  k.dark.strut(f(0, y + .887, -b), f(0, y + .887, b), .122, 7);
}

function courtyard(k: Historic, p: Plan) {
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[i + 1], w = length(a, b), f = front(a, b);
    k.party(f, w, hallTop, [.978, 5.846, 9.827], Math.max(1, Math.floor(w / 3.379)));
    if (w < 4) continue;
    k.roof.chain([f(.453 * w, -.061, .206), f(.453 * w, .188, .151),
      f(.453 * w, hallTop - .619, .151), f(.453 * w, hallTop - .071, .21)], .142, 6);
    for (const h of [.533, 4.378, 9.074]) box(f, k.dark, .453 * w, h, .122, .177, .083, .246);
  }
  const f = front(p[5], p[0]), w = length(p[5], p[0]);
  k.party(shift(f, -.377 * w, 0), w * .246, hallTop, [.966, 5.899, 9.871], 1);
  box(f, k.trim, .122 * w, hallTop + .29, -.076, .752 * w, .679, .228);
  box(f, k.relief, .124 * w, hallTop + .627, -.049, .759 * w, .097, .304);
}

export const laoqingyun: ShanghaiSite = {
  key: laoqingyunKey, ways: [sideShop],
  build(lots, material, font) {
    const k = historic(office('Fangbang Road Laoqingyun', silverPin, lots, material,
      font, 0xddd5c9, 0x566069), 0xf0e8da, 0xc4b8a8);
    const enamel = k.add(k.finish('Old green enamel', 0x326861, .279, .629, .114));
    const tint = k.add(k.finish('Weathered awning', 0x854936, .095, .885, .064));
    function local(ring: Plan): Plan {
      return ring.map(([x, z]): Point => [x - silverPin[0], z - silverPin[1]]);
    }
    const p = local(hallPlan), f = front(p[4], p[5]), w = length(p[4], p[5]);
    k.body(p, hallTop);
    courtyard(k, p);
    silverDoors(k, f, w);
    silverOrder(k, f, w);
    numberPlate(k, f, enamel, '59', w / 2 - .304, 2.987);
    skylight(k, shift(f, .138, -7.148));
    passage(k, local(roomPlan), enamel);
    westShop(k, local(oldShop), tint, enamel);
    return k.complete();
  },
};
