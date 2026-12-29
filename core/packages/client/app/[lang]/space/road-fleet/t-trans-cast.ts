import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';

export const sides = [-1, 1] as const;
export const tau = 2 * Math.PI;

export function pivot(parent: THREE.Object3D, at: XYZ, name: string) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(...at);
  parent.add(group);
  return group;
}

// Cast side profile. Points and bores are given as [longitudinal, vertical].
export function casting(parent: THREE.Object3D, material: THREE.Material, x: number, width: number,
  profile: [number, number][], bevel = .003, holes: [number, number, number][] = []) {
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const [z, y, r] of holes) {
    const bore = new THREE.Path();
    bore.absarc(z, y, r, 0, tau, true);
    shape.holes.push(bore);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * bevel, curveSegments: 8, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  });
  geo.translate(0, 0, bevel - width / 2).rotateY(-Math.PI / 2);
  // Index the simple street castings so they batch with the adjacent rods.
  const m = mesh(parent, material, bevel ? geo : mergeVertices(geo));
  m.position.x = x;
  return m;
}

export function hose(parent: THREE.Object3D, material: THREE.Material, r: number, path: XYZ[], low = false) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  return mesh(parent, material, new THREE.TubeGeometry(curve, (path.length - 1) * (low ? 2 : 5), r, low ? 5 : 8));
}

export function crossPin(k: RoadKit, group: THREE.Group, x: number, y: number, z: number,
  radius: number, length: number, side: number) {
  const face = x + side * length / 2;
  rod(group, k.alloy, [x - side * length / 2, y, z], [face, y, z], radius, k.ride ? 8 : 16);
  if (k.ride) return;
  rod(group, k.black, [face, y, z], [face + side * .005, y, z], radius * 1.34, 16);
  rod(group, k.alloy, [face + side * .005, y, z], [face + side * .014, y, z], radius * .92, 6);
}

export function boltCircle(k: RoadKit, group: THREE.Group, centre: XYZ, radius: number, count: number,
  axis: 'x' | 'z' = 'z', sign = 1, head = .012) {
  if (k.ride) return;
  const [x, y, z] = centre;
  for (let i = 0; i < count; i++) {
    const a = tau * (i + .5) / count, radial = Math.cos(a) * radius, h = y + Math.sin(a) * radius;
    const at = (d: number): XYZ => axis === 'x' ? [x + sign * d, h, z + radial] : [x + radial, h, z + sign * d];
    rod(group, k.black, at(-.002), at(.003), head * 1.19, 10);
    rod(group, k.alloy, at(.003), at(head), head, 6);
  }
}
