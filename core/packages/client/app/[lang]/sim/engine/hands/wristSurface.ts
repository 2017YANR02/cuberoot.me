import * as THREE from 'three';

/**
 * The fused forearm meets a much thinner scan on the palm side. Loft that
 * short strip between two intact cross sections in the bind pose. Sampling
 * along rays preserves the asymmetric thumb and little-finger contours.
 * Both meshes are in metres, with a small scale difference on the body.
 */
export function blendWristSurface(
  positions: Float32Array, index: Uint32Array, wrist: THREE.Vector3,
  forward: THREE.Vector3, palm: THREE.Vector3, scale = 1,
) {
  const mm = .001 / scale;
  const arm = -30, heel = 2;
  const points = new Map<number, THREE.Vector3>();
  const axial = new Float32Array(positions.length / 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < axial.length; i++) {
    p.fromArray(positions, 3 * i).sub(wrist);
    if (p.lengthSq() > (65 * mm) ** 2) continue;
    p.divideScalar(mm);
    axial[i] = p.dot(forward);
    points.set(i, p.clone());
  }

  // Keep the source triangles immutable while adjusting vertices. Duplicates
  // at UV borders therefore get the same radius on both sides of each seam.
  const section = (x: number) => {
    const faces: THREE.Triangle[] = [];
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2];
      if (x < Math.min(axial[a], axial[b], axial[c]) || x > Math.max(axial[a], axial[b], axial[c])) continue;
      const u = points.get(a), v = points.get(b), w = points.get(c);
      if (u && v && w) faces.push(new THREE.Triangle(u, v, w));
    }
    const ray = new THREE.Ray(forward.clone().multiplyScalar(x));
    const hit = new THREE.Vector3();
    return (direction: THREE.Vector3) => {
      ray.direction.copy(direction);
      let radius = Infinity;
      for (const face of faces) {
        if (ray.intersectTriangle(face.a, face.b, face.c, false, hit))
          radius = Math.min(radius, hit.distanceTo(ray.origin));
      }
      return radius;
    };
  };
  const forearmRadius = section(arm), palmRadius = section(heel);
  const { smoothstep, lerp } = THREE.MathUtils;
  for (const [i, point] of points) {
    const x = axial[i];
    if (x <= arm || x >= heel) continue;
    const radius = p.copy(point).addScaledVector(forward, -x).length();
    if (radius < 1) continue;
    const direction = p.divideScalar(radius);
    const inner = smoothstep(direction.dot(palm), .08, .61);
    if (!inner) continue;
    const a = forearmRadius(direction), b = palmRadius(direction);
    if (!Number.isFinite(a + b)) continue;
    // Leave a shallow waist. The rising thenar eminence needs more room to
    // turn into the palm than the flatter centre of the wrist.
    const t = (x - arm) / (heel - arm);
    const dip = 1.25 + .22 * Math.max(0, b - a);
    const target = lerp(a, b, t) - 4 * dip * t * (1 - t);
    const fade = smoothstep(x, arm, arm + 9) * smoothstep(heel - x, 0, 10);
    const lift = THREE.MathUtils.clamp(target - radius, 0, 5) * inner * fade;
    positions[3 * i] += direction.x * lift * mm;
    positions[3 * i + 1] += direction.y * lift * mm;
    positions[3 * i + 2] += direction.z * lift * mm;
  }
}
