import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { arc, arcBays, bayU, both, level, pi, reveal, roof, sides, south, west, xEdge, zEdge,
  type Merchants } from './space-shanghai-merchants-tower-kit';

type Elevation = typeof sides[number];
export const base = level(3) - .93;
const bridge = level(24) - .93, screens = level(28) - .93, upper = level(29) - .93;

// The short faces have one pair of punched panes next to the recess,
// the East Lujiazui Road face has two. Dark belts alternate across the
// corner ribbons, continuing through the shadowed reveal at the drum.
function fins(k: Merchants, { face: f, long, offset, span, depth }: Elevation, sign: number) {
  const { m, rect, pane } = k;
  const count = long ? 2 : 1, pitch = (span - reveal) / (3 * count + 6);
  const at = (n: number) => sign * (reveal + n * pitch);
  const officeCorner = long && (f === south ? sign < 0 : sign > 0);
  const end = roof - .93;
  for (let i = 0; i <= count; i++) {
    const u = at(3 * i + .5);
    rect(m.silver, f, u, (end + base) / 2, depth - .068, pitch, end - base, .378);
    // Thin dark edge trims also serve as the lighting channels.
    if (!i) {
      rect(m.steel, f, at(.045), (end + base) / 2, depth + .123, .086, end - base, .029);
      pane(m.glow, f, u - .098, u + .098, upper, end, depth + .141);
    }
  }
  for (let j = 0; j <= count; j++) {
    const edge = j === count;
    const a = at(j * 3 + 1), b = edge ? sign * span : at(j * 3 + 3);
    const l = Math.min(a, b), r = Math.max(a, b);
    const bays = edge ? 5 : 2, step = (r - l) / bays;
    const col = offset + Math.round(18 + (l + .13) / pitch);
    for (let n = 3; n < 38; n++) {
      const y = level(n), low = y + .464, high = level(n + 1) - .93;
      const band = edge && n % 2 === 0 ? m.grey : m.silver;
      rect(band, f, (l + r) / 2, y - .233, depth - .021, r - l - .012, 1.394, .149);
      // The larger grille immediately over both transfer windows has real
      // blade depth. The small returns below and above use the louvre finish.
      const grille = !edge && (n === 28 || (long && j === 0 && (n < 6 || n === 35)));
      const clear = n === 33 && (f === west || (officeCorner && j > 0));
      pane(grille ? m.vent : clear ? m.glass : m.jade, f, l, r, low, high, depth, col, n, bays);
      if (clear || n < 6) {
        for (let i = 1; i < bays; i++) rect(m.ink, f, l + i * step, (low + high) / 2, depth, .055, high - low, .125);
        for (const y0 of [low, high]) rect(m.steel, f, (l + r) / 2, y0, depth + .008, r - l, .06, .096);
      }
      // A few hopper lights are open in the street photographs.
      if (!grille && !clear && (n * 5 + offset + (sign + 1) * 4 + j) % 17 === 2) {
        const left = l + step * ((n + j) % bays), right = left + step;
        const a = f(left, high - .08, depth + .046), b = f(right, high - .08, depth + .046);
        const c = f(right, high - 1.2, depth + .414), d = f(left, high - 1.2, depth + .414);
        m.opaque.quad(d, c, b, a);
        m.ink.chain([a, b, c, d], .054, 4, true);
        m.steel.strut(d, f(left, high - 1.2, depth), .032);
      }
    }
  }
  rect(m.grey, f, sign * (span - .031), (end + base) / 2, depth - .036, .067, end - base, .077);
}

// Deep curved channels flank the four corner piers. Above the transfer
// window the end elevations step back to the radius of the roof pavilion.
function flute(k: Merchants, { face: f, long, depth, offset }: Elevation, high: boolean) {
  const { m, pane } = k;
  const start = high ? 29 : 3, limit = high ? 38 : 24;
  const point = (u: number, y: number) => f(u, y, high ? arc(u) : depth - .754 - .058 * u * u);
  const cheek = high ? arc(reveal) : depth - .754 - .058 * reveal * reveal;
  for (let i = 0; i < arcBays; i++) {
    const a = bayU(i), b = bayU(i + 1);
    for (let n = start; n < limit; n++) {
      const low = level(n) - .93, y = level(n) + .464, top = level(n + 1) - .93;
      const vent = long && n === 15;
      (vent ? m.vent : m.opaque).quad(point(b, low), point(b, y), point(a, y), point(a, low));
      const mat = vent ? m.vent : f === west && n === 33 ? m.glass : m.jade;
      mat.quad(point(b, y), point(b, top), point(a, top), point(a, y), offset + 23 + i, n + .035,
        offset + 24 + i, n + .965);
    }
    if (i) m.ink.strut(point(a, level(start) - .93), point(a, level(limit) - .93), .037);
  }
  for (const s of both) {
    const returnFace: Face = (u, y, d = 0) => f(s * (reveal - d), y, s * u);
    const left = s < 0 ? -depth : cheek, right = s > 0 ? depth : -cheek;
    for (let n = start; n < limit; n++) {
      const low = level(n) - .93, y = level(n) + .464, top = level(n + 1) - .93;
      pane(m.grey, returnFace, left, right, low, y, 0);
      pane(high ? m.silver : m.opaque, returnFace, left, right, y, top, 0);
    }
  }
  // Reveals are open all the way to their soffits. The sill also makes
  // the recess read correctly in a top-down inspection of the roof.
  const edge = Array.from({ length: arcBays + 1 }, (_, i) => bayU(i));
  const y = high ? upper : base, t = high ? roof - .93 : bridge;
  for (let i = 0; i < arcBays; i++) {
    const a = edge[i], b = edge[i + 1];
    m.grey.quad(f(a, y, depth), f(b, y, depth), point(b, y), point(a, y));
    if (!high) m.grey.quad(f(b, t, depth), f(a, t, depth), point(a, t), point(b, t));
  }
}

