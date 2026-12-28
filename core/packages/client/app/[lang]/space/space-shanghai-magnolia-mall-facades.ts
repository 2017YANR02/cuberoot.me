import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, front, length, onFace, panel, planPoint, ribbon, wordmark, type Face, type Plan,
} from './space-shanghai-block';
import { segmentedFace } from './space-shanghai-retail';
import { display } from './space-shanghai-magnolia-mall-atrium';
import { fillet, mullion, pillar, shift, shopGlass, skin, xyz, type Mall } from './space-shanghai-magnolia-mall-kit';
import { hall, L1, L2, L3, lobby, magnoliaWestGarden, magnoliaWetEdge, roof, trace, local } from './space-shanghai-magnolia-mall-plan';

// Starting at each end of a straight party wall prevents the spline from
// crossing the adjoining tower. Keep the W hotel drop-off and bridge seams.
export function outlines({ outline }: Mall) {
  const e = outline(1318376929), w = outline(1318376930);
  const curve = (p: Plan, divisions = 3) => trace(p, divisions, false);
  const eastRise = curve(e.slice(16, 21).reverse());
  const north = curve([e[16], e[15], e[14], e[13], e[12], between(e[12], e[11], .17),
    between(e[12], e[11], .843), e[11], e[10], e[9]]);
  const eastRoad = [e[9], ...curve([between(e[9], e[8], .893), e[8], e[7], between(e[7], e[6], .087)]), e[6]];
  const eastNose = curve(e.slice(1, 7).reverse(), 4);
  const eastStreet = [...eastRise, ...north.slice(1), ...eastRoad.slice(1), ...eastNose.slice(1), e[0]];
  const east = [e[0], e[23], e[22], e[21], ...eastStreet.slice(0, -1)];
  const coffee = curve(w.slice(0, 11));
  const wet = magnoliaWetEdge(w);
  const westCove = wet.slice(0, 16), westRiver = [...wet.slice(15), w[26]];
  const link = [w[26], w[27], ...magnoliaWestGarden.slice(9, 22).map(local)];
  const porch = curve(w.slice(32, 41), 2);
  const gallery = [w[40], ...curve(w.slice(41, 48), 2), w[48], ...curve(w.slice(49, 56), 2)];
  const northWalk = curve(w.slice(55, 66), 2);
  const westStreet = [...coffee, ...westCove, ...westRiver.slice(1)];
  const rear = [...link, ...porch.slice(1), ...gallery.slice(1), ...northWalk.slice(1)];
  const west = [...westStreet, ...rear.slice(1), w[66]];
  return { e, w, east, west, eastStreet, westStreet, eastRise, north, eastRoad, eastNose, coffee,
    westCove, westRiver, link, porch, gallery, northWalk };
}
export type Outlines = ReturnType<typeof outlines>;

// The two W pre-function spaces share a facade below the pool deck.
// Follow the original retail UV datum along the shifted glass. Split
// only at their end jambs and in the shadow of each aluminium spandrel.
function foyerGlass({ g, m }: Mall, p: Plan, link: boolean) {
  const opaque = link ? m.shop : m.boutique;
  const full = p.slice(1).reduce((d, b, i) => d + length(p[i], b), 0);
  const limits = link ? [14.21] : [full - 81.21, full - 14.87];
  let start = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i-1], b = p[i], w = length(a, b);
    const cuts = [start, ...limits.filter(t => t > start && t < start+w), start+w];
    for (let j = 1; j < cuts.length; j++) {
      const u = cuts[j-1], v = cuts[j];
      const left = u === start ? a : between(a, b, (u-start)/w);
      const right = v === start+w ? b : between(a, b, (v-start)/w);
      const distance = link ? (u+v)/2 : full-(u+v)/2;
      const row = (y: number) => [xyz(left, y), xyz(right, y)];
      const band = (lo: number, hi: number, glass = false) =>
        ribbon(g, row(lo), row(hi), glass ? m.clear : opaque,
          (s, t) => [u+s, 1.4 + 5.285 * (2 + ((t ? hi : lo)-L1)/6)]);
      if (distance > (link ? 14.21 : 81.21)) {
        band(L1, roof);
      } else {
        band(L1, L2+.21);
        band(L2+.21, L3-1.56, true);
        if (distance < 14.87) {
          band(L3-1.56, L3+.21);
          band(L3+.21, roof-1.56, true);
          band(roof-1.56, roof);
        } else band(L3-1.56, roof);
      }
    }
    start += w;
  }
}

