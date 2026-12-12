import { MathUtils, Quaternion, Vector3, type Bone, type Object3D } from 'three';
import type { FingerJoints, FingerName } from './handModel';

// MANO's learned pose basis uses the original control orientations. Feeding
// the skin correction back into it would displace unrelated contact pads.
const controlFrames = new WeakMap<Object3D, Quaternion>();
export function controlRotation(bone: Object3D, target: Quaternion) {
  const frame = controlFrames.get(bone);
  return frame && bone.parent ? bone.parent.getWorldQuaternion(target).multiply(frame)
    : bone.getWorldQuaternion(target);
}

/**
 * MANO regresses skinning anchors, not the centres of rotation measured on a
 * radiograph. Fit fixed functional lengths once, retaining the scanned reach.
 * MCP–PIP ≈ PIP–pad, middle / distal ≈ 1.3 (little finger ≈ 1).
 * https://doi.org/10.1054/jhsb.2002.0822
 *
 * The rig's tip includes soft tissue. Do not simply replace the scan by the
 * population mean: keep each pivot within the joint's skin-weight transition.
 */
export function functionalLengths(name: FingerName, f: FingerJoints) {
  const [a, b, c] = f.segLens;
  if (name === 'thumb') return f.segLens;
  const length = a + b + c;
  const target = length * .5;
  const end = target / (name === 'pinky' ? 2 : 2.3);
  // The almost planar middle shaft has more room to move its pivots than
  // the oblique links on either side. Constrain the shift as a fraction of
  // the shortest scanned link to avoid loading the web at handoff.
  const maxShift = (name === 'middle' ? .061 : .04) * Math.min(a, b, c);
  const fit = maxShift / Math.max(maxShift, Math.abs(target - a), Math.abs(end - c));
  const proximal = MathUtils.lerp(a, target, fit);
  const distal = MathUtils.lerp(c, end, fit);
  return [proximal, length - proximal - distal, distal] as const;
}

/** Solve the two fixed links in MCP space. Carry the fitted PIP and DIP
 * centres on the intervening bone. Preserve the scanned MCP skin anchor
 * (shared by the palm) and the distal contact frame (pad and nail).
 * No rescaling or time-dependent bone lengths. */
export function bindFingerAnatomy(name: Exclude<FingerName, 'thumb'>, f: FingerJoints,
  middle: Bone) {
  const [a, b, c] = functionalLengths(name, f);
  const terminal = f.tipOffset!.clone().setLength(f.segLens[2] - c);
  const upper = f.mid.position;
  const target = new Vector3(), pole = new Vector3(), hinge = new Vector3(), dorsal = new Vector3();
  const inv = new Quaternion(), q = new Quaternion();
  // Find the PIP on the intersection circle of the two reach spheres.
  const project = () => {
    target.copy(terminal).applyQuaternion(f.tip.quaternion).add(f.tip.position)
      .applyQuaternion(f.mid.quaternion).add(upper);
    const distance = MathUtils.clamp(target.length(), Math.max(Math.abs(a - b), 1e-8), a + b);
    const along = (distance * distance + a * a - b * b) / (2 * distance);
    // Factored circle radius stays well conditioned up to full extension.
    const radius = Math.sqrt(Math.max(0, (a + b - distance) * (a + b + distance)
      * (distance - a + b) * (distance + a - b))) / (2 * distance);
    if (target.lengthSq() < 1e-16) target.copy(upper);
    target.normalize();
    pole.copy(upper).addScaledVector(target, -upper.dot(target));
    // A bent DIP can leave a nonzero circle when the control PIP lies
    // exactly on the chord. Ease the pole onto the dorsal side of the hinge
    // before it becomes ambiguous, independently of playback direction.
    dorsal.set(target.z, 0, -target.x);
    if (dorsal.lengthSq() < 1e-8) dorsal.set(0, 0, -1).addScaledVector(target, target.z);
    dorsal.normalize();
    const bend = pole.dot(dorsal), floor = .01 * a;
    if (bend < floor) pole.addScaledVector(dorsal, (floor - bend) ** 2 / (2 * floor));
    hinge.copy(target).multiplyScalar(along).addScaledVector(pole.normalize(), radius);
    target.multiplyScalar(distance).sub(hinge);
  };
  project();
  const lowerBind = target.clone().normalize();
  const offset = upper.clone().sub(hinge);
  const lowerRest = middle.quaternion.clone();
  controlFrames.set(middle, lowerRest);
  const anchor = middle.position.clone();
  return () => {
    project();
    inv.copy(f.mid.quaternion).invert();
    // Leave boneInverses and bind-space surface samples in the original
    // MANO coordinates. Transport the old anchor around the fitted pivot.
    q.setFromUnitVectors(lowerBind, target.applyQuaternion(inv).normalize());
    middle.position.subVectors(hinge, upper).applyQuaternion(inv)
      .add(target.copy(offset).applyQuaternion(q)).add(anchor);
    middle.quaternion.multiplyQuaternions(q, lowerRest);
  };
}
