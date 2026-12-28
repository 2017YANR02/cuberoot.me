import { regentDatum } from './space-bund-regent-ground';
import { arc, arrival, clubFloor, floorY, move } from './space-bund-regent-kit';
import { block, offsetPoint, planPoint, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Huangpu Road, looking up past the canopy. The bright edges continue round
// the plant room without vertical breaks. See the exterior photograph in
// https://www.flyert.com.cn/a-531287-1.html and design/space/references/bund-regent.md.
// Follow the two servicePlant outlines in space-bund-regent-roof. Their front
// tangents coincide, but the enclosure steps back above the club terrace.
function frontage(upper: boolean, byPlanter: boolean): Plan {
  const frame = move(arrival, -16.821, -1.849);
  const half = 9.138, radius = 2.112;
  const depth = 2 * (upper ? 6.119 : 2.958) - radius;
  // The low planter and its uplights occupy the second half of the east bend.
  const eastTurn = byPlanter ? Math.PI * .75 : Math.PI;
  const path: Plan = [
    [half, -depth],
    ...arc(half - radius, -radius, radius, 0, Math.PI / 2),
    ...arc(radius - half, -radius, radius, Math.PI / 2, eastTurn, byPlanter ? 4 : 8),
  ];
  if (!byPlanter) path.push([-half, -depth]);
  return path.map(([u, d]) => planPoint(frame, u, d));
}

export const seagullDetail: ShanghaiSite = {
  key: 'regentRoofLouvres',
  ways: [],
  requires: [293504479, 446933512, 405326599],
  build(lots, material) {
    const { g, finish, group } = block('Regent Huangpu roof louvres', regentDatum, lots, material);
    const bronze = finish('bronze returns', 0x564840, .46, .34, .041);
    const nickel = finish('folded nickel edges', 0xc9bca6, .5, .33, .126);
    const deck = floorY(0);
    const lower = frontage(false, false), upper = frontage(true, false);
    const short = frontage(false, true);

    // Register the folds with the existing louvre finish (space-shanghai-finishes).
    // Projection and the 36 mm nose are photo estimates. The backs tuck into
    // the casing, between the original bottom channel and upper fascia.
    const pitch = .132, phase = 4.8;
    const first = Math.ceil((deck + .198 + .018 - phase) / pitch);
    for (let row = first; phase + row * pitch + .031 < deck + 5.044; row++) {
      const y = phase + row * pitch;
      const path = y > clubFloor ? upper : y < deck + 1.03 ? short : lower;
      const edge = (out: number, height: number): Vec3[] => path.map((_, i) => {
        const [x, z] = offsetPoint(path, i, -out);
        return [x, y + height, z];
      });
      const back = edge(-.007, .011), foot = edge(.108, -.018);
      const lip = edge(.108, .018), top = edge(-.007, .031);
      ribbon(g, back, foot, bronze);
      ribbon(g, foot, lip, nickel);
      ribbon(g, lip, top, bronze);
      ribbon(g, top, back, bronze);
      const end = path.length - 1;
      ribbon(g, [back[0], foot[0]], [top[0], lip[0]], bronze);
      ribbon(g, [top[end], lip[end]], [back[end], foot[end]], bronze);
    }
    return group();
  },
};
