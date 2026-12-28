import type { Plan } from './space-shanghai-block';
import { anchor, grade, sides, type Steel, type Yard } from './space-shanghai-bund-yangpu-stage-kit';

const left = 1869.29, right = 1929.42;
const trestle = 1931;
const north = 224.62, south = 249.06;
const railZ = 246.8;
const end = 1902.54;

export function apron(yard: Yard) {
  const { g, court: { box, head }, m } = yard;
  const slab = (mat: Steel, polygon: Plan, top: number, depth: number) => {
    const points: Plan = polygon.map(([x, z]) => [x - anchor[0], z - anchor[1]]);
    g.extrude({ points }, top - depth, depth, mat);
  };
  // The north edge stops before the parking place. The return garden to
  // the east is set back from the walking line along the flood defence.
  slab(m.apron, [
    [left, north], [1899.33, north], [1899.33, 241.69],
    [1901.12, 243.48], [right, 243.48], [right, 246], [trestle, 246],
    [trestle, railZ - .151], [left, railZ - .151],
  ], grade, .32);
  slab(m.apron, [
    [left, railZ + .151], [trestle, railZ + .151], [trestle, 249],
    [right, 249], [right, south], [left, south],
  ], grade, .312);
  const fill = (a: number, b: number, c: number, d: number, top: number, depth: number, mat: Steel) =>
    box(mat, (a + b) / 2, top - depth / 2, (c + d) / 2, b - a, depth, d - c);
  fill(end, trestle, railZ - .151, railZ + .151, grade, .304, m.stone);

  // The exposed track ends in the slab at the edge of the old workshop.
  // Its head shares the rail datum with the adjacent generator house.
  const run = end - left, center = (left + end) * .5;
  box(m.void, center, grade - .183, railZ, run, .276, .311);
  box(m.iron, center, grade - .043, railZ, run - .077, .035, .193);
  box(m.oxide, center, grade - .013, railZ, run - .079, .057, .041);
  box(m.rail, center, grade + .002, railZ, run - .082, .032, .077);
  const pitch = run / 34;
  for (const s of sides) {
    box(m.zinc, center, grade - .009, railZ + s * .147, run - .03, .031, .022);
    for (let i = 0; i < 34; i++) {
      const x = left + pitch * (i + .5), z = railZ + s * .088;
      box(m.graphite, x, grade - .029, z, .156, .039, .082);
      head(i % 4 ? m.oxide : m.bronze, [x, grade - .011, z], 'y', 1, .022);
      box(m.iron, x, grade - .023, z - s * .031, .049, .045, .056);
      if (s === -1) box(m.warm, x, grade - .031, z, pitch - .198, .024, .023);
    }
    box(m.iron, end - .221, grade - .011, railZ + .052 * s, .356, .019, .02);
  }
  // Flush joints and drain grilles leave the paving clear for pedestrians.
  for (let i = 0; i < 12; i++) {
    const x = left + 2.301 + i * 4.972;
    fill(x - .012, x + .012, 243.58, railZ - .165, grade + .002, .012, m.iron);
    fill(x - .014, x + .014, railZ + .17, south, grade + .002, .012, m.iron);
  }
  for (let i = 0; i < 5; i++) {
    const z = 227.87 + i * 3.915;
    fill(left, 1878.378, z - .011, z + .011, grade + .002, .013, m.roof);
  }
  fill(left, right, 244.676, 244.708, grade + .004, .018, m.roof);
  fill(1870.556, 1870.588, 227.898, 244.602, grade + .004, .019, m.roof);
  for (const x of [1871.44, 1897.784]) {
    const z = 244.14;
    fill(x - .54, x + .54, z - .318, z + .318, grade + .006, .017, m.graphite);
    for (const s of sides) {
      fill(x - .504, x + .504, z + s * .278 - .016, z + s * .278 + .016, grade + .009, .019, m.iron);
    }
    for (let i = 0; i < 16; i++) box(m.brace, x - .474 + i * .0632, grade + .009, z, .026, .011, .537);
  }
  // Two strips of planting are visible behind the open bays and beyond
  // the eastern end wall. They do not extend across the access road.
  fill(left + .148, 1898.712, north + .14, 227.632, grade + .112, .159, m.soil);
  fill(left + .113, 1898.758, 227.575, 227.792, grade + .186, .206, m.stone);
  for (const x of [left + .191, 1898.662]) fill(x - .114, x + .114, north + .058, 227.571, grade + .186, .208, m.stone);
  slab(m.soil, [
    [1899.32, 224.81], [1903.86, 224.81], [1903.86, 236.63],
    [right, 236.63], [right, 243.494], [1901.085, 243.494], [1899.32, 241.735],
  ], grade + .104, .38);
  fill(1899.23, 1899.441, 224.738, 241.749, grade + .18, .309, m.stone);
  fill(1901.076, right, 243.354, 243.585, grade + .18, .344, m.stone);
  slab(m.stone, [
    [1899.232, 241.737], [1899.437, 241.611], [1901.196, 243.359], [1901.056, 243.586],
  ], grade + .181, .338);
}
