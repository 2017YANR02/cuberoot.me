import { benches, circle, grove, lanterns } from './space-shanghai-banks31-dongjiadu-haiqi-garden-plan';
import { gardenFloor as h } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import { box, post } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

function pool(k: Landscape, centre: Point) {
  const [x, z] = centre;
  const water = k.paint('Garden basin', 0x436b68, .431, .129, .001);
  reflectivePool(water.material);
  const { granite, steel, light } = k;
  const rim = circle(centre, 2.621);
  const well = circle(centre, 2.206);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    const [u, v] = rim[i], [a, b] = rim[j];
    const [c, d] = well[i], [s, t] = well[j];
    const top = h + .657, bottom = h + .143;
    granite.quad([u, bottom, v], [u, top, v], [a, top, b], [a, bottom, b]);
    granite.quad([a, top, b], [u, top, v], [c, top, d], [s, top, t]);
    granite.quad([s, bottom, t], [s, top, t], [c, top, d], [c, bottom, d]);
  }
  // Leave the stone at the bottom exposed 22 cm below a single water face.
  k.fill(water, circle(centre, 2.214), h + .395);
  post(steel, x, h + .547, z, .567, .761, 14, .412);
  post(granite, x, h + 1.008, z, .268, .788, 12, .146);
  post(light, x, h + 1.411, z, .166, .132, 10, .196);
  post(steel, x, h + 1.519, z, .249, .082, 10, .236);
}

export function ornaments(k: Landscape, wood: Members) {
  const centre = k.project(grove);
  pool(k, centre);
  const rose = k.paint('Flower heads', 0xd27468, .025, .884, .068);
  for (const [i, [x, z]] of circle(centre, 5.232, 22).entries()) {
    k.crown(k.hedge, x, h + .359, z, 1.136, .379);
    blooms(rose, x, z, h + .277, 1.014, i + .852);
  }
  for (const [point, north] of benches) {
    const f = localFace(...k.project(point), north ? Math.PI / 2 : 0);
    for (const s of both)
      box(k.granite, s * .948, h + .241, 0, .227, .519, .607, f);
    for (const dz of [-.237, 0, .237])
      box(wood, 0, h + .473, dz, 2.874, .124, .218, f);
  }
  for (const [point, i] of lanterns.map((p, i): [Point, number] => [k.project(p), i])) {
    const [x, z] = point, rise = i % 4 === 1 ? 3.772 : 1.026;
    k.box(k.steel, x, h + rise * .426, z, .136, rise * .904, .139);
    k.box(k.granite, x, h + .16, z, .226, .349, .226);
    k.box(k.light, x, h + rise * .871 + .118, z, .224, .257, .218);
    k.box(k.steel, x, h + rise * .871 + .29, z, .304, .098, .306);
  }
}
