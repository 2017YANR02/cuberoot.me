import * as THREE from 'three';
import { skeletonTipOffset } from '@/app/[lang]/sim/engine/hands/handSkeleton';
import type { FingerName, HandModel } from '@/app/[lang]/sim/engine/hands/handModel';

// Check the rendered faces on either side of a crease. A fixed bone length
// alone still allows one triangle of the skin to fold back over its neighbour.
export function jointSkinContour(model: HandModel, name: FingerName, joint: 'root' | 'mid' | 'tip') {
  const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
  const geometry = mesh.geometry;
  const bones = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
  const finger = model.fingers[name], center = finger[joint].getWorldPosition(new THREE.Vector3());
  const adjacent = joint === 'mid' ? finger.root : finger.mid;
  const radius = .55 * center.distanceTo(adjacent.getWorldPosition(new THREE.Vector3()));
  // The thumb IP has a broad pad. Sample along the distal shaft so the skin
  // around the sides of the joint is included as well as its palmar surface.
  const thumbAxis = name === 'thumb' && joint === 'tip'
    ? finger.tip.localToWorld(skeletonTipOffset(finger).clone()).sub(center) : null;
  if (thumbAxis) thumbAxis.divideScalar(thumbAxis.lengthSq());
  const delta = new THREE.Vector3();
  return surfaceContour(mesh, (i, p) => {
    let owner = 0;
    for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, owner)) owner = k;
    if (!mesh.skeleton.bones[bones.getComponent(i, owner)].name.startsWith(name + '-')) return false;
    return thumbAxis ? Math.abs(delta.subVectors(p, center).dot(thumbAxis)) < .42 : p.distanceTo(center) < radius;
  });
}

export function surfaceContour(mesh: THREE.SkinnedMesh, include: (vertex: number, point: THREE.Vector3) => boolean) {
  const geometry = mesh.geometry, position = geometry.getAttribute('position');
  const points = new Map<number, THREE.Vector3>(), welded = new Map<string, number>();
  const aliases: number[] = [], near = new Set<number>();
  const read = (i: number, p: THREE.Vector3) =>
    mesh.applyBoneTransform(i, p.fromBufferAttribute(position, i)).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < position.count; i++) {
    const p = read(i, new THREE.Vector3());
    const key = p.toArray().map(x => x.toFixed(4)).join(',');
    const id = welded.get(key) ?? i;
    welded.set(key, id);
    aliases.push(id);
    if (id !== i) continue;
    points.set(i, p);
    if (include(i, p)) near.add(i);
  }
  const edge = new THREE.Vector3(), first = new THREE.Vector3(), second = new THREE.Vector3();
  const angle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    edge.subVectors(b, a);
    first.subVectors(c, a).cross(edge);
    second.subVectors(d, a).cross(edge).negate();
    return THREE.MathUtils.radToDeg(first.angleTo(second));
  };
  const opposite = new Map<number, number>(), used = new Set<number>();
  const faces: {
    a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; d: THREE.Vector3;
    length: number; bend: number; areaC: number; areaD: number;
  }[] = [];
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) {
    const u = aliases[index.getX(i + k)], v = aliases[index.getX(i + (k + 1) % 3)];
    if (!near.has(u) || !near.has(v)) continue;
    const w = aliases[index.getX(i + (k + 2) % 3)];
    const key = Math.min(u, v) * position.count + Math.max(u, v), other = opposite.get(key);
    if (other === undefined) { opposite.set(key, w); continue; }
    const a = points.get(u)!, b = points.get(v)!, c = points.get(w)!, d = points.get(other)!;
    const length = a.distanceTo(b);
    if (length < 1 || w === other) continue;
    const bend = angle(a, b, c, d);
    // The unnormalised face normals give double area. Compare only material
    // triangles with all three vertices inside the sampled joint.
    faces.push({ a, b, c, d, length, bend, areaC: near.has(w) ? first.length() : 0,
      areaD: near.has(other) ? second.length() : 0 });
    for (const vertex of [u, v, w, other]) used.add(vertex);
  }
  if (!faces.length) throw new Error('No adjacent skin triangles in the sampled joint');
  return () => {
    for (const i of used) read(i, points.get(i)!);
    let stretch = 1, fold = 0, minAreaRatio = 1;
    for (const { a, b, c, d, length, bend, areaC, areaD } of faces) {
      stretch = Math.max(stretch, a.distanceTo(b) / length);
      fold = Math.max(fold, angle(a, b, c, d) - bend);
      if (areaC > 1) minAreaRatio = Math.min(minAreaRatio, first.length() / areaC);
      if (areaD > 1) minAreaRatio = Math.min(minAreaRatio, second.length() / areaD);
    }
    return { stretch, fold, minAreaRatio };
  };
}

