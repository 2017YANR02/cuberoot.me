import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, roundedPlan, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  at, axis, ground, guestBase, guestLevel, guestY, hotelKit, monogram, perimeter,
  point, storey, type Hotel,
} from './space-shanghai-w-hotel-kit';
import { arrivalCourt, skyLobby } from './space-shanghai-w-hotel-arrival';
import { panoramaRoom } from './space-shanghai-w-hotel-room';
import { wetDeck } from './space-shanghai-w-hotel-wet';

export const wDiningSpan = { first: 16, last: 33, floors: 2 } as const;

// SOM, C.I.T.I.E.S. of the Future, CTBUH Shanghai 2014, pp. 165–166. The
// hotel is a straight extrusion, unlike the variable section of the office
// tower. Keep the surveyed bridge and service wing joints on the spline.
export function crescent(plan: Plan): Plan {
  const controls = plan.filter((_, i) => i !== 3);
  const curve = new THREE.CatmullRomCurve3(controls.map(p => new THREE.Vector3(...point(p, 0))), true);
  const units = [3,2,6,2,3,5,7,5,5,4,4,3,3,8,8,6,7,3];
  return units.flatMap((count, i) => Array.from({ length: count }, (_, j): Point => {
    const p = curve.getPoint((i + j / count) / units.length);
    return [p.x, p.z];
  }));
}

// Top two occupied floors, between the same joints as the duplex interior.
export const wSkySpan = { first: 25, last: 41, level: 33 } as const;

function guestWing(k: Hotel, ring: Plan) {
  const { m, g, pane, profile, batch, box, disk } = k;
  // 39 actual storeys, 172 m above the court. Hotel numbering skips floors.
  const roof = guestBase + 35 * storey;
  const crown = ground + 172;
  const line = perimeter(ring, .079);
  const first = 29, last = 33;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const stack = (lo: number, hi: number) => {
      const sky = i >= wSkySpan.first && i < wSkySpan.last;
      const top = sky ? Math.min(wSkySpan.level, hi) : hi;
      if (lo < top) pane(a, b, guestBase + storey * lo,
        guestBase + storey * top, m.windows, i, lo + 5, i + 1, top + 5);
      if (top < hi) pane(a, b, guestBase + storey * Math.max(top, lo), guestBase + storey * hi, m.clear);
    };
    // Only inhabited bays are optically clear. Cutting out the opaque
    // facade also keeps its animated occupancy lights out of the real room.
    // SOM's northwest aerial shows a broad pale core with a single slit
    // at the landward concavity, distinct from the uninterrupted river arc.
    const service = i >= 59 && i < 76 && i !== 67;
    if (service) pane(a, b, guestBase, roof, m.silver);
    else {
      // Two dining levels directly over the W-floor slab. Keep the opaque
      // intervals on their original UV grid and retain the upper guest bay.
      const dining = i >= wDiningSpan.first && i < wDiningSpan.last;
      const start = dining ? wDiningSpan.floors : 0;
      if (dining) pane(a, b, guestBase, guestBase + storey * start, m.clear);
      if (i >= first && i < last) {
        stack(start, guestLevel);
        pane(a, b, guestY, guestY + storey, m.clear);
        stack(guestLevel + 1, 35);
      } else stack(start, 35);
    }
    batch(service ? m.blue : m.ink).strut(point(line[i], guestBase), point(line[i], roof), .074, 4, .105);
    pane(a, b, roof, crown - .14, service ? m.silver : m.frit, i, 40, i + 1, 42);
    batch(m.silver).strut(point(line[i], roof), point(line[i], crown - .1), .116);
  }
  // Continuous horizontal plates have a dark rebate, a deep anodised nose
  // and an upper return. The shader and the physical shelves meet at V=0.
  const edge = perimeter(ring, .61 + .018), typical = perimeter(ring, .37 + .018);
  for (let i = 0; i <= 35; i++) {
    const level = guestBase + i * storey;
    const deep = i === 0 || i === 35;
    const d = deep ? .61 : .37;
    profile(ring, level, [-.025, -.46], [
      [d, -.428, m.ink], [d, -.278, m.silver], [d - .078, .128, m.blue], [-.03, .137, m.silver],
    ]);
    // Blue lines wrap around both ends and stop short of the opaque core.
    const led = deep ? edge : typical;
    for (let j = 0; j < led.length; j++) {
      if (j < 59 || j >= 76) pane(led[j], led[(j + 1) % led.length], level - .419, level - .288, m.wash);
    }
  }
  // A clear bay in a curved wall needs a full-depth closing panel at both
  // reveals. Its three mullions follow the same glass joints as the tower.
  panoramaRoom(k, ring.slice(first, last + 1));

  const coping = perimeter(ring, -.38);
  profile(ring, crown, [-.02, -.25], [
    [.236, -.244, m.ink], [.236, 0, m.silver], [-.38, 0, m.silver], [-.38, -.244, m.ink],
  ]);
  for (let i = 0; i < coping.length; i++) {
    pane(coping[(i + 1) % coping.length], coping[i], roof + .16, crown - .24, m.vent);
  }
  for (const dy of [2.1,4.23,6.36,8.49]) {
    profile(ring, roof + dy, [.115, -.046], [[.118, .05, m.silver]]);
  }
  g.extrude({ points: ring }, roof - .18, .38, m.vent);
  const plant = roundedPlan(at(axis, -2, 10.4), 13.1, 5.91, 4, 28);
  g.extrude({ points: plant }, roof + .17, 5.2, m.vent);
  g.extrude({ points: perimeter(plant, .16) }, roof + 5.37, .15, m.silver);
  for (const u of [-8, -3, 2, 7]) {
    for (const v of [8.2, 12.6]) {
      box(axis, [3.78, 1.18, 3.3], [u, roof + 6.11, v], m.blue);
      disk(axis(u, roof + 6.77, v), 1.33, .15, m.ink, 16);
      disk(axis(u, roof + 6.87, v), .27, .09, m.silver, 10);
      for (let i = 0; i < 6; i++) {
        const q = at(axis, u, v, i * Math.PI / 3);
        box(q, [1.02,.052,.215], [.732,roof + 6.866,.109], m.vent);
      }
    }
  }
  for (const u of [-17.3,15.6]) {
    box(axis, [2.05,1.53,4.8], [u,roof + .96,6.65], m.silver);
    for (const v of [5.1, 6.7, 8.3]) disk(axis(u, roof + 1.89, v), .59, .31, m.vent);
  }
  // Channel letters stand in front of the glass on concealed clips.
  {
    const f = front(ring[28], ring[33]);
    const sign = at(f, 0, .81);
    for (const u of [-2.35, 2.35]) {
      box(f, [.135,4.94,.152], [u,roof + 5.72,.46], m.ink);
      for (const dy of [4.1,7.4]) box(f, [.219,.182,.879], [u,roof + dy,.25], m.ink);
    }
    monogram(k, sign, roof + 3.24, 7.86, 5.11, .46, m.opal);
  }
}

export function wShanghai(lots: Lot, material: MaterialFactory, font: Font) {
  const hotel = hotelKit(lots, material, font);
  const ring = crescent(hotel.outline(442978944));
  guestWing(hotel, ring);
  arrivalCourt(hotel, ring);
  skyLobby(hotel, ring);
  wetDeck(hotel, ring);
  return hotel.done();
}
