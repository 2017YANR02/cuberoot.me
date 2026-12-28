import { between, length, type Point } from './space-shanghai-block';
import { board, stool } from './space-shanghai-bund06-tables';
import { type Terrace, pi, sides } from './space-shanghai-bund06-kit';

// A narrow roof between the 1900s bank and its taller southern neighbour.
// The street transom is slightly skewed, and the southern wall tapers back
// towards the service end. Stay on the pre-existing concrete roof slab.
export function roofDining(k: Terrace) {
  const { m, solid, slab, panelPath, pot, span, rod, box, place } = k;
  const corner: Point = [21.93, -2.363], end: Point = [21.644, 14.007];
  slab(k.decking, [[16.43, -2.363], corner, end, [16.148, 14.007],
    [16.148, 1.236], [16.43, 1.236]], -.064, .064);
  // Seat the boards on the older screed and return an edge beside the
  // pinnacled buttress. Leave a continuous strip drain on the low side.
  for (const [a, b] of [
    [[16.417, -2.36], [16.417, 1.241]], [[16.137, 1.241], [16.435, 1.241]],
    [[16.146, 1.241], [16.146, 6.02]], [[16.146, 10.17], [16.146, 13.987]],
    [[16.393, -2.37], [21.902, -2.37]],
  ] as [Point, Point][]) panelPath(a, b, -.009, .044, .027, m.bronze);
  span(corner, end, w => {
    solid(m.smoke, 0, -.015, .05, w, .033, .092);
    for (const s of sides) solid(m.silver, 0, -.004, .053 + s * .036, w, .016, .009);
    for (let i = 0; i < 108; ++i) {
      solid(m.bronze, ((i + .5) / 108 - .5) * w, .002, .049, .017, .006, .067);
    }
  });

  // Low clear extensions rise from the original parapet coping. No new
  // solid wall in front of the balusters or across the view to Pudong.
  function rail(a: Point, b: Point, bottom: number, height: number) {
    const count = Math.ceil(length(a, b) / 1.31);
    for (let i = 0; i < count; ++i) {
      const u = between(a, b, i / count), v = between(a, b, (i + 1) / count);
      span(u, v, w => {
        k.pane(0, bottom + height * .5, 0, w - .02, height - .024);
        for (const s of sides) solid(m.bronze, s * w * .36, bottom + .033, 0, .058, .094, .052);
      });
    }
    panelPath(a, b, bottom + height, .036, .03, m.bronze);
    panelPath(a, b, bottom + height + .018, .022, .009, m.silver);
  }
  rail([16.086, -2.553], [22.046, -2.553], .84, .318);
  rail([22.046, -2.552], [21.745, 14.24], .836, .322);
  rail([21.744, 14.24], [18.73, 14.105], .836, .322);
  rail([16.086, -2.553], [16.109, -.72], .836, .322);
  for (const side of [0, 1]) {
    const z = side ? -1.26 : .747;
    pot(16.866, z, side ? .264 : .309, side ? .55 : .67, 1.15 + z);
  }
  // Long communal table, smaller woven two-tops and a standing counter
  // define two lanes. The centre line out of the attic remains open.
  board(k, 18.974, .968, -.011, 4, 'ivory', 7);
  for (const [i, z] of [4.47, 7.05, 9.64].entries()) {
    board(k, 20.721 - i * .035, z, pi * .5 - .019, 1, 'rattan', 19 + i * 2);
  }
  const counterZ = 13.173;
  box(m.oak, 19.798, 1.023, counterZ, 3.309, .065, .681, .019);
  solid(m.bronze, 19.8, .967, counterZ, 3.211, .058, .498);
  for (const x of [18.382, 21.209]) {
    for (const v of sides) solid(m.smoke, x, .488, counterZ + .19 * v, .072, .973, .056);
    solid(m.bronze, x, .102, counterZ, .094, .052, .469);
  }
  rod(m.bronze, [18.362, .26, 12.956], [21.243, .26, 12.956], .038);
  for (const [i,x] of [18.795, 19.767, 20.76].entries()) {
    stool(k, x, 12.39 - .028 * i, .105 * (i - 1));
    k.wineGlass(x + .112, 1.056, 13.044, i === 0);
  }
  k.lamp(19.328, 1.056, 13.159);
  k.lamp(20.483, 1.056, 13.159);
  // White planted niches at the west end double as a screen across the
  // maintenance return. They do not continue beyond the occupied terrace.
  solid(m.plaster, 17.484, .572, 13.774, 2.643, 1.145, .391);
  solid(m.wenge, 17.484, 1.157, 13.774, 2.613, .028, .307);
  for (const s of sides) solid(m.plaster, 17.484, 1.18, 13.774 + .173 * s, 2.668, .089, .044);
  for (let i = 0; i < 7; ++i) {
    k.herb(16.459 + i * .348, 1.165, 13.77, .26 + .044 * Math.cos(i * 3), 13, 5.65 * i);
  }
  for (const z of [3.31, 10.958]) pot(16.833, z, .266, .557, z * 5.61);
  for (const z of [2.01, 5.734, 8.27, 11.276]) {
    const x = 21.687 - (z + 2.4) * .018;
    place(x, 0, z, 0, () => {
      solid(m.plaster, 0, .236, 0, .293, .472, .632);
      solid(m.wenge, 0, .473, 0, .243, .009, .586);
      for (const side of sides) k.herb(0, .475, side * .142, .21, 10, 3.1 * z + side);
    });
  }
}