// Include the palm-weighted bank of the crease. Measure the normal field the
// shader actually sees after skinning, on the same material edges in each pose.
export function indexRootNormalStep(model: HandModel) {
  const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
  const geometry = mesh.geometry, finger = model.fingers.index;
  const center = mesh.worldToLocal(finger.root.getWorldPosition(new THREE.Vector3()));
  const radius = .55 * center.distanceTo(mesh.worldToLocal(finger.mid.getWorldPosition(new THREE.Vector3())));
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
  const ids = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
  const points = new Map<number, THREE.Vector3>();
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    if (mesh.getVertexPosition(i, v).distanceTo(center) >= radius) continue;
    let indexWeight = 0, otherFingers = 0;
    for (let k = 0; k < 4; k++) {
      const owner = mesh.skeleton.bones[ids.getComponent(i, k)].name;
      if (owner.startsWith('index-')) indexWeight += weights.getComponent(i, k);
      else if (owner.includes('finger')) otherFingers += weights.getComponent(i, k);
    }
    if (indexWeight >= .1 && otherFingers < .12) points.set(i, new THREE.Vector3());
  }
  const edges: [number, number][] = [];
  const faces = geometry.index!;
  for (let i = 0; i < faces.count; i += 3) for (let k = 0; k < 3; k++) {
    const a = faces.getX(i + k), b = faces.getX(i + (k + 1) % 3);
    if (points.has(a) && points.has(b)) edges.push([a, b]);
  }
  if (!edges.length) throw new Error('No skin edges around index MCP');
  return () => {
    for (const [i, n] of points) {
      mesh.applyBoneTransform(i, v.set(0, 0, 0));
      mesh.applyBoneTransform(i, n.fromBufferAttribute(normal, i)).sub(v).normalize();
    }
    let minCosine = 1;
    for (const [a, b] of edges) minCosine = Math.min(minCosine, points.get(a)!.dot(points.get(b)!));
    return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(minCosine, -1, 1)));
  };
}

// Material landmarks on the right MANO mesh, sampled across the side groove
// visible between F′ and R in OLL 56. The lip plane follows the hand in 3D.
export function seatedIndexGrooveDepth(model: HandModel, section: 'center' | 'outer' = 'center'): number {
  const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
  // Corresponding vertices share reflected grip-space positions. Mirroring
  // reverses the triangle winding used to measure signed groove depth.
  const leftVertex: Record<number, number> = {
    4693: 4693, 4695: 4692, 4697: 4699, 4713: 4708, 4714: 4716, 4733: 4734,
    4734: 4733, 4736: 4736, 4737: 4739, 4821: 4822, 4822: 4821,
  };
  const mirror = model.side === 1;
  const vertex = (id: number) => mirror ? leftVertex[id] : id;
  const point = (a: number, b: number, c: number, u: number, v: number) => {
    const p = new THREE.Vector3();
    return mesh.getVertexPosition(vertex(a), new THREE.Vector3()).multiplyScalar(u)
      .addScaledVector(mesh.getVertexPosition(vertex(b), p), v)
      .addScaledVector(mesh.getVertexPosition(vertex(c), p), 1 - u - v)
      .applyMatrix4(mesh.matrixWorld);
  };
  if (section === 'outer') {
    const upper = point(4695, 4693, 4697, .07359, .20898);
    const lower = point(4714, 4734, 4733, .38593, .44174);
    const trough = point(4714, 4734, 4733, .59170, .03310);
    const across = point(4695, 4693, 4697, .18338, .00393).sub(upper);
    return (mirror ? -1 : 1) * upper.clone().sub(trough).dot(lower.sub(upper).cross(across).normalize());
  }
  const upper = point(4697, 4822, 4821, .7131, .1197);
  const lower = point(4713, 4733, 4736, .2933, .6070);
  const trough = point(4713, 4736, 4737, .2616, .0459);
  const left = point(4695, 4693, 4697, .1834, .0039);
  const right = point(4697, 4822, 4821, .4403, .4059);
  const outward = lower.sub(upper).cross(right.sub(left)).normalize();
  return (mirror ? -1 : 1) * upper.sub(trough).dot(outward);
}
