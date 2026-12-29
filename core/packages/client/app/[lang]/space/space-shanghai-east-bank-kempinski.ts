import * as THREE from 'three';
import { block, front, length, localFace, offsetPoint, panel, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import hotels from './space-shanghai-north-hotels.json';

// Arrival fountain, angled supports and script above the curved canopy:
// https://www.kempinski.com/en/grand-kempinski-hotel-shanghai/overview
// https://petersplanet.travel/ontudat-es-tradicio-sanghaji-meglepetes/
// The existing entrance model supplies the island, V, canopy and lettering.
// Jet spacing, throw, illumination and fixing sizes are visual estimates.
export const kempinskiFacade: ShanghaiSite = {
  key: 'kempinskiArrivalFountain', ways: [], requires: [967281056],
  build(lots, material) {
    const hotel = hotels.kempinski;
    const { g, finish, group } = block('Grand Kempinski arrival fountain', hotel.anchor as Point, lots, material);
    const stone = finish('polished coping', 0x84786d, .13, .31, .071);
    const bronze = finish('bronze fixings', 0x674b38, .49, .32, .056);
    const water = finish('reflecting pool', 0x266d83, .33, .16, .19);
    const spray = finish('lit jets', 0xc4e4e8, .14, .21, .66);

    // Inset both rings from the existing plinth. Its long closing chord
    // faces the street and the curved rear edge borders the arrival lane.
    const plinth = hotel.parts.find(p => p.id === 'kh-marquee-base')!;
    const rim = plinth.base as Plan, last = rim[rim.length - 1];
    const loop = [last, ...rim, rim[0]];
    const inset = (d: number) => rim.map((_, i) => offsetPoint(loop, i + 1, d));
    const top = plinth.y[1], level = top + .089;
    g.extrude({ points: inset(.025), holes: [inset(.211)] }, top - .012, .154, stone);
    g.extrude({ points: inset(.203) }, top - .007, level - top + .007, water);

    const [x, , z] = hotel.trim.find(t => t.id === 'kh-v-struts')!.lines[0][0];
    g.add(new THREE.CylinderGeometry(.46, .53, .201, 16), stone, [x, top + .096, z]);
    g.add(new THREE.CylinderGeometry(.423, .442, .051, 16), bronze, [x, top + .211, z]);
    const face = front(last, rim[0]), span = length(last, rim[0]);
    for (let i = 0; i < 8; i++) {
      const f = (i + .5) / 8 - .5, u = f * span;
      const rise = 1 - 3 * f * f, depth = -1.05 - .88 * rise;
      const [a, , b] = face(u, level, depth);
      if (Math.hypot(a - x, b - z) < .86) continue;
      g.add(new THREE.CylinderGeometry(.109, .134, .083, 10), bronze, face(u, level + .026, depth));
      g.add(new THREE.CylinderGeometry(.081, .087, .026, 10), spray, face(u, level + .072, depth));
      // Constant horizontal velocity and quadratic fall. Submerge the
      // end of each tube in the pool inside its flared splash ring.
      const land = -.63;
      const arc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(...face(u, level + .069, depth)),
        new THREE.Vector3(...face(u, level + 2.23 * rise, (depth + land) / 2)),
        new THREE.Vector3(...face(u, level - .023, land)),
      );
      g.add(new THREE.TubeGeometry(arc, 12, .027, 5), spray);
      g.add(new THREE.CylinderGeometry(.109, .227, .064, 10, 1, true), spray, face(u, level + .018, land));
    }

    // The lower script is straight but the canopy curves away behind it.
    // Set the bracket feet back on the slab and keep the counters open.
    const canopy = hotel.parts.find(p => p.id === 'kh-marquee')!.y[1];
    const sign = hotel.signs.find(s => s.italic && s.center[1] > canopy && s.center[1] < canopy + 4)!;
    const [cx, cy, cz] = sign.center, [nx, nz] = sign.normal, [width] = sign.size;
    const fascia = localFace(cx, cz, Math.atan2(-nx, nz));
    for (const y of [cy - .44, cy + .18]) {
      panel(g, fascia, [width - .13, .069, .127], [0, y, -.033], bronze);
    }
    for (const f of [-.39, -.13, .13, .39]) {
      const u = f * width;
      panel(g, fascia, [.295, .092, 1.33], [u, canopy + .036, -1.95], bronze);
      g.beam(fascia(u, canopy + .06, -1.41), fascia(u, cy - .439, -.07), .105, bronze);
      g.beam(fascia(u, canopy + .056, -2.49), fascia(u, cy + .181, -.074), .087, bronze);
      panel(g, fascia, [.073, .638, .075], [u, cy - .13, -.076], bronze);
    }
    return group();
  },
};
