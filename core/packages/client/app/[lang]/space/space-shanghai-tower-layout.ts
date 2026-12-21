import { between, length, type Plan, type Point } from './space-shanghai-block';
import survey from './space-shanghai-tower-plan.json';
import type { Vec3 } from './space-state';

export const { h, belts, zones } = survey;
export const towerCentre: Point = [206.4, 1986.6];
export const tau = Math.PI * 2;
export const polar = (r: number, angle: number): Point => [r * Math.cos(angle), r * Math.sin(angle)];
export const circle = (r: number, count = 96): Plan => Array.from({ length: count }, (_, i) => polar(r, tau * i / count));
export const up = ([x, z]: number[], y: number): Vec3 => [x, y, z];
export const at = (angle: number, y: number, radius: number) => up(polar(radius, angle), y);
export const rotation = (height: number) => (150 + (height - 45) * 120 / 560) * Math.PI / 180;
export const radius = (p: Point) => Math.hypot(...p);
export const azimuth = (p: Point) => Math.atan2(p[1], p[0]);
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// 136 convex bays, then two four-bay returns meeting in the recessed P141.
// All coordinates in the file are local metres. Heights are indexed by floor
// number. The 120-degree reference interval begins 45 m above the pavement.
export function sectionPoint(index: number, height: number): Point {
  const [x, z] = survey.profile[index % 144];
  const [a, b] = polar(.5586 ** ((height - 45) / 560), rotation(height));
  return [x * a - z * b, z * a + x * b];
}

export function inset(ring: Plan, depth: number): Plan {
  const normals = ring.map<Point>((p, i) => {
    const q = ring[(i + 1) % ring.length], d = length(p, q);
    return [(q[1] - p[1]) / d, (p[0] - q[0]) / d];
  });
  return ring.map(([x,z], i) => {
    const [a,b] = normals[(i + ring.length - 1) % ring.length], [c,d] = normals[i];
    const t = depth / (1 + a*c + b*d);
    return [x - (a+c)*t, z - (b+d)*t];
  });
}

export function section(height: number, depth = 0): Plan {
  const ring = survey.profile.map((_, i) => sectionPoint(i, height));
  return depth ? inset(ring, depth) : ring;
}

// Each triangular cut remains star-shaped, including the V. Intersect a
// common ray with both stepped rings to keep their sill surfaces ordered.
function rayTable(ring: Plan) {
  const nodes = ring.map(p => ({ p, a: (azimuth(p) + tau) % tau })).sort((a,b) => a.a-b.a);
  return (angle: number) => {
    const t = (angle + 2 * tau) % tau;
    let lo = 0, hi = nodes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid].a <= t) lo = mid + 1;
      else hi = mid;
    }
    const [a,b] = nodes[(lo + nodes.length - 1) % nodes.length].p;
    const [c,d] = nodes[lo % nodes.length].p;
    return (a*d - b*c) / (Math.cos(t)*(d-b) - Math.sin(t)*(c-a));
  };
}

export function flashing(height: number, lower: Plan, upper: Plan) {
  const curve = section(height), a = rayTable(lower), b = rayTable(upper), dir = rotation(height);
  const step = (t: number) => a(t + dir) - b(t + dir);
  const phase = (p: Point) => turn(azimuth(p) - dir);
  const start = phase(curve[134]), end = phase(curve[2]);
  // Include both mouths, the two shifted creases and the exchanges of
  // outermost pane between them. A single centreline misses the fold.
  const knot = [start, ...[...lower, ...upper].map(phase).filter(t => t > start && t < end), end].sort((x,y) => x-y);
  const angles = curve.slice(3,134).map(phase);
  for (let j = 0; j < knot.length; j++) {
    let x = knot[j], y = knot[j+1];
    angles.push(x);
    if (j+1 < knot.length && step(x) * step(y) < 0) {
      for (let k=0; k<16; k++) {
        const m = .5*(x+y);
        if (step(x) * step(m) > 0) x = m;
        else y = m;
      }
      angles.push(.5*(x+y));
    }
  }
  const front: Plan = [], back: Plan = [];
  for (const t of angles) {
    const angle = t + dir, u = a(angle), v = b(angle);
    const p = polar(Math.max(u,v) + .058, angle);
    if (front.length && length(front[front.length-1],p) < .005) continue;
    front.push(p);
    back.push(polar(Math.min(u,v) - .092, angle));
  }
  return { front, back };
}

export function hangers(height: number, inside: number) {
  const ring = section(height,.4), hit = rayTable(ring), phi = rotation(height);
  const pairs: Point[][] = [];
  const outer = survey.supports.map((v, i) => {
    const angle = phi + v * Math.PI/180;
    const pinned = i === 0 ? 0 : i === 23 ? 136 : i === 24 ? 140 : -1;
    const p = pinned < 0 ? polar(hit(angle),angle) : ring[pinned];
    const j = pinned < 0 ? ring.reduce((j,q,k) => length(q,p)<length(ring[j],p) ? k : j,0) : pinned;
    pairs.push([ring[(j+143)%144], ring[(j+1)%144]].map(q => between(p,q,.141/length(p,q))));
    return p;
  });
  const inner = survey.supports.slice(0,24).map(v => polar(inside, phi+v*Math.PI/180));
  const landings = [0,1,2].map(i => {
    const angles = Array.from({length:13}, (_,j) => phi+(60+120*i+8.6*(j-6)/6)*Math.PI/180);
    const arc = angles.map(t => {
      const d = hit(t) - inside;
      return polar(inside+Math.max(.06,Math.min(1.7,.72*d,d-.42)),t);
    });
    inner[8*i+3] = arc[0];
    inner[8*i+4] = arc[12];
    return arc.concat(angles.reverse().map(t => polar(inside-.07,t)));
  });
  return { ring, pairs, inner, outer, landings, links: survey.links };
}
