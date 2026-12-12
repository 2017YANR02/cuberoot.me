import type { Vector3 } from 'three';
import { type Mold, PAD, paintSurface } from './nxn/speedMold';

type Sample = { p: Vector3; n: Vector3; id: number; index?: number };

// Split the skin at the actual colour boundaries, including across the rounded
// ridges. A triangle straddling a mitre gets a separate set of vertices on
// each side. The ABS injections wrap onto the rubbing faces as far as join.
function skin(m: Mold, { paint, axis, clearance, join, pad = PAD, compression = 1 }: TriangularShell) {
  const ids = [...paint.keys(), PAD];
  const depth = (p: Vector3, i: number) => i === PAD ? 0 : paint[i].dot(p) - join;
  // Bisectors pass exactly through some arc samples. Round-off there
  // must not cut just one side of a shared edge into slivers.
  function margin(p: Vector3, a: number, b: number) {
    const d = depth(p, a) - depth(p, b);
    return Math.abs(d) < 1e-9 ? 0 : d;
  }
  function sample(p: Vector3, n: Vector3): Sample {
    // Scoop a spherical track out of the back of the centre/edge. Moving
    // parallel to its radial axis keeps the piece inside all its cut planes.
    if (clearance && p.lengthSq() < (clearance + .7) ** 2) {
      const h = axis.dot(p);
      const delta = Math.sqrt(Math.max(0, clearance ** 2 - p.lengthSq() + h * h)) - h;
      if (delta > -.65) {
        const t = Math.min(1, (delta + .65) / 1.3);
        if (compression < 1) {
          // Axial walls must keep their thickness and their outward normals
          // where they meet the track. Apply the inverse transpose of the
          // axial compression, leaving normals perpendicular to axis alone.
          const slope = compression * t;
          const sphere = p.clone().addScaledVector(axis, delta);
          n = n.clone().multiplyScalar(1 - slope)
            .addScaledVector(sphere, slope * n.dot(axis) / (h + delta)).normalize();
        }
        p.addScaledVector(axis, compression * (delta > .65 ? delta : .65 * t * t));
        if (compression === 1) n = n.clone().lerp(p.clone().normalize().negate(), t).normalize();
      }
    }
    let id = PAD;
    for (let i = 0; i < paint.length; i++) if (margin(p, i, id) > 0) id = i;
    return { p, n, id };
  }
  function index(v: Sample, id: number) {
    if (v.id === id && v.index !== undefined) return v.index;
    const lit = id === PAD ? .55 : .46 + .54 * Math.max(0, v.n.dot(paint[id])) ** 2;
    let rim = 2;
    if (id !== PAD) for (const j of ids) if (j !== id) rim = Math.min(rim, depth(v.p, id) - depth(v.p, j));
    const k = m.vertex(v.p, v.n, id === PAD ? pad : paintSurface(id), lit, Math.max(0, rim));
    if (id === v.id) v.index = k;
    return k;
  }
  function triangle(a: Sample, b: Sample, c: Sample) {
    if (a.id === b.id && b.id === c.id) {
      m.triangle(index(a, a.id), index(b, a.id), index(c, a.id));
      return;
    }
    for (const id of ids) {
      let poly = [a, b, c];
      for (const j of ids) {
        if (j === id || !poly.length) continue;
        const next: Sample[] = [];
        for (let i = 0; i < poly.length; i++) {
          const u = poly[i], v = poly[(i + 1) % poly.length];
          const f = margin(u.p, id, j), g = margin(v.p, id, j);
          if (f >= 0) next.push(u);
          if ((f < 0) !== (g < 0)) {
            const t = f / (f - g);
            next.push({ p: u.p.clone().lerp(v.p, t), n: u.n.clone().lerp(v.n, t).normalize(), id });
          }
        }
        poly = next;
      }
      const row = poly.map(v => index(v, id));
      for (let k = 2; k < row.length; k++) m.triangle(row[0], row[k - 1], row[k]);
    }
  }
  function strip(a: Sample[], b: Sample[], loop = false) {
    for (let j = 0; j < a.length - (loop ? 0 : 1); j++) {
      const k = (j + 1) % a.length;
      triangle(a[j], a[k], b[k]);
      triangle(a[j], b[k], b[j]);
    }
  }
  return { sample, strip };
}

