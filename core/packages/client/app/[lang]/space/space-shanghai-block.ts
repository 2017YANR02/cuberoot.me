import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { shanghaiSignLetters } from './space-shanghai-signs';
import { CityGeometry, type MaterialFactory, type ShanghaiPolygon } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Point = [x: number, z: number];
export type Plan = Point[];
export type Lot = Map<string, ShanghaiPolygon>;
export type Face = (across: number, y: number, out?: number) => Vec3;
type Material = THREE.Material;

export const length = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export function between(p: Point, q: Point, t: number): Point {
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}
export function scaled(plan: Plan, factor: number, centre: Point = [0, 0]): Plan {
  return plan.map(p => between(centre, p, factor));
}
// Points sampled at a regular pitch leave several collinear runs. Keep
// the corners, so cap triangulation cannot create zero-area slivers.
export function corners(plan: Plan): Plan {
  return plan.filter(([x,z],i) => {
    const [a,b] = plan[(i+plan.length-1)%plan.length];
    const [c,d] = plan[(i+1)%plan.length];
    return Math.abs((x-a)*(d-z)-(c-x)*(z-b)) > .000001;
  });
}
export function counterclockwise(plan: Plan): Plan {
  const area = plan.reduce((sum, a, i) => {
    const b = plan[(i + 1) % plan.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0);
  return area > 0 ? plan : plan.slice().reverse();
}
export function sides(plan: Plan, visit: (a: Point, b: Point, i: number, span: number) => void) {
  const ring = counterclockwise(plan);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    visit(a, b, i, length(a, b));
  });
}

// Storefront coordinates read left to right when standing outside a CCW edge.
// A curved face can supply the same function for letters and recessed doors.
export function front(a: Point, b: Point): Face {
  const [x, z] = between(a, b, .5);
  const w = length(a, b), dx = (a[0] - b[0]) / w, dz = (a[1] - b[1]) / w;
  return (u, y, out = 0) => [x + u * dx - out * dz, y, z + u * dz + out * dx];
}

