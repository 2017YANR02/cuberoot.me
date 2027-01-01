import { between, front, length, offsetPoint, planPoint, type Plan, type Point } from './space-shanghai-block';
import { apartments, sheet, type Apartments } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Clear balcony guards use the residential glass shader. Keep them
// separate from the occupied-room glazing so day and night both read.
export function bayKit(...args: Parameters<typeof apartments>) {
  const k = apartments(...args);
  const lobby = new Members(k.g, k.foyer);
  const louvre = new Members(k.g, k.shade);
  const complete = () => {
    lobby.flush();
    louvre.flush();
    return k.build();
  };
  return { ...k, lobby, louvre, complete };
}
export type BayKit = ReturnType<typeof bayKit>;
export const baySill = 5.153;
const at = ([x, z]: Point, h: number): Vec3 => [x, h, z];

// Interpolate the survey knots with length-weighted tangents. Preserve
// the ends, so each folded return meets both arcs without a corner gap.
function arc(p: Plan) {
  const result: Plan = [];
  const tangent = (i: number) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const w = length(a, b);
    return [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
  };
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], w = length(a, b);
    const l = tangent(i - 1), r = tangent(i);
    const n = Math.max(2, Math.round(w / 6.8));
    for (let j = 0; j < n; j++) {
      const t = j / n, s = 1 - t;
      const coord = (k: number) =>
        a[k] * s * s * (1 + 2 * t) + b[k] * t * t * (1 + 2 * s) + w * s * t * (s * l[k] - t * r[k]);
      result.push([coord(0), coord(1)]);
    }
  }
  result.push(p[p.length - 1]);
  return result;
}

export function setback(p: Plan, depth: number) {
  const ring = [p[p.length - 1], ...p, p[0]];
  return p.map((_, i) => offsetPoint(ring, i + 1, depth));
}

function vertical(m: Members, a: Point, b: Point, low: number, high: number) {
  m.quad(at(a, low), at(a, high), at(b, high), at(b, low), 0, 0, length(a, b), high - low);
}

// The 2012 pair at Lane 566 has a slot in each short elevation. The
// edge slabs return around it. The later wings have no deep slot here.
function foldedEnd(a: Point, b: Point, east: boolean): Plan {
  const f = front(a, b), w = length(a, b);
  const u = east ? w * .039 : -w * .064;
  const half = Math.min(1.979, w * .107);
  return [planPoint(f, u + half), planPoint(f, u + half, -1.091),
    planPoint(f, u - half, -1.091), planPoint(f, u - half)];
}

function slabEdge(k: Apartments, a: Point, b: Point, e: Point, f: Point, y: number, guarded: boolean) {
  const low = y - .283;
  k.post.quad(at(e, low), at(f, low), at(b, low), at(a, low));
  k.trim.quad(at(a, y), at(b, y), at(f, y), at(e, y));
  vertical(k.trim, e, f, low, y);
  if (guarded) {
    vertical(k.glass, e, f, y, y + 1.18);
    vertical(k.trim, e, f, y + 1.179, y + 1.244);
  }
}

export function towerSkin(k: BayKit, p: Plan, roof: number, rows: number, first: boolean) {
  const north = arc(p.slice(1, 5)), south = arc([...p.slice(5), p[0]]);
  const smooth = [...north, ...south];
  const wall = first ? [...north, ...foldedEnd(p[4], p[5], true), ...south, ...foldedEnd(p[0], p[1], false)] : smooth;
  const outer = setback(wall, first ? -.786 : -.569);
  const pitch = (roof - baySill) / rows;
  const southStart = north.length + (first ? 4 : 0), southEnd = southStart + south.length - 1;
  let start = 0;
  for (let i = 0; i < wall.length; i++) {
    const j = (i + 1) % wall.length, a = wall[i], b = wall[j];
    const f = front(a, b), w = length(a, b), bays = Math.max(1, Math.round(w / 1.684));
    const end = (i >= north.length - 1 && i < southStart) || i >= southEnd;
    const shaft = end && w < 4.31;
    sheet(shaft ? k.cap : k.skin, f, baySill - .201, roof + .016, -w / 2, w / 2, 0, start, 0, start + bays, rows);
    if (w > 4.31) {
      for (let h = 0; h < bays; h++) {
        const u = w * (h / bays - .5);
        sheet(k.post, f, baySill, roof, u - .024, u + .024, .034);
      }
    }
    for (let level = 0; level <= rows; level++) {
      const y = baySill + level * pitch;
      slabEdge(k, a, b, outer[i], outer[j], y, level !== rows && !shaft);
      if (shaft) {
        sheet(k.post, f, y - .313, y + .175, -w / 2, w / 2, .066);
      } else if (level < 2 && w > 3.8) {
        const n = Math.max(1, Math.round(w / 3.4));
        for (let j = 0; j < n; j++) {
          const u = w * ((j + .5) / n - .5), h = y - .293;
          k.lamp.quad(f(u, h, .354), f(u + .171, h, .354), f(u + .171, h, .465), f(u, h, .465));
        }
      }
    }
    start += bays;
  }
  k.slab({ xz: wall, y: [baySill - .244, baySill] }, k.concrete);
  k.slab({ xz: wall, y: [roof - .273, roof] }, k.concrete);
  return smooth;
}

// Deep horizontal blades screen the rooftop plant. Curve the exposed
// corners more tightly than the glass below to leave the stepped end bays.
export function shadeRing(smooth: Plan, shrink: number, r: number, split: boolean) {
  const p = setback(smooth, shrink);
  const ring: Plan = [];
  p.forEach((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const cross = (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]);
    if (Math.abs(cross) < .36 * length(c, a) * length(c, b)) {
      ring.push(c);
      return;
    }
    const l = between(c, a, r / length(a, c)), q = between(c, b, r / length(b, c));
    for (let j = 0; j <= 3; j++) {
      const t = j / 3;
      ring.push(between(between(l, c, t), between(c, q, t), t));
    }
    if (split && length(c, b) > 13.23) {
      const e = front(c, b);
      ring.push(planPoint(e, 2.639), planPoint(e, 2.639, -3.406),
        planPoint(e, -1.755, -3.406), planPoint(e, -1.755));
    }
  });
  return ring;
}
