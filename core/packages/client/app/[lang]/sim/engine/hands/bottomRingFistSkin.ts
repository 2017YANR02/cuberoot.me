import * as THREE from 'three';
import type { FingerJoints } from './handModel';
import { IndexSkinFold } from './indexSkinFold';

/** Bend the free ring finger about its grip-relative hinges. The web stays
 * seated and the nail still follows the distal bone. All positions are mesh-local. */
export function bindBottomRingFistSkin(mesh: THREE.SkinnedMesh, ring: FingerJoints, welded: readonly number[],
  point: (offset: number) => THREE.Vector3, faces: THREE.BufferAttribute) {
  const toMesh = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const joints = [ring.root, ring.mid, ring.tip].map(bone => {
    const home = new THREE.Matrix4().multiplyMatrices(toMesh, bone.matrixWorld);
    return { bone, center: new THREE.Vector3().setFromMatrixPosition(home), inverse: home.invert(),
      pivot: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  });
  const [mcp, pip, dip] = joints;
  const proximal = pip.center.clone().sub(mcp.center);
  const middle = dip.center.clone().sub(pip.center);
  const proximalLength = proximal.length(), middleLength = middle.length();
  proximal.normalize();
  middle.normalize();

  const bones = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const rootMask = new Float32Array(welded.length), pipMask = new Float32Array(welded.length);
  const rootMobility = new Map<number, number>(), pipMobility = new Map<number, number>();
  const samples: { offset: number; rest: THREE.Vector3; weight: number; pipBend: number; dipBend: number }[] = [];
  const offsets: number[] = [], aliases: [number, number][] = [];
  const delta = new THREE.Vector3();
  for (const [i, source] of welded.entries()) {
    const rest = point(3 * i);
    let influence = 0;
    for (let k = 0; k < 4; k++) {
      if (mesh.skeleton.bones[bones.getComponent(i, k)].name.startsWith('ring-')) influence += weights.getComponent(i, k);
    }
    const along = delta.subVectors(rest, mcp.center).dot(proximal) / proximalLength;
    const radius = rest.distanceTo(mcp.center) / proximalLength;
    const reach = rest.distanceTo(pip.center) / proximalLength;
    const weight = THREE.MathUtils.smoothstep(influence, .10, .80) * THREE.MathUtils.smoothstep(along, .42, 1)
      * THREE.MathUtils.smoothstep(radius, .68, 1.13);
    if (weight > 0) {
      const t = delta.subVectors(rest, pip.center).dot(middle) / middleLength;
      samples.push({ offset: 3 * i, rest: rest.clone(), weight, pipBend: THREE.MathUtils.smoothstep(along, .56, 1.40),
        dipBend: THREE.MathUtils.smoothstep(t, .67, 1.33) });
    }
    const rootWeight = THREE.MathUtils.smoothstep(influence, .025, .65) * (1 - THREE.MathUtils.smoothstep(radius, .60, .98));
    const pipWeight = THREE.MathUtils.smoothstep(radius, .57, .89) * THREE.MathUtils.smoothstep(influence, .08, .65)
      * (1 - THREE.MathUtils.smoothstep(reach, .62, 1.02));
    if (rootWeight || pipWeight || weight) offsets.push(i * 3);
    if (i !== source) {
      if (rootWeight || pipWeight) aliases.push([i * 3, source * 3]);
      continue;
    }
    if (rootWeight) {
      rootMask[i] = 1;
      rootMobility.set(i * 3, rootWeight * THREE.MathUtils.smoothstep(radius, .53, .83));
    }
    if (pipWeight) {
      pipMask[i] = 1;
      pipMobility.set(i * 3, pipWeight);
    }
  }
  const ids = Array.from(welded);
  const rootFold = new IndexSkinFold(faces, ids, rootMask, rootMask, rootMobility);
  const pipFold = new IndexSkinFold(faces, ids, pipMask, pipMask, pipMobility);
  rootFold.capture(point, .115);
  pipFold.capture(point, .24);

  const rotation = new THREE.Quaternion(), transform = new THREE.Matrix4();
  const target = new THREE.Vector3(), other = new THREE.Vector3();
  return { offsets, apply(posed: Float32Array, load: number) {
    if (load <= 0) return;
    toMesh.copy(mesh.matrixWorld).invert();
    for (const joint of joints) {
      transform.multiplyMatrices(toMesh, joint.bone.matrixWorld);
      joint.pivot.setFromMatrixPosition(transform);
      joint.rotation.setFromRotationMatrix(transform.multiply(joint.inverse));
    }
    for (const sample of samples) {
      rotation.slerpQuaternions(mcp.rotation, pip.rotation, sample.pipBend);
      target.copy(sample.rest).sub(pip.center).applyQuaternion(rotation).add(pip.pivot);
      if (sample.dipBend > 0) {
        rotation.slerpQuaternions(pip.rotation, dip.rotation, sample.dipBend);
        other.copy(sample.rest).sub(dip.center).applyQuaternion(rotation).add(dip.pivot);
        target.lerp(other, Math.min(1, 3 * sample.dipBend));
      }
      other.fromArray(posed, sample.offset).lerp(target, load * sample.weight).toArray(posed, sample.offset);
    }
    for (let pass = 0; pass < 3; pass++) {
      pipFold.apply(posed, load, 'proximal', 14, .12);
      rootFold.apply(posed, load, 'proximal', 10, .1);
    }
    for (const [offset, source] of aliases) {
      for (let k = 0; k < 3; k++) posed[offset + k] = posed[source + k];
    }
  } };
}
