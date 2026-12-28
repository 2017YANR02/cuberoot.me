import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, length, scaled, wall, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { principalStoreys } from './space-bund-hami-facade';
import { deck, pair, roof, seq, somekhKit, stepBack, terrace, type Kit } from './space-bund-hami-kit';
import { portals } from './space-bund-hami-portals';
import { terraces } from './space-bund-hami-roof';
import { casements, type Sash } from './space-bund-hami-windows';

// 149 Yuanmingyuan Road. Heights follow the architect's scaled ROCKBUND
// elevation through the recessed eighth-floor gallery and roof enclosure.
// The footprint keeps the mapped junction with the neighbouring YWCA.
// https://davidchipperfield.com/projects/rockbund-project
// https://www.gooood.cn/rockbund-by-david-chipperfield-architects.htm
export function hamiBund(lots: Lot, material: MaterialFactory, font: Font) {
  const k = somekhKit(lots, material, font);
  const sash = casements(k);
  const footing = scaled(k.plan, .994, between(k.plan[0], k.plan[2], .5));
  k.g.extrude({ points: footing }, k.datum - .193, .11, k.m.granite);
  returns(k, sash);
  portals(k);
  principalStoreys(k, sash);
  terraces(k, sash);
  return k.group();
}

function returns(k: Kit, sash: Sash) {
  const { alley, rear, street, half, plan, g, datum, alleySpan, backSpan, box, row, m } = k;
  const back = backSpan / 2, sideLength = length(plan[1], plan[2]);
  // A blind party wall meets the YWCA. The small projecting ends in
  // front of the upper-storey setback form a parapet at terrace level.
  const south = between(plan[1], plan[2], stepBack / sideLength);
  wall(g, [plan[1], plan[2]], datum - .286, datum + deck - .206, m.wall, undefined, false);
  wall(g, [plan[1], plan[2]], datum + deck - .008, datum + terrace - .264, m.wall, undefined, false);
  wall(g, [south, plan[2]], datum + terrace, datum + roof - .386, m.wall, undefined, false);
  // From north-east aerial views the alley has three wide openings and
  // one narrow stair light per floor. Back-of-house divisions are estimates.
  const floors = [
    [1.443, 5.26, 2.08, 3.733], [5.26, 8.371, 5.721, 7.663], [8.371, 11.691, 9.073, 11.017],
    [11.691, 14.997, 12.35, 14.357], [14.997, deck - .206, 15.54, 17.205],
    [deck - .008, terrace - .264, 19.009, 20.936], [terrace, 25.287, 22.619, 24.564],
    [25.287, roof - .386, 25.995, 27.711],
  ];
  const service = [[7.075, 1.827], [9.338, .691], [11.219, 1.331]];
  // Near the street, the fifth and sixth floors have different head
  // heights and groupings at the bend in the rainwater leader.
  const first = [[3.031, 1.637]], upper = [[3.732, 1.312]];
  const leading = [upper, first, first, first, [[2.296, .727], [3.45, .996]], [[1.011, 1.104], ...upper], upper, upper];
  const yardLights = [[-8.977, 1.59], [-5.76, 1.384], [-2.681, 1.348], [.489, .912], [3.307, 1.376], [6.28, 1.32], [9.281, 1.241]];
  function elevation(f: Face, a: number, b: number, openings: number[][], i: number) {
    const [low, high, sill, head] = floors[i];
    const spans: [number, number, number, number][] = openings.map(([x, w]) =>
      [x, w, w < 1 ? sill + .126 : sill, head]);
    row(f, a, b, low, high, 0, spans, m.wall);
    spans.forEach(([x, w, y, top], j) => {
      const light = [1, 0, 0, 2, 1, 3, 0, 1, 0, 2, 1][(i * 7 + j * 2 + i * j) % 11];
      sash.window(f, x, w, y, top, 0, m.glass[light], 'office');
    });
  }
  for (const i of seq(floors.length)) {
    elevation(alley, i > 5 ? stepBack : 0, alleySpan, [...leading[i], ...service], i);
    elevation(rear, -back, back, i ? yardLights : yardLights.slice(1, 6), i);
  }
  for (const f of [alley, rear]) {
    const span = f === alley ? alleySpan : backSpan, mid = f === alley ? span / 2 : 0;
    const footing = f === alley ? -.3795 : -.3545;
    box(f, mid, (1.4555 + footing) / 2, -.104, span, 1.4555 - footing, .217, m.granite);
    box(f, mid, 1.486, -.059, span, .086, .181, m.trim);
    for (const [y, height, depth] of [[5.142,.151,.091],[14.86,.18,.131],[17.851,.246,.196],[21.518,.131,.13]]) {
      box(f, mid, y, depth * .5 - .021, span, height, depth + .066, m.plaster);
      box(f, mid, y + height / 2 + .034, depth * .534, span + .024, .081, depth + .052, m.trim);
    }
    const start = f === alley ? stepBack : 0;
    box(f, mid + start / 2, 28.58, -.061, span - start, .175, .331, m.trim);
  }

  // In the passage looking south past the Union Building, the rear bay
  // of the north wall carries small stacked louvres and a thin downpipe.
  const vent = alleySpan - 1.201;
  for (const [index, [low, high]] of floors.entries()) {
    if (index === 0 || index >= 6) continue;
    const mid = (low + high) / 2;
    for (const y of index === 4 ? [mid + .351] : [mid - .729, mid + .727]) {
      box(alley, vent, y, .017, .425, .341, .075, m.iron);
      for (const l of seq(5)) box(alley, vent, y + (l - 2) * .06, .062, .391, .021, .042, m.joint);
    }
    if (index === 4) {
      k.frame(alley, vent, mid, .018, 1.229, 1.861, .061, .091, m.plaster);
      k.disc(alley, vent, mid - .274, .042, .266, .263, .039, m.shade);
      k.disc(alley, vent, mid - .274, .066, .211, .209, .029, m.plaster);
    }
  }
  box(alley, vent + .612, 1.295, .048, .325, 2.256, .086, m.iron);
  for (const i of seq(26)) box(alley, vent + .612, .267 + .082 * i, .094, .271, .019, .021, m.joint);

  // The exposed rainwater leaders change direction at the upper setback.
  const pipe = (f: Face, x: number, a: number, b: number, z: number) => {
    g.beam(f(x, a, z), f(x, b, z), .103, m.iron, .103, true);
    for (let y = a + .44; y < b; y += 2.81) {
      box(f, x, y, z / 2, .049, .088, z, m.iron);
      g.beam(f(x, y - .029, z), f(x, y + .032, z), .129, m.joint, .129, true);
    }
  };
  for (const s of pair) pipe(street, s * (half - .096), .061, 17.397, .136);
  const bend = 1.846;
  pipe(alley, bend, .073, 21.083, .202);
  pipe(alley, alleySpan - .218, .089, 28.914, .117);
  g.beam(alley(alleySpan - 2.404, 3.748, .129), alley(alleySpan - .206, 3.748, .129), .091, m.iron, .091, true);
  for (const x of [alleySpan - 2.184, alleySpan - .739]) {
    box(alley, x, 3.64, .073, .049, .211, .149, m.iron);
  }
  pipe(alley, 2.305, 21.837, 28.954, .119);
  g.beam(alley(bend, 21.072, .202), alley(2.305, 21.841, .119), .103, m.iron, .103, true);
  for (const x of [-10.944, -1.391, 10.912]) pipe(rear, x, .078, 28.97, .196);
}
