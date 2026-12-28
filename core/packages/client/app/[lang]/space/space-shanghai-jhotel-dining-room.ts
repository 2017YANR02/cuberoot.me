import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import crown from './space-shanghai-tower-crown.json';
import type { Vec3 } from './space-state';
import { at, bay, bays, bearings, ceiling, diningFloor, downlight, drum, edge, end, jhotelDiningWindow,
  lining, net, panel, radians, start, trim, windowRadius, xyz } from './space-shanghai-jhotel-dining-plan';

function perimeter(k: Studio) {
  const { m } = k;
  const blade = (i: number, r: number, y: number) => xyz(bearings[i], Math.hypot(...edge[i]) - r, y);
  const point = (i: number, t: number, y: number) => xyz(bearings[i], 17.91 + t * (Math.hypot(...edge[i])-17.91), y);
  // The 150 mm finish clears the original 235 mm ring girder at slab datum.
  net(k, m.shale, bays.length, 10, (_, v, i) => point(i, v, 0));
  net(k, m.piano, bays.length, 7, (_, v, i) => point(i, v, ceiling), true);
  // Wrap the outer edges of the raised floor, sill and ceiling. The
  // old outer pressure caps, structural posts and glass remain visible.
  net(k, m.piano, bays.length, 1, (_, v, i) => blade(i, 0, -.151 + .414*v), true);
  net(k, m.smoke, bays.length, 1, (_, v, i) => blade(i, .313, .262*v));
  net(k, m.shell, bays.length, 1, (_, v, i) => blade(i, .315*(1-v), .263));
  net(k, m.gold, bays.length, 1, (_, v, i) => blade(i, .319, .235 + .023*v));
  net(k, m.piano, bays.length, 1, (_, v, i) => blade(i, .085, ceiling - .173 + .176*v));
  net(k, m.washed, bays.length, 1, (_, v, i) => blade(i, .094, ceiling - .165 + .147*v));
  net(k, m.smoke, bays.length, 1, (_, v, i) => blade(i, 0, ceiling - .171 + .955*v), true);
  net(k, m.bronze, bays.length, 1, (_, v, i) => blade(i, .094*v, ceiling - .173));
  for (const [i, id] of bays.entries()) {
    k.rod(m.silver, blade(i, .25, 1.088), blade(i+1, .25, 1.088), .032, .039, false);
    if (id%2 === 0) k.rod(m.smoke, blade(i, .25, .261), blade(i, .25, 1.087), .019, .027, false);
  }
  // Thin gold line set into the dark stone, continuously parallel to the windows.
  net(k, m.gold, bays.length, 1, (_, v, i) => blade(i, .394 - .017*v, .003));
  for (const a of [start, end]) bay(k, a, drum, () => {
    const span = windowRadius(a) - drum + 1.84;
    panel(k, m.smoke, 0, ceiling/2, 1.72 - span/2, .132, ceiling, span);
    for (const y of [.115, 3.35]) panel(k, m.gold, 0, y, 1.72 - span/2, .157, .03, span);
  });
  // The public walk terminates at a closed pair of service leaves.
  // Keep the hardware inside the last oblique column and away from the sill.
  bay(k, end, 20.596, () => {
    panel(k, m.gold, -.09, 1.242, 0, .042, 2.484, 1.612);
    for (const side of [-1,1]) {
      const z = side*.386;
      panel(k, m.walnut, -.114, 1.222, z, .022, 2.428, .764);
      panel(k, m.bronze, -.131, 1.311, z, .017, 2.081, .664);
      panel(k, m.smoke, -.143, 1.311, z, .014, 2.044, .638);
      panel(k, m.gold, -.224, 1.241, .116*side, .019, .947, .033);
      for (const y of [.871,1.613]) panel(k, m.gold, -.189, y, .116*side, .087, .027, .033);
    }
    panel(k, m.bronze, -.161, 2.568, 0, .229, .093, 1.662);
    panel(k, m.glow, -.192, 2.517, 0, .111, .018, 1.486);
  });
  bay(k, start, 23.39, () => {
    for (const z of [-2.718,-1.486,1.486,2.718]) {
      panel(k, m.bronze, .086, 1.722, z, .041, 3.16, .16);
      panel(k, m.glow, .108, 1.764, z, .026, 1.303, .029);
    }
  });
  trim(k, m.bronze, start, end, .004, 19.684, 19.708, true);
  trim(k, m.gold, start, end, .004, 19.772, 19.78, true);
}

