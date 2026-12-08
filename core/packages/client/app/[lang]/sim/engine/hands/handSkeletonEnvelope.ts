import * as THREE from 'three';

type BoneGraphic = { mesh: THREE.Mesh; radius: number; dot?: THREE.Mesh; dotRatio?: number; fitSurface?: boolean };

/** Keep the physical radius of the marker and stroke inside the posed skin.
 * Length is supplied by the fitted joints and is never used as a scale knob. */
export function bindSkeletonEnvelope(skin: THREE.SkinnedMesh, graphics: BoneGraphic[]) {
  const geometry = skin.geometry, indices = geometry.index!;
  const vertices = Array.from({ length: geometry.getAttribute('position').count }, () => new THREE.Vector3());
  const triangles: { face: THREE.Triangle; bounds: THREE.Box3 }[] = [];
  for (let i = 0; i < indices.count; i += 3) {
    const face = new THREE.Triangle(vertices[indices.getX(i)], vertices[indices.getX(i+1)], vertices[indices.getX(i+2)]);
    triangles.push({ face, bounds: new THREE.Box3() });
  }
  // Subdivision keeps adjacent faces together in the index buffer. Refit
  // short runs once and skip whole runs outside the bone's bounding box.
  const batches: { bounds: THREE.Box3; triangles: typeof triangles }[] = [];
  for (let i = 0; i < triangles.length; i += 24)
    batches.push({ bounds: new THREE.Box3(), triangles: triangles.slice(i, i + 24) });
  const bounds = new THREE.Box3(), line = new THREE.Line3(), edge = new THREE.Line3();
  const toHand = new THREE.Matrix4(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  function updateSkin(skinToHand: THREE.Matrix4) {
    for (let i = 0; i < vertices.length; i++) skin.getVertexPosition(i, vertices[i]).applyMatrix4(skinToHand);
    for (const batch of batches) {
      batch.bounds.makeEmpty();
      for (const { face, bounds } of batch.triangles) {
        bounds.min.copy(face.a).min(face.b).min(face.c);
        bounds.max.copy(face.a).max(face.b).max(face.c);
        batch.bounds.union(bounds);
      }
    }
  }

  const closest = new THREE.Vector3(), outward = closest.clone();
  function correction(point: THREE.Vector3, margin: number, delta: THREE.Vector3) {
    bounds.min.copy(point).addScalar(-margin);
    bounds.max.copy(point).addScalar(margin);
    let best = Infinity, crossings = 0;
    ray.origin.copy(point);
    ray.direction.set(1, 0, 0);
    const crossesRay = (box: THREE.Box3) => box.max.x >= point.x && box.min.y <= point.y && box.max.y >= point.y
      && box.min.z <= point.z && box.max.z >= point.z;
    const consider = (face: THREE.Triangle) => {
      face.closestPointToPoint(point, hit);
      const distance = point.distanceToSquared(hit);
      if (distance < best) {
        best = distance;
        closest.copy(hit);
        face.getNormal(outward);
      }
    };
    for (const batch of batches) {
      const testRay = crossesRay(batch.bounds);
      if (!testRay && !bounds.intersectsBox(batch.bounds)) continue;
      for (const { face, bounds: box } of batch.triangles) {
        if (testRay && crossesRay(box) && ray.intersectTriangle(face.a, face.b, face.c, false, hit)) crossings++;
        if (bounds.intersectsBox(box)) consider(face);
      }
    }
    const inside = crossings % 2 === 1;
    if (inside && best >= margin * margin) return delta.setScalar(0);
    if (!inside) {
      // Outside the mesh the closest face need not overlap the margin box.
      // Each box distance is a lower bound on its enclosed triangles.
      for (const batch of batches) {
        if (batch.bounds.distanceToPoint(point) ** 2 >= best) continue;
        for (const { face, bounds: box } of batch.triangles) {
          if (box.distanceToPoint(point) ** 2 < best) consider(face);
        }
      }
    }
    const distance = Math.sqrt(best);
    if (distance < 1e-8) return delta.copy(outward).multiplyScalar(-margin);
    return delta.subVectors(point, closest).multiplyScalar(inside ? (margin - distance) / distance : -(margin + distance) / distance);
  }

  // Exact segment-to-surface distance within the search radius. Both the
  // rigid-chain fit and the visible stroke use the same posed triangles.
  const onAxis = new THREE.Vector3();
  function clearance(start: THREE.Vector3, end: THREE.Vector3, searchRadius: number, witness?: THREE.Vector3) {
    line.set(start, end);
    bounds.min.copy(line.start).min(line.end);
    bounds.max.copy(line.start).max(line.end);

    bounds.expandByScalar(searchRadius);
    const lengthSq = line.distanceSq();
    ray.origin.copy(line.start);
    ray.direction.subVectors(line.end, line.start).normalize();
    let nearestSq = searchRadius * searchRadius;
    witness?.copy(line.start);
    function consider(distance: number, point: THREE.Vector3) {
      if (distance < nearestSq) { nearestSq = distance; witness?.copy(point); }
    }
    for (const batch of batches) {
      if (!bounds.intersectsBox(batch.bounds)) continue;
      for (const { face, bounds: skinBounds } of batch.triangles) {
        if (!bounds.intersectsBox(skinBounds)) continue;
        face.closestPointToPoint(line.start, hit);
        consider(line.start.distanceToSquared(hit), line.start);
        if (!lengthSq) continue;
        if (ray.intersectTriangle(face.a, face.b, face.c, false, hit) && hit.distanceToSquared(line.start) <= lengthSq) {
          witness?.copy(hit);
          nearestSq = 0;
          break;
        }
        face.closestPointToPoint(line.end, hit);
        consider(line.end.distanceToSquared(hit), line.end);
        consider(line.distanceSqToLine3(edge.set(face.a, face.b), onAxis), onAxis);
        consider(line.distanceSqToLine3(edge.set(face.b, face.c), onAxis), onAxis);
        consider(line.distanceSqToLine3(edge.set(face.c, face.a), onAxis), onAxis);
      }
      if (!nearestSq) break;
    }
    return Math.sqrt(nearestSq);
  }

  const profiles = new WeakMap<THREE.Mesh, { original: THREE.BufferGeometry; tapered: THREE.BufferGeometry }>();
  const shaft = new THREE.Line3(), a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), delta = mid.clone();
  const widths = new Float64Array(9);
  function fitStroke(mesh: THREE.Mesh, radius: number, uniform: number) {
    let profile = profiles.get(mesh);
    if (uniform > radius * .5) {
      if (profile) mesh.geometry = profile.original;
      line.getCenter(mid);
      const inside = correction(mid, 0, delta).lengthSq() === 0;
      mesh.scale.y = mesh.scale.z = inside ? uniform : 0;
      return;
    }
    // A crease may intersect one part of an otherwise internal straight
    // shaft. Set its width locally and keep all visible portions connected.
    if (!profile) {
      profile = { original: mesh.geometry, tapered: mesh.geometry.clone() };
      profiles.set(mesh, profile);
      // Both geometries have the same bind-space bounds.
      profile.tapered.computeBoundingSphere();
      const owned = profile.tapered;
      const material = mesh.material as THREE.Material;
      const dispose = () => {
        owned.dispose();
        material.removeEventListener('dispose', dispose);
      };
      material.addEventListener('dispose', dispose);
    }
    shaft.copy(line);
    widths.fill(radius);
    for (let i = 0; i < widths.length - 1; i++) {
      shaft.at(i / 8, a);
      shaft.at((i + 1) / 8, b);
      mid.addVectors(a, b).multiplyScalar(.5);
      const local = correction(mid, 0, delta).lengthSq() ? 0 : Math.min(radius, .92 * clearance(a, b, radius / .92));
      widths[i] = Math.min(widths[i], local);
      widths[i + 1] = Math.min(widths[i + 1], local);
    }
    const max = Math.max(...widths);
    mesh.scale.y = mesh.scale.z = max;
    mesh.geometry = profile.tapered;
    const base = profile.original.getAttribute('position'), position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < base.count; i++) {
      const ring = Math.round((base.getX(i) + .5) * 8);
      const scale = max ? widths[ring] / max : 0;
      position.setXYZ(i, base.getX(i), base.getY(i) * scale, base.getZ(i) * scale);
    }
    position.needsUpdate = true;
  }

  // Near a crease, truncate only the side of the joint marker that reaches
  // the skin. Every limiting plane separates the center from a posed triangle,
  // so the clipped faces as well as their vertices stay inside the hand.
  const markerShapes = new WeakMap<THREE.Mesh, { original: THREE.BufferAttribute; length: Float32Array; clipped: boolean }>();
  const plane = new THREE.Vector3(), center = new THREE.Vector3(), localAxis = new THREE.Vector3();
  const closestNormal = new THREE.Vector3(), faceNormal = new THREE.Vector3();
  const inverseRotation = new THREE.Quaternion(), rotation = new THREE.Matrix4();
  function fitMarker(mesh: THREE.Mesh, dot: THREE.Mesh, radius: number, ratio: number, available: number) {
    let shape = markerShapes.get(mesh);
    const clipped = available < radius - 1e-6;
    if (!clipped && !shape?.clipped) return false;
    if (!shape) {
      mesh.geometry.computeBoundingSphere();
      const original = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      mesh.geometry = mesh.geometry.clone();
      dot.geometry = mesh.geometry;
      shape = { original, length: new Float32Array(original.count), clipped: false };
      markerShapes.set(mesh, shape);
    }
    const { original, length } = shape;
    length.fill(1);
    shape.clipped = clipped;
    if (clipped) {
      center.copy(line.start);
      rotation.extractRotation(toHand);
      inverseRotation.setFromRotationMatrix(rotation).invert();
      const reach = radius / .92;
      correction(center, reach, closestNormal);
      closestNormal.normalize();
      for (const batch of batches) {
        if (batch.bounds.distanceToPoint(center) >= reach) continue;
        for (const { face, bounds } of batch.triangles) {
          if (bounds.distanceToPoint(center) >= reach) continue;
          face.closestPointToPoint(center, plane).sub(center);
          let distance = plane.length();
          if (distance >= reach) continue;
          if (distance < 1e-9) { length.fill(0); break; }
          face.getNormal(faceNormal);
          // Neighbouring coplanar triangles describe the same skin boundary.
          // Use their common plane even when the closest feature is an edge.
          if (Math.abs(faceNormal.dot(closestNormal)) > .995) {
            const signed = plane.dot(faceNormal);
            localAxis.copy(faceNormal).multiplyScalar(Math.sign(signed));
            distance = Math.abs(signed);
          } else {
            localAxis.copy(plane).divideScalar(distance);
          }
          localAxis.applyQuaternion(inverseRotation);
          const extent = distance / reach;
          for (let i = 0; i < length.length; i++) {
            const projection = localAxis.x * original.getX(i) + localAxis.y * original.getY(i) + localAxis.z * original.getZ(i);
            if (projection * length[i] > extent) length[i] = extent / projection;
          }
        }
      }
    }
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < length.length; i++)
      position.setXYZ(i, length[i] * original.getX(i), length[i] * original.getY(i), length[i] * original.getZ(i));
    position.needsUpdate = true;
    mesh.scale.setScalar(radius);
    dot.scale.setScalar(radius * ratio);
    return true;
  }

  function fitRadii(groupInverse: THREE.Matrix4) {
    for (const { mesh, radius, dot, dotRatio, fitSurface } of graphics) {
      mesh.updateMatrix();
      toHand.multiplyMatrices(groupInverse, mesh.parent!.matrixWorld).multiply(mesh.matrix);
      line.start.set(dot ? 0 : -.5, 0, 0).applyMatrix4(toHand);
      line.end.set(dot ? 0 : .5, 0, 0).applyMatrix4(toHand);
      const distance = clearance(line.start, line.end, radius / .92);
      const r = Math.min(radius, .92 * distance);
      if (dot) {
        if (fitSurface && fitMarker(mesh, dot, radius, dotRatio!, r)) continue;
        mesh.scale.setScalar(r);
        dot.scale.setScalar(r * dotRatio!);
      } else {
        fitStroke(mesh, radius, r);
      }
    }
  }
  return { updateSkin, correction, clearance, fitRadii };
}
