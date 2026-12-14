import {
  BoxGeometry, CatmullRomCurve3, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
  type BufferGeometry, type ColorRepresentation, type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;

export function ease(start: number, end: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function pulse(start: number, peak: number, end: number, t: number) {
  return t < peak ? ease(start, peak, t) : ease(end, peak, t);
}

export function group(parent: Object3D, x = 0, y = 0, z = 0) {
  const node = new Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

export function mesh(parent: Object3D, geometry: BufferGeometry, color: ColorRepresentation, x = 0, y = 0, z = 0) {
  const m = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: .62 }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

const sphere = new SphereGeometry(1, 24, 16);
const bead = new SphereGeometry(1, 12, 8);
const cube = new BoxGeometry();
export const sharedShapes = [sphere, bead, cube];

export function ball(parent: Object3D, color: ColorRepresentation, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
  const m = mesh(parent, Math.max(rx, ry, rz) < .11 ? bead : sphere, color, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}

export function box(parent: Object3D, color: ColorRepresentation, x: number, y: number, z: number,
  w: number, h: number, d: number, radius = .04) {
  if (radius > 0) return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), color, x, y, z);
  const m = mesh(parent, cube, color, x, y, z);
  m.scale.set(w, h, d);
  return m;
}

export function tube(parent: Object3D, color: ColorRepresentation, points: [number, number, number][], radius: number) {
  const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  return mesh(parent, new TubeGeometry(path, points.length === 2 ? 1 : points.length * 5, radius, 8), color);
}

export function ring(parent: Object3D, color: ColorRepresentation, x: number, y: number, z: number,
  radius: number, thickness: number) {
  return mesh(parent, new TorusGeometry(radius, thickness, 8, 40), color, x, y, z);
}

export function star(parent: Object3D, color: ColorRepresentation, x: number, y: number, z: number, radius: number) {
  const outline = new Shape();
  for (let i = 0; i < 10; i++) {
    const angle = i * TAU / 10, r = radius * (i % 2 ? .46 : .88);
    outline[i ? 'lineTo' : 'moveTo'](r * Math.sin(angle), r * Math.cos(angle));
  }
  outline.closePath();
  const shape = new ExtrudeGeometry(outline, {
    depth: radius * .22, bevelSegments: 2, bevelThickness: radius * .11, bevelSize: radius * .085,
  });
  return mesh(parent, shape.translate(0, 0, -radius * .11), color, x, y, z);
}
