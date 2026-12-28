import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { TempleMaterials } from './space-shanghai-jingan-temple';
import type { Vec3 } from './space-state';

// One frame from the gate to the sanctuary. BundWalk reads the same visible
// treads, folded leaves, columns and furniture that go into the city export.
// Courtyard and corridor references:
// https://you.ctrip.com/sight/shanghai2/744.html
// https://dlbs.liberal.ntu.edu.tw/FT/JA/632448.pdf#page=4
const sides = [-1, 1] as const;

function lantern(g: CityGeometry, m: TempleMaterials, x: number, z: number, y: number) {
  g.beam([x, y, z], [x, y - .86, z], .052, m.bronze);
  g.add(new THREE.CylinderGeometry(.32, .27, .71, 8), m.lantern, [x, y - 1.18, z]);
  for (const t of [.83, 1.53]) g.add(new THREE.CylinderGeometry(.37, .37, .086, 8), m.bronze, [x, y - t, z]);
  for (const dx of [-.29, .29]) for (const dz of [-.12, .12]) {
    g.beam([x + dx, y - .84, z + dz], [x + dx * .88, y - 1.52, z + dz * .88], .037, m.wood);
  }
  g.add(new THREE.ConeGeometry(.076, .33, 6), m.red, [x, y - 1.71, z]);
}

// The bell hangs clear of the upper floor. The opposing drum has two hide
// heads on a horizontal axis. Neither chamber is replicated in the courtyard.
function bellAndDrum(g: CityGeometry, m: TempleMaterials) {
  const z = -31.5;
  for (const x of [-27, 27]) {
    g.box([9.9, .44, .48], [x, 10.41, z], m.timber);
    for (const side of sides) g.box([.39, 5.7, .46], [x + side * 4.63, 7.35, z], m.red);
  }
  const bell = -27;
  g.beam([bell, 9.54, z], [bell, 10.3, z], .19, m.bronze);
  const profile = [[.94, 6.33], [1.05, 6.24], [1.05, 6.4], [.89, 6.51], [.77, 8.95], [.67, 9.34], [.28, 9.54]];
  g.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), m.bronze, [bell, 0, z]);
  for (const v of [6.6, 7.08, 8.77, 9.15]) g.add(new THREE.CylinderGeometry(.94 - (v - 6.6) * .044, .94 - (v - 6.6) * .044, .075, 16), m.gold, [bell, v, z]);
  g.beam([bell + 1.23, 6.92, z - 2.21], [bell + 1.23, 6.92, z + 2.21], .37, m.wood, .37, true);
  for (const dz of [-1.45, 1.45]) g.beam([bell + 1.23, 6.92, z + dz], [bell + 1.23, 11.77, z + dz], .048, m.bronze);

  const drum = 27;
  g.add(new THREE.CylinderGeometry(1.69, 1.69, 2.2, 20).rotateX(Math.PI / 2), m.red, [drum, 7.2, z]);
  for (const side of sides) {
    g.add(new THREE.CylinderGeometry(1.59, 1.59, .14, 20).rotateX(Math.PI / 2), m.paper, [drum, 7.2, z + side * 1.1]);
    g.add(new THREE.TorusGeometry(1.62, .086, 5, 20), m.gold, [drum, 7.2, z + side * 1.14]);
    g.beam([drum - 1.54, 4.51, z + side * .71], [drum + .83, 6.04, z + side * .71], .25, m.wood);
    g.beam([drum + 1.54, 4.51, z + side * .71], [drum - .83, 6.04, z + side * .71], .25, m.wood);
  }
}

function thresholdHall(g: CityGeometry, m: TempleMaterials) {
  for (const x of [-10.45, -3.96, 3.96, 10.45]) {
    g.box([.4, .36, 13.15], [x, 5.87, -31.75], m.wood);
    for (const z of [-35.6, -28]) {
      g.add(new THREE.CylinderGeometry(.37, .48, .42, 10), m.marble, [x, .21, z]);
      g.add(new THREE.CylinderGeometry(.29, .34, 5.13, 12), m.wood, [x, 2.985, z]);
      g.box([.85, .38, .84], [x, 5.47, z], m.gold);
    }
  }
  for (const z of [-35.6, -31.8, -28]) {
    g.box([28.8, .34, .37], [0, 5.55, z], m.timber);
    for (const x of [-7.08, -2.51, 2.51, 7.08]) lantern(g, m, x, z, 5.43);
  }
  for (const s of sides) {
    for (const z of [-34.7, -28.8]) {
      g.box([2.66, .59, 4.58], [s * 12.81, .295, z], m.stone);
      g.box([2.9, .15, 4.89], [s * 12.81, .665, z], m.marble);
      g.box([.29, 4.32, 4.64], [s * 13.95, 2.9, z], m.timber);
      for (const dz of [-1.4, 0, 1.4]) {
        g.box([.22, 3.52, 1.24], [s * 13.77, 2.9, z + dz], m.bronze);
        g.box([.19, 3.25, .97], [s * 13.65, 2.9, z + dz], m.red);
      }
      for (const dz of [-1.76, 1.76]) lantern(g, m, s * 12.2, z + dz, 5.98);
    }
    for (const z of [-18, -14, -6, -2, 2, 6, 14]) {
      g.box([3.88, .21, .27], [s * 20.51, 3.96, z], m.timber);
      lantern(g, m, s * 20.51, z, 3.91);
      lantern(g, m, s * 20.51, z, 10.59);
    }
  }
}

