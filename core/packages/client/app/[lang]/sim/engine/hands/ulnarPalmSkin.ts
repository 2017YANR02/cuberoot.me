import * as THREE from 'three';
import type { HandModel } from './handModel';

/** Material on the outer palm can lag behind the fifth metacarpal when
 * the pinky reaches around the M slice. Follow its swing on the ulnar
 * web, fading out before the finger pad and towards the neighbouring ray. */
export class UlnarPalmSkin {
  readonly offsets: number[] = [];
  readonly normals: number[];
  private readonly samples: { offset: THREE.Vector3; weight: number }[] = [];
  private readonly toSkin: THREE.Matrix4;
  private readonly direction: THREE.Vector3;
  private readonly swing = new THREE.Quaternion();
  private readonly target = new THREE.Vector3();
  private readonly point = new THREE.Vector3();

  constructor(private readonly model: HandModel, mesh: THREE.SkinnedMesh, toHand: THREE.Matrix4,
    welded: number[], edges: Set<number>[]) {
    const pinky = model.fingers.pinky, ring = model.fingers.ring;
    const length = pinky.root.position.length(), base = pinky.meta!.position;
    this.direction = pinky.root.position.clone().normalize();
    this.toSkin = toHand.clone().invert();
    const ringAxis = ring.root.position.clone().normalize(), off = new THREE.Vector3();
    const bind = mesh.geometry.getAttribute('position'), weights = mesh.geometry.getAttribute('skinWeight');
    const indices = mesh.geometry.getAttribute('skinIndex'), normalHalo = new Set<number>();
    for (let i = 0; i < bind.count; i++) {
      this.point.fromBufferAttribute(bind, i).applyMatrix4(toHand);
      const offset = this.point.clone().sub(base);
      const along = offset.dot(this.direction) / length;
      const distance = off.copy(offset).addScaledVector(this.direction, -along * length).length();
      off.subVectors(this.point, ring.meta!.position);
      const ringDistance = off.addScaledVector(ringAxis, -off.dot(ringAxis)).length();
      let mobile = 0, ringWeight = 0;
      for (let k = 0; k < 4; k++) {
        const name = mesh.skeleton.bones[indices.getComponent(i, k)].name;
        if (name.startsWith('ring-')) ringWeight += weights.getComponent(i, k);
        if (name === 'wrist' || name === 'palm-support-pinky' || name === 'pinky-finger-metacarpal' ||
          name === 'pinky-finger-phalanx-proximal') mobile += weights.getComponent(i, k);
        if (weights.getComponent(i, k) && name.includes('distal')) {
          mobile = 0;
          break;
        }
      }
      // The adjoining ring knuckle carries the first stroke. Pin its
      // material patch before advancing the outer palm for the handoff.
      const weight = mobile * (1 - THREE.MathUtils.smoothstep(ringWeight, 0, .075)) * THREE.MathUtils.smoothstep(along, .2, .55)
        * (1 - THREE.MathUtils.smoothstep(along, 1, 1.38))
        * THREE.MathUtils.smoothstep((ringDistance - distance) / length, -.12, .08);
      if (!weight) continue;
      this.offsets.push(3 * i);
      this.samples.push({ offset, weight });
      normalHalo.add(welded[i]);
      for (const neighbor of edges[welded[i]]) normalHalo.add(neighbor);
    }
    this.normals = welded.flatMap((id, i) => normalHalo.has(id) ? [3 * i] : []);
  }

  apply(posed: Float32Array): number {
    const meta = this.model.fingers.pinky.meta!;
    this.target.copy(this.direction).applyQuaternion(meta.quaternion);
    this.swing.setFromUnitVectors(this.direction, this.target);
    const amount = .68 * THREE.MathUtils.smoothstep(this.direction.angleTo(this.target),
      THREE.MathUtils.degToRad(11), THREE.MathUtils.degToRad(24));
    if (!amount) return 0;
    for (const [i, sample] of this.samples.entries()) {
      const at = this.offsets[i];
      this.target.copy(sample.offset).applyQuaternion(this.swing).add(meta.position).applyMatrix4(this.toSkin);
      this.point.fromArray(posed, at).lerp(this.target, amount * sample.weight).toArray(posed, at);
    }
    return amount;
  }
}