// Retain the tilted inner posts. Place marble sleeves on their actual
// surveyed centre lines and add the restaurant's horizontal light rings.
function columns(k: Studio) {
  const { m } = k;
  for (const post of crown.posts) {
    const lo = post.inner.find(p => p[1] === jhotelDiningWindow.sill)!;
    const hi = post.inner.find(p => p[1] === jhotelDiningWindow.head)!;
    const a = (Math.atan2(lo[2], lo[0])/radians + 360)%360;
    if (a < start || a > end) continue;
    const gallery = a < 120;
    const centre = (y: number): Vec3 => {
      const t = (y + diningFloor - lo[1])/(hi[1] - lo[1]);
      // Eccentric casings accentuate the inclination of the steel,
      // while keeping its full 240 mm section inside the stone.
      const [dx,dz] = at(a+90, (y/ceiling-.5)*(gallery ? .185 : .491));
      return [lo[0] + (hi[0]-lo[0])*t + dx, y, lo[2] + (hi[2]-lo[2])*t + dz];
    };
    const radius = gallery ? .296 : .416;
    net(k, m.shell, 16, 6, (u, v) => {
      const [x,y,z] = centre(v*ceiling);
      const [dx, dz] = at(u*360, radius);
      return [x+dx, y, z+dz];
    }, true);
    for (let i=0; i<6; i++) {
      const [x,y,z] = centre(.274 + i*.612);
      const r = radius + (gallery ? .079 : .164), sides = gallery ? 10 : 16;
      k.add(m.silver, new THREE.CylinderGeometry(r, r-.013, .043, sides, 1, true), x, y, z);
      k.add(m.glow, new THREE.RingGeometry(radius-.005, r-.016, sides).rotateX(Math.PI/2), x, y-.021, z);
      k.add(m.silver, new THREE.RingGeometry(radius-.006, r, sides).rotateX(-Math.PI/2), x, y+.021, z);
    }
    const [x,,z] = centre(.052);
    k.add(m.bronze, new THREE.CylinderGeometry(radius+.014, radius+.03, .105, 16, 1, true), x,.052,z);
  }
}

// Curved polished wall behind the public aisle. The glazed private table
// and open kitchen occupy recesses in its central section.
export function diningRoom(k: Studio) {
  const { m } = k;
  perimeter(k);
  columns(k);
  for (const [from, to] of [[start, 133.25], [145.25,147.55], [158.22,end]]) {
    lining(k, m.smoke, from, to, drum-.046, -.002, ceiling+.005, 6);
    lining(k, m.bronze, from, to, drum+.012, .008, .112);
    lining(k, m.gold, from, to, drum+.016, .108, .122);
    lining(k, m.bronze, from, to, drum+.016, ceiling-.167, ceiling);
    trim(k, m.glow, from, to, ceiling-.171, drum-.041, drum+.07, false);
    for (let a=from+.25; a<to; a+=3.13) {
      if (a>31.6 && a<120.1) continue;
      bay(k, a, drum-.042, () => panel(k, m.gold, 0, 1.735, 0, .011, 3.232, .028));
    }
  }
  for (let a=35; a<119; a+=5) downlight(k, a, 20.112);
  for (let a=28; a<end; a+=9) downlight(k, a, windowRadius(a)-.876);
  for (let a=126; a<223; a+=8) downlight(k, a, 20.195);
  downlight(k, 149.31, 25.956);
  // Warm return from the actual strip above the mural, floor glints from
  // the crystal pendants. The authoring bake adds no runtime lights.
  for (let a=30; a<end; a+=3) {
    const [x,z] = at(a, a<120 ? 20.36 : Math.max(20.55, windowRadius(a)-4.65));
    k.sources.push({x, z, y:5.92, power: a<120 ? .18 : .24});
    if (a<120) k.sources.push({x,z,y:7.44,power:.43});
  }
}
