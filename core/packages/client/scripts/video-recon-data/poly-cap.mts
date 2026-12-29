import { Matrix4, Vector3 } from 'three';
import type { compile } from './motion.mts';

type Motion = ReturnType<typeof compile>;

export function required(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}

export function vector(v: Vector3) {
  return v.toArray().map(x => Number(x.toFixed(8)));
}

// The sticker mesh has two parallel caps and thin dark side walls. Find the
// outward plane, deduplicate its boundary points and compute the area centroid
// before reducing the rounded outline. Using the convex boundary keeps the
// centre invariant to small asymmetries in the FTO cap's triangulation.
export function cap(model: Motion, part: Motion['parts'][number]) {
  const { xyz, indices } = model.shapes[part.shape];
  const home = new Matrix4().fromArray(part.home);
  const vertices = Array.from({ length: xyz.length / 3 }, (_, i) =>
    new Vector3().fromArray(xyz, i * 3).applyMatrix4(home).multiplyScalar(model.scale));
  let n = new Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]], b = vertices[indices[i + 1]], c = vertices[indices[i + 2]];
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (normal.lengthSq() > n.lengthSq()) n = normal;
  }
  n.normalize();
  if (n.dot(vertices[0]) < 0) n.negate();
  const depth = Math.max(...vertices.map(p => n.dot(p)));
  const points: Vector3[] = [];
  for (const p of vertices) {
    if (n.dot(p) < depth - 1e-5 || points.some(q => q.distanceToSquared(p) < 1e-14)) continue;
    points.push(p);
  }
  required(points.length >= 3, 'Missing sticker cap');
  const c = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
  const x = points[0].clone().sub(c).normalize(), y = n.clone().cross(x);
  const angle = (p: Vector3) => Math.atan2(y.dot(p) - y.dot(c), x.dot(p) - x.dot(c));
  points.sort((a, b) => angle(a) - angle(b));
  const normal = new Vector3(), center = new Vector3();
  let area = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const cross = p.clone().sub(c).cross(q.clone().sub(c));
    const weight = cross.dot(n);
    required(weight > -1e-7, 'Non-convex sticker cap');
    normal.add(cross);
    center.addScaledVector(c.clone().add(p).add(q), weight / 3);
    area += weight;
  });
  return { normal: normal.normalize(), center: center.divideScalar(area), points, color: part.sticker! };
}

// A convex polygon's short corner arcs can be simplified for pixel projection.
export function simplify(points: Vector3[]) {
  const polygon = points.slice();
  while (polygon.length > 3) {
    let error = Infinity, best = 0;
    polygon.forEach((p, i) => {
      const a = polygon.at(i - 1)!, b = polygon[(i + 1) % polygon.length];
      const d = b.clone().sub(a).normalize().cross(p.clone().sub(a)).length();
      if (d < error) { error = d; best = i; }
    });
    if (error > .012) break;
    polygon.splice(best, 1);
  }
  return polygon;
}