// Fulcrum and canopy proportions follow the photographed pagoda-shaped
// vessel. The offset on the compressed court preserves the open ceremonial
// route from the gate to the foot of the stairs.
function incense(g: CityGeometry, m: TempleMaterials) {
  const x = 5.42, z = -18.38;
  g.add(new THREE.CylinderGeometry(2.18, 2.37, .41, 8), m.dark, [x, .205, z]);
  g.add(new THREE.CylinderGeometry(2.02, 2.13, .19, 8), m.stone, [x, .505, z]);
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * Math.PI / 3, dx = Math.sin(a), dz = Math.cos(a);
    g.beam([x + dx * 1.19, .6, z + dz * 1.19], [x + dx * .95, 1.92, z + dz * .95], .48, m.bronze, .48, true);
  }
  g.add(new THREE.CylinderGeometry(1.61, 1.19, 1.54, 18), m.bronze, [x, 2.32, z]);
  for (const [r, y] of [[1.27, 1.59], [1.51, 2.46], [1.76, 3.06]]) {
    g.add(new THREE.CylinderGeometry(r, r, .13, 18), m.gold, [x, y, z]);
  }
  for (const s of sides) {
    g.add(new THREE.TorusGeometry(.84, .11, 6, 12), m.bronze, [x + s * 1.55, 3.38, z]);
  }
  for (let level = 0; level < 3; level++) {
    const r = 1.89 - level * .32, y = 3.1 + level * 1.91;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i, dx = Math.sin(a) * r, dz = Math.cos(a) * r;
      g.add(new THREE.CylinderGeometry(.07, .09, 1.31, 6), m.bronze, [x + dx * .56, y + .65, z + dz * .56]);
      g.beam([x + dx * .87, y + 1.39, z + dz * .87], [x + dx * 1.06, y + 1.69, z + dz * 1.06], .095, m.gold);
    }
    g.add(new THREE.CylinderGeometry(.41 * r, r, .58, 6), m.bronze, [x, y + 1.62, z]);
    g.add(new THREE.CylinderGeometry(r, r, .105, 6), m.gold, [x, y + 1.32, z]);
  }
  g.add(new THREE.ConeGeometry(.42, 1.42, 8), m.bronze, [x, 9.54, z]);
  const cx = -7.5;
  for (const side of sides) g.box([.26, 1.05, 1.04], [cx + side * 1.18, .525, z], m.bronze);
  g.box([3.43, .31, 1.25], [cx, 1.15, z], m.bronze);
  g.box([3.14, .046, .94], [cx, 1.314, z], m.dark);
  for (let i = 0; i < 13; i++) {
    const u = cx - 1.08 + .18 * i;
    g.beam([u, 1.31, z + Math.sin(i * 3) * .23], [u + Math.sin(i) * .15, 1.98, z + Math.cos(i) * .12], .027, m.red);
  }
}

function oval(g: CityGeometry, material: THREE.Material, at: Vec3, size: Vec3, angle = 0) {
  const form = new THREE.SphereGeometry(1, 12, 8);
  form.scale(...size);
  if (angle) form.rotateZ(angle);
  g.add(form, material, at);
}