// Individually curved glazing behind the projecting horizontal aluminium
// spandrels. At the WET terrace the slim 240 mm coping stays below its glass.
export function shopfront(s: Mall, line: Plan, style: 'street' | 'court' | 'cafe' | 'gallery' | 'pool' | 'hotel', foyer = false) {
  const { g, m } = s;
  const terrace = style === 'pool' || style === 'hotel';
  const step = style === 'court' || style === 'cafe' ? .92 : style === 'hotel' ? .23 : .57;
  const separate = style === 'cafe' || style === 'gallery';
  const lo = separate ? L2 : L1;
  if (foyer) foyerGlass(s, shift(line, -.037), style === 'hotel');
  else shopGlass(g, shift(line, -.037), lo, roof, style === 'hotel' ? m.shop : m.boutique,
    separate ? 3 : 2, separate ? 2 : 3);
  for (const [i, hi] of [L2, L3, roof].entries()) {
    const h = hi - (i === 0 && style === 'hotel' ? 1.33 : 1.56);
    const y = hi + (i === 2 ? terrace ? .24 : .86 : .211);
    const depth = step + (i === 1 ? .125 : 0);
    fillet(g, line, h, y, -.128, depth, i === 2 ? m.aluminium : m.porcelain, i === 2);
    skin(g, line, h + .077, h + .158, m.amber, depth + .019);
    skin(g, line, h + .721, h + .758, m.frame, depth + .014);
    if (i !== 2) skin(g, line, y - .071, y, m.steel, depth + .015);
  }
  let run = .4;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], w = length(a, b), f = front(a, b);
    if (style === 'gallery') {
      if (w > 2.738 && i % 7 === 1) display(s, f, L1, w, 4.481, i);
      else shopGlass(g, [a, b], L1, L2, m.boutique, 2);
    }
    for (; run < w; run += 3.17) {
      mullion(g, f, w / 2 - run, .071, -.092, .04, L1, roof - .77, m.frame);
    }
    run -= w;
  }
}

// The raised folds are built as curved ribbon profiles. All three
// projected returns follow the same vertical transition in the facade.
function fold({ g, m }: Mall, line: Plan, height: (p: number) => number, out: number, wallHeight: number) {
  const edge = shift(line, out);
  const at = (p: Plan, d: number) => p.map((q, i) => xyz(q, height(i / (p.length - 1)) + d));
  ribbon(g, at(line, 0), at(edge, 0), m.steel);
  ribbon(g, at(edge, 0), at(edge, .105), m.amber);
  ribbon(g, at(edge, .105), at(edge, wallHeight), m.aluminium);
  ribbon(g, at(edge, wallHeight), at(line, wallHeight), m.steel);
  ribbon(g, at(shift(line, out + .012), wallHeight * .53), at(shift(line, out + .012), wallHeight * .53 + .041), m.frame);
}

function mark(s: Mall, font: Font, face: Face, h: number, offset: number, scale = 1) {
  const { g, m } = s;
  const style = { depth: .083, weight: 0, curveSegments: 2 };
  wordmark(g, face, font, '上海白玉兰广场', [0, h, offset], 10.7 * scale, 1.095 * scale, m.white, style);
  wordmark(g, face, font, 'SINAR MAS PLAZA', [0, h - 1.191 * scale, offset], 11.25 * scale, .732 * scale, m.white, style);
  // Two interwoven ribbons in the illuminated motif over the mall name.
  for (let i = 0; i < 4; i++) {
    const points = Array.from({ length: 13 }, (_, k) => {
      const angle = (i + k / 12) * Math.PI / 2;
      const radius = scale * (1.628 - .284 * Math.cos(4 * angle));
      return face(radius * Math.cos(angle), h + 3.025 * scale + radius * Math.sin(angle), offset + .02);
    });
    for (let k = 1; k < points.length; k++) g.beam(points[k - 1], points[k], .282 * scale, k < 6 ? m.amber : m.jade);
  }
}

