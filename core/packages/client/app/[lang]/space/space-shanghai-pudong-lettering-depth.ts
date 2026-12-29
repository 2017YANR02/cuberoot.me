import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// A rooftop sign, viewed across the river, can occupy one depth step.
// Keep only the forward enamel and letter caps biased towards the eye.
// The reverse must remain opaque metal when seen over the parapet.
export function mountLetterFaces(g: CityGeometry, sign: CityGeometry, face: Face,
  metal: THREE.Material, enamel?: THREE.Material) {
  const out = new THREE.Vector3(...face(0, 0, 1)).sub(new THREE.Vector3(...face(0, 0)));
  const normal = new THREE.Vector3();
  for (const mesh of sign.finish().children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    const { geometry, material: ink } = mesh, normals = geometry.getAttribute('normal');
    const caps: number[] = [], sides: number[] = [];
    // The most oblique tangent on the curved bank sign turns 22 degrees.
    // Retain the back of the panel, omit letter backs buried in the tray.
    for (let i = 0; i < normals.count; i += 3) {
      const cosine = normal.fromBufferAttribute(normals, i).dot(out);
      if (cosine > .86) caps.push(i, i + 1, i + 2);
      else if (cosine > -.86 || ink === enamel) sides.push(i, i + 1, i + 2);
    }
    ink.polygonOffset = true;
    ink.polygonOffsetUnits = enamel && ink !== enamel ? -2 : -1;
    g.add(geometry.clone().setIndex(sides), metal);
    g.add(geometry.setIndex(caps), ink);
  }
}
