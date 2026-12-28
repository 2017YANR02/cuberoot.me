import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FingerObstacle, LiveFingerSurface, trianglesCross } from '@/app/[lang]/sim/engine/hands/fingerCollision';

const triangle = (points: number[][]) => new THREE.Triangle(...points.map(p => new THREE.Vector3(...p)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]);
const face = (t: THREE.Triangle) => ({ triangle: t, box: new THREE.Box3().setFromPoints([t.a, t.b, t.c]) });

describe('finger surface collision validation', () => {
  const flat = triangle([[0, 0, 0], [4, 0, 0], [0, 4, 0]]);
  it('detects a crossing even though no vertex lies on the other surface', () => {
    const crossing = triangle([[1, 1, -1], [1, 1, 1], [3, 1, 1]]);
    expect(trianglesCross(flat, crossing)).toBe(true);
    expect(trianglesCross(crossing, flat)).toBe(true);
  });
  it('rejects disjoint triangles with overlapping bounding boxes', () => {
    const separate = triangle([[3, 3, -1], [3, 3, 1], [4, 4, 0]]);
    expect(face(flat).box.intersectsBox(face(separate).box)).toBe(true);
    expect(trianglesCross(flat, separate)).toBe(false);
  });
  it('finds a crossing inside a subdivided obstacle tree', () => {
    const faces = Array.from({ length: 20 }, (_, i) => face(triangle([[i * 10, 0, 0], [i * 10 + 4, 0, 0], [i * 10, 4, 0]])));
    const crossing = face(triangle([[71, 1, -1], [71, 1, 1], [73, 1, 1]]));
    expect(new FingerObstacle(faces).intersections([crossing])).toBe(1);
  });
  it('refits both skin and nail crossings as the same fingers move apart and back', () => {
    const positions = Array.from({ length: 20 }, (_, i) => [i * 10, 0, 0, i * 10 + 4, 0, 0, i * 10, 4, 0]);
    const probe = [1, 1, -1, 1, 1, 1, 3, 1, 1];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...positions.flat(), ...probe], 3));
    const weights = Array.from({ length: 63 }, () => [1, 0, 0, 0]).flat();
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(weights.map((w, i) => i >= 60 * 4 ? w : 0), 4));
    const mesh = new THREE.SkinnedMesh(geometry);
    const driver = new THREE.Bone();
    mesh.bind(new THREE.Skeleton([new THREE.Bone(), driver]));
    const nail = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(probe, 3)));
    const neighbor = new LiveFingerSurface(positions.map((_, i) => [3 * i, 3 * i + 1, 3 * i + 2]));
    const moving = new LiveFingerSurface([[60, 61, 62]], nail);
    for (const [skinX, nailX, crosses] of [[-10, -10, false], [70, -10, true], [75, -10, false],
      [75, 180, true], [75, 185, false], [0, 185, true]] as const) {
      driver.position.x = skinX;
      driver.updateMatrixWorld();
      nail.position.x = nailX;
      nail.updateMatrixWorld();
      expect(neighbor.update(mesh).crosses(moving.update(mesh))).toBe(crosses);
    }
  });
});
