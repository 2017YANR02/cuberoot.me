import * as THREE from 'three';
import { type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-bund01-studio';

type Throw = [position: Point, target: Vec3];
// These principal throws also supply the fixed lights in the site manifest.
// The light origin is beyond the mouth of each physical can.
export const galleryThrows: Throw[] = [
  [[34.791,13.356], [37.363,1.29,13.669]],
  [[6.686,16.384], [5.235,1.39,13.811]],
  [[28.711,29.071], [28.91,1.249,31.517]],
  [[29.053,18.786], [26.29,1.448,18.553]],
];

export function rail(k: Gallery, a: Point, b: Point) {
  const { box, m, height } = k;
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const axis = k.edge((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
  box(m.nickel, 0, height - .024, 0, span, .057, .071, axis);
  box(m.iron, 0, height - .054, 0, span - .007, .015, .032, axis);
}

export function projector(k: Gallery, [[x, z], target]: Throw) {
  const { m, g, box, frame, height } = k;
  const h = height - .176;
  const pos = new THREE.Vector3(...frame(x, h, z));
  const direction = new THREE.Vector3(...frame(...target)).sub(pos).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), direction);
  function tube(r: number, rise: number, d: number, material: THREE.Material) {
    g.add(new THREE.CylinderGeometry(r, r, rise, 9, 1, true), material,
      pos.clone().addScaledVector(direction, d).toArray(), q);
  }
  box(m.trim, x, height - .079, z, .185, .052, .094);
  box(m.nickel, x, h + .028, z, .034, .111, .036);
  tube(.072, .143, .017, m.trim);
  tube(.076, .025, .084, m.nickel);
  tube(.068, .051, .117, m.iron);
  const lens = new THREE.CircleGeometry(.066, 9).rotateX(-Math.PI / 2);
  g.add(lens, m.bulb, pos.clone().addScaledVector(direction, .139).toArray(), q);
  const cap = new THREE.CircleGeometry(.072, 9).rotateX(Math.PI / 2);
  g.add(cap, m.shadow, pos.clone().addScaledVector(direction, -.055).toArray(), q);
  const [u,y,v] = target;
  k.lights.push([u * .777 + x * .223, y + .482, v * .777 + z * .223]);
}

export function galleryLighting(k: Gallery) {
  for (const [x, z, u, v] of [
    [34.791,1.123,34.791,28.937], [29.053,11.864,29.053,26.821],
    [30.312,1.158,30.312,8.412], [1.219,12.544,11.81,12.544],
    [6.686,15.963,6.686,27.732], [8.403,16.428,8.403,19.832],
    [1.124,29.071,35.293,29.071], [1.222,34.994,37.692,34.994],
  ]) rail(k, [x,z], [u,v]);
  for (const light of galleryThrows) projector(k, light);
  const accents: Throw[] = [
    [[34.791,15.598], [37.402,1.334,14.619]],
    [[34.791,5.954], [31.434,1.554,3.374]],
    [[34.791,1.945], [31.514,1.117,3.339]],
    [[34.791,20.199], [36.351,1.124,19.13]],
    [[34.791,25.876], [32.449,1.461,24.726]],
    [[29.053,16.577], [26.267,1.681,17.362]],
    [[29.053,20.291], [26.313,1.376,19.673]],
    [[30.312,4.121], [29.251,1.583,4.924]],
    [[30.312,7.367], [29.251,1.676,6.851]],
    [[2.576,12.544], [2.142,1.164,10.748]],
    [[7.829,12.544], [8.14,1.279,10.801]],
    [[3.974,12.544], [5.235,1.317,13.792]],
    [[6.686,22.496], [9.816,1.753,23.521]],
    [[6.686,25.939], [9.867,1.668,24.61]],
    [[8.403,17.545], [6.103,1.683,18.094]],
    [[4.119,29.071], [7.027,1.342,27.54]],
    [[12.121,29.071], [13.572,1.214,29.532]],
    [[16.197,29.071], [18.187,1.52,27.956]],
    [[22.793,29.071], [20.873,1.63,27.966]],
    [[30.618,29.071], [29.31,1.85,31.436]],
    [[28.977,34.994], [29.12,.955,31.513]],
    [[13.592,34.994], [12.256,1.26,37.185]],
    [[23.691,34.994], [24.741,1.262,37.29]],
  ];
  for (const light of accents) projector(k, light);
}
