import * as THREE from 'three';

// Pale gulls over the outer roadstead and the fishing berths. A single mesh
// carries all birds, each with a hinged elbow and swept dark primaries.
export function createGulls(scene: THREE.Scene) {
  const count = 15;
  const positions: number[] = [], shades: number[] = [], triangles: number[] = [];
  const feather = [1, .99, .93], grey = [.61, .66, .74], charcoal = [.066, .074, .095];
  function vertex(color: number[]) {
    shades.push(...color);
    positions.push(0, 0, 0);
    return shades.length / 3 - 1;
  }
  for (let i = 0; i < count; i++) {
    const head = vertex(feather), tail = vertex(feather);
    const back = vertex(grey), breast = vertex(feather);
    for (let wing = 0; wing < 2; wing++) {
      let a = vertex(feather), b = vertex(feather);
      triangles.push(head, a, back, head, breast, a, a, b, back, a, breast, b, b, tail, back, b, breast, tail);
      for (const tint of [grey, grey, charcoal, charcoal]) {
        const p = vertex(tint), q = vertex(tint);
        triangles.push(a, p, b, b, p, q);
        a = p;
        b = q;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const xyz = new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', xyz);
  g.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  g.setIndex(triangles);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const flock = new THREE.Mesh(g, material);
  flock.name = 'Liandao | Sea birds';
  flock.frustumCulled = false;
  scene.add(flock);

  const p = new THREE.Vector3(), q = new THREE.Quaternion(), turns = new THREE.Euler();
  let j = 0;
  function point(x: number, y: number, z: number) {
    p.set(x, y, z).applyQuaternion(q);
    xyz.setXYZ(j++, p.x + x0, p.y + y0, p.z + z0);
  }
  let x0 = 0, y0 = 0, z0 = 0;
  const { sin, cos } = Math;
  function update(t: number) {
    j = 0;
    for (let i = 0; i < count; i++) {
      const offshore = i < 10;
      const speed = 8.5 + 1.4 * sin(i * 121);
      const r = (offshore ? 97 : 49) + 21 * sin(i * 27);
      const a = i * 1.837 + t * speed / r;
      const flapping = THREE.MathUtils.smoothstep(sin(1.29 * t + i * 2.7), -.28, .72);
      const beat = t * (15.4 + .74 * sin(3 * i)) + 4.1 * i;
      x0 = (offshore ? -139 : 96) + r * cos(a);
      y0 = (offshore ? 9 : 19) + 4 * sin(i * 47) + 1.7 * sin(2 * a) - .063 * flapping * sin(beat);
      z0 = (offshore ? -235 : -205) + (i % 4) * 28 + r * sin(a);
      q.setFromEuler(turns.set(.048 * cos(2 * a), Math.PI - a,
        Math.atan(speed * speed / (r * 9.81)), 'YXZ'));
      point(0, .03, -.27);
      point(0, .015, .25);
      point(0, .067, 0);
      point(0, -.067, 0);
      const lift = .39 + .61 * flapping * sin(beat);
      const wrist = -.18 + .93 * flapping * sin(beat - .67);
      for (const s of [-1, 1]) {
        point(s * .058, 0, -.114);
        point(s * .054, 0, .117);
        const elbow = .30 * cos(lift), h = .30 * sin(lift);
        point(s * elbow, h, -.145);
        point(s * elbow, h, .041);
        for (const v of [.46, .76, 1]) {
          const y = h + .405 * v * sin(wrist) - .035 * v * v;
          const x = s * (elbow + .405 * v * cos(wrist));
          const z = -.145 + .235 * v * v;
          point(x, y, z);
          point(x, y, z + .186 * (1 - .97 * v));
        }
      }
    }
    g.computeVertexNormals();
    xyz.needsUpdate = true;
  }
  update(0);
  return { update, dispose() { flock.removeFromParent(); g.dispose(); material.dispose(); } };
}

