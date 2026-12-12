import * as THREE from 'three';
import { expect } from 'vitest';
import { FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { skeletonTipOffset } from '@/app/[lang]/sim/engine/hands/handSkeleton';
import type { FingerName, HandModel } from '@/app/[lang]/sim/engine/hands/handModel';

import { surfaceContour } from './handSkinContour';
export { jointSkinContour } from './handSkinContour';

// Measure the same material edges through the stroke, including skin shared
// with the palm. Rigid bone centers alone cannot detect a pinched knuckle.
export function knuckleStrain(model: HandModel, finger: FingerName) {
  model.group.updateMatrixWorld(true);
  const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
  const geometry = mesh.geometry, positions = geometry.getAttribute('position');
  const bones = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
  const root = model.fingers[finger].root.getWorldPosition(new THREE.Vector3());
  const radius = .52 * model.fingers[finger].mid.getWorldPosition(new THREE.Vector3()).distanceTo(root);
  const read = (i: number, p: THREE.Vector3) =>
    mesh.applyBoneTransform(i, p.fromBufferAttribute(positions, i)).applyMatrix4(mesh.matrixWorld);
  const points = new Map<number, THREE.Vector3>();
  for (let i = 0; i < positions.count; i++) {
    let influence = 0;
    for (let k = 0; k < 4; k++) {
      if (mesh.skeleton.bones[bones.getComponent(i, k)].name.startsWith(finger + '-'))
        influence += weights.getComponent(i, k);
    }
    if (influence <= .08) continue;
    const p = read(i, new THREE.Vector3());
    if (p.distanceTo(root) < radius) points.set(i, p);
  }
  const edges = new Map<number, { a: THREE.Vector3; b: THREE.Vector3; rest: number }>();
  const indices = geometry.index!;
  for (let i = 0; i < indices.count; i += 3) for (let k = 0; k < 3; k++) {
    const u = indices.getX(i + k), v = indices.getX(i + (k + 1) % 3);
    const a = points.get(u), b = points.get(v);
    if (!a || !b) continue;
    const rest = a.distanceTo(b);
    if (rest > 1) edges.set(Math.min(u, v) * positions.count + Math.max(u, v), { a, b, rest });
  }
  expect(edges.size).toBeGreaterThan(0);
  return () => {
    model.group.updateMatrixWorld(true);
    for (const [i, p] of points) read(i, p);
    let min = Infinity, max = 0;
    for (const { a, b, rest } of edges.values()) {
      const ratio = a.distanceTo(b) / rest;
      min = Math.min(min, ratio); max = Math.max(max, ratio);
    }
    return { min, max };
  };
}

// Longitudinal reach can change even if each small edge around the MCP stays
// within its strain limit. Follow the same shared web vertices to the PIP.
export function indexWebReach(model: HandModel) {
  const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
  const positions = mesh.geometry.getAttribute('position');
  const bones = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const finger = model.fingers.index, pip = finger.mid.getWorldPosition(new THREE.Vector3());
  const root = finger.root.getWorldPosition(new THREE.Vector3()), radius = .65 * root.distanceTo(pip);
  const point = new THREE.Vector3();
  const read = (i: number) =>
    mesh.applyBoneTransform(i, point.fromBufferAttribute(positions, i)).applyMatrix4(mesh.matrixWorld);
  const markers: { i: number; rest: number }[] = [];
  for (let i = 0; i < positions.count; i++) {
    let index = 0, middle = 0;
    for (let k = 0; k < 4; k++) {
      const name = mesh.skeleton.bones[bones.getComponent(i, k)].name;
      if (name.startsWith('index-')) index += weights.getComponent(i, k);
      if (name.startsWith('middle-')) middle += weights.getComponent(i, k);
    }
    if (index > .12 && middle > .12 && read(i).distanceTo(root) < radius)
      markers.push({ i, rest: point.distanceTo(pip) });
  }
  expect(markers.length).toBeGreaterThan(0);
  return () => {
    finger.mid.getWorldPosition(pip);
    return Math.max(...markers.map(({ i, rest }) => read(i).distanceTo(pip) / rest));
  };
}

// Track the separation of two rings of proximal skin in the bone's frame.
// Keeping the same material vertices distinguishes stretching from rotation.
export function fingerShaftSpan(model: HandModel, name: 'index' | 'middle') {
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  const finger = model.fingers[name];
  const inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const axis = finger.mid.position.clone().normalize();
  const project = (i: number) => mesh.getVertexPosition(i, point).applyMatrix4(inverse).dot(axis);
  const updateFrame = () => inverse.copy(finger.root.matrixWorld).invert().multiply(mesh.matrixWorld);
  const bones = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const near: number[] = [], far: number[] = [];
  updateFrame();
  for (let i = 0; i < weights.count; i++) {
    let owner = 0;
    for (let j = 1; j < 4; j++) if (weights.getComponent(i, j) > weights.getComponent(i, owner)) owner = j;
    if (mesh.skeleton.bones[bones.getComponent(i, owner)].name !== name + '-finger-phalanx-proximal') continue;
    const along = project(i) / finger.mid.position.length();
    if (along > .08 && along < .38) near.push(i);
    if (along > .62 && along < .92) far.push(i);
  }
  expect(near.length).toBeGreaterThan(0);
  expect(far.length).toBeGreaterThan(0);
  const mean = (vertices: number[]) => vertices.reduce((sum, i) => sum + project(i), 0) / vertices.length;
  const rest = mean(far) - mean(near);
  return () => {
    updateFrame();
    return (mean(far) - mean(near)) / rest;
  };
}

export function indexShaftSpan(model: HandModel) {
  return fingerShaftSpan(model, 'index');
}

// Inspect the visible silhouette obliquely, between the back and outer side.
// A bone can be fully enclosed even when this outline caves in halfway along.
export function indexShaftProfile(model: HandModel) {
  const mesh = model.meshes[0] as THREE.SkinnedMesh, finger = model.fingers.index;
  const { skinIndex, skinWeight } = mesh.geometry.attributes, faces = mesh.geometry.index!;
  const shaft = mesh.skeleton.bones.findIndex(b => b.name === 'index-finger-phalanx-proximal');
  const proximal = (i: number) => {
    for (let k = 0; k < 4; k++)
      if (skinIndex.getComponent(i, k) === shaft && skinWeight.getComponent(i, k) > .5) return true;
    return false;
  };
  const vertices = new Map<number, THREE.Vector3>();
  const edges: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < faces.count; i += 3) {
    const ids = [faces.getX(i), faces.getX(i + 1), faces.getX(i + 2)];
    if (!ids.some(proximal)) continue;
    for (const id of ids) if (!vertices.has(id)) vertices.set(id, new THREE.Vector3());
    const [a, b, c] = ids.map(id => vertices.get(id)!);
    edges.push([a, b], [b, c], [c, a]);
  }
  const up = new THREE.Vector3(0, .6 * model.side, -.8);
  const length = finger.mid.position.length(), inverse = new THREE.Matrix4();
  return () => {
    inverse.copy(finger.root.matrixWorld).invert().multiply(mesh.matrixWorld);
    for (const [i, p] of vertices) mesh.getVertexPosition(i, p).applyMatrix4(inverse).divideScalar(length);
    let depth = -Infinity;
    const high = Array.from({ length: 5 }, (_, k) => {
      const x = .03 + .175 * k;
      let top = -Infinity;
      for (const [a, b] of edges) {
        if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
        const h = THREE.MathUtils.lerp(a.dot(up), b.dot(up), (x - a.x) / (b.x - a.x));
        top = Math.max(top, h);
        if (!k) depth = Math.max(depth, -h);
      }
      return top;
    });
    const sag = high.slice(1, 4).map((h, i) => THREE.MathUtils.lerp(high[0], high[4], (i + 1) / 4) - h);
    return { hollow: Math.max(...sag), bulge: -Math.min(...sag), depth };
  };
}