function southEntry(s: Mall, font: Font, e: Plan) {
  const { g, m } = s;
  for (const line of [[e[1], hall(6, 0)], [hall(-6, 0), e[0]]]) {
    shopGlass(g, line, L1, L2, m.boutique, 2);
    fillet(g, line, 4.59, 5.85, -.1, .49, m.porcelain);
  }
  const edge = [e[1], e[0]];
  shopGlass(g, edge, 4.78, roof - .63, m.shop, 3, 2);
  // The recessed drum of the entrance is visible from the drop-off.
  const arc: Plan = Array.from({ length: 17 }, (_, i) => hall(7.55 - i * .95, -.17 - .98 * (i / 8 - 1) ** 2));
  ribbon(g, arc.map(p => xyz(p, 5.12)), arc.map(p => xyz(p, roof - .47)), m.pavilion,
    (u, t) => [u / 1.448, 2 * t]);
  for (let i = 0; i < 32; i++) fillet(g, arc, 5.32 + .38 * i, 5.39 + .38 * i, .015, .192, m.frame);
  mark(s, font, segmentedFace(arc, 8), 9.31, .29);
  fillet(g, edge, roof - .65, roof + .67, -.13, 1.41, m.aluminium, true);
  fillet(g, edge, roof - .653, roof - .591, .17, 1.435, m.amber);
  const lip = Array.from({ length: 13 }, (_, i) => hall(7.15 - i * 1.19, -3.26 + .8 * (i / 6 - 1) ** 2));
  const canopy = [...lip, hall(-7.13, .29), hall(7.15, .29)];
  g.extrude({ points: canopy }, 4.588, .492, m.aluminium);
  skin(g, lip, 4.717, 4.845, m.amber, .023);
  for (let i = -5; i <= 5; i++) panel(g, lobby, [.145, .038, 2.1], [i * 1.288, 4.578, 1.36], m.white);
  // Two folded silver wing walls below the tall reveal.
  const wing = Array.from({ length: 12 }, (_, i) => hall(-6.71 - i * .752, -.091));
  fold(s, wing, t => 9.641 - 5.211 * THREE.MathUtils.smootherstep(t, .16, .83), .78, 1.377);
  fold(s, wing, t => 5.08 - 4.859 * THREE.MathUtils.smootherstep(t, .16, .801), .697, 1.061);
  // Two lines of sliding glass, each pulled fully clear of the centre.
  for (const d of [0, -2.76]) {
    for (const side of [-1, 1]) {
      const x = side * 3.97;
      skin(g, [planPoint(lobby, x + 2.03, d), planPoint(lobby, x - 2.03, d)], L1, 3.53, m.clear);
      for (const u of [1.94, 3.938, 5.99]) panel(g, lobby, [.097, 3.342, .127], [side * u, 1.879, d], m.steel);
      for (const y of [.304, 1.228, 3.421]) panel(g, lobby, [4.034, .09, .12], [x, y, d], m.bronze);
      panel(g, lobby, [.061, 1.2, .103], [side * 2.154, 1.33, d + .131], m.steel);
      panel(g, lobby, [3.57, .064, .084], [x, 1.424, d + .066], m.amber);
    }
    panel(g, lobby, [12.28, .29, .23], [0, 3.597, d], m.frame);
    panel(g, lobby, [11.78, .047, .256], [0, 3.482, d], m.white);
    skin(g, [planPoint(lobby, 6, d), planPoint(lobby, -6, d)], 3.74, 4.629, m.clear);
  }
  for (const u of [-6, 6]) skin(g, [hall(u, 0), hall(u, 2.76)], .21, 4.61, m.clear);
  panel(g, lobby, [3.65, .019, 2.43], [0, .225, -1.38], m.basalt);
  for (let k = -7; k <= 7; k++) panel(g, lobby, [3.513, .011, .023], [0, .243, -1.38 + k * .147], m.steel);
}