// Silver seated figure and double lotus dais. Published overall height 8.8 m.
// Silhouette and drapery are simplified to remain legible across the hall.
// https://www.guoensi.com/Item/4521.aspx
function sanctuary(g: CityGeometry, m: TempleMaterials, base: number) {
  const z = 16.97;
  const at = (x: number, y: number, dz: number): Vec3 => [x, base + y, z + dz];
  g.box([10.3, .45, 5.8], at(0, .225, .14), m.dark);
  g.box([9.87, .2, 5.55], at(0, .55, .14), m.marble);
  g.add(new THREE.CylinderGeometry(2.68, 3.01, .44, 16), m.gold, at(0, .87, 0));
  g.add(new THREE.CylinderGeometry(2.92, 2.42, 1.07, 16), m.silver, at(0, 1.625, 0));
  for (const tier of [0, 1]) for (let i = 0; i < 16; i++) {
    const a = Math.PI * (i + .5 * tier) / 8;
    const r = 2.55 + tier * .22;
    g.add(new THREE.CylinderGeometry(.18, .44, .45, 6), m.silver, at(r * Math.sin(a), 1.32 + .46 * tier, r * Math.cos(a)));
  }
  g.box([10.4, 8.45, .33], at(0, 4.27, 3.33), m.timber);
  for (let i = -8; i <= 8; i++) g.box([.12, 8.1, .14], at(i * .58, 4.25, 3.13), m.gold);
  for (const r of [2.21, 2.43]) {
    g.add(new THREE.TorusGeometry(r, .084, 6, 36), m.gold, at(0, 5.87, 2.96));
  }
  const body = (x: number, y: number, dz: number, size: Vec3, angle = 0) => oval(g, m.silver, at(x, y, dz), size, angle);
  body(0, 3.59, .08, [1.79, 1.58, 1.26]);
  body(0, 5.01, .11, [1.71, 1.34, 1.02]);
  body(0, 6.35, .03, [.52, .77, .53]);
  body(0, 7.13, -.12, [.86, 1.07, .85]);
  oval(g, m.bronze, at(0, 7.82, -.01), [.93, .67, .94]);
  oval(g, m.bronze, at(0, 8.47, .06), [.4, .33, .42]);
  body(0, 6.98, -.95, [.13, .23, .11]);
  body(0, 6.68, -.87, [.19, .037, .042]);
  for (const s of sides) {
    body(s * 1.25, 2.76, -.52, [1.54, .66, 1.38], s * .085);
    body(s * .86, 6.94, -.11, [.16, .47, .19]);
    oval(g, m.bronze, at(s * .33, 7.15, -.89), [.15, .03, .034], s * .072);
    body(s * 1.7, 4.76, .02, [.57, 1.38, .76], s * .28);
    body(s * 1.28, 3.8, -.92, [1.06, .38, .56], s * .21);
    body(s * .31, 3.66 + s * .12, -1.4, [.7, .16, .34]);
    // Paired offering lights at the edges of the altar.
    g.add(new THREE.CylinderGeometry(.13, .37, 2.39, 8), m.gold, at(s * 4.12, 1.82, -1.53));
    g.add(new THREE.CylinderGeometry(.58, .21, .43, 8), m.gold, at(s * 4.12, 3.17, -1.53));
    oval(g, m.lantern, at(s * 4.12, 3.57, -1.53), [.21, .34, .21]);
  }
  // Keep the approach through z = 12 clear for the interior view.
  g.box([7.33, .19, 1.31], at(0, 1.17, -3.67), m.wood);
  g.box([7.53, .06, 1.49], at(0, 1.29, -3.67), m.gold);
  for (const x of [-3, -1.49, 0, 1.49, 3]) {
    g.box([.22, 1.08, .96], at(x, .54, -3.67), m.timber);
    g.add(new THREE.CylinderGeometry(.31, .17, .32, 10), m.bronze, at(x, 1.48, -3.67));
    oval(g, m.lantern, at(x, 1.7, -3.67), [.12, .17, .12]);
  }
}

function hallInterior(g: CityGeometry, m: TempleMaterials, level: number) {
  // The inner rows plus the 26 external posts form the 46-column frame.
  for (const x of [-12, -6.62, 6.62, 12]) {
    g.box([.4, .28, 20.52], [x, 13.08, 10.5], m.timber);
    for (const z of [2.25, 6.3, 10.35, 14.4, 18.45]) {
      g.add(new THREE.CylinderGeometry(.42, .54, .29, 10), m.marble, [x, level + .145, z]);
      g.add(new THREE.CylinderGeometry(.48, .4, .19, 10), m.stone, [x, level + .385, z]);
      g.add(new THREE.CylinderGeometry(.36, .39, 7.41, 12), m.wood, [x, level + 4.185, z]);
      g.box([.93, .27, .66], [x, 12.41, z], m.gold);
      g.box([1.29, .36, .47], [x, 12.73, z], m.red);
    }
  }
  for (const z of [2.25, 6.3, 10.35, 14.4, 18.45]) {
    g.box([29.1, .35, .45], [0, 12.93, z], m.timber);
    for (const x of [-9.3, -3.4, 3.4, 9.3]) lantern(g, m, x, z, 12.78);
  }
  for (const x of [-9.1, -4.36, -2.08, 2.08, 4.36, 9.1]) {
    for (const z of [4.61, 7.52, 10.43]) {
      g.box([1.43, .1, .91], [x, level + .05, z], m.red);
      g.box([1.3, .038, .79], [x, level + .111, z], m.gold);
      g.box([1.17, .034, .68], [x, level + .141, z], m.wood);
    }
  }
  sanctuary(g, m, level);
}

export function jinganTempleCourtyardInterior(g: CityGeometry, m: TempleMaterials, mainLevel: number) {
  bellAndDrum(g, m);
  thresholdHall(g, m);
  incense(g, m);
  hallInterior(g, m, mainLevel);
}
