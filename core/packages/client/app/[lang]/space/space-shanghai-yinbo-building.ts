import type { Lot } from './space-shanghai-block';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, localFace, planPoint, sides, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bar, pair, plane, roof, run, second, strip, workshop, type Kit } from './space-shanghai-yinbo-building-kit';
import { streets } from './space-shanghai-yinbo-building-street';
import { storeys } from './space-shanghai-yinbo-building-windows';

// The old exterior view shows a low rooftop enclosure set back from the
// curved parapet. Its exact depth is estimated. No historic hotel boards
// or lattice mast are projected onto the current office building.
function roofHouse(k: Kit) {
  const { m, g, ring } = k;
  const axis = Math.atan2(ring[0][1] - ring[1][1], ring[0][0] - ring[1][0]);
  const f = localFace(.83, -1.61, axis);
  const tier = (a: number, b: number): Plan => [
    planPoint(f, -a, -b), planPoint(f, a, -b), planPoint(f, a, b), planPoint(f, -a, b),
  ];
  const walls = tier(5.752, 4.18);
  g.extrude({ points: tier(5.848, 4.27) }, roof - .137, .469, m.plinth.material);
  g.extrude({ points: walls }, roof + .315, 2.931, m.wall.material);
  g.extrude({ points: tier(5.894, 4.323) }, roof + 3.208, .136, m.stone.material);
  g.extrude({ points: tier(5.902, 4.335) }, roof + 3.321, .076, m.roof.material);
  sides(walls, (a, b, i, span) => {
    const face = front(a, b);
    for (const y of [.463, 2.812]) bar(m.lining, face, 0, roof + y, .024, span, .097, .068);
    const count = i % 2 ? 2 : 3;
    for (const bay of run(count)) {
      const u = (bay + .5 - count / 2) * span / count;
      const bottom = roof + 1.152, height = 1.217;
      const w = 1.886;
      plane(m.shadow, face, u - w / 2, u + w / 2, bottom, bottom + height, .018);
      for (const side of pair) {
        bar(m.alloy, face, u + side * w / 2, bottom + height / 2, .087, .081, height + .086, .141);
        bar(m.frame, face, u, bottom + height * (.5 + side * .5), .081, w + .083, .066, .152);
      }
      for (let row = 0; row < 8; row++) {
        const y = bottom + .049 + row * .144;
        plane(m.roof, face, u - .92, u + .92, y, y + .095, .151, .023);
        plane(m.frame, face, u - .92, u + .92, y, y + .026, .151);
      }
    }
  });
}

function enclosure(k: Kit) {
  const { g, offset, edges, m } = k;
  // Stop the dark interior core well behind the open external vestibule.
  // The eave and roof lip use the very same offsets as the street walls.
  g.extrude({ points: offset(-1.61) }, 0, second + .112, m.shadow.material);
  g.extrude({ points: offset(-.721) }, second + .031, roof - second - .092, m.shadow.material);
  g.extrude({ points: offset(-.244) }, roof - .157, .206, m.roof.material);
  for (const e of edges) {
    strip(m.roof, e, 0, e.width, roof + .896, roof + .896, 0, -.31);
    strip(m.lining, e, 0, e.width, roof + .896, roof, -.31);
    strip(m.plinth, e, 0, e.width, roof + .052, roof + .052, -.311, -.528);
    strip(m.bright, e, 0, e.width, roof + .688, roof + .731, .009);
    strip(m.strip, e, 0, e.width, roof + .737, roof + .765, .022);
  }
}

// The ten occupied levels follow way/446937835. Ground and second floors
// are taller than the eight repeated ranks of office windows above them.
export function yinboBuilding(lots: Lot, material: MaterialFactory, font: Font) {
  const k = workshop(lots, material, font);
  enclosure(k);
  for (const edge of k.edges) storeys(k, edge);
  streets(k);
  roofHouse(k);
  return k.group();
}
