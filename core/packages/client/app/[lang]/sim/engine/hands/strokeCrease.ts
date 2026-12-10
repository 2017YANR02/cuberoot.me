import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D, type SkinnedMesh } from 'three';
import type { HandModel } from './handModel';
import { IndexSkinFold } from './indexSkinFold';
import { bindWideFrontNailWeb } from './wideFrontNailWeb';

export type CreaseRegion = 'web' | 'ring' | 'index' | 'frontWeb';

/** Fit local crease limits in the flexed home grip. Distal contact pads are pinned. */
export function bindStrokeCrease(model: HandModel, mesh: SkinnedMesh, welded: number[],
  point: (offset: number) => Vector3, region: CreaseRegion) {
  const seatedWeb = region === 'frontWeb';
  const web = seatedWeb || region === 'web';
  const local = (bone: Object3D) => mesh.worldToLocal(bone.getWorldPosition(new Vector3()));
  const finger = model.fingers[web ? 'index' : region];
  const origin = local(finger.meta!), axis = local(finger.root).sub(origin);
  const length = axis.length();
  axis.normalize();
  const across = local(model.fingers.thumb.mid).sub(origin);
  across.addScaledVector(axis, -across.dot(axis)).normalize();
  const normal = axis.clone().cross(across), delta = new Vector3();
  const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const mask = new Float32Array(welded.length), mobile = new Map<number, number>();
  const palmAnchors = new Map<number, { grip: Vector3; bind?: Vector3; weight: number }>();
  // Locate the bending skin in the captured grip. A spatial falloff keeps
  // the material between a knuckle and the palm continuous.
  const relayJoints = seatedWeb ? [model.fingers.index, model.fingers.middle].flatMap(f => {
    const root = local(f.root), mid = local(f.mid), length = root.distanceTo(mid);
    return [root, mid].map(center => ({ center, length }));
  }) : [];
  const relayMask = seatedWeb ? new Float32Array(welded.length) : undefined;
  const relayMobility = new Map<number, number>();
  const middleBase = local(model.fingers.middle.root), ringBase = local(model.fingers.ring.root);
  const webCenter = ringBase.clone().lerp(middleBase, .5);
  const webRadius = .92 * local(model.fingers.middle.mid).distanceTo(middleBase);
  const webMove = seatedWeb ? new Float32Array(welded.length) : undefined;
  const webEdges: { a: number; b: number; rest: number; share: number }[] = [];
  const supportSkin = new Map<number, { bind: Vector3; weight: number }>();
  const shape = mesh.geometry.getAttribute('position');
  const tip = local(finger.tip);
  const tipAxis = mesh.worldToLocal(finger.tip.localToWorld(finger.tipOffset?.clone() ?? new Vector3(finger.segLens[2], 0, 0))).sub(tip);
  const tipLength = Math.max(tipAxis.length(), 1e-8);
  const direction = tipAxis.clone().divideScalar(tipLength * tipLength);
  for (let i = 0; i < welded.length; i++) {
    if (welded[i] !== i) continue;
    const p = point(3 * i);
    let amount = 0, distal = 0, thumb = 0, support = 0, working = 0;
    for (let j = 0; j < 4; j++) {
      const name = mesh.skeleton.bones[indices.getComponent(i, j)].name;
      const w = weights.getComponent(i, j);
      if (seatedWeb && name.startsWith('thumb-')) thumb += w;
      if (seatedWeb && (name.startsWith('ring-') || name.startsWith('pinky-'))) support += w;
      if (seatedWeb && (name.startsWith('index-') || name.startsWith('middle-'))) working += w;
      if (name.startsWith(region + '-')) amount += w;
      if (name.includes('distal') || name.endsWith('-tip')) distal += w;
    }
    if (web) {
      delta.subVectors(p, origin).divideScalar(length);
      const x = delta.dot(axis), y = delta.dot(across), z = Math.abs(delta.dot(normal));
      amount = MathUtils.smoothstep(x, -.08, .16) * (1 - MathUtils.smoothstep(x, .98, 1.22))
        * MathUtils.smoothstep(y, -.16, .035) * (1 - MathUtils.smoothstep(y, .8, 1.03))
        * (1 - MathUtils.smoothstep(z, .65, .85)) * (1 - MathUtils.smoothstep(distal, seatedWeb ? .12 : 0, seatedWeb ? .45 : .15));
      if (seatedWeb) {
        if (working && relayMask) {
          let distance = Infinity;
          for (const joint of relayJoints) distance = Math.min(distance, p.distanceTo(joint.center) / joint.length);
          const weight = (1 - MathUtils.smootherstep(distance, .52, .86)) * MathUtils.smootherstep(working, .1, .75)
            * (1 - MathUtils.smootherstep(distal, .25, .70));
          if (weight) { relayMask[i] = weight; relayMobility.set(3 * i, weight); }
        }
        // Keep the grip shape on the two bracing digits. The weight tapers
        // through the shared web; their bones still carry the skin during a regrip.
        const supportWeight = MathUtils.smootherstep(support, .52, .8) * (1 - MathUtils.smootherstep(working, .06, .25));
        if (supportWeight) supportSkin.set(i, { bind: new Vector3().fromBufferAttribute(shape, i), weight: supportWeight });
        if (webMove) webMove[i] = (1 - MathUtils.smoothstep(p.distanceTo(webCenter) / webRadius, .82, 1.4))
          * (1 - supportWeight) * (1 - MathUtils.smoothstep(distal, .02, .4));
        // The saddle runs diagonally from the thumb base toward the index.
        // Beyond it the skin belongs to the moving knuckle. Feather in that
        // direction, including on the back of the hand.
        const saddle = amount * (1 - MathUtils.smoothstep(x - .85 * y, .40, .99));
        const weight = Math.max(MathUtils.smoothstep(thumb, .05, .25), saddle);
        if (weight > .001) palmAnchors.set(i, { grip: p.clone(), bind: thumb > 0 ? new Vector3().fromBufferAttribute(shape, i) : undefined, weight });
      }
    } else {
      const along = delta.subVectors(p, tip).dot(direction);
      amount *= 1 - MathUtils.smoothstep(along, .04, .37);
      if (region === 'ring') amount *= MathUtils.smoothstep(along, -.86, -.46);
      if (finger.tip.worldToLocal(mesh.localToWorld(p.clone())).z >= 0) {
        // On M′ the loaded pad stays pinned, but the skin crossing the distal
        // hinge needs a continuous weight on both sides of the crease.
        if (region === 'ring') amount *= 1 - MathUtils.smoothstep(along, .12, .36);
        else if (distal >= .5) amount = 0;
      }
    }

    if (amount > .001) { mask[i] = amount; mobile.set(3 * i, amount); }
  }
  const faces = mesh.geometry.index!, fold = new IndexSkinFold(faces, welded, mask, mask, mobile);
  const relayFold = relayMask && new IndexSkinFold(faces, welded, relayMask, relayMask, relayMobility);
  relayFold?.capture(point, MathUtils.degToRad(24));
  relayFold?.captureGripArea(faces, welded, relayMobility, point, .45);
  fold.capture(point, Math.PI / 5);
  fold.captureGripArea(faces, welded, mobile, point, .46);
  const neighbors = new Map<number, Set<number>>();
  const normals = new Set<number>();
  for (let i = 0; i < faces.count; i += 3) {
    const ids = [0, 1, 2].map(k => welded[faces.getX(i + k)]);
    for (let k = 0; k < 3; k++) {
      const v = ids[k];
      const j = ids[(k + 1) % 3];
      if (webMove && v < j && webMove[v] + webMove[j] > 0) {
        webEdges.push({ a: 3 * v, b: 3 * j, rest: point(3 * v).distanceTo(point(3 * j)),
          share: webMove[v] / (webMove[v] + webMove[j]) });
      }
      if (!mask[v]) continue;
      if (!neighbors.has(v)) neighbors.set(v, new Set());
      neighbors.get(v)!.add(ids[(k + 1) % 3]).add(ids[(k + 2) % 3]);
    }
    if (ids.some(v => mask[v] || palmAnchors.has(v) || supportSkin.has(v) || relayMask?.[v] || webMove?.[v])) ids.forEach(v => normals.add(v));
  }
  const positions: number[] = [], normalOffsets: number[] = [];
  const duplicates: number[] = [];
  welded.forEach((source, i) => {
    if (mask[source] || palmAnchors.has(source) || supportSkin.has(source) || relayMask?.[source] || webMove?.[source]) {
      positions.push(3 * i);
      if (i !== source) duplicates.push(3 * i, 3 * source);
    }
    if (normals.has(source)) normalOffsets.push(3 * i);
  });
  if (seatedWeb) {
    // Limit changes to the skin spanning the thumb IP joint. The distal pad
    // and nail retain their calibrated contact throughout the back-wide turn.
    const thumb = model.fingers.thumb;
    const hinge = local(thumb.tip);
    const tipOffset = thumb.tipOffset?.clone() ?? new Vector3(thumb.segLens[2], 0, 0);
    const tipDirection = mesh.worldToLocal(thumb.tip.localToWorld(tipOffset)).sub(hinge);
    const distalLength = tipDirection.length();
    tipDirection.normalize();
    const thumbMask = new Float32Array(welded.length);
    const thumbMobility = new Map<number, number>();
    for (const [i, anchor] of palmAnchors) {
      if (!anchor.bind) continue;
      delta.subVectors(point(3 * i), hinge).divideScalar(distalLength);
      const weight = (1 - MathUtils.smoothstep(Math.abs(delta.dot(tipDirection)), .30, .57))
        * (1 - MathUtils.smoothstep(delta.length(), .85, 1.2));
      if (!weight) continue;
      thumbMask[i] = weight;
      thumbMobility.set(3 * i, weight);
    }
    const thumbFold = new IndexSkinFold(faces, welded, thumbMask, thumbMask, thumbMobility);
    thumbFold.capture(point, MathUtils.degToRad(10));
    thumbFold.captureGripArea(faces, welded, thumbMobility, point, .83);

    const knuckle = local(finger.root);
    // Fit the moving side to the index MCP first. Restore the seated thumb
    // and the saddle last so crease correction cannot drag them off the grip.
    const current = new Vector3(), target = new Vector3(), pivot = new Vector3();
    const material = Array.from(mobile, ([offset, weight]) => ({
      offset, weight, radial: point(offset).clone().sub(knuckle),
      follow: MathUtils.smoothstep(delta.subVectors(point(offset), origin).dot(axis) / length, .62, 1.10),
    }));
    const meshInverse = mesh.getWorldQuaternion(new Quaternion()).invert();
    const gripInverse = finger.root.getWorldQuaternion(new Quaternion()).premultiply(meshInverse).invert();
    const knuckleTurn = new Quaternion(), skinTurn = new Quaternion();
    // After correcting folds on the feathered border, restore the lengths
    // of fully supported interior edges without moving the contact pads.
    const edges = Array.from(neighbors).flatMap(([i, adjacent]) =>
      Array.from(adjacent).filter(j => i < j || !mask[j]).map(j => {
        const rest = point(3 * i).distanceTo(point(3 * j));
        return { a: 3 * i, b: 3 * j, minLength: rest * .45,
          maxLength: Math.min(mask[i], mask[j]) > .99 ? rest * 1.001 : Infinity,
          share: mask[i] / (mask[i] + mask[j]) };
      }));
    return { positions, normals: normalOffsets, fold, apply(posed: Float32Array, load: number, carry = 0, follow = 0, seatedThumb = false, backThumbSeat = 0) {
      mesh.worldToLocal(finger.root.getWorldPosition(pivot));
      pivot.lerp(knuckle, 1 - carry);
      if (follow) {
        mesh.getWorldQuaternion(meshInverse).invert();
        finger.root.getWorldQuaternion(knuckleTurn).premultiply(meshInverse).multiply(gripInverse);
      }
      for (const v of material) {
        target.copy(v.radial);
        // The finger side rolls with the loaded knuckle, fading toward the seated saddle.
        if (follow && v.follow) target.applyQuaternion(skinTurn.identity().slerp(knuckleTurn, follow * v.follow));
        target.add(pivot);
        delta.fromArray(posed, v.offset).lerp(target, v.weight * load).toArray(posed, v.offset);
      }
      fold.apply(posed, load, 'proximal', 5, .1);
      for (let pass = 0; pass < 8; pass++) for (const edge of edges) {
        target.fromArray(posed, edge.a);
        current.fromArray(posed, edge.b);
        delta.subVectors(current, target);
        const length = delta.length();
        if (length < 1e-10 || length >= edge.minLength && length <= edge.maxLength) continue;
        delta.multiplyScalar(load * (1 - MathUtils.clamp(length, edge.minLength, edge.maxLength) / length));
        target.addScaledVector(delta, edge.share).toArray(posed, edge.a);
        current.addScaledVector(delta, edge.share - 1).toArray(posed, edge.b);
      }
      for (const [i, anchor] of supportSkin) {
        mesh.applyBoneTransform(i, target.copy(anchor.bind));
        delta.fromArray(posed, 3 * i).lerp(target, anchor.weight * load).toArray(posed, 3 * i);
      }
      // Preserve the inside of the bend as well as the angle between faces.
      // Alternating the two constraints avoids flattening one triangle to soften its neighbour.
      for (let pass = 0; pass < 3; pass++) {
        relayFold?.preserveKnuckleArea(posed, load);
        relayFold?.apply(posed, load, 'proximal', 2, .045);
        // Spread the pull on the shared web before it reaches a bracing digit.
        for (let sweep = 0; sweep < 15; sweep++) for (const edge of webEdges) {
          target.fromArray(posed, edge.a);
          current.fromArray(posed, edge.b);
          delta.subVectors(current, target);
          const length = delta.length(), limit = 2.15 * edge.rest;
          if (length < 1e-9 || length <= limit) continue;
          delta.multiplyScalar(load * (1 - limit / length));
          target.addScaledVector(delta, edge.share).toArray(posed, edge.a);
          current.addScaledVector(delta, edge.share - 1).toArray(posed, edge.b);
        }
      }
      // Settle any remaining crease at the middle MCP after distributing web tension.
      relayFold?.apply(posed, load, 'proximal', 3, .05);
      for (const [i, anchor] of palmAnchors) {
        // A rear-row thumb seat moves the pad away from its entry-grip position.
        const seat = seatedThumb && anchor.bind ? mesh.applyBoneTransform(i, target.copy(anchor.bind)) : anchor.grip;
        delta.fromArray(posed, 3 * i).lerp(seat, anchor.weight * load).toArray(posed, 3 * i);
      }
      if (backThumbSeat > 0) {
        thumbFold.preserveKnuckleArea(posed, backThumbSeat);
        thumbFold.apply(posed, backThumbSeat, 'proximal', 8, .07);
      }
      for (let i = 0; i < duplicates.length; i += 2) {
        const dest = duplicates[i], src = duplicates[i + 1];
        posed.copyWithin(dest, src, src + 3);
      }
    } };
  }
  // Transport the local curvature with its owning bone before limiting fold angles.
  // A dihedral correction alone can settle on the wrong side of a flattened face.
  const toMesh = mesh.getWorldQuaternion(new Quaternion()).invert();
  const bones = new Map<Object3D, { inverseRest: Quaternion; turn: Quaternion }>();
  const rings = Array.from(neighbors, ([vertex, adjacent]) => {
    let k = 0;
    for (let j = 1; j < 4; j++) if (weights.getComponent(vertex, j) > weights.getComponent(vertex, k)) k = j;
    const bone = mesh.skeleton.bones[indices.getComponent(vertex, k)];
    if (!bones.has(bone)) bones.set(bone, { inverseRest: bone.getWorldQuaternion(new Quaternion()).premultiply(toMesh).invert(), turn: new Quaternion() });
    const offsets = Array.from(adjacent, v => 3 * v);
    const rest = point(3 * vertex).clone();
    for (const j of offsets) rest.addScaledVector(point(j), -1 / offsets.length);
    return { offset: 3 * vertex, offsets, pose: bones.get(bone)!, rest, curvature: new Vector3(), weight: mask[vertex] };
  });
  const sweeps = region === 'web' ? 12 : 10;
  // Carry the flexed reference surface on both sides of a hinge. At the web,
  // interpolate between the index metacarpal and the base of the thumb.
  const joint = region === 'ring' ? finger.tip : finger.mid;
  const jointPoint = local(joint);
  const jointAxis = (region === 'ring' ? tipAxis.clone() : tip.clone().sub(jointPoint)).normalize();
  const first = region === 'web' ? finger.meta! : region === 'ring' ? finger.mid : finger.root;
  const second = region === 'web' ? model.fingers.thumb.root : joint;
  const restFrame = (bone: Object3D) => bone.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const firstRest = restFrame(first), secondRest = restFrame(second);
  const toFirst = new Matrix4(), toSecond = new Matrix4(), inverseMesh = new Matrix4();
  const anchors = rings.map(r => {
    const p = point(r.offset);
    const t = region === 'web' ? MathUtils.smoothstep(delta.subVectors(p, origin).dot(across) / length, .35, 1.12)
      : MathUtils.smoothstep(delta.subVectors(p, jointPoint).dot(jointAxis) / length, -.21, .27);
    const along = delta.subVectors(p, tip).dot(direction);
    const hingeWeight = region === 'ring' ? MathUtils.smoothstep(along, -.48, -.1) * (1 - MathUtils.smoothstep(along, .15, .36)) : 0;
    return { offset: r.offset, rest: p.clone(), t, hingeWeight, weight: r.weight * (region === 'web' ? .25 : 1) };
  });
  const center = new Vector3(), target = new Vector3();
  const settleWideNailWeb = region === 'web' ? bindWideFrontNailWeb(mesh, finger.meta!, welded, mobile, neighbors, point) : undefined;
  return { positions, normals: normalOffsets, fold, settleWideNailWeb, apply(posed: Float32Array, load: number) {
    inverseMesh.copy(mesh.matrixWorld).invert();
    toFirst.copy(inverseMesh).multiply(first.matrixWorld).multiply(firstRest);
    toSecond.copy(inverseMesh).multiply(second.matrixWorld).multiply(secondRest);
    for (const v of anchors) {
      target.copy(v.rest).applyMatrix4(toFirst).lerp(center.copy(v.rest).applyMatrix4(toSecond), v.t);
      delta.fromArray(posed, v.offset).lerp(target, v.weight * load).toArray(posed, v.offset);
    }
    mesh.getWorldQuaternion(toMesh).invert();
    for (const [bone, pose] of bones) bone.getWorldQuaternion(pose.turn).premultiply(toMesh).multiply(pose.inverseRest);
    for (const r of rings) r.curvature.copy(r.rest).applyQuaternion(r.pose.turn);
    for (let pass = 0; pass < sweeps; pass++) for (const r of rings) {
      center.set(0, 0, 0);
      for (const j of r.offsets) center.add(delta.fromArray(posed, j));
      center.multiplyScalar(1 / r.offsets.length).add(r.curvature);
      delta.fromArray(posed, r.offset).lerp(center, .6 * r.weight * load).toArray(posed, r.offset);
    }
    for (let i = 0; i < 3; i++) {
      fold.preserveKnuckleArea(posed, load);
      fold.apply(posed, load, 'proximal', region === 'ring' ? 16 : 5, region === 'ring' ? .18 : .10);
    }
    // Carry the short band straddling the DIP with both phalanges. A common
    // transform across the hinge keeps neighbouring skin triangles from folding over.
    if (region === 'ring') for (const v of anchors) {
      if (!v.hingeWeight) continue;
      target.copy(v.rest).applyMatrix4(toFirst).lerp(center.copy(v.rest).applyMatrix4(toSecond), .5);
      delta.fromArray(posed, v.offset).lerp(target, v.hingeWeight * load).toArray(posed, v.offset);
    }
    for (let i = 0; i < duplicates.length; i += 2) {
      const dest = duplicates[i], source = duplicates[i + 1];
      posed.copyWithin(dest, source, source + 3);
    }
  } };
}
