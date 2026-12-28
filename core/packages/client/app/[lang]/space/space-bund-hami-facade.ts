import type { Point } from './space-shanghai-block';
import { carvings } from './space-bund-hami-carving';
import { bay, deck, pair, porch, seq, wings, type Kit } from './space-bund-hami-kit';
import type { Sash } from './space-bund-hami-windows';

// The broad three-bay front is framed by the two projecting end bays.
// The ashlar lines are scored into Shanghai plaster above the granite plinth.
export function principalStoreys(k: Kit, sash: Sash) {
  const { street: f, m, half, bar, box, solid, disc, row, frame, moulding, reveal } = k;
  const { corbel, ivy, roundel, swag } = carvings(k);
  const middle = [-bay, 0, bay];
  const wingWidth = half - porch;
  const impost = 2.315;
  const floors = [
    { low: 5.26, sill: 5.325, head: 7.58, high: 8.37, pane: 2.82, side: [5.35, 7.71] },
    { low: 8.37, sill: 8.826, head: 10.88, high: 11.58, pane: 2.77, side: [8.42, 11.09] },
    { low: 11.58, sill: 12.245, head: 14.323, high: 14.9, pane: 2.77, side: [12.34, 14.46] },
  ];
  floors.forEach(({ low, sill, head, high, pane, side }, i) => {
    const spans: [number, number, number, number][] = middle.map(x => [x, !i && !x ? 3.02 : pane, sill, head]);
    row(f, -porch, porch, low, high, -.076, spans, m.plaster);
    spans.forEach(([x, w, a, b], j) => sash.window(f, x, w, a, b, -.076, m.glass[[0, 1, 3, 0, 2, 0, 2, 0, 0][3 * i + j]], 'steel'));
    for (const s of pair) {
      const x = s * wings, mid = s * (porch + wingWidth / 2), w = 1.94;
      row(f, mid - wingWidth / 2, mid + wingWidth / 2, low, high, 0, [[x, w, side[0], side[1]]], m.wall);
      sash.window(f, x, w, side[0], side[1], 0, m.glass[s < 0 ? [0, 1, 2][i] : [2, 1, 0][i]], 'narrow');
    }
  });

  function segmentalHood() {
    // Curved upper and lower edges, with a true hollow in the pediment.
    const curve = (lift: number, span: number): Point[] =>
      seq(21).map(i => [span * (i - 10) / 10, lift - .338 * ((i - 10) / 10) ** 2]);
    solid(f, [...curve(8.58, 1.791), ...curve(8.435, 1.671).reverse()], -.085, .363, m.trim);
    solid(f, [...curve(8.421, 1.678), ...curve(8.383, 1.623).reverse()], -.078, .277, m.shade);
    for (const s of pair) {
      const x = s * .856;
      box(f, x, 6.44, -.107, .241, 2.325, .298, m.plaster);
      box(f, x, 6.447, .043, .145, 2.117, .031, m.trim);
      box(f, x, 7.492, -.103, .322, .092, .34, m.trim);
      box(f, x, 7.559, -.099, .353, .052, .364, m.shade);
      disc(f, x, 7.399, .052, .078, .079, .077, m.trim);
    }
  }

  // Small dentils and a large tapered central keystone beneath each
  // of the three second-floor hoods. A continuous fillet frames floors 3–4.
  for (const x of middle) {
    const w = x === 0 ? 3.53 : 3.29;
    frame(f, x, 6.467, -.05, w - .172, 2.568, .125, .083, m.shade);
    moulding(f, x, w, [[7.971,-.079],[7.971,.115],[8.039,.186],[8.039,.265],[8.127,.265],[8.149,.286],[8.197,.286],[8.197,-.076]], m.trim);
    for (const s of pair) for (const u of [.56, 1.237]) box(f, x + s * u, 7.925, .033, .204, .113, .236, m.plaster);
    solid(f, [[x - .136, 7.542], [x + .136, 7.542], [x + .211, 8.049], [x - .211, 8.049]], -.092, .293, m.trim);
    box(f, x, 7.702, -.021, w - .272, .061, .147, m.trim);
    for (const s of pair) {
      // The lintel steps up beside the key. A fine shadow line continues
      // across the spandrel beneath each of the middle windows.
      box(f, x + s * .486, 7.846, -.064, .717, .027, .059, m.shade);
      box(f, x + s * 1.082, 7.812, -.062, .492, .029, .063, m.shade);
      bar(f, [x + s * .827, 7.844], [x + s * .866, 7.808], -.059, .021, .066, m.shade);
      const u = x + 1.493 * s;
      box(f, u, 11.544, .008, .137, 6.192, .203, m.shade);
      box(f, u, 11.57, .093, .093, 6.098, .09, m.trim);
      for (const y of [9.487, 10.93, 12.26, 13.683]) {
        for (const sign of pair)
          bar(f, [u + sign * .073, y - .079], [u - sign * .073, y + .079], .149 + .002 * sign, .021, .029, m.shade);
      }
      for (const y of [8.979, 14.238]) {
        for (const t of pair) box(f, u, y + t * .031, .138, .169, .041, .083, m.shade);
        disc(f, u, y - .106, .145, .078, .091, .108, m.trim, 10);
        disc(f, u, y - .109, .204, .043, .057, .038, m.shade, 8);
      }
      for (const y of [8.57, 14.487]) {
        box(f, u, y, .049, .244, .161, .239, m.plaster);
        box(f, u, y + .088, .069, .282, .047, .263, m.trim);
      }
    }
    if (x) box(f, x, 8.291, -.071, 1.431, .036, .043, m.shade);
    box(f, x, 11.57, -.024, 2.794, .933, .147, m.plaster);
    frame(f, x, 11.57, .049, 2.646, .68, .061, .085, m.trim);
    box(f, x, 11.57, .054, 2.522, .552, .03, m.shade);
    box(f, x, 11.57, .078, 2.301, .415, .044, m.plaster);
    for (const s of pair) {
      const u = x + s * .896;
      box(f, u, 11.57, .096, .137, .514, .082, m.trim);
      for (const i of seq(4)) {
        const v = x + s * (1.002 + .061 * i);
        bar(f, [v - .026, 11.458], [v + .026, 11.681], .113, .031, .053, m.shade);
      }
    }
    roundel(x, 11.57, .095, 1);
  }
  segmentalHood();

  for (const s of pair) {
    // Full-height paired pilasters. Only the inner two carry the fluted capitals.
    for (const centre of [true, false]) {
      const x = s * (centre ? impost : porch), w = centre ? .928 : .454, z = centre ? .229 : .142;
      box(f, x, 9.947, (z - .11) / 2, w, 9.37, z + .11, m.wall);
      moulding(f, x, w + .109, [[5.26,-.09],[5.26,z+.137],[5.381,z+.137],[5.443,z+.059],
        [5.543,z+.059],[5.573,z+.089],[5.616,z+.089],[5.643,z],[5.643,-.09]], m.trim);
      box(f, x, 14.164, z, w + .038, .062, .072, m.shade);
      box(f, x, 14.693, z / 2, w + .151, .17, z + .376, m.trim);
      box(f, x, 14.841, z / 2, w + .22, .128, z + .405, m.shade);
      if (centre) {
        box(f, x, 14.281, .195, w + .052, .66, .201, m.plaster);
        for (const t of [-1, 0, 1]) {
          const u = x + t * .273;
          box(f, u, 14.259, .326, .15, .495, .111, m.trim);
          for (const y of [14.035, 14.456]) box(f, u, y, .38, .188, .051, .072, m.shade);
        }
        disc(f, x, 14.73, .325, .152, .15, .163, m.trim, 18);
        disc(f, x, 14.73, .403, .089, .087, .063, m.shade);
      }
    }
    const x = wings * s;
    // Triangular hoods and two flower balconies on scrolled brackets.
    frame(f, x, 9.84, .038, 2.326, 3.122, .115, .172, m.trim);
    box(f, x, 11.48, .123, 3.067, .124, .404, m.shade);
    box(f, x, 11.575, .166, 3.158, .091, .457, m.trim);
    for (const side of pair) {
      bar(f, [x, 11.861], [x + side * 1.582, 11.588], .171, .128, .46, m.trim);
      bar(f, [x, 11.759], [x + side * 1.366, 11.531], .076, .051, .279, m.shade);
      box(f, x + side * .794, 11.359, .104, .184, .155, .297, m.trim);
      corbel(x + side * 1.044, 8.13, 0, .298, 1.003, .829);
    }
    box(f, x, 8.224, .49, 3.171, .197, 1.215, m.trim);
    box(f, x, 8.379, .498, 3.003, .12, 1.176, m.shade);
    box(f, x, 8.733, .97, 2.886, .683, .178, m.plaster);
    for (const t of pair) {
      box(f, x + t * 1.347, 8.737, .423, .193, .692, .953, m.plaster);
      box(f, x + t * 1.346, 9.121, .455, .258, .089, 1.024, m.trim);
      box(f, x + t * .926, 8.76, 1.073, .148, .542, .106, m.trim);
    }
    frame(f, x, 8.735, 1.062, 1.788, .511, .04, .065, m.shade);
    roundel(x, 8.736, 1.069, .871);
    box(f, x, 9.123, .976, 3.015, .103, .263, m.trim);
    ivy(x, 9.178, 1.109, 2.78, .794);
  }

  // The fifth-floor centre is an open gallery. Its tall garlanded piers
  // interrupt the recessed wall, while the two wings retain paired lights.
  const upperSill = 15.34, upperHead = 17.191;
  moulding(f, 0, 2 * half, [[14.647,-.11],[14.647,.147],[14.768,.255],[14.768,.382],
    [14.907,.382],[14.907,.531],[15.032,.531],[15.057,.574],[15.112,.574],[15.112,-.092]], m.trim);
  box(f, 0, 15.171, .078, 2 * half + .011, .147, .406, m.plaster);
  box(f, 0, 15.285, .107, 2 * half + .023, .101, .53, m.trim);
  reveal(f, 0, upperSill - .01, 17.563, 2 * porch, 0, 1.055, m.shade);
  sash.frenchDoors(f, -1.051, upperSill - .01, 17.697, 5);
  for (const s of pair) {
    const mid = s * (half - wingWidth / 2);
    const holes: [number, number, number, number][] = [-.625,.625].map(dx => [s * wings + dx, .966, upperSill, upperHead]);
    row(f, mid - wingWidth / 2, mid + wingWidth / 2, 15.249, 17.595, 0, holes, m.wall);
    for (const [x, w, bottom, head] of holes) sash.window(f, x, w, bottom, head, 0, m.glass[s < 0 ? 0 : 1], 'office');
    for (const u of [7.227, 10.951]) frame(f, s * u, 16.323, .012, 1.085, 1.657, .061, .092, m.plaster);
    const x = impost * s;
    box(f, x, 16.415, -.268, 1.017, 2.283, .793, m.plaster);
    frame(f, x, 16.403, .134, .918, 1.941, .057, .065, m.trim);
    swag(x, 17.027, .173, .57, 1.267, 18);
    for (const y of [15.415, 17.361]) box(f, x, y, -.205, 1.092, .13, .973, m.trim);
    for (const u of [.734, bay - .756, bay + .756]) box(f, s * u, 16.31, -.746, .183, 2.211, .351, m.plaster);
  }

  // The cast modillions, a much finer dentil course and the deep soffit
  // give the building its largest shadow break, directly below the flag.
  k.pane(f, 0, 17.733, -.117, 2 * half, .682, m.shade);
  box(f, 0, 17.415, -.126, 2 * half, .273, .455, m.shade);
  box(f, 0, 17.528, .075, 2 * half + .018, .105, .396, m.trim);
  for (const i of seq(137)) {
    const x = 2 * half * ((i + .5) / 137 - .5);
    box(f, x, 17.587, .172, .084, .096, .162, m.plaster);
  }
  box(f, 0, 17.684, .148, 2 * half, .133, .45, m.trim);
  for (const i of seq(25)) {
    const x = 2 * half * ((i + .5) / 25 - .5);
    box(f, x, 17.822, .589, .32, .223, .836, m.plaster);
    box(f, x, 17.927, .603, .406, .092, .967, m.trim);
    box(f, x, 17.821, 1.01, .195, .105, .045, m.shade);
  }
  const rim: Point[] = [[17.956,-.294],[17.956,1.094],[18.038,1.194],[18.168,1.194],[18.203,1.22],[deck,1.22],[deck,-.294]];
  moulding(f, 0, 2 * half, rim, m.trim);
}