// Follow material rings cut through the rendered starting grip. Project each
// ring into the current bone frame so rotation or a shift of its center
// cannot masquerade as a change in thickness.
export function indexSectionThickness(model: HandModel, skin: FingerSurfaceSampler) {
  const { root, mid, tip } = model.fingers.index;
  const faces = skin.sample('index');
  const sections = [[root, mid, .46], [root, mid, .72], [mid, tip, .5]] as const;
  const rings = sections.map(([bone, end, fraction]) => {
    const axis = end.position.clone().normalize(), center = end.position.clone().multiplyScalar(fraction);
    const u = new THREE.Vector3(0, 0, 1);
    u.addScaledVector(axis, -u.dot(axis)).normalize();
    const v = axis.clone().cross(u);
    const directions = Array.from({ length: 8 }, (_, i) =>
      u.clone().multiplyScalar(Math.cos(i * Math.PI / 8)).addScaledVector(v, Math.sin(i * Math.PI / 8)));
    const cuts: { face: number; from: 'a' | 'b' | 'c'; to: 'a' | 'b' | 'c'; t: number }[] = [];
    const inverse = bone.matrixWorld.clone().invert();
    for (const [face, { triangle }] of faces.entries()) {
      for (const [from, to] of [['a', 'b'], ['b', 'c'], ['c', 'a']] as const) {
        const a = triangle[from].clone().applyMatrix4(inverse), b = triangle[to].clone().applyMatrix4(inverse);
        const x = a.clone().sub(center).dot(axis), y = b.clone().sub(center).dot(axis);
        if ((x < 0) === (y < 0)) continue;
        const t = x / (x - y);
        if (a.lerp(b, t).distanceTo(center) < end.position.length()) cuts.push({ face, from, to, t });
      }
    }
    expect(cuts.length).toBeGreaterThan(8);
    return { bone, cuts, directions, inverse };
  });
  const widths = (surface: typeof faces) => rings.flatMap(({ bone, cuts, directions, inverse }) => {
    inverse.copy(bone.matrixWorld).invert();
    const points = cuts.map(({ face, from, to, t }) => {
      const tri = surface[face].triangle;
      return tri[from].clone().lerp(tri[to], t).applyMatrix4(inverse);
    });
    return directions.map(direction => {
      const projections = points.map(point => point.dot(direction));
      return Math.max(...projections) - Math.min(...projections);
    });
  });
  const rest = widths(faces);
  return () => Math.min(...widths(skin.sample('index')).map((width, i) => width / rest[i]));
}

