import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { trim } from './space-shanghai-mandarin-suite-detail';

export { trim };

// Only the contact surfaces need a lighting grid. Keep the thin trims
// and mouldings independent of the size of the backing masonry.
export function plane(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  width: number, height: number, facing: 'up' | 'down' | 'front', pitch = .46) {
  const g = new THREE.PlaneGeometry(width, height,
    Math.ceil(width / pitch), Math.ceil(height / pitch));
  if (facing !== 'front') g.rotateX(facing === 'up' ? -pi / 2 : pi / 2);
  k.add(m, g, x, y, z);
}

export function peg(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  r: number, h: number, n = 12, top = r) {
  k.add(m, new THREE.CylinderGeometry(top, r, h, n), x, y, z);
}

export function outline(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, t: number, depth: number) {
  for (const s of both) {
    trim(k, m, x + s * (w - t) / 2, y, z, t, h, depth);
    trim(k, m, x, y + s * (h - t) / 2, z, w - 2 * t, t, depth);
  }
}

// A folded, pointed leaf. Both ends retain a finite edge when the authoring
// mesh is welded. The ridge catches the ceiling wash on alternate blades.
export function leaf(k: Studio, m: THREE.Material, a: Vec3, b: Vec3,
  halfWidth: number, arch: number, angle: number) {
  const dx = Math.cos(angle) * halfWidth, dz = Math.sin(angle) * halfWidth;
  for (const s of both) k.strip(m, 3, (f, high) => {
    const t = s > 0 ? f : 1 - f;
    const w = high ? s * (.057 + .943 * Math.sin(t * pi)) : 0;
    return [
      a[0] * (1 - t) + b[0] * t + dx * w,
      a[1] * (1 - t) + b[1] * t + arch * Math.sin(t * pi) - Math.abs(w) * halfWidth * .34,
      a[2] * (1 - t) + b[2] * t + dz * w,
    ];
  });
}
