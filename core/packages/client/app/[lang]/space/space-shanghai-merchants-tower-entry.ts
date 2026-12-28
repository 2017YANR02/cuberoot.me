import type { Face } from './space-shanghai-block';
import inscriptions from './space-shanghai-inscriptions.json';
import { base } from './space-shanghai-merchants-tower-facade';
import { both, hall, north, pi, reveal, sides, south, street, west, xEdge, zEdge,
  type Merchants } from './space-shanghai-merchants-tower-kit';

const lintel = 7.211, door = 21.436;

function steps({ m, rect }: Merchants, f: Face, d: number, half: number) {
  const h = (hall - street) / 5;
  for (let i = 0; i < 5; i++) {
    const y = street + h * (i + 1), front = d + 2.117 - i * .351, w = 2 * (half - .118 * i);
    rect(m.grey, f, 0, (y + street) / 2, front - .1755, w, y - street, .351);
    rect(m.black, f, 0, y - .029, front + .002, w + .007, .058, .029);
  }
  rect(m.grey, f, 0, (street + hall) / 2, d + .181, 2 * (half - .476), hall - street, .362);
}

function canopy({ m, rect }: Merchants, f: Face, d: number, span: number, length: number) {
  const out = d + length, y = lintel + .118, w = span / 6;
  m.shop.quad(f(-span / 2, y, out), f(span / 2, y, out), f(span / 2, y, d), f(-span / 2, y, d));
  for (let i = -3; i <= 3; i++) {
    const u = i * w;
    rect(m.steel, f, u, y, d + length / 2, .087, .336, length);
    rect(m.ink, f, u, y - .168, d + length / 2, .124, .043, length);
    if (i === 3) continue;
    for (let j = 1; j <= 3; j++) rect(m.white, f, u + w / 2, y - .026, d + length * j / 4, w - .087, .217, .122);
  }
  rect(m.silver, f, 0, y, out + .11, span + .143, .408, .22);
  for (const s of both) rect(m.grey, f, 0, y + .19 * s, out + .231, span + .175, .038, .088);
  for (const i of [-1, 0, 1]) rect(m.ink, f, i * 2 * w, y, out + .222, .024, .392, .007);
}

