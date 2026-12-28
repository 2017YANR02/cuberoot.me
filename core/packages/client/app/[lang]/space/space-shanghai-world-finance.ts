import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  apex, arc, bow, cleft, deck, financeKit, ground, lens, level, office, raised, signs, tip, upperLine,
  type FinanceKit,
} from './space-shanghai-world-finance-kit';
import { podium } from './space-shanghai-world-finance-podium';
import { bankHall, floorPlate } from './space-shanghai-world-finance-rooms';

// World Finance Tower, 900 Lujiazui Ring Road. Leigh & Orange's section,
// lobby and plans, World Architecture 57 (June 1997), pp. 94–95, aligned
// with the as-built front and end elevations: 24 low ribbons, two louvred
// rows, then 13 upper ribbons split by the deep vertical crease.
export function worldFinance(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('World Finance Tower', [475, 1446], lots, material);
  const k = financeKit(site, font);
  podium(k);
  tower(k);
  crown(k);
  bankHall(k);
  floorPlate(k);
  return k.complete();
}

function tower({ m, face, strip, batch, cove, plate }: FinanceKit) {
  for (const side of signs) {
    const pane = (i: number, out = 0) => bow(i, out, side);
    const edge = (i: number, j: number, y: number, h: number, mat: THREE.Material,
      out: number, end = out) => face(pane(i, out), pane(j, out), y, y + h, mat, pane(i, end), pane(j, end));

    for (let floor = 5; floor <= 43; floor++) {
      const mechanical = floor === 29 || floor === 30;
      const split = floor >= 31;
      const base = level(floor);
      const sill = base + .89, head = base + 2.77;
      const opening = split ? cleft : .55;
      // At the shoulders the spandrels stop successively shorter. The glass
      // continues out to the return, exposing the stepped jade silhouette.
      const end = floor >= 42 ? 12 : floor >= 40 ? 18 : floor >= 39 ? 22 : 24;
      for (const half of signs) {
        for (let first = 0; first < 24; first += 2) {
          const a = half === 1 ? first : -first - 2, b = a + 2;
          const i = first || half === -1 ? a : opening;
          const j = first || half === 1 ? b : -opening;
          const u = i + 24, v = j + 24;
          if (first < end) {
            // Slab front, two projecting lips separated by a bronze reveal.
            edge(i, j, base - .83, .09, m.bronze, -.02, .205);
            edge(i, j, base - .74, .608, m.sandstone, .205);
            edge(i, j, base - .132, .204, m.bronze, .205, .155);
            edge(i, j, base + .072, .081, m.silver, .155, .211);
            edge(i, j, base + .153, .653, m.sandstone, .211);
            edge(i, j, base + .806, .084, m.bronze, .211, 0);
            if (mechanical) {
              edge(i, j, sill, head - sill, first === 0 ? m.silver : m.vent, .018);
            } else {
              face(pane(i), pane(j), sill, head, m.jade,
                pane(i), pane(j), u, floor + .06, v, floor + .94);
            }
          } else {
            face(pane(i), pane(j), base - .83, head, m.jade, pane(i), pane(j), u, floor, v, floor + 1);
          }
        }
        // Return the projecting stone into both the central crease and
        // the stepped ends, including their narrow faces visible from above.
        for (const i of [opening * half, end * half]) {
          face(pane(i), pane(i, .205), base - .747, base + .806, m.rose);
        }
        const p = pane(opening * half);
        const mid: Point = [0, side * (split ? apex : 17.66)];
        const a = half === 1 ? mid : p, b = half === 1 ? p : mid;
        face(a, b, base - .83, head, mechanical ? m.sandstone : m.edge, a, b,
          half === 1 ? 24 : 24 - opening, floor, half === 1 ? 24 + opening : 24, floor + 1);
        if (split) {
          for (const dy of [0, .8]) cove([a, b], base + dy, .096, .089, m.silver);
        }
      }
      if (mechanical) {
        for (let i = -23; i < 24; i++) {
          const p = pane(i, .044);
          batch(m.silver).strut(raised(p, sill), raised(p, head), .085);
        }
        for (const y of [sill + .018, head - .055]) cove(arc(-24, 24, 24, .073, side), y, .113, .103, m.silver);
      }
    }
    for (let i = -24; i <= 24; i++) {
      const p = pane(i, Math.abs(i) % 2 === 1 ? -.009 : .019);
      for (const [a, b] of [[level(5), level(29)], [level(31), deck - .79]]) {
        if (b > level(31) && Math.abs(i) < 2) continue;
        batch(m.black).strut(raised(p, a), raised(p, b), .052);
      }
    }
    // On the fitted level the exterior film is one-sided, backed by a clear
    // inner leaf. The recess, sill and mullions are visible from the room.
    const glazing = upperLine(side, -.067);
    strip(glazing, office + .884, office + 2.787, m.clear);
    const inner = upperLine(side, -.246), outer = upperLine(side, .027);
    strip(inner.slice().reverse(), office - .037, office + .902, m.cream);
    strip(outer, office + .902, office + .902, m.silver, inner);
    strip(inner.slice().reverse(), office + 2.754, office + 3.04, m.cream);
    strip(inner, office + 2.754, office + 2.754, m.silver, outer);
    cove(inner, office + .861, .081, .083, m.black);

    const end = tip(side);
    const endFlare = tip(side, 2.83);
    const glass = end.map(([x, z]): Point => [x * .9976, z * .992]);
    strip(glass, office - .028, office + 2.956, m.clear);
    for (let j = 1; j < end.length; j++) {
      const a = end[j - 1], b = end[j];
      const outer = j === 4;
      const span = outer ? 4 : j === 3 || j === 5 ? 3 : 1;
      const window = outer ? m.jade : m.edge;
      face(a, b, level(5) - .83, level(39), window, a, b, j * 3, 5, j * 3 + span, 39);
      face(a, b, level(39), deck, window, endFlare[j - 1], endFlare[j], j * 3, 39, j * 3 + span, 44);
      batch(m.black).strut(raised(a, level(5) - .82), raised(a, level(39)), .162);
      batch(m.black).strut(raised(a, level(39)), raised(endFlare[j - 1], deck), .158);
      for (let i = 1; i < span; i++) {
        const t = i / span;
        const p: Point = [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t];
        batch(m.silver).strut(raised(p, office), raised(p, office + 2.96), .063);
      }
    }
    for (let i = 6; i <= 44; i++) {
      const p = tip(side, 2.83 * Math.max(0, (i - 39) / 5)).map(([x, z]): Point => [x + .066 * side, z * 1.008]);
      strip(p, level(i) - .094, level(i) + .018, i >= 39 ? m.silver : m.black);
    }
    // On the upper storeys the setback creates a small triangular ledge.
    const notch: Point = [0, side * apex];
    plate([pane(-cleft), pane(0), pane(cleft), notch], level(31) - .94, .144, m.bronze);
    for (const p of [pane(-cleft), notch, pane(cleft)]) {
      batch(m.black).strut(raised(p, level(31) - .809), raised(p, deck - .824), .145);
    }
    const lip = arc(-24, 24, 24, .018, side);
    strip(lip, deck - .83, deck + .13, m.jadeMetal);
    cove(lip, deck + .095, .201, .111, m.silver);
  }
}