interface TriangularShell {
  faces: Vector3[];
  balls: { r: number; center: Vector3; normal: Vector3; touches: (n: Vector3) => boolean }[];
  paint: Vector3[];
  axis: Vector3;
  clearance: number;
  compression?: number;
  join: number;
  pad?: number;
  opening?: (face: Vector3) => {
    radius: number;
    seat?: (center: Vector3, ring: Vector3[]) => void;
  } | undefined;
}

// Hull of balls tangent to the cut planes of a regular tetrahedral or
// octahedral cell. Smaller outside fillets keep the silhouette crisp,
// larger inside fillets form the six-way openings.
export function triangularShell(m: Mold, shell: TriangularShell) {
  const { faces, balls, paint, opening } = shell;
  const { sample, strip } = skin(m, shell);
  const segments = 9;
  for (const n of faces) {
    const tri = balls.filter(b => b.touches(n)).map(b => b.center.clone().addScaledVector(n, b.r));
    const center = tri[0].clone().add(tri[1]).add(tri[2]).multiplyScalar(1 / 3);
    const cap = paint.includes(n);
    const hole = opening?.(n);
    const perimeter: Vector3[] = [];
    for (let j = 0; j < 3; j++) for (let k = 0; k < segments; k++) {
      perimeter.push(tri[j].clone().lerp(tri[(j + 1) % 3], k / segments));
    }
    const ring = perimeter.map(p => p.clone().sub(center).normalize());
    let prev: Sample[] = [];
    const count = cap ? 5 : hole?.seat ? 3 : 11;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const row = perimeter.map((v, j) => {
        const p = center.clone().lerp(v, t);
        if (hole) p.addScaledVector(ring[j], (1 - t) * hole.radius);
        if (!cap) return sample(p, n);
        // Crown each panel, with a tangent return onto the perimeter.
        const bulge = .066 * (1 - t * t) ** 2;
        const tilt = .264 * t * (1 - t * t) / v.distanceTo(center);
        return sample(p.addScaledVector(n, bulge), n.clone().addScaledVector(ring[j], tilt).normalize());
      });
      if (i) strip(prev, row, true);
      prev = row;
    }
    hole?.seat?.(center, ring);
  }

  // A common tangent of unequal balls is a cone. Its normals lie on a
  // small circle, so arcs meet both spheres without a crease or clearance gap.
  for (const [i, a] of faces.entries()) for (const b of faces.slice(i + 1)) {
    const ends = balls.filter(o => o.touches(a) && o.touches(b));
    if (ends.length !== 2) continue;
    const [u, v] = ends;
    const rail = v.center.clone().sub(u.center);
    const shift = rail.clone().multiplyScalar((u.r - v.r) / rail.lengthSq());
    const arc = Array.from({ length: 11 }, (_, k) => a.clone().lerp(b, k / 10)
      .sub(shift).setLength(Math.sqrt(1 - shift.lengthSq())).add(shift));
    let prev: Sample[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const row = arc.map(n => sample(u.center.clone().lerp(v.center, t).addScaledVector(n, u.r + t * (v.r - u.r)), n));
      if (i) strip(prev, row);
      prev = row;
    }
    for (const ball of ends) {
      for (let i = 0; i <= 5; i++) {
        const row = arc.map(d => {
          const n = d.clone().lerp(ball.normal, i / 5).normalize();
          return sample(ball.center.clone().addScaledVector(n, ball.r), n);
        });
        if (i) strip(prev, row);
        prev = row;
      }
    }
  }
}
