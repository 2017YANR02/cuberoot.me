import * as THREE from 'three';
import { localFace, panel, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// Roof heights denote the upper surface of the slab. Marking geometry is
// kept apart at city scale, where a millimetre decal can z-fight in flight.
export function landingPad(g: CityGeometry, [x, z]: Point, level: number, radius: number, heading: number,
  slab: THREE.Material, ink: THREE.Material, markers: THREE.Material) {
  const face = localFace(x, z, heading);
  g.add(new THREE.CylinderGeometry(radius, radius, .14, 64), slab, [x, level - .07, z]);
  g.add(new THREE.RingGeometry(.79 * radius, .84 * radius, 64).rotateX(-Math.PI / 2),
    ink, [x, level + .036, z]);
  for (const sign of [-1, 1]) {
    panel(g, face, [.098 * radius, .044, .76 * radius], [sign * .224 * radius, level + .041, 0], ink);
  }
  panel(g, face, [.35 * radius, .044, .105 * radius], [0, level + .041, 0], ink);
  for (let j = 0; j < 16; j++) {
    const angle = j * Math.PI / 8;
    g.add(new THREE.CylinderGeometry(.115, .15, .14, 8), markers,
      face(Math.cos(angle) * radius * .94, level + .07, Math.sin(angle) * radius * .94));
  }
}

export function airHandler(g: CityGeometry, face: Face, u: number, bottom: number, out: number,
  w: number, h: number, d: number, casing: THREE.Material, vent: THREE.Material) {
  panel(g, face, [w, h, d], [u, bottom + h / 2, out], casing);
  for (const side of [-1, 1]) {
    panel(g, face, [w * .91, h * .65, .1], [u, bottom + h * .51, out + side * d / 2], vent);
    for (let j = -2; j <= 2; j++) {
      panel(g, face, [w * .89, .037, .12], [u, bottom + h * (.51 + .125 * j), out + side * (d / 2 + .06)], casing);
    }
  }
  const n = Math.max(1, Math.round(w / d)), r = Math.min(d, w / n) * .383;
  for (let j = 0; j < n; j++) {
    const x = u + w * ((j + .5) / n - .5);
    g.add(new THREE.CylinderGeometry(r, r, .14, 16), vent, face(x, bottom + h + .07, out));
    g.add(new THREE.CylinderGeometry(r * .19, r * .19, .18, 10), casing, face(x, bottom + h + .09, out));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 4, dx = r * Math.cos(a), dz = r * Math.sin(a);
      g.beam(face(x - dx, bottom + h + .16, out - dz), face(x + dx, bottom + h + .16, out + dz), .044, casing);
    }
  }
}
