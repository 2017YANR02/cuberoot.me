import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import plan from './space-shanghai-convention-plan.json';

// A single six-light bay under the small globe. The two original arcs have
// different polygon counts. Cut both at the same pair of heavy mullion axes.
const wing = plan.wings[1];
const rad = Math.PI / 180;
const [cx, cz] = wing.center;
const theta = (wing.phase - 6.5 * wing.pitch) * rad;
const alpha = wing.pitch * rad / 2;
const [sill, head] = wing.bands[1];
const radius = wing.glass;
const cosine = Math.cos(theta), sine = Math.sin(theta);
const tangent = Math.tan(alpha);
const floor = sill + .054;
export const westRoom = {
  radius, alpha, floor, sill, head, heading: theta + Math.PI / 2,
  origin: [plan.anchor[0] + cx + radius * cosine, plan.anchor[1] + cz + radius * sine] as Point,
  // Annular sector, 50 m² to the axes of the demising walls.
  depth: radius - Math.sqrt(radius * radius - 50 / alpha),
};

// Follow the same 92 chords as rotunda(). Intersect the two boundary
// chords with the jamb planes, rather than extrapolating the ideal circle.
export function roomLights() {
  const [start, end] = wing.angles;
  const step = (start - end) * rad / 92;
  const offset = end * rad - theta;
  function vertex(a: number): Point {
    const middle = offset + (Math.floor((a - offset) / step) + .5) * step;
    const r = radius * Math.cos(step / 2) / Math.cos(a - middle);
    return [r * Math.sin(a), radius - r * Math.cos(a)];
  }
  const points = [vertex(-alpha)];
  for (let i = 0; i <= 92; i++) {
    const a = offset + i * step;
    if (a > -alpha && a < alpha) points.push(vertex(a));
  }
  return [...points, vertex(alpha)];
}

// Clip only the affected vertical triangles. Interpolate every channel on
// the two partial end chords so the uncut glass and stone retain their UVs.
type Vertex = number[];
const sides = [-1, 1].map(s => (p: Vertex) =>
  (p[0] - cx) * (cosine * tangent - s * sine) + (p[2] - cz) * (sine * tangent + s * cosine));
const planes = [...sides, (p: Vertex) => p[1] - sill, (p: Vertex) => head - p[1]];

function openBand(mesh: THREE.Mesh, r: number, base: number, top: number, expected: number) {
  const g = mesh.geometry as THREE.BufferGeometry;
  const { position: p, normal: n, uv } = g.attributes;
  const keep: number[] = [], trim: Vertex[] = [];
  const same = (x: number, y: number) => Math.abs(x - y) < .00012;
  let hit = 0;
  function member(i: number) {
    return (same(p.getY(i), base) || same(p.getY(i), top)) &&
      same(Math.hypot(p.getX(i) - cx, p.getZ(i) - cz), r) && Math.abs(n.getY(i)) < .001;
  }
  function vertex(i: number) {
    return [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv.getX(i), uv.getY(i)];
  }
  for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
    const ids = g.index ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)] : [i, i + 1, i + 2];
    if (!ids.every(member)) { keep.push(...ids); continue; }
    let rest = ids.map(vertex);
    if (sides.some(test => rest.every(v => test(v) <= 0))) { keep.push(...ids); continue; }
    hit++;
    for (const test of planes) {
      const inside: Vertex[] = [], outside: Vertex[] = [];
      for (let j = 0; j < rest.length; j++) {
        const a = rest[j], b = rest[(j + 1) % rest.length], da = test(a), db = test(b);
        if (da >= -.00001) inside.push(a);
        if (da <= .00001) outside.push(a);
        if (Math.min(da, db) < -.00001 && Math.max(da, db) > .00001) {
          const v = a.map((x, k) => x + (b[k] - x) * da / (da - db));
          inside.push(v); outside.push(v);
        }
      }
      for (let j = 2; j < outside.length; j++) trim.push(outside[0], outside[j - 1], outside[j]);
      rest = inside;
    }
  }
  if (hit !== expected) throw new Error('Check west rotunda aperture before changing the convention shell');
  const next = new THREE.BufferGeometry();
  for (const [key, channel, start] of [['position', p, 0], ['normal', n, 3], ['uv', uv, 6]] as const) {
    const size = channel.itemSize;
    const data = new Float32Array((keep.length + trim.length) * size);
    let i = 0;
    for (const j of keep) for (let k = 0; k < size; k++) data[i++] = channel.getComponent(j, k);
    for (const a of trim) for (let k = 0; k < size; k++) data[i++] = a[start + k];
    next.setAttribute(key, new THREE.BufferAttribute(data, size));
  }
  next.computeBoundingSphere();
  mesh.geometry = next;
  g.dispose();
}

export function openOrientalHotelRoom(group: THREE.Group, stone: THREE.Material, glass: THREE.Material) {
  const layers = group.children as THREE.Mesh[];
  openBand(layers.find(o => o.material === stone)!, 20.64, 7.52, 17.13, 16);
  openBand(layers.find(o => o.material === glass)!, radius, sill, head, 22);
  return group;
}