function transfer(k: Merchants, { face: f, depth, offset }: Elevation) {
  const { m, pane, rect } = k;
  const h = screens - bridge, screenH = upper - screens;
  pane(m.jade, f, -reveal, reveal, bridge, screens, depth - .156, offset + 2, 24, 8, 1);
  for (const u of [-reveal + .072, 0, reveal - .072]) {
    rect(m.steel, f, u, bridge + h / 2, depth + .018, u ? .157 : .461, h, .363);
  }
  for (const y of [bridge + .301, screens - .301]) {
    rect(m.grey, f, 0, y, depth - .022, reveal * 2, .602, .468);
    rect(m.steel, f, 0, y - .23, depth + .224, reveal * 2, .071, .068);
  }
  pane(m.vent, f, -reveal, reveal, screens, upper, depth - .22);
  for (let i = -24; i <= 24; i++) rect(m.ink, f, i * .252, screens + screenH / 2, depth - .095, .064, screenH, .249);
  for (const s of [-1, 0, 1]) rect(m.silver, f, s * (reveal - .11), screens + screenH / 2, depth + .061, s ? .22 : .76, screenH, .199);
  for (const y of [screens + .196, upper - .196]) rect(m.silver, f, 0, y, depth + .047, reveal * 2, .392, .19);
}

function roundel({ g, m }: Merchants, f: Face) {
  const h = roof - 5.12;
  // Raised open C and folded twin peaks on a dark circular backing.
  onFace(g, f, new THREE.CylinderGeometry(3.41, 3.41, .68, 48).rotateX(pi / 2)
    .translate(0, h, zEdge + .356), m.ink.material);
  const rim = new THREE.RingGeometry(2.879, 3.279, 48, 1, .237, 2 * pi - .524);
  onFace(g, f, rim.translate(0, h, zEdge + .733), m.gold.material);
  const peaks = new THREE.Shape([
    [-2.62, -.39], [-1.064, 1.82], [.38, -.36], [1.147, .751], [2.694, -1.523],
    [1.847, -1.523], [1.12, -.471], [.327, -1.623], [-1.07, .573], [-2.034, -.86],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  onFace(g, f, new THREE.ExtrudeGeometry(peaks, { depth: .096, bevelEnabled: false })
    .translate(0, h, zEdge + .691), m.gold.material);
}

function badgeWall(k: Merchants, { face: f, offset }: Elevation) {
  const { m, pane, rect } = k;
  for (let n = 29; n < 38; n++) {
    const y = level(n);
    pane(m.jade, f, -reveal, reveal, y + .464, level(n + 1) - .93, zEdge, offset + 13, n, 8);
    rect(m.silver, f, 0, y - .233, zEdge - .067, reveal * 2, 1.394, .249);
  }
  rect(m.silver, f, 0, (upper + roof - .93) / 2, zEdge + .019, 1.18, roof - .93 - upper, .205);
  for (const s of both) {
    rect(m.grey, f, s * (reveal + 2.73), level(33) + 1.56, zEdge + .209, 2.444, 17.61, .173);
    pane(m.glow, f, s * (reveal + 2.73) - .195, s * (reveal + 2.73) + .195, level(31), level(35), zEdge + .308);
    rect(m.vent, f, s * (reveal + 2.73), level(35) + 1.5, zEdge + .312, 2.33, 3.65, .091);
  }
  roundel(k, f);
}

function cap({ m, slab, box }: Merchants) {
  const points: Plan = [];
  for (const s of both) {
    points.push([s * xEdge, -s * zEdge], [s * xEdge, -s * reveal]);
    for (let i = 0; i <= arcBays; i++) {
      const u = bayU(i);
      points.push([s * arc(u), s * u]);
    }
    points.push([s * xEdge, s * reveal], [s * xEdge, s * zEdge]);
    box(m.grey, 0, roof + .416, s * (zEdge - .179), xEdge * 2, .832, .358);
    box(m.steel, 0, roof + .852, s * (zEdge - .179), xEdge * 2 + .072, .057, .406);
    for (const t of both) {
      const z = t * (zEdge + reveal) / 2;
      box(m.grey, s * (xEdge - .184), roof + .418, z, .368, .841, zEdge - reveal);
      box(m.steel, s * (xEdge - .184), roof + .848, z, .409, .064, zEdge - reveal);
    }
  }
  slab(m.grey, points, roof, .93);
}

export function facade(k: Merchants) {
  for (const side of sides) {
    for (const s of both) fins(k, side, s);
    flute(k, side, false);
    transfer(k, side);
    if (side.long) badgeWall(k, side);
    else flute(k, side, true);
  }
  cap(k);
}
