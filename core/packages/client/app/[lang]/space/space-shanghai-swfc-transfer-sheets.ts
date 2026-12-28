import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Small separated planes, e.g. the walking surface of each escalator step.
// One buffer per finish rather than a BoxGeometry for every fine groove.
export function sheets(k: Studio, material: THREE.Material) {
  const pts: number[] = [];
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, reverse=false) {
    if (reverse) pts.push(...a,...d,...c,...a,...c,...b);
    else pts.push(...a,...b,...c,...a,...c,...d);
  }
  function floor(x: number, end: number, z: number, far: number, y: number, down=false) {
    quad([x,y,z],[x,y,far],[end,y,far],[end,y,z],down);
  }
  function flush() {
    if (!pts.length) return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(pts.length/3*2),2));
    geo.computeVertexNormals();
    k.add(material,geo);
    pts.length=0;
  }
  return {quad,floor,flush};
}