function coffeeFront(s: Mall, font: Font, cove: Plan) {
  const { g, m } = s;
  // Deep walnut brise-soleil wrapped around the curved cafe. The two
  // slender backing strips follow the slats rather than bridging the bends.
  const line = cove.slice(8);
  const inner = shift(line, -2.461);
  const outer = shift(line, -.035);
  shopGlass(g, shift(cove.slice(0, 9), -.037), L1, L2, m.boutique, 2);
  skin(g, outer, L1, 3.779, m.clear);
  skin(g, [outer[0], ...inner, outer[outer.length - 1]], L1, 4.4, m.wood);
  fillet(g, line, 3.693, 3.773, -2.637, .018, m.basalt);
  for (const h of [1.12, 1.774, 2.428]) {
    fillet(g, line, h, h + .089, -2.494, -1.998, m.bronze);
    skin(g, line, h + .015, h + .041, m.amber, -1.989);
  }
  fillet(g, line, L1, 1.07, -1.824, -.996, m.wood);
  fillet(g, line, 1.066, 1.159, -1.948, -.888, m.marble);
  for (let i = 1; i < line.length - 1; i++) {
    const f = segmentedFace(line, i);
    mullion(g, f, 0, .089, -.079, .076, L1, 3.701, m.frame);
    g.beam(f(0, 3.72, -1.43), f(0, 2.6, -1.43), .028, m.frame);
    g.add(new THREE.CylinderGeometry(.068, .247, .232, 8, 1, true), m.amber, f(0, 2.49, -1.43));
    for (const u of [-.48, .05, .58]) panel(g, f, [.292, .437, .274], [u, 1.374, -1.315], u < 0 ? m.clay : m.porcelain);
  }
  fillet(g, line, 3.66, 5.82, -.054, 1.024, m.wood);
  for (const y of [3.683, 4.626, 5.621]) skin(g, line, y, y + .089, m.frame, 1.154);
  let run = .15;
  for (let i = 1; i < line.length; i++) {
    const w = length(line[i - 1], line[i]), f = front(line[i - 1], line[i]);
    for (; run < w; run += .372) mullion(g, f, w / 2 - run, .091, 1.012, 1.141, 3.733, 5.678, m.frame);
    run -= w;
  }
  const cafe = segmentedFace(cove, 15);
  wordmark(g, cafe, font, 'STARBUCKS COFFEE', [0, 5.181, 1.211], 10.67, .614, m.white,
    { weight: 0, curveSegments: 2, depth: .088 });
  const tip = segmentedFace(cove, 24);
  for (const [r, d, ink] of [[.87, 1.254, m.porcelain], [.737, 1.313, m.jade]] as const) {
    onFace(g, tip, new THREE.CircleGeometry(r, 24).translate(0, 4.736, d), ink);
  }
  onFace(g, tip, new THREE.RingGeometry(.536, .592, 24).translate(0, 4.736, 1.355), m.white);
  for (let k = -1; k <= 1; k++) {
    const stroke = (u: number) => Array.from({ length: 10 }, (_, i) =>
      tip(k * .202 + .066 * Math.sin(i * .79) + u, 4.412 + i * .072, 1.36));
    ribbon(g, stroke(0), stroke(.054), m.white);
  }
  for (const u of [-6.3, -2.2, 2, 6.3]) {
    const p = planPoint(cafe, u, 3.76);
    pillar(g, p, .18, .932, .12, m.frame, 8);
    g.add(new THREE.CylinderGeometry(.506, .506, .062, 12), m.wood, xyz(p, .947));
    for (const a of [-1, 1]) {
      panel(g, cafe, [.556, .103, .55], [u + a * .894, .653, 3.76], m.frame);
      panel(g, cafe, [.092, .609, .53], [u + a * 1.131, .951, 3.76], m.wood);
      for (const d of [3.55, 3.97]) g.beam(cafe(u + a * .86, .18, d), cafe(u + a * .89, .64, d), .046, m.steel);
    }
  }
}

export function facades(s: Mall, p: Outlines, font: Font) {
  const { g, m } = s;
  const { e, w, eastRoad, eastRise, eastNose, north, westRiver, westCove, coffee, northWalk, gallery } = p;
  // Back-to-back party walls have no outward canopy or projecting fascia.
  skin(g, [e[0], e[23], e[22], e[21], e[20]], 0, roof - .127, m.frame, -.081);
  skin(g, [w[65], w[66], w[0]], .16, roof - .018, m.frame, -.071);
  for (const line of [eastRise, eastRoad, north]) shopfront(s, line, 'street');
  shopfront(s, eastNose, 'gallery');
  southEntry(s, font, e);
  shopfront(s, coffee, 'cafe');
  // The intervening frontage steps inside the open north arcade.
  for (const line of [northWalk.slice(0, 10), northWalk.slice(12), gallery, p.porch]) shopfront(s, line, 'court');
  shopfront(s, westRiver, 'pool', true);
  shopfront(s, westCove, 'pool');
  shopfront(s, p.link, 'hotel', true);
  skin(g, [w[10], w[11]], .09, roof - .3, m.shop);
  coffeeFront(s, font, coffee);
  const sweep = (t: number) => 3.811 + 6 * THREE.MathUtils.smootherstep(t, .19, .33) - 6 * THREE.MathUtils.smootherstep(t, .827, .958);
  fold(s, westRiver, sweep, .982, 1.49);
  fold(s, eastNose, t => 4.34 + 6.1 * THREE.MathUtils.smootherstep(t, .473, .909), .862, 1.31);
  fold(s, eastRise, t => 4.38 + 5.878 * THREE.MathUtils.smootherstep(t, .33, .79), .823, 1.285);
  // A slim LED fascia looks out to East Changzhi Road.
  const fascia = north.slice(5);
  fillet(g, fascia, 12.612, 15.983, -.023, .621, m.red);
  for (const h of [12.748, 15.752]) skin(g, fascia, h, h + .083, m.amber, .648);
}
