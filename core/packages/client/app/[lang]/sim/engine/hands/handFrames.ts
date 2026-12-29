import type { Object3D, SkinnedMesh } from 'three';
import type { HandModel } from './handModel';

// A frame contains the solved local transforms plus the actual corrected skin,
// not a blend between key poses. Nails are children of the distal joints.
export function handFrames(models: HandModel[], mode: 'full' | 'joints' = 'full') {
  const joints = new Set<Object3D>();
  const surfaces = models.flatMap(model => {
    const skin = model.meshes[0] as SkinnedMesh;
    joints.add(model.group);
    for (const finger of Object.values(model.fingers)) {
      if (finger.meta) joints.add(finger.meta);
      joints.add(finger.root).add(finger.mid).add(finger.tip);
    }
    for (const bone of skin.skeleton.bones) joints.add(bone);
    // Long seekable films rebuild MANO skin after interpolation instead of storing every vertex.
    if (mode === 'joints') return [];
    const { position, normal } = skin.geometry.attributes;
    return [position, normal];
  });
  // Keep JS transform precision across batches. The mesh attributes are
  // already Float32, so their snapshots can be copied without conversion.
  const jointSize = joints.size * 7;
  const surfaceSize = surfaces.reduce((n, attr) => n + attr.array.length, 0);
  function read() {
    const pose = new Float64Array(jointSize);
    const skin = new Float32Array(surfaceSize);
    let offset = 0;
    for (const joint of joints) {
      joint.position.toArray(pose, offset);
      joint.quaternion.toArray(pose, offset + 3);
      offset += 7;
    }
    offset = 0;
    for (const attr of surfaces) {
      skin.set(attr.array, offset);
      offset += attr.array.length;
    }
    return { pose, skin };
  }
  function display({ pose, skin }: ReturnType<typeof read>) {
    let offset = 0;
    for (const joint of joints) {
      joint.position.fromArray(pose, offset);
      joint.quaternion.fromArray(pose, offset + 3);
      offset += 7;
    }
    offset = 0;
    for (const attr of surfaces) {
      const end = offset + attr.array.length;
      attr.array.set(skin.subarray(offset, end));
      attr.needsUpdate = true;
      offset = end;
    }
    for (const model of models) {
      if (mode === 'joints') model.poseCorrective?.();
      else model.refreshFingerBones?.();
    }
  }
  return { bytes: jointSize * Float64Array.BYTES_PER_ELEMENT + surfaceSize * Float32Array.BYTES_PER_ELEMENT, read, display };
}

export type HandFrame = ReturnType<ReturnType<typeof handFrames>['read']>;
