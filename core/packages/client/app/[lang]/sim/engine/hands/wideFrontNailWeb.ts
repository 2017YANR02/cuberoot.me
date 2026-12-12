import { MathUtils, Vector3, type Object3D, type SkinnedMesh } from 'three';
import { IndexSkinFold } from './indexSkinFold';

/** Carry the thickness and curvature of the thumb–index web with the nearby
 * skin. The index and the bracing thumb rotate about different joints, so a
 * single bone is a poor reference frame for the tissue between them. */
export function bindWideFrontNailWeb(mesh: SkinnedMesh, metacarpal: Object3D, welded: number[],
  mobility: ReadonlyMap<number, number>, neighbors: ReadonlyMap<number, Set<number>>, point: (offset: number) => Vector3) {
  const faces = mesh.geometry.index!;
  const gripOrientation = metacarpal.quaternion.clone();
  // The radial web can move with the working index. Its ulnar flank
  // stays attached to the finger next to it.
  const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const free = new Float32Array(welded.length);
  const webMobility = new Map<number, number>();
  for (const [offset, weight] of mobility) {
    const i = offset / 3;
    let middle = 0;
    for (let k = 0; k < 4; k++) {
      const bone = mesh.skeleton.bones[indices.getComponent(i, k)];
      if (bone.name.startsWith('middle-')) middle += weights.getComponent(i, k);
    }
    free[i] = weight * (1 - MathUtils.smoothstep(middle, .015, .11));
    if (free[i]) webMobility.set(offset, free[i]);
  }
  const fold = new IndexSkinFold(faces, welded, free, free, webMobility);
  fold.capture(point, MathUtils.degToRad(21));
  fold.captureGripArea(faces, welded, webMobility, point, .55);

  const longest = (vectors: Vector3[]) => vectors.reduce((a, b) => a.lengthSq() > b.lengthSq() ? a : b);
  const patches = Array.from(neighbors).flatMap(([vertex, adjacent]) => {
    if (!free[vertex]) return [];
    const nearby = new Set([vertex, ...adjacent]);
    for (const other of adjacent) for (const next of neighbors.get(other) ?? []) nearby.add(next);
    const offsets = Array.from(nearby, v => v * 3);
    const mean = new Vector3();
    for (const offset of offsets) mean.add(point(offset));
    mean.multiplyScalar(1 / offsets.length);
    const relative = offsets.map(offset => point(offset).clone().sub(mean));
    const u = longest(relative).clone().normalize();
    const v = longest(relative.map(p => p.clone().addScaledVector(u, -p.dot(u)))).normalize();
    const x = relative.map(p => p.dot(u)), y = relative.map(p => p.dot(v));
    let xx = 0, xy = 0, yy = 0;
    for (let i = 0; i < offsets.length; i++) {
      xx += x[i] * x[i];
      xy += x[i] * y[i];
      yy += y[i] * y[i];
    }
    const det = xx * yy - xy * xy;
    if (det <= 1e-10 * xx * yy) return [];
    const offset = vertex * 3, local = point(offset).clone().sub(mean);
    // Cache the least-squares weights for transporting the two rest tangents.
    return [{ offset, offsets, weight: free[vertex], adjustment: new Vector3(),
      rest: new Vector3(local.dot(u), local.dot(v), local.dot(u.clone().cross(v))),
      uWeights: x.map((value, i) => (value * yy - y[i] * xy) / det),
      vWeights: y.map((value, i) => (value * xx - x[i] * xy) / det) }];
  });

  const center = new Vector3(), pointNow = new Vector3();
  const u = new Vector3(), v = new Vector3(), normal = new Vector3();
  return (posed: Float32Array, load: number, holdKnuckle: () => void) => {
    // Ease out as the web closes. The returning finger can carry its ordinary
    // grip skin again before the layers finish turning.
    const opening = metacarpal.quaternion.angleTo(gripOrientation);
    load *= MathUtils.smootherstep(opening, .23, .60);
    if (!load) return;
    // Carry the web with the turning knuckle before enforcing its local fold limits.
    for (let pass = 0; pass < 10; pass++) {
      for (const patch of patches) {
        center.set(0, 0, 0);
        u.set(0, 0, 0);
        v.set(0, 0, 0);
        for (let i = 0; i < patch.offsets.length; i++) {
          pointNow.fromArray(posed, patch.offsets[i]);
          center.add(pointNow);
          u.addScaledVector(pointNow, patch.uWeights[i]);
          v.addScaledVector(pointNow, patch.vWeights[i]);
        }
        u.normalize();
        normal.crossVectors(u, v);
        if (normal.lengthSq() < 1e-12) {
          patch.adjustment.set(0, 0, 0);
          continue;
        }
        normal.normalize();
        v.crossVectors(normal, u);
        patch.adjustment.copy(center).divideScalar(patch.offsets.length)
          .addScaledVector(u, patch.rest.x).addScaledVector(v, patch.rest.y).addScaledVector(normal, patch.rest.z)
          .sub(pointNow.fromArray(posed, patch.offset)).multiplyScalar(.96 * load * patch.weight);
      }
      // Read all neighborhoods before moving any vertex so the two hands
      // settle independently of triangle traversal order.
      for (const patch of patches) pointNow.fromArray(posed, patch.offset).add(patch.adjustment).toArray(posed, patch.offset);
      holdKnuckle();
    }
    for (let pass = 0; pass < 3; pass++) {
      holdKnuckle();
      fold.preserveKnuckleArea(posed, load * .8);
      fold.apply(posed, load, 'proximal', 4, .07);
    }
  };
}