export function onFace(g: CityGeometry, face: Face, geo: THREE.BufferGeometry, m: Material) {
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...face(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  g.add(geo, m);
}

export function panel(g: CityGeometry, face: Face, size: Vec3, at: Vec3, m: Material) {
  onFace(g, face, new THREE.BoxGeometry(...size).translate(...at), m);
}

// A loft can have a sloping parapet. UVs run in metres on the lower ring,
// with the same horizontal coordinate up each pier, even as the tower tapers.
export function wall(g: CityGeometry, plan: Plan, bottom: number, top: number | number[], m: Material,
  upper: Plan = plan, closed = true, start = 0) {
  const xyz: number[] = [], uv: number[] = [];
  let u = start;
  const vertex = (i: number, high: boolean, s: number) => {
    const [x, z] = (high ? upper : plan)[i];
    const y = high ? typeof top === 'number' ? top : top[i] : bottom;
    xyz.push(x, y, z); uv.push(s, y);
  };
  for (let i = 0; i < plan.length - (closed ? 0 : 1); i++) {
    const next = (i + 1) % plan.length, end = u + length(plan[i], plan[next]);
    vertex(i, false, u); vertex(i, true, u); vertex(next, false, end);
    vertex(next, false, end); vertex(i, true, u); vertex(next, true, end);
    u = end;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  g.add(geo, m);
}

export function belt(g: CityGeometry, plan: Plan, y: number, h: number, depth: number, m: Material, out = 0) {
  sides(plan, (a, b, _, w) => panel(g, front(a, b), [w, h, depth], [0, y, out], m));
}

export function block(name: string, anchor: Point, lots: Lot, material: MaterialFactory) {
  const g = new CityGeometry();
  g.group.name = name;
  g.group.position.set(anchor[0], -.65, anchor[1]);
  const outline = (way: number): Plan => {
    const polygon = lots.get('way/' + way)!;
    const points: Plan = polygon.points.map(([x, z]) => [x - anchor[0], z - anchor[1]]);
    if (length(points[0], points[points.length - 1]) < .001) points.pop();
    return points;
  };
  const finish = (role: string, color: number, metal = .1, rough = .7, light = 0) => {
    const m = material(color, metal, rough, light);
    m.name = name + ' ' + role;
    return m;
  };
  const group = () => {
    const result = g.finish();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Material>[]) {
      if (['bund-regent-clear-v1','pudong-glass-structural-v1','pudong-pontoon-guides-v1', 'pudong-glass-tower-skin-v1', 'pudong-outline-light-v1', 'pudong-glass-pleat-v1'].includes(mesh.material.userData.spaceShaderKey)) mesh.castShadow = false;
    }
    return result;
  };
  return { g, outline, finish, group };
}

export function removeCollinearCaps(geo: THREE.ExtrudeGeometry) {
  // Some quadratic glyphs contain collinear samples on a straight
  // stroke. Drop only their zero-area cap triangles before batching.
  const normals = geo.getAttribute('normal');
  const keep: number[] = [];
  for (let n = 0; n < normals.count; n += 3) {
    if (normals.getX(n) || normals.getY(n) || normals.getZ(n)) keep.push(n, n + 1, n + 2);
  }
  if (keep.length !== normals.count) geo.setIndex(keep);
}

// Fix each channel letter to its own tangent plane. Bending an entire word
// stretches the long triangles inside a glyph through a convex facade.
export function lettering(g: CityGeometry, face: Face, font: Font, text: string, at: Vec3,
  width: number, height: number, m: Material, depth = .22) {
  const pitch = width / text.length;
  [...text].forEach((letter, i) => {
    if (letter === ' ') return;
    const u = at[0] + (i - (text.length - 1) / 2) * pitch;
    const a = face(u + .01, 0), b = face(u - .01, 0);
    const angle = -Math.atan2(a[2] - b[2], a[0] - b[0]);
    const geo = shanghaiSignLetters(font, letter, height, pitch * .91);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    const aspect = Math.min(1.23, pitch * .87 / size.x);
    geo.scale(aspect, height / size.y, depth / size.z);
    removeCollinearCaps(geo);
    // Preserve the bevel normals before translating small letters far
    // from the origin, where recomputing them can collapse tiny triangles.
    geo.rotateY(angle);
    g.add(geo, m, face(u, at[1], at[2]));
  });
}

export function localFace(x: number, z: number, heading: number): Face {
  const c = Math.cos(heading), s = Math.sin(heading);
  return (u, y, out = 0) => [x + u * c - out * s, y, z + u * s + out * c];
}

export function planPoint(face: Face, u: number, out = 0): Point {
  const [x, , z] = face(u, 0, out);
  return [x, z];
}

// Miter adjacent edges so steps and coping stones share a seam at bends.
export function offsetPoint(pts:Plan,i:number,d:number):Point {
  const p=pts[i];
  const right=(j:number):Point=>{
    const a=pts[j],b=pts[j+1],w=length(a,b);
    return [(a[1]-b[1])/w,(b[0]-a[0])/w];
  };
  const a=right(Math.max(0,i-1)),b=right(Math.min(i,pts.length-2));
  const t=d/(1+a[0]*b[0]+a[1]*b[1]);
  return [p[0]+t*(a[0]+b[0]),p[1]+t*(a[1]+b[1])];
}

// Arbitrary quadrilateral ribbons for grade changes, ramp walls and sills.
export function ribbon(g: CityGeometry, a: Vec3[], b: Vec3[], m: Material,
  coordinate: (u: number, across: number) => Point = (u, v) => [u, v]) {
  const xyz: number[] = [], uv: number[] = [];
  let along = 0;
  for (let i = 1; i < a.length; i++) {
    const length = Math.hypot(a[i][0] - a[i-1][0], a[i][1] - a[i-1][1], a[i][2] - a[i-1][2]);
    xyz.push(...a[i-1], ...b[i-1], ...a[i], ...a[i], ...b[i-1], ...b[i]);
    const p = coordinate(along, 0), q = coordinate(along, 1), r = coordinate(along + length, 0);
    uv.push(...p, ...q, ...r, ...r, ...q, ...coordinate(along + length, 1));
    along += length;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  g.add(geo, m);
}

// Equal arc-length bays around a rounded quadrangle. Parameterising by
// direction alone would make the glass much wider through the corners.
export function roundedPlan(face: Face, a: number, b: number, power: number, bays: number): Plan {
  const profile: Plan = [], arc: number[] = [0];
  const steps = Math.max(320, 8 * bays);
  for (let i = 0; i <= steps; i++) {
    const angle = i * Math.PI * 2 / steps;
    const c = Math.cos(angle), s = Math.sin(angle);
    const r = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
    profile.push(planPoint(face, c * a * r, s * b * r));
    if (i) arc.push(arc[i - 1] + length(profile[i - 1], profile[i]));
  }
  let j = 1;
  return Array.from({ length: bays }, (_, i) => {
    const t = arc[steps] * i / bays;
    while (arc[j] < t) j++;
    return between(profile[j - 1], profile[j], (t - arc[j - 1]) / (arc[j] - arc[j - 1]));
  });
}

// Lettering and narrow metalwork on a smooth curved facade. The positive
// direction on an outward-looking elevation is opposite the CCW walk.
export function curvedFront(ring: Plan, centre: number): Face {
  const curve = new THREE.CatmullRomCurve3(ring.map(([x,z]) => new THREE.Vector3(x,0,z)), true);
  curve.arcLengthDivisions = ring.length * 8;
  const perimeter = curve.getLength(), start = curve.getLengths()[8 * centre];
  return (u,y,out = 0) => {
    const t = THREE.MathUtils.euclideanModulo((start - u) / perimeter, 1);
    const p = curve.getPointAt(t), tangent = curve.getTangentAt(t);
    return [p.x + tangent.z * out, y, p.z - tangent.x * out];
  };
}

// Use the typeface's advances for Latin names. Centre each glyph at its
// printed position, preserving different cap and lowercase heights.
export function wordmark(g: CityGeometry, face: Face, font: Font, text: string, at: Vec3, width: number,
  height: number, ink: Material, options: { depth?: number; slant?: number; weight?: number; spacing?: number; curveSegments?: number } = {}) {
  const { depth = .17, slant = 0, weight = .012, spacing = .028, curveSegments = 4 } = options;
  const advances = [...text].map(c => font.data.glyphs[c].ha / font.data.resolution + spacing);
  const total = advances.reduce((v,a) => v+a,0) - spacing;
  const shapes = font.generateShapes(text, 1);
  const bounds = new THREE.Box2().setFromPoints(shapes.flatMap(shape => shape.getPoints(8)));
  const sy = height / (bounds.max.y - bounds.min.y), sx = width / total;
  let offset = 0;
  [...text].forEach((letter, i) => {
    const x = offset;
    offset += advances[i];
    if (letter === ' ') return;
    const w = advances[i] - spacing;
    const geo = new THREE.ExtrudeGeometry(font.generateShapes(letter, 1), {
      depth: .064, bevelEnabled: weight > 0, bevelThickness: .006, bevelSize: weight, bevelSegments: 1, curveSegments,
    });
    geo.translate(-w/2, -(bounds.min.y+bounds.max.y)/2, 0);
    geo.scale(sx, sy, depth / (weight > 0 ? .076 : .064));
    const u = at[0] + (x + w/2 - total/2) * sx;
    const left = face(u-.01,0), right = face(u+.01,0);
    const yaw = -Math.atan2(right[2]-left[2], right[0]-left[0]);
    removeCollinearCaps(geo);
    if (slant) geo.applyMatrix4(new THREE.Matrix4().set(1,slant,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1));
    g.add(geo.rotateY(yaw), ink, face(u, at[1], at[2]));
  });
}
