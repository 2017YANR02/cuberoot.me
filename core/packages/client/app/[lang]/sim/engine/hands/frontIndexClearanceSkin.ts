import { MathUtils, Quaternion, Vector3, type Object3D, type SkinnedMesh } from 'three';
import type { FingerJoints } from './handModel';

/** Carry the unloaded index flesh with the two bones meeting at each hinge.
 * All material offsets and bone rotations are measured in the same resting grip. */
export function bindFrontIndexClearance(mesh: SkinnedMesh, finger: FingerJoints, offsets: number[],
  point: (offset: number) => Vector3, thumbKnuckle: Object3D, neighborsByOffset: ReadonlyMap<number, number[]>) {
  const joints = [finger.root, finger.mid, finger.tip];
  const centers = joints.map(bone => mesh.worldToLocal(bone.getWorldPosition(new Vector3())));
  const tip = finger.tipOffset?.clone() ?? new Vector3(finger.segLens[2], 0, 0);
  centers.push(mesh.worldToLocal(finger.tip.localToWorld(tip)));
  const axes = centers.slice(1).map((center, i) => center.clone().sub(centers[i]));
  const lengths = axes.map(axis => axis.length());
  axes.forEach(axis => axis.normalize());
  const distances = [0, lengths[0], lengths[0] + lengths[1]];
  const toMesh = mesh.getWorldQuaternion(new Quaternion()).invert();
  const hinges = joints.map(child => {
    const parent = child.parent!;
    return {
      parent, child, pivot: new Vector3(), parentTurn: new Quaternion(), childTurn: new Quaternion(),
      parentRest: parent.getWorldQuaternion(new Quaternion()).premultiply(toMesh).invert(),
      childRest: child.getWorldQuaternion(new Quaternion()).premultiply(toMesh).invert(),
    };
  });
  const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  type Sample = { offset: number; radial: Vector3; normal: Vector3; radius: number; hinge: number; bend: number; weight: number };
  const samples: Sample[] = [];
  const delta = new Vector3(), nearest = new Vector3();
  const palm = finger.meta;
  const palmBase = palm && mesh.worldToLocal(palm.getWorldPosition(new Vector3()));
  const palmAxis = palmBase && centers[0].clone().sub(palmBase);
  const palmLength = palmAxis?.length() ?? 0;
  palmAxis?.normalize();
  const palmWall: { offset: number; normal: Vector3; radius: number; weight: number }[] = [];
  const across = mesh.worldToLocal(thumbKnuckle.getWorldPosition(new Vector3()));
  if (palmBase && palmAxis) {
    across.sub(palmBase);
    across.addScaledVector(palmAxis, -across.dot(palmAxis)).normalize();
  }
  const webRings: { offset: number; neighbors: number[]; rest: Vector3; posed: Vector3; follow: number; weight: number }[] = [];
  for (const offset of offsets) {
    const vertex = offset / 3, material = point(offset);
    let indexWeight = 0, otherWeight = 0;
    for (let i = 0; i < 4; i++) {
      const name = mesh.skeleton.bones[indices.getComponent(vertex, i)].name;
      if (name.startsWith('index-')) indexWeight += weights.getComponent(vertex, i);
      else if (name.includes('finger-phalanx')) otherWeight += weights.getComponent(vertex, i);
    }
    const web = 1 - MathUtils.smootherstep(material.distanceTo(centers[0]) / lengths[0], .55, 1.22);
    const influence = Math.max(web, MathUtils.smoothstep(indexWeight, .005, .45))
      * (1 - MathUtils.smootherstep(otherWeight, .18, .75));
    if (palmBase && palmAxis && palmLength > 0) {
      const radial = delta.subVectors(material, palmBase);
      const along = radial.dot(palmAxis);
      radial.addScaledVector(palmAxis, -along);
      const radius = radial.length();
      // The first web joins the index metacarpal to the thumb. Capture the
      // tissue curvature on welded rings, fading out before either finger pad.
      const x = along / palmLength, y = radial.dot(across) / palmLength;
      const webWeight = MathUtils.smootherstep(x, .12, .44) * (1 - MathUtils.smootherstep(x, .86, 1.18))
        * MathUtils.smootherstep(y, -.10, .09) * (1 - MathUtils.smootherstep(y, .47, .76))
        * (1 - MathUtils.smootherstep(radius / palmLength, .47, .72))
        * (1 - MathUtils.smootherstep(otherWeight, .05, .45));
      const neighbors = neighborsByOffset.get(offset);
      if (webWeight && neighbors?.length) {
        const rest = material.clone();
        for (const j of neighbors) rest.addScaledVector(point(j), -1 / neighbors.length);
        webRings.push({ offset, neighbors, rest, posed: new Vector3(),
          follow: 1 - MathUtils.smoothstep(y, -.06, .65), weight: webWeight });
      }
      const wall = MathUtils.smootherstep(along / palmLength, .12, .36)
        * (1 - MathUtils.smootherstep(along / palmLength, .82, 1.04))
        * (1 - MathUtils.smootherstep(radius / palmLength, .48, .75))
        * (1 - MathUtils.smootherstep(otherWeight, .12, .5));
      if (wall && radius) palmWall.push({ offset, normal: radial.clone().normalize(), radius, weight: wall });
    }
    if (!influence) continue;
    // Distance along the resting finger lets a whole cross-section bend together.
    let closest = Infinity, along = 0;
    for (let i = 0; i < joints.length; i++) {
      const projection = delta.subVectors(material, centers[i]).dot(axes[i]);
      const t = MathUtils.clamp(projection, i === 0 ? -lengths[0] : 0, lengths[i]);
      const distance = nearest.copy(centers[i]).addScaledVector(axes[i], t).distanceToSquared(material);
      if (distance < closest) { closest = distance; along = distances[i] + t; }
    }
    const hinge = along < lengths[0] / 2 ? 0 : along < distances[1] + lengths[1] / 2 ? 1 : 2;
    const halfWidth = .48 * lengths[hinge];
    const bend = MathUtils.smoothstep(along - distances[hinge], -halfWidth, halfWidth);
    const weight = influence * (1 - MathUtils.smoothstep((along - distances[2]) / lengths[2], .15, .72));
    if (weight) {
      const radial = material.clone().sub(centers[hinge]);
      const normal = radial.clone().addScaledVector(axes[hinge], -radial.dot(axes[hinge]));
      const radius = normal.length();
      samples.push({ offset, radial, normal: normal.normalize(), radius, hinge, bend, weight });
    }
  }
  const rotation = new Quaternion(), facing = new Vector3();
  const apply = (positions: Float32Array, clearance: number, preserveThickness = false, webRelease = 0) => {
    mesh.getWorldQuaternion(toMesh).invert();
    for (const h of hinges) {
      h.parent.getWorldQuaternion(h.parentTurn).premultiply(toMesh).multiply(h.parentRest);
      h.child.getWorldQuaternion(h.childTurn).premultiply(toMesh).multiply(h.childRest);
      mesh.worldToLocal(h.child.getWorldPosition(h.pivot));
    }
    if (preserveThickness) {
      const mcp = hinges[0];
      for (const { offset, normal, radius, weight } of palmWall) {
        facing.copy(normal).applyQuaternion(mcp.parentTurn);
        delta.fromArray(positions, offset);
        const thickness = nearest.subVectors(delta, mcp.pivot).dot(facing);
        // Keep the palmar web on its original side of the metacarpal.
        const deficit = .34 * radius - thickness;
        if (deficit > 0) delta.addScaledVector(facing, clearance * weight * deficit).toArray(positions, offset);
      }
    }
    for (const { offset, radial, normal, radius, hinge, bend, weight } of samples) {
      if (preserveThickness && hinge !== 0) continue;
      const h = hinges[hinge];
      rotation.slerpQuaternions(h.parentTurn, h.childTurn, bend);
      nearest.copy(radial).applyQuaternion(rotation).add(h.pivot);
      delta.fromArray(positions, offset);
      if (preserveThickness) {
        facing.copy(normal).applyQuaternion(rotation);
        // Leave a core around the proximal phalanx when the shared web folds inward.
        const loss = nearest.sub(delta).dot(facing) - .68 * radius;
        if (loss > 0) delta.addScaledVector(facing, weight * clearance * loss).toArray(positions, offset);
      } else {
        delta.lerp(nearest, weight * clearance).toArray(positions, offset);
      }
    }
    if (webRelease > 0) {
      for (const ring of webRings) {
        rotation.identity().slerp(hinges[0].parentTurn, ring.follow);
        ring.posed.copy(ring.rest).applyQuaternion(rotation);
      }
      for (let pass = 0; pass < 20; pass++) {
        for (const ring of webRings) {
          nearest.set(0, 0, 0);
          for (const j of ring.neighbors) nearest.add(facing.fromArray(positions, j));
          nearest.multiplyScalar(1 / ring.neighbors.length).add(ring.posed);
          delta.fromArray(positions, ring.offset).lerp(nearest, .65 * ring.weight * webRelease)
            .toArray(positions, ring.offset);
        }
      }
    }
  };
  return { apply, webMobility: new Map(webRings.map(ring => [ring.offset, ring.weight])) };
}