// The two shorter, curved screens in front of and behind the high transverse
// fin are open at the top. The fin spreads at the ends, rather than closing
// the tower with an elliptical cone. Main roof 168 m, crest 180 m, tip 212 m.
function crown({ g, m, plate, face, strip, cove, batch, rod, emblem }: FinanceKit) {
  plate(lens(2.83), deck - .397, .427, m.roof);
  const peak = ground + 180;
  const ridge = (i: number, z: number, drop = 0): Vec3 =>
    [34.88 * i / 16, peak - 5.89 * (i / 16) ** 2 - drop, z];
  for (const side of signs) {
    for (let i = -16; i < 16; i++) {
      const a = side * i, b = side * (i + 1);
      const x = 34.88 * i / 16, u = 34.88 * (i + 1) / 16;
      const p = ridge(a, side * 2.69), q = ridge(b, side * 2.69);
      batch(m.jadeMetal).quad([side * u, deck, side * 2.69], q, p, [side * x, deck, side * 2.69]);
      batch(m.jadeMetal).quad(p, q, ridge(b, side * 2.21), ridge(a, side * 2.21));
      batch(m.line).strut(ridge(a, side * 2.729, .16), ridge(b, side * 2.729, .16), .214, 4, .398);
      batch(m.vent).quad(ridge(a, side * 2.21, .61), ridge(b, side * 2.21, .61), ridge(b, 0, .61), ridge(a, 0, .61));
      if (i) batch(m.black).strut(ridge(a, side * 2.32, .102), ridge(a, 0, .102), .132);
    }
    const u = side * 34.88;
    face([u, side * 2.69], [u, -side * 2.69], deck, peak - 5.89, m.jadeMetal);

    const inner = arc(-15.5, 15.5, 20, -4.66, side);
    const outer = arc(-15.5, 15.5, 20, -.209, side);
    const crest = ground + 175.95;
    strip(outer, deck, crest, m.vent);
    strip(inner, deck, crest, m.jadeMetal);
    for (let j = 0; j < outer.length; j++) {
      if (j === 0 || j === outer.length - 1) face(inner[j], outer[j], deck, crest, m.jadeMetal);
      else batch(m.jadeMetal).strut(raised(outer[j], deck), raised(outer[j], crest), .132);
      batch(m.black).strut(raised(outer[j], crest - .116), raised(inner[j], crest - .116), .232);
    }
    for (let i = 1; i <= 3; i++) cove(outer, deck + i * 2.55, .181, .117, m.jadeMetal);
    cove(outer, crest - .183, .242, .296, m.line);
    cove(arc(-15.5, 15.5, 20, -.119, side), deck + .192, .179, .157, m.line);
    cove(inner, crest - .121, .24, .284, m.jadeMetal);
    strip(outer, crest - .621, crest - .621, m.vent, inner);

    for (const sign of signs) {
      const x = 22.79 * sign, z = side * 6.37;
      g.box([5.6, 1.63, 2.7], [x, deck + .84, z], m.vent);
      for (let j = -1; j <= 1; j++) {
        const xc = x + j * 1.71;
        rod(xc, z, deck + 1.63, deck + 1.83, .762, m.silver, 14);
        rod(xc, z, deck + 1.821, deck + 1.884, .627, m.black, 14);
        for (let k = -1; k <= 1; k++) g.box([.968, .074, .043], [xc, deck + 1.91, z + k * .235], m.jadeMetal);
      }
      batch(m.silver).strut([x, deck + .47, z], [x, deck + .47, side * 2.35], .671);
    }
  }
  // Raised channel sign mounted across the front louvres. Leave the split
  // in view below the badge in the same position as the built elevation.
  for (const y of [171.08, 173.43]) g.box([4.92, .27, .74], [0, y, 17.52], m.black);
  const mark = localFace(0, 17.85, 0);
  emblem((u, y, d) => mark(u, y + 172.39, d), 6.36);

  // Four sloping legs and X braces emerge above the open screen.
  const stem = ground + 188.42;
  for (const sx of signs) for (const sz of signs) {
    const a: Vec3 = [sx * 1.924, peak - .95, sz * 1.924];
    const b: Vec3 = [sx * .38, stem, sz * .38];
    batch(m.panel).strut(a, b, .287, 8);
    const c: Vec3 = [-sx * 1.924, peak - .95, sz * 1.924];
    batch(m.silver).strut(c, b, .122);
  }
  rod(0, 0, peak - 1.07, ground + 194.2, .754, m.silver, 16, .569);
  rod(0, 0, ground + 194.14, ground + 211.88, .304, m.white, 12, .178);
  for (const y of [183.68, 188.32, 194.19, 201.18, 208.36]) {
    rod(0, 0, y, y + .17, y < 195 ? .762 : .323, m.silver);
  }
  rod(0, 0, ground + 211.82, ground + 212, .189, m.redLight);
}
