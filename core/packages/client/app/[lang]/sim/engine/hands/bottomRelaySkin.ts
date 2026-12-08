import * as THREE from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import { IndexSkinFold } from './indexSkinFold';
import { D2_BACK_CORNER_RELEASE } from './bottomBackCorner';
import { bindBottomRingFistSkin } from './bottomRingFistSkin';
import type { HandModel } from './handModel';

// The MANO exporter reflects each parent triangle before Loop subdivision.
// Visit the reflected corner children in the same order on both hands: each
// projection reads the positions written by the previous material constraint.
function relayFaces(model: HandModel, mesh: THREE.SkinnedMesh, welded: readonly number[]) {
  const faces = mesh.geometry.index!;
  if (model.side === 1) return faces;
  const indices: number[] = [];
  for (let i = 0; i < faces.count;) {
    const id = (k: number) => faces.getX(i + k);
    const same = (a: number, b: number) => welded[id(a)] === welded[id(b)];
    if (i + 11 < faces.count && same(1, 9) && same(4, 10) && same(2, 11)
      && same(5, 9) && same(7, 11) && same(8, 10)) {
      indices.push(id(6), id(8), id(7), id(3), id(5), id(4), id(0), id(2), id(1), id(10), id(9), id(11));
      i += 12;
    } else {
      indices.push(id(2), id(1), id(0));
      i += 3;
    }
  }
  return new THREE.Uint32BufferAttribute(indices, 1);
}

/** Retain the material lengths across the two working knuckles. The
 * surrounding skin pins the patch while the two distal pads follow their bones. */