function revolvingDoor({ m, cylinder }: Merchants, u: number) {
  const r = 1.428, low = hall + .029, high = hall + 2.89;
  const p = (a: number, y: number, radius = r) => west(u + radius * Math.sin(a), y, door + radius * Math.cos(a));
  cylinder(m.steel, -door, high + .164, u, r + .076, .344, 32);
  cylinder(m.ink, -door, high - .016, u, r + .031, .038, 32);
  cylinder(m.steel, -door, low - .019, u, r + .03, .032, 32);
  cylinder(m.steel, -door, (low + high) / 2, u, .073, high - low, 10);
  for (const side of both) {
    const start = side * pi / 2 - .73;
    for (let i = 0; i < 8; i++) {
      const a = start + .1825 * i, b = a + .1825;
      m.glass.quad(p(a, low), p(a, high), p(b, high), p(b, low));
      for (const h of [low + .032, high - .046]) m.steel.strut(p(a, h), p(b, h), .052);
    }
    for (const i of [0, 4, 8]) {
      const a = start + i * .1825;
      m.ink.strut(p(a, low), p(a, high), .057);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = .42 + i * 2 * pi / 3;
    m.glass.quad(p(a, low, .06), p(a, high, .06), p(a, high, 1.39), p(a, low, 1.39));
    m.ink.strut(p(a, low, 1.391), p(a, high, 1.391), .054);
    for (const y of [low + .053, low + .946]) m.steel.strut(p(a, y, .05), p(a, y, 1.39), .046);
  }
}

function mainDoor(k: Merchants) {
  const { m, box, pane, label } = k;
  const top = hall + 3.239;
  steps(k, west, xEdge, 7.59);
  canopy(k, west, xEdge, 11.23, 6.181);
  box(m.grey, -(xEdge + door) / 2, lintel + .091, 0, xEdge - door, .182, 12.707);
  pane(m.shop, west, -reveal, reveal, top, lintel, door);
  for (let i = -4; i <= 4; i++)
    box(m.steel, -door, (top + lintel) / 2, i * 1.48, .113, lintel - top, .052);
  for (const s of both) {
    revolvingDoor(k, 1.934 * s);
    for (const u of [3.471, 5.48, 6.213]) box(m.steel, -door, (hall + top) / 2, u * s, .14, top - hall, .099);
    pane(m.glass, west, s * 5.49, s * reveal, hall, top, door);
    box(m.steel, -door, top - .182, s * 4.855, .324, .364, 2.99);
    // The bypass leaves fold back against the reveals, clear of the rotors.
    pane(m.glass, south, -door, -door + 1.74, hall + .038, top - .414, s * 5.378);
    box(m.steel, -door + 1.764, (top + hall - .393) / 2, s * 5.378, .071, top - hall - .393, .071);
    box(m.ink, -door + 1.583, hall + 1.258, s * 5.312, .055, .99, .048);
    for (const h of [hall + .07, top - .433]) box(m.ink, -door + .87, h, s * 5.378, 1.74, .072, .044);
    box(m.silver, -door, hall + 1.475, s * .43, .119, 2.95, .092);
  }
  box(m.steel, -door, top - .18, 0, .332, .362, 1.054);
  pane(m.glass, west, -.42, .42, hall, top - .361, door);
  label(m.ink, west, '161', [0, top - .148, door + .169], .474, .155, .023);
  box(m.floor, -18.958, hall + .008, 0, 1.9, .016, 10.54);
}

function branchDoor(k: Merchants) {
  const { m, pane, box, label } = k;
  const d = zEdge - 1.09, y = hall + 3.23;
  steps(k, south, zEdge, 7.334);
  canopy(k, south, zEdge, 10.408, 2.701);
  pane(m.shop, south, -reveal, reveal, y, lintel, d);
  for (const s of both) {
    pane(m.glass, south, 1.719 * s, reveal * s, hall, y, d);
    for (const u of [1.719, 3.267, 4.816, 6.309]) box(m.steel, u * s, (hall + lintel) / 2, d, .065, lintel - hall, .145);
    box(m.ink, 1.86 * s, hall + 1.223, d + .097, .045, 1.275, .051);
  }
  box(m.steel, 0, y, d, 12.67, .308, .26);
  box(m.red, 0, 5.517, d + .11, 8.036, 1.247, .19);
  label(m.white, south, inscriptions.cmb0, [0, 5.697, d + .211], 3.532, .587, .047);
  label(m.white, south, 'CHINA MERCHANTS BANK', [0, 5.207, d + .211], 3.5, .141, .028);
}

function cladding(k: Merchants) {
  const { m, rect, pane, label } = k;
  for (const { face, depth: d, span, offset } of sides) {
    const active = face === south || face === west;
    const left = active ? reveal : 0;
    for (const s of both) {
      const length = span - left, mid = s * (left + length / 2);
      const post = active ? 1.847 : 1.39, bays = Math.round((length - post) / 1.498);
      const bay = (length - post) / bays;
      const live = face === west || face === south || (face === north && s > 0);
      rect(m.stone, face, s * (left + post / 2), (lintel + hall) / 2, d - .775, post - .011, lintel - hall, 1.554);
      for (let j = 0; j < bays; j++) {
        const a = s * (left + post + j * bay), b = a + s * bay;
        const curtain = live ? m.shop : m.jade;
        pane(curtain, face, Math.min(a, b), Math.max(a, b), hall, lintel, d - .32, offset + j, 1, 1, 2);
        rect(m.stone, face, b - .148 * s, (hall + lintel) / 2, d - .177, .296, lintel - hall, .445);
        rect(m.grey, face, (a + b) / 2, 4.494, d - .32, bay, .095, .179);
        rect(m.steel, face, (a + b) / 2, hall + .034, d - .32, bay, .068, .12);
      }
      rect(m.stone, face, mid, (lintel + base) / 2, d - .187, length, base - lintel, .416);
      if (face === south || (face === west && s > 0)) {
        const width = face === south ? 8.561 : 6.761;
        rect(m.red, face, s * (span - width / 2), 7.057, d + .093, width, .824, .098);
        label(m.white, face, inscriptions.cmb0, [s * (span - width / 2), 7.068, d + .148], 2.727, .438, .034);
      }
    }
    if (active) {
      rect(m.silver, face, 0, (base + lintel) / 2, d - .128, reveal * 2, base - lintel, .276);
    }
  }
}

function court({ m, box, rect, oval }: Merchants) {
  // Keep the two mapped service lanes and their junction. The shared
  // drop-off paving across the west lane sits only 18 mm above the road.
  box(m.paving, -24.21, street / 2, 0, 2.62, street, zEdge * 2);
  box(m.paving, 0, street / 2, 20.754, xEdge * 2, street, 2.968);
  box(m.grey, -27.907, .014, 0, 4.814, .028, 10.39);
  box(m.paving, -32.764, street / 2, -4.98, 5.091, street, 15.08);
  for (let i = -2; i <= 2; i++) {
    box(m.stone, -27.91, .032, i * 2.351, 4.761, .008, .213);
    if (i < 2) box(m.stone, -32.764, street + .006, i * 2.351, 5.091, .012, .174);
  }
  // Inlaid diagonals across the recessed link repeat the paving in the
  // 161 entrance photograph. A small height break separates the crossing
  // from the pedestrian apron on either side.
  for (const s of both) {
    const level = .036 + .002 * s, upper = street + .011 + .002 * s;
    m.stone.strut([-30.211, level, 4.876 * s], [-25.61, level, -4.876 * s], .197, 4, .012);
    m.stone.strut([-35.156, upper, -2.429 + s * 4.591],
      [-30.359, upper, -2.429 - s * 4.591], .173, 4, .009);
  }
  for (const d of [-30.152, -25.655]) box(m.stone, d, .032, 0, .147, .008, 10.351);
  // A low blue panel and a small vertical parking marker flank the stair.
  box(m.blue, -24.689, street + .341, -8.691, .061, .409, 1.047);
  for (const z of [-9.009, -8.359]) box(m.steel, -24.689, street + .073, z, .069, .146, .063);
  m.white.strut(west(-8.992, .562, 24.733), west(-8.38, .562, 24.733), .039);
  m.white.chain([west(-8.521, .692, 24.733), west(-8.378, .562, 24.733), west(-8.521, .432, 24.733)], .043);
  box(m.ink, -23.616, street + 1.212, 9.327, .091, 2.424, .084);
  box(m.blue, -23.646, street + 2.309, 9.327, .113, .951, .524);
  m.white.chain([west(9.199, 2.41, 23.717), west(9.199, 2.837, 23.717), west(9.371, 2.837, 23.717),
    west(9.453, 2.781, 23.717), west(9.453, 2.666, 23.717), west(9.371, 2.607, 23.717),
    west(9.199, 2.607, 23.717)], .041);
  for (const f of [west, south]) for (const s of both) {
    const d = f === west ? xEdge : zEdge;
    const n = f === west ? 7 : 9, length = n * 1.393, u = 7.828 + length / 2;
    rect(m.black, f, u * s, street + .324, d + 1.119, length, .648, 1.18);
    rect(m.paving, f, u * s, street + .673, d + 1.119, length + .047, .07, 1.216);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = f(s * (8.557 + i * 1.393), street + .827, d + 1.118);
      oval(i % 3 === 1 ? m.shoot : m.leaf, x, y, z, .813, .421 + .048 * Math.cos(i), .545);
    }
  }
}

export function entry(k: Merchants) {
  court(k);
  cladding(k);
  mainDoor(k);
  branchDoor(k);
}
