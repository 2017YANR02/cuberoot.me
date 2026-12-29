import * as THREE from 'three';
import { riverLongWaves } from '../space-shanghai-wave-shader';

// One rigid transform per hull. Keep the rigging, cabin and flag instances
// registered to the same hull as the three longest swells pass the quay.
const swells = riverLongWaves.map(([length, angle, mm, phase]) => {
  const k = 2 * Math.PI / length;
  return { x: k * Math.cos(angle), z: k * Math.sin(angle), phase,
    amplitude: mm * .001 * .67 * (.65 + .82 * .68) * .46,
    frequency: Math.sqrt(9.81 * k + 7.3e-5 * k ** 3) };
});

function tide(x: number, z: number, seconds: number) {
  let y = 0;
  for (const swell of swells) {
    y += swell.amplitude * Math.sin(x * swell.x + z * swell.z + swell.phase - seconds * swell.frequency);
  }
  return y;
}

export function moor(island: THREE.Group) {
  const matrix = new THREE.Matrix4(), tilt = new THREE.Euler();
  const shifted = new THREE.Vector3(), attitude = new THREE.Quaternion();
  const fleet = island.children.filter(n => n.userData.name?.startsWith('Liandao trawler')).map(group => {
    const parts: THREE.InstancedMesh[] = [];
    group.traverse(mesh => {
      if (mesh instanceof THREE.InstancedMesh) {
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        parts.push(mesh);
      }
    });
    const berths = Array.from({ length: parts[0]?.count ?? 0 }, (_, i) => {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      parts[0].getMatrixAt(i, matrix);
      matrix.decompose(p, q, s);
      const dx = new THREE.Vector3(3 * s.x, 0, 0).applyQuaternion(q);
      const dz = new THREE.Vector3(0, 0, 8 * s.z).applyQuaternion(q);
      return { p, q, s, dx, dz };
    });
    return { parts, berths };
  });
  return (seconds: number) => {
    for (const { parts, berths } of fleet) {
      berths.forEach(({ p, q, s, dx, dz }, i) => {
        const crest = tide(p.x, p.z, seconds);
        const port = tide(p.x - dx.x, p.z - dx.z, seconds);
        const starboard = tide(p.x + dx.x, p.z + dx.z, seconds);
        const bow = tide(p.x + dz.x, p.z + dz.z, seconds);
        const stern = tide(p.x - dz.x, p.z - dz.z, seconds);
        shifted.copy(p).y += (crest * 2 + bow + stern) * .25;
        tilt.set((stern - bow) / (16 * s.z), 0, (starboard - port) / (6 * s.x));
        attitude.setFromEuler(tilt).premultiply(q);
        matrix.compose(shifted, attitude, s);
        for (const part of parts) part.setMatrixAt(i, matrix);
      });
      for (const part of parts) part.instanceMatrix.needsUpdate = true;
    }
  };
}