export function bindBottomRelaySkin(model: HandModel, mesh: THREE.SkinnedMesh,
  welded: readonly number[], point: (offset: number) => THREE.Vector3) {
  const rotation = new THREE.Quaternion(), inverseMesh = mesh.getWorldQuaternion(new THREE.Quaternion()).invert();
  const anchors = (['pinky', 'ring'] as const).map(name => {
    const digit = model.fingers[name];
    const center = mesh.worldToLocal(digit.root.getWorldPosition(new THREE.Vector3()));
    const length = mesh.worldToLocal(digit.mid.getWorldPosition(new THREE.Vector3())).distanceTo(center);
    const orientation = (joint: THREE.Object3D) => joint.getWorldQuaternion(new THREE.Quaternion()).premultiply(inverseMesh).invert();
    return { digit, center, length, rootRest: orientation(digit.root), palmRest: orientation(digit.meta!),
      swing: new THREE.Quaternion(), pivot: new THREE.Vector3() };
  });
  const bones = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const [little, ring] = anchors;
  const mobility = new Map<number, number>();
  const pipMobility = new Map<number, number>();
  const littlePip = mesh.worldToLocal(little.digit.mid.getWorldPosition(new THREE.Vector3()));
  const littleDip = mesh.worldToLocal(little.digit.tip.getWorldPosition(new THREE.Vector3()));
  const distalMobility = new Map<number, number>();
  const distalAxis = littleDip.clone().sub(littlePip).normalize();
  const middleLength = littleDip.distanceTo(littlePip);
  const distalOffset = new THREE.Vector3();
  for (const id of new Set(welded)) {
    let influence = 0, support = 0, pinky = 0, distal = 0;
    for (let k = 0; k < 4; k++) {
      const name = mesh.skeleton.bones[bones.getComponent(id, k)].name;
      if (name.includes('distal') || name.endsWith('-tip')) distal += weights.getComponent(id, k);
      if (name.startsWith('pinky-')) pinky += weights.getComponent(id, k);
      if (name.startsWith('middle-')) support += weights.getComponent(id, k);
      if (name.startsWith('ring-') || name.startsWith('pinky-')) influence += weights.getComponent(id, k);
    }
    const position = point(3 * id);
    const pipDistance = position.distanceTo(littlePip) / little.length;
    distalOffset.subVectors(position, littleDip);
    const distanceToDip = distalOffset.length();
    const dipDistance = distanceToDip / little.length;
    // Let the skin on both sides of the distal hinge share tension. Taper to
    // zero along the distal phalanx before reaching the bearing pad and nail.
    const along = distalOffset.dot(distalAxis) / middleLength;
    const pinkyWeight = THREE.MathUtils.smoothstep(pinky, .45, .9);
    const hinge = pinkyWeight * THREE.MathUtils.smoothstep(pipDistance, .4, .72)
      * (1 - THREE.MathUtils.smoothstep(distanceToDip / middleLength, .55, 1.22))
      * (1 - THREE.MathUtils.smoothstep(along, .27, .72));
    if (hinge > .001) distalMobility.set(id, hinge);
    const jointDistance = Math.min(pipDistance, dipDistance + .46);
    const rootDistance = point(3 * id).distanceTo(little.center) / little.length;
    // Let the middle knuckle share load along both shafts, tapering towards
    // the seated finger base and the bearing pad.
    const pipWeight = pinkyWeight
      * THREE.MathUtils.lerp(.42, 1, THREE.MathUtils.smoothstep(rootDistance, .45, .9))
      * (1 - THREE.MathUtils.smoothstep(jointDistance, .4, 1.08))
      * (1 - THREE.MathUtils.smoothstep(distal, 0, .97));
    if (pipWeight > .001) pipMobility.set(id, pipWeight);
    if (influence < .01 || support > .35) continue;
    const radius = Math.min(...anchors.map(a => point(3 * id).distanceTo(a.center) / a.length));
    const weight = 1 - THREE.MathUtils.smoothstep(radius, .55, .85);
    if (weight) mobility.set(id, weight);
  }
  // Keep one continuous palm contour across the MCPs. Its boundary extends
  // along the proximal phalanges so the correction fades before the pads.
  const faces = relayFaces(model, mesh, welded);
  const fist = bindBottomRingFistSkin(mesh, ring.digit, welded, point, faces);
  const restCenter = little.center.clone().lerp(ring.center, .5);
  const restAcross = little.center.clone().sub(ring.center).normalize();
  const heldPatch: { offset: number; rest: THREE.Vector3; weight: number; supportAnchor: number; ringShaft: number; pinkyShaft: number }[] = [];
  const heldVertices = new Set(fist.offsets.map(offset => welded[offset / 3]));
  const support = model.fingers.middle;
  const supportRoot = mesh.worldToLocal(support.root.getWorldPosition(new THREE.Vector3()));
  const supportLength = mesh.worldToLocal(support.mid.getWorldPosition(new THREE.Vector3())).distanceTo(supportRoot);
  const palmCenter = mesh.worldToLocal(support.meta!.getWorldPosition(new THREE.Vector3())).lerp(supportRoot, .65);
  const ringAxis = mesh.worldToLocal(ring.digit.mid.getWorldPosition(new THREE.Vector3())).sub(ring.center).normalize();
  const pinkyAxis = mesh.worldToLocal(little.digit.mid.getWorldPosition(new THREE.Vector3())).sub(little.center).normalize();
  const offsetFromRoot = new THREE.Vector3();
  for (const [i, source] of welded.entries()) {
    const position = point(3 * i);
    const radius = Math.min(position.distanceTo(little.center) / little.length, position.distanceTo(ring.center) / ring.length);
    const weight = 1 - THREE.MathUtils.smoothstep(radius, .74, 1.4);
    const palmDistance = position.distanceTo(palmCenter) / supportLength;
    const knuckleDistance = position.distanceTo(supportRoot) / supportLength;
    const palm = .28 * (1 - THREE.MathUtils.smoothstep(palmDistance, .55, .89))
      * THREE.MathUtils.smoothstep(radius, .52, .85);
    const knuckle = .12 * (1 - THREE.MathUtils.smoothstep(knuckleDistance, .54, 1.14));
    // Both anchors restore the captured grip. Cover their full material
    // neighbourhood, including vertices outside the two working knuckles.
    const supportAnchor = 1 - (1 - palm) * (1 - knuckle);
    const along = offsetFromRoot.copy(position).sub(ring.center).dot(ringAxis) / ring.length;
    let pinkyInfluence = 0, ringInfluence = 0;
    for (let k = 0; k < 4; k++) {
      const bone = mesh.skeleton.bones[bones.getComponent(i, k)];
      if (bone.name.startsWith('pinky-')) pinkyInfluence += weights.getComponent(i, k);
      if (bone.name.startsWith('ring-')) ringInfluence += weights.getComponent(i, k);
    }
    const ringShaft = THREE.MathUtils.smoothstep(ringInfluence, .05, .75)
      * THREE.MathUtils.smoothstep(along, .27, .82) * THREE.MathUtils.smoothstep(radius, .22, .62);
    const pinkyAlong = offsetFromRoot.copy(position).sub(little.center).dot(pinkyAxis) / little.length;
    const pinkyShaft = THREE.MathUtils.smoothstep(pinkyAlong, .2, .95)
      * THREE.MathUtils.smootherstep(pinkyInfluence, .15, .85);
    if (weight > 0 || supportAnchor > 0) {
      heldPatch.push({ offset: 3 * i, rest: position.clone(), weight, supportAnchor, ringShaft, pinkyShaft });
      heldVertices.add(source);
    }
  }
  // When the second stroke loads the fingertip, the soft pad can flatten
  // against the rounded corner. Keep the plate and phalanges rigid.
  const padIds = new Set<number>();
  for (let i = 0; i < welded.length; i++) {
    let dominant = 0;
    for (let k = 1; k < 4; k++)
      if (weights.getComponent(i, k) > weights.getComponent(i, dominant)) dominant = k;
    const bone = mesh.skeleton.bones[bones.getComponent(i, dominant)].name;
    if (bone.startsWith('pinky-') && (bone.includes('distal') || bone.endsWith('-tip'))) padIds.add(welded[i]);
  }
  const padOffsets = welded.flatMap((id, i) => padIds.has(id) ? [3 * i] : []);
  const toCorner = new THREE.Matrix4(), fromCorner = new THREE.Matrix4(), cornerRotation = new THREE.Matrix4();
  const padPoint = new THREE.Vector3();
  function compressPad(posed: Float32Array, radians: number, load: number, backCorner: boolean) {
    const weight = load * THREE.MathUtils.smootherstep(radians, 1.35, 1.53)
      * (1 - THREE.MathUtils.smootherstep(radians, 2.04, 2.20));
    if (!weight || !model.group.parent) return;
    // Coordinates of the back corner slot when the incoming quarter begins. Remove
    // the rig's world transform so orbiting the view cannot move the contact.
    toCorner.copy(model.group.parent.matrixWorld).invert().multiply(mesh.matrixWorld);
    if (backCorner) toCorner.premultiply(cornerRotation.makeRotationX(-Math.PI / 2));
    toCorner.premultiply(cornerRotation.makeRotationY(model.side * (Math.PI / 2 - radians)));
    fromCorner.copy(toCorner).invert();
    for (const offset of padOffsets) {
      padPoint.fromArray(posed, offset).applyMatrix4(toCorner);
      const x = model.side * padPoint.x + SIZE, y = padPoint.y + SIZE, z = padPoint.z + SIZE;
      if (x > 0 || z > 0) continue;
      const half = SIZE / 2, bevel = SIZE * 3 / 64;
      const horizontal = Math.min(half + x, half + z, (2 * half - bevel + x + z) / 2);
      const rim = Math.min(half - Math.abs(y), 2 * half - bevel + x - Math.abs(y),
        2 * half - bevel + z - Math.abs(y), (3 * half - 2 * bevel + x + z - Math.abs(y)) / 2);
      const pressure = Math.min(SIZE * .045, Math.max(0, Math.min(horizontal, rim) + SIZE * .002)) * weight;
      if (pressure === 0) continue;
      padPoint.x -= model.side * pressure;
      padPoint.z -= pressure;
      padPoint.applyMatrix4(fromCorner).toArray(posed, offset);
    }
  }
  const center = new THREE.Vector3(), across = new THREE.Vector3(), turnedAcross = new THREE.Vector3();
  const littleTurn = new THREE.Quaternion(), shaftDirection = new THREE.Vector3();
  const palmTurn = new THREE.Quaternion(), align = new THREE.Quaternion();
  const seen = new Set<number>(), halo = new Set<number>();
  type MaterialEdge = { a: number; b: number; length: number; ma: number; mb: number };
  const edges: (MaterialEdge & { core: boolean })[] = [];
  const pipEdges: MaterialEdge[] = [], distalEdges: MaterialEdge[] = [];
  for (let i = 0; i < faces.count; i += 3) {
    const tri = [0, 1, 2].map(k => welded[faces.getX(i + k)]);
    if (tri.some(v => heldVertices.has(v) || mobility.has(v) || padIds.has(v) || pipMobility.has(v) || distalMobility.has(v)))
      for (const v of tri) halo.add(v);
    for (let k = 0; k < 3; k++) {
      const a = tri[k], b = tri[(k + 1) % 3];
      const key = Math.min(a, b) * welded.length + Math.max(a, b);
      if (a === b || seen.has(key)) continue;
      seen.add(key);
      const wa = mobility.get(a) ?? 0, wb = mobility.get(b) ?? 0;
      const pa = pipMobility.get(a) ?? 0, pb = pipMobility.get(b) ?? 0;
      const da = distalMobility.get(a) ?? 0, db = distalMobility.get(b) ?? 0;
      if (!(wa + wb) && !(pa && pb) && !(da + db)) continue;
      const edge = { a: 3 * a, b: 3 * b, length: point(3 * a).distanceTo(point(3 * b)) };
      if (da + db) {
        const total = Math.max(1, da + db);
        distalEdges.push({ ...edge, ma: da / total, mb: db / total });
      }
      if (wa + wb) edges.push({ ...edge, core: wa > .98 && wb > .98, ma: wa / (wa + wb), mb: wb / (wa + wb) });
      if (pa && pb) {
        const share = Math.min(pa, pb) / Math.max(1, pa + pb);
        pipEdges.push({ ...edge, ma: pa * share, mb: pb * share });
      }
    }
  }
  const offsets = welded.flatMap((id, i) => mobility.has(id) ? [3 * i] : []);
  const pipMask = Float32Array.from(welded, id => pipMobility.get(id) ?? 0);
  const pipVertices = Array.from(pipMobility, ([id, mobility]) => {
    const offset = 3 * id;
    const along = offsetFromRoot.copy(point(offset)).sub(little.center).dot(pinkyAxis) / little.length;
    const shaftBand = THREE.MathUtils.smoothstep(along, .45, .7) * (1 - THREE.MathUtils.smoothstep(along, .84, 1.05));
    const axialWeight = mobility * (1 - .45 * THREE.MathUtils.smoothstep(along, 1, 1.52));
    return { offset, mobility, shaftBand, axialWeight };
  });
  const bandWeight = pipVertices.reduce((sum, v) => sum + v.shaftBand * v.axialWeight, 0);
  const pipFold = new IndexSkinFold(faces, welded, pipMask, pipMask, new Map(pipVertices.map(v => [v.offset, v.mobility])));
  pipFold.capture(point, THREE.MathUtils.degToRad(4));
  const distalMask = Float32Array.from(welded, id => distalMobility.get(id) ?? 0);
  const distalWeights = new Map(Array.from(distalMobility, ([id, value]) => [id * 3, value]));
  const distalFold = new IndexSkinFold(faces, welded, distalMask, distalMask, distalWeights);
  distalFold.capture(point, THREE.MathUtils.degToRad(4.1));
  distalFold.captureGripArea(faces, [...welded], distalWeights, point, .91);
  const hingeOffsets = welded.flatMap((id, i) => pipMobility.has(id) || distalMobility.has(id) ? [3 * i] : []);
  const unloadedHinge = new Float32Array(3 * hingeOffsets.length);
  const hingeSeams = hingeOffsets.filter(offset => 3 * welded[offset / 3] !== offset);
  const normals = welded.flatMap((id, i) => halo.has(id) ? [3 * i] : []);
  edges.sort((a, b) => b.length - a.length);
  const interior = edges.filter(edge => edge.core);
  const target = new THREE.Vector3(), other = new THREE.Vector3();
  const shapes = offsets.map(offset => {
    const radial = anchors.map(a => point(offset).clone().sub(a.center));
    const side = radial[1].length() / anchors[1].length - radial[0].length() / little.length;
    return { radial, pinky: THREE.MathUtils.smoothstep(side, -.28, .28), weight: mobility.get(welded[offset / 3])! };
  });
  const before = new Float32Array(offsets.length * 3);
  const patchOffsets = [...new Set([...offsets, ...heldPatch.map(vertex => vertex.offset), ...fist.offsets, ...padOffsets, ...hingeOffsets])];
  function relaxEdges(posed: Float32Array, constraints: MaterialEdge[], lower: number, upper: number, weight = 1, transition = 0) {
    for (const { a, b, length, ma, mb } of constraints) {
      const dx = posed[b] - posed[a], dy = posed[b + 1] - posed[a + 1], dz = posed[b + 2] - posed[a + 2];
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance < 1e-7) continue;
      const target = THREE.MathUtils.clamp(distance, length * lower, length * upper);
      const excess = distance - target;
      if (!excess) continue;
      // A smooth onset avoids snapping when an edge crosses its length limit.
      const amount = transition ? Math.min(1, Math.abs(excess) / (length * transition)) : 1;
      const step = weight * excess * amount * (2 - amount) / distance;
      posed[a] += dx * step * ma; posed[b] -= dx * step * mb;
      posed[a + 1] += dy * step * ma; posed[b + 1] -= dy * step * mb;
      posed[a + 2] += dz * step * ma; posed[b + 2] -= dz * step * mb;
    }
  }
  function shaftBandPosition(posed: Float32Array) {
    let position = 0;
    for (const v of pipVertices) position += v.shaftBand * other.fromArray(posed, v.offset).dot(shaftDirection);
    return position;
  }
  function shiftShaftBand(posed: Float32Array, distance: number) {
    for (const v of pipVertices)
      other.fromArray(posed, v.offset).addScaledVector(shaftDirection, distance * v.axialWeight).toArray(posed, v.offset);
  }
  // Fit the skin around the PIP to its seated contour. Fit rotation and
  // translation only: the material reference never scales with the pose.
  function bindPinkyContour() {
    const samples = pipVertices.map(({ offset, mobility }) => {
      const rest = point(offset).clone();
      const radius = rest.distanceTo(littlePip) / little.length;
      const fit = mobility * (1 - THREE.MathUtils.smootherstep(radius, .5, 1));
      const free = THREE.MathUtils.smoothstep(rest.distanceTo(littleDip) / little.length, .35, .78)
        * THREE.MathUtils.smoothstep(rest.distanceTo(little.center) / little.length, .52, .85);
      return { offset, rest, fit, free, influence: fit * THREE.MathUtils.lerp(1, free, .66),
        neighborSum: 0, neighbors: 0 };
    });
    // Average the influence across the welded edges once in the resting
    // grip. The finger base and the bearing pad stay pinned at the boundary.
    const byOffset = new Map(samples.map(v => [v.offset, v]));
    for (const edge of pipEdges) {
      const a = byOffset.get(edge.a)!, b = byOffset.get(edge.b)!;
      a.neighborSum += b.influence;
      b.neighborSum += a.influence;
      a.neighbors++;
      b.neighbors++;
    }
    const patch = samples.filter(v => v.fit > 0);
    const total = patch.reduce((sum, v) => sum + v.fit, 0);
    const centroid = new THREE.Vector3();
    for (const v of patch) centroid.addScaledVector(v.rest, v.fit);
    if (total) centroid.divideScalar(total);
    for (const v of patch) {
      v.rest.sub(centroid);
      if (v.neighbors) v.influence = THREE.MathUtils.lerp(v.neighborSum / v.neighbors, v.influence, .25);
      v.influence *= 0.28 * THREE.MathUtils.smoothstep(v.free, 0, .4);
    }
    const middleRest = little.digit.mid.getWorldQuaternion(new THREE.Quaternion()).premultiply(inverseMesh).invert();
    const fitted = new THREE.Quaternion(), turn = new THREE.Quaternion();
    const torque = new THREE.Vector3(), lever = new THREE.Vector3();
    return (posed: Float32Array, weight: number) => {
      if (!total) return;
      little.digit.mid.getWorldQuaternion(turn).premultiply(inverseMesh).multiply(middleRest);
      fitted.slerpQuaternions(littleTurn, turn, .5);
      centroid.set(0, 0, 0);
      for (const v of patch) centroid.addScaledVector(other.fromArray(posed, v.offset), v.fit);
      centroid.divideScalar(total);
      // Start between the two phalanges and align the reference to the
      // current skin. Seeking or reversing starts from the same pose.
      for (let pass = 0; pass < 2; pass++) {
        torque.set(0, 0, 0);
        let alignment = 0;
        for (const v of patch) {
          other.fromArray(posed, v.offset).sub(centroid);
          lever.copy(v.rest).applyQuaternion(fitted).multiplyScalar(v.fit);
          alignment += lever.dot(other);
          torque.add(lever.cross(other));
        }
        torque.divideScalar(Math.abs(alignment) + 1e-12);
        const angle = torque.length();
        if (angle < 1e-7) break;
        fitted.premultiply(turn.setFromAxisAngle(torque.divideScalar(angle), angle));
      }
      for (const v of patch) {
        target.copy(v.rest).applyQuaternion(fitted).add(centroid);
        other.fromArray(posed, v.offset).lerp(target, weight * v.influence).toArray(posed, v.offset);
      }
    };
  }
  const restorePinkyContour = bindPinkyContour();
  function settleDistal(posed: Float32Array, weight: number, creaseRange: number) {
    relaxEdges(posed, distalEdges, 0, 1.099, weight, .06);
    distalFold.preserveKnuckleArea(posed, weight * .45);
    distalFold.apply(posed, weight * .56, 'proximal', 1, .05, creaseRange);
  }
  function settlePinkyHinge(posed: Float32Array, weight: number, radians: number) {
    const start = shaftBandPosition(posed);
    // Alternate material edge limits with the seated crease angles. Both
    // constraints start from the current pose, including during a reverse drag.
    // Spread the crease correction across the loaded knuckle. As the nail
    // lifts, ease the crease response as the joint opens.
    const strokeDegrees = THREE.MathUtils.radToDeg(radians) - 90;
    const opening = THREE.MathUtils.smootherstep(strokeDegrees, D2_BACK_CORNER_RELEASE, D2_BACK_CORNER_RELEASE + 12);
    // Engage near the pad-to-nail roll and fade as the unloaded distal joint opens.
    const nailLoad = THREE.MathUtils.smootherstep(strokeDegrees, 28, 40);
    const tension = nailLoad * (1 - THREE.MathUtils.smootherstep(strokeDegrees, 46, 69));
    const distalLoad = weight * THREE.MathUtils.lerp(tension, nailLoad, .25);
    const creaseRange = THREE.MathUtils.lerp(.17, .15, opening) - .08 * tension;
    // Tighten the material bounds under nail load, then relax both hinges together.
    const pipLimit = 1.12 - .03 * tension;
    const shaftCorrection = THREE.MathUtils.lerp(.08, .48, nailLoad) + .28 * tension;
    const sweeps = 9;
    for (let sweep = 0; sweep < sweeps; sweep++) {
      for (let i = 0; i < 4; i++) relaxEdges(posed, pipEdges, .82, pipLimit, weight, .085);
      pipFold.apply(posed, weight, 'proximal', 4, .10, creaseRange);
      relaxEdges(posed, pipEdges, .82, pipLimit, weight * .6, .085);
      if (distalLoad) settleDistal(posed, distalLoad, creaseRange);
      // Recenter the material band gradually so the crease can relax on
      // either side. Seat the band exactly on the final pass.
      const slide = (start - shaftBandPosition(posed)) / bandWeight;
      const correction = sweep === sweeps - 1 ? slide : slide * shaftCorrection;
      shiftShaftBand(posed, correction);
    }
    // The final axial correction can pull an edge taut again.
    relaxEdges(posed, pipEdges, .82, pipLimit, weight * .3, .085);
    pipFold.apply(posed, weight * .85, 'proximal', 3, .10, creaseRange);
    // Rebalance distal tension and triangle area after the shaft is seated.
    if (distalLoad) {
      for (let pass = 0; pass < sweeps; pass++) settleDistal(posed, distalLoad, creaseRange);
    }
    const seatedBand = shaftBandPosition(posed);
    // Restore more of the seated contour once the contact load is released.
    restorePinkyContour(posed, weight * (1 + .5 * opening));
    shiftShaftBand(posed, (seatedBand - shaftBandPosition(posed)) / bandWeight);
    pipFold.apply(posed, weight * .44, 'proximal', 2, .05, creaseRange);
    // As the middle contour rebounds, distribute its pull across the opening distal hinge.
    if (distalLoad) {
      for (let pass = 0; pass < 4; pass++) {
        relaxEdges(posed, distalEdges, 0, 1.13, distalLoad * .65, .05);
        distalFold.apply(posed, distalLoad * (.44 + .5 * opening), 'proximal', 1, .04, creaseRange);
      }
    }
    for (const offset of hingeSeams) {
      const source = 3 * welded[offset / 3];
      posed.copyWithin(offset, source, source + 3);
    }
  }
  function copySeams(posed: Float32Array) {
    for (const offset of offsets) {
      const source = 3 * welded[offset / 3];
      if (source !== offset) for (let k = 0; k < 3; k++) posed[offset + k] = posed[source + k];
    }
  }
  return { offsets: patchOffsets, normals, apply(posed: Float32Array, load: number, ringHold: number, radians?: number, backCorner = false) {
    for (let j = 0; j < offsets.length; j++)
      for (let k = 0; k < 3; k++) before[3 * j + k] = posed[offsets[j] + k];
    mesh.getWorldQuaternion(inverseMesh).invert();
    for (const a of anchors) {
      mesh.worldToLocal(a.digit.root.getWorldPosition(a.pivot));
      a.digit.meta!.getWorldQuaternion(a.swing).premultiply(inverseMesh).multiply(a.palmRest);
    }
    // Start from the grip shape rotated around each fixed MCP. Share the web
    // between both pivots, then relax its measured material edge lengths.
    for (const [j, shape] of shapes.entries()) {
      const id = offsets[j];
      target.copy(shape.radial[1]).applyQuaternion(anchors[1].swing).add(anchors[1].pivot);
      other.copy(shape.radial[0]).applyQuaternion(anchors[0].swing).add(anchors[0].pivot);
      target.lerp(other, shape.pinky);
      for (let k = 0; k < 3; k++) posed[id + k] = THREE.MathUtils.lerp(posed[id + k], target.getComponent(k), shape.weight);
    }
    for (let pass = 0; pass < 72; pass++) relaxEdges(posed, pass < 16 ? edges : interior, .94, 1.06);
    copySeams(posed);
    for (let j = 0; j < offsets.length; j++)
      for (let k = 0; k < 3; k++) {
        const i = offsets[j] + k;
        posed[i] = THREE.MathUtils.lerp(before[3 * j + k], posed[i], load * shapes[j].weight);
      }
    // The web follows only the seated metacarpals. Flex the skin along the
    // ring's proximal shaft about its own MCP while the first stroke is loaded.
    center.copy(little.pivot).lerp(ring.pivot, .5);
    across.subVectors(little.pivot, ring.pivot).normalize();
    palmTurn.copy(little.swing).slerp(ring.swing, .5);
    turnedAcross.copy(restAcross).applyQuaternion(palmTurn);
    palmTurn.premultiply(align.setFromUnitVectors(turnedAcross, across));
    little.digit.root.getWorldQuaternion(littleTurn).premultiply(inverseMesh).multiply(little.rootRest);
    shaftDirection.copy(pinkyAxis).applyQuaternion(littleTurn);
    const phalanx = ring.digit.root.getWorldQuaternion(rotation).premultiply(inverseMesh).multiply(ring.rootRest);
    const pinkyLoad = radians === undefined ? 0 : THREE.MathUtils.smootherstep(radians, Math.PI / 2, 2 * Math.PI / 3);
    for (const vertex of heldPatch) {
      target.copy(vertex.rest).sub(restCenter).applyQuaternion(palmTurn).add(center).lerp(vertex.rest, .4);
      other.copy(vertex.rest).sub(ring.center).applyQuaternion(phalanx).add(ring.pivot);
      target.lerp(other, .4 * vertex.ringShaft * (1 - ringHold));
      if (vertex.pinkyShaft && pinkyLoad) {
        // Carry the skin across the shaft as the PIP flexes. Limit sliding
        // along the shaft so the palm-side web stays seated at the MCP.
        other.copy(vertex.rest).sub(little.center).applyQuaternion(littleTurn).add(little.pivot).sub(target);
        other.addScaledVector(shaftDirection, -.5 * other.dot(shaftDirection));
        target.addScaledVector(other, .5 * vertex.pinkyShaft * pinkyLoad);
      }
      // As the little finger loads, let its shaft skin follow the bent
      // phalanx while the web stays anchored between the knuckles.
      const weight = load * vertex.weight * (1 - .2 * vertex.pinkyShaft * pinkyLoad);
      for (let k = 0; k < 3; k++) {
        const i = vertex.offset + k;
        const carried = THREE.MathUtils.lerp(posed[i], target.getComponent(k), weight);
        posed[i] = THREE.MathUtils.lerp(carried, vertex.rest.getComponent(k), load * vertex.supportAnchor);
      }
    }
    fist.apply(posed, load * THREE.MathUtils.lerp(.45, 1, ringHold));
    // Carrying the web and folding the ring can compress an already relaxed
    // knuckle. Enforce its material lengths on the final, loaded surface.
    for (let pass = 0; pass < 12; pass++) relaxEdges(posed, interior, 0.88, 1.15);
    copySeams(posed);
    if (radians !== undefined) {
      // Fade the solved displacement, keeping the edge and crease constraints effective
      // while the joint opens. Both surfaces come from this pose, including on seek.
      const recovery = THREE.MathUtils.smootherstep(THREE.MathUtils.radToDeg(radians) - 90,
        D2_BACK_CORNER_RELEASE + 10, 82);
      const pipLoad = pinkyLoad * load;
      if (pipLoad && bandWeight && recovery < 1) {
        if (recovery > 0) {
          for (let i = 0; i < hingeOffsets.length; i++)
            other.fromArray(posed, hingeOffsets[i]).toArray(unloadedHinge, i * 3);
        }
        settlePinkyHinge(posed, pipLoad, radians);
        if (recovery > 0) {
          const release = recovery * (.22 + .78 * recovery);
          for (let i = 0; i < hingeOffsets.length; i++) {
            const offset = hingeOffsets[i];
            other.fromArray(posed, offset).lerp(target.fromArray(unloadedHinge, i * 3), release).toArray(posed, offset);
          }
        }
      }
      compressPad(posed, radians, load, backCorner);
    }
  } };
}