// Follow palm-weighted as well as finger-weighted tissue between the thumb
// and index metacarpals. The coordinates mirror with the measured hand.
export function firstWebContour(model: HandModel, region: 'throughKnuckle' | 'saddle' = 'throughKnuckle') {
  const mesh = model.meshes[0] as THREE.SkinnedMesh, index = model.fingers.index;
  const origin = index.meta!.getWorldPosition(new THREE.Vector3());
  const axis = index.root.getWorldPosition(new THREE.Vector3()).sub(origin);
  const length = axis.length();
  axis.normalize();
  const across = model.fingers.thumb.mid.getWorldPosition(new THREE.Vector3()).sub(origin);
  across.addScaledVector(axis, -across.dot(axis)).normalize();
  const normal = axis.clone().cross(across), delta = new THREE.Vector3();
  return surfaceContour(mesh, (_, point) => {
    delta.subVectors(point, origin).divideScalar(length);
    const along = delta.dot(axis), towardThumb = delta.dot(across);
    if (region === 'saddle')
      return along > .20 && along < .67 && towardThumb > .33 && towardThumb < .75 && Math.abs(delta.dot(normal)) < .36;
    return along > .16 && along < .98 && towardThumb > .035 && towardThumb < .8 && Math.abs(delta.dot(normal)) < .65;
  });
}

// Check the three full segments against the rendered skin. A joint can sit
// inside the hand even when the line to the next joint crosses a crease.
export function indexSkeletonContained(model: HandModel) {
  return fingerSkeletonContained(model, 'index');
}

export function fingerSkeletonContained(model: HandModel, name: FingerName) {
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  const finger = model.fingers[name], tip = skeletonTipOffset(finger);
  const vertices = Array.from({ length: mesh.geometry.attributes.position.count }, () => new THREE.Vector3());
  const indices = mesh.geometry.index!;
  const points = Array.from({ length: 4 }, () => new THREE.Vector3());
  const hit = new THREE.Vector3(), interior = new THREE.Ray();
  interior.direction.set(1, .000102, .000023).normalize();
  const bones = Array.from({ length: 3 }, () => ({ ray: new THREE.Ray(), length: 0, box: new THREE.Box3() }));
  const face = new THREE.Box3();
  return () => {
    vertices.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
    [finger.root, finger.mid, finger.tip].forEach((joint, i) => joint.getWorldPosition(points[i]));
    finger.tip.localToWorld(points[3].copy(tip));
    interior.origin.copy(points[0]);
    let crossings = 0;
    bones.forEach((bone, i) => {
      bone.ray.origin.copy(points[i]);
      bone.ray.direction.subVectors(points[i + 1], points[i]);
      bone.length = bone.ray.direction.length();
      bone.ray.direction.normalize();
      bone.box.makeEmpty().expandByPoint(points[i]).expandByPoint(points[i + 1]);
    });
    for (let i = 0; i < indices.count; i += 3) {
      const a = vertices[indices.getX(i)], b = vertices[indices.getX(i + 1)], c = vertices[indices.getX(i + 2)];
      face.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
      if (interior.intersectsBox(face) && interior.intersectTriangle(a, b, c, false, hit)) crossings++;
      for (const { ray, length, box } of bones) {
        if (box.intersectsBox(face) && ray.intersectTriangle(a, b, c, false, hit)
          && hit.distanceToSquared(ray.origin) <= length * length) return false;
      }
    }
    return crossings % 2 === 1;
  };
}
