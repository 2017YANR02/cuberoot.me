import { shift, box } from './space-shanghai-bund-bfc-kit';
import { axis, key, pin, way } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';
import { marker } from './space-shanghai-banks31-shiliupu-gongheyuan-marker';
import { alleyPlate, respite } from './space-shanghai-banks31-shiliupu-gongheyuan-square';
import { scooter } from './space-shanghai-banks31-shiliupu-scooter';
import { street, foot, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function sidewalk(k: Street) {
  const { f, frame, dark, roof } = k;
  k.island([[-5.318, -48.9], [58.75, -41.119], [62.063, -37.882],
    [62.059, 10.841], [60.745, 12.098], [-.648, 13.721], [-3.2, 12.793],
    [-4.597, 10.982], [-5.087, -3.879]]);
  const kerb = shift(f, -.752, 13.684, -.026145);
  k.pavingBlock(kerb, roof, 30.565, foot + .017, 0, 61.509, .218);
  k.pavingBlock(kerb, dark, 30.555, .017, .185, 61.636, .277);
  for (let j = 0; j <= 40; j++) {
    const u = j * 1.519, w = u < 11.6 ? 12.647 : 2.291 - .0262 * u;
    box(kerb, roof, u, foot + .004, -w * .5, .021, .013, w + .081);
    if (j % 8 === 2) {
      box(kerb, dark, u, foot + .013, -.332, .628, .024, .312);
      for (let i = -4; i <= 4; i++)
        box(kerb, frame, u + .066 * i, foot + .031, -.332, .022, .019, .309);
    }
  }
  const west = shift(f, -5.087, -3.879, Math.PI / 2 - .00513);
  box(west, roof, -22.348, foot - .044, .001, 44.766, .131, .238);
  for (let i = 0; i <= 28; i++)
    box(west, roof, -i * 1.568, foot + .003, -1.754, .023, .014, 3.572);
  for (const d of [1.448, 5.254, 9.072])
    box(f, roof, 3.111, foot + .003, d, 14.93, .012, .026);
}

// Open-sided shared shelters against the inner wall. Leave the staircase
// canopies and the continuous route through the centre of the yard clear.
function serviceYard(k: Street) {
  const { f, frame, roof, dark } = k;
  const g = shift(f, 14.345, -21.374, -.0241);
  for (const [x, width] of [[5.033, 7.708], [20.761, 7.375], [36.715, 7.639]]) {
    const w = width / 2;
    box(g, roof, x, 2.923, 1.729, width, .158, 3.656);
    box(g, frame, x, 2.893, 3.519, width + .081, .255, .146);
    for (let j = -1; j <= 1; j++) {
      const p = x + j * (w - .141);
      k.pavingBlock(g, dark, p, .39, 3.261, .24, .245);
      frame.strut(g(p, .371, 3.261), g(p, 2.921, 3.261), .115);
      frame.strut(g(p, 2.305, 3.229), g(p, 2.891, 2.436), .084);
      box(g, dark, p, 2.804, 1.741, .089, .137, 3.525);
    }
    for (let j = 0; j < 12; j++) {
      const p = x + w * ((j + .5) / 6 - 1);
      box(g, frame, p, 3.013, 1.782, .042, .048, 3.526);
    }
    k.pavingBlock(g, roof, x + 1.944, 1.494, 1.389, 2.228, 1.799);
    for (let j = 0; j < 3; j++) {
      box(g, dark, x + 1.198 + j * .735, .96, 2.297, .687, .931, .063);
      box(g, frame, x + 1.198 + j * .735, 1.124, 2.344, .229, .051, .041);
    }
  }
  for (let j = 0; j < 3; j++)
    scooter(k, shift(g, 3.241 + j * 1.022, 1.877, 1.293 + .071 * j),
      [k.bronze, k.pier, k.frame][j], j !== 1);
  for (const d of [-10.984, -14.899]) {
    box(f, roof, 38.12, foot + .009, d, 46.325, .026, .211);
    for (let i = 0; i < 22; i++)
      box(f, dark, 16.358 + i * 2.119, foot + .017, d, .101, .026, .214);
  }
  k.tree(17.421, -8.613, 2.638, 2.269, 5.183);
  k.tree(37.69, -7.632, 4.71, 1.996, 4.766);
}

export const gongheYard = street(key, 'shiliupuGongheYard', [way], pin, k => {
  sidewalk(k);
  serviceYard(k);

  alleyPlate(k);
  respite(k);
  k.tree(1.919, 6.723, 2.064, 1.871, 7.43);
  // Pollarded crowns between projecting west windows and Zhonghua Road.
  k.tree(-3.726, -3.776, 1.468, 1.925, 6.326, 0, 1.24);
  k.tree(-3.89, -13.451, 1.461, 1.967, 5.926, .165, 1.084);
  k.tree(-4.039, -23.529, 1.423, 1.857, 5.309, -.22, 1.019);
  k.tree(59.403, 1.301, 3.383, 4.344, 7.938, -.149);
  k.tree(59.642, -25.692, 3.59, 5.497, 7.664, .164);
  k.island([[-2.68, -48.021], [55.83, -40.922], [55.649, -39.564], [-2.671, -40.076]], .354, k.hedge);
  for (const [x, h] of [[1.77, 7.913], [10.317, 6.534], [21.12, 7.748],
    [31.532, 6.397], [41.382, 5.472]]) k.groveTree(x, -45.75 + .101 * x, h, x * 1.285);
  const red = k.add(k.finish('Rose lacquer', 0xb74455, .21, .355, .148));
  marker(k, red);
  scooter(k, shift(k.f, 6.391, 10.455, -.81), red, true);
  scooter(k, shift(k.f, 5.759, 1.735, -.21), k.frame, false);
  scooter(k, shift(k.f, 58.377, 7.581, .507), k.pier, false);
}, axis);
