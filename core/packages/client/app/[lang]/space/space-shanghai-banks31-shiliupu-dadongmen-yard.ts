import { offsetPoint, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { dadongmenCorner } from './space-shanghai-banks31-shiliupu-dadongmen-corner';
import { scooter } from './space-shanghai-banks31-shiliupu-scooter';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { plots } from './space-shanghai-banks31-shiliupu-dadongmen-kit';

const [north, south, west] = plots;

function notice(k: Street, x: number, d: number, angle: number) {
  const { frame, dark, pier, roof } = k;
  const g = shift(k.f, x, d, angle);
  for (const s of [-1, 1]) {
    const p = s * 1.212;
    k.pavingBlock(g, dark, p, .453, 0, .272, .229);
    box(g, frame, p, 1.262, 0, .108, 1.947, .103);
  }
  box(g, dark, 0, 2.211, .013, 2.778, .176, .488);
  box(g, frame, 0, 2.054, .055, 2.386, .071, .236);
  box(g, roof, 0, 1.464, 0, 2.416, 1.183, .102);
  for (let j = -2; j <= 2; j++) {
    const u = j * .432, y = 1.432 + .226 * Math.sin(j * 4.132);
    box(g, pier, u, y, .065, .391, .557, .031);
    for (let i = 0; i < 6; i++)
      box(g, dark, u, y + i * .065 - .114, .088, i === 4 ? .219 : .306, i === 4 ? .046 : .015, .023);
  }
}

function yard(k: Street) {
  const { f, dark, frame, pier, roof } = k;
  k.island([[1.789, -.13], [31.543, -.826], [31.846, -6.702], [34.113, -6.779],
    [40.972, 7.325], [40.945, 10.543], [6.096, 9.144], [1.725, 3.608]]);
  const edge = shift(f, 23.471, 9.826, .04013);
  k.pavingBlock(edge, roof, 0, foot + .021, 0, 34.78, .238);
  for (let i = 0; i < 21; i++)
    box(f, roof, 3.899 + i * 1.699, foot + .002, 3.923, .029, .019, 7.116);
  k.pavingBlock(f, dark, 14.925, foot + .013, 1.827, .713, .417);
  for (let i = -4; i <= 4; i++)
    box(f, frame, 14.925 + .074 * i, foot + .026, 1.827, .028, .033, .363);
  for (const [x, d, w, depth, h] of [[5.61, 3.849, 2.273, 2.327, 6.542],
    [15.477, 4.769, 6.11, 2.776, 6.183], [26.592, 4.628, 3.827, 2.267, 5.851],
    [34.012, 1.991, 2.697, 2.886, 5.916]]) k.tree(x, d, w, depth, h);
  notice(k, 15.423, 6.353, .036);
  for (let i = 0; i < 3; i++) {
    const g = shift(f, 30.346 + .945 * i, 6.116, -1.381 + .05 * i);
    scooter(k, g, [k.bronze, pier, frame][i], i === 2);
  }
  k.lamp(33.595, 8.537, -.055, 4.319);
}

export const dadongmenWestYard = street(west.key, 'shiliupuDadongmenWestYard', [west.way], west.pin, yard,
  [-510.9, 3310.7, Math.atan2(10.9, 29.3)]);

function corners(k: Street) {
  const { f, dark, frame, roof } = k;
  const apron: Plan = [[3.283, -16.679], [38.663, -20.593], [39.278, -18.277], [30.791, 43.183],
    [27.816, 47.184], [22.381, 49.989], [16.413, 47.416], [-9.097, 30.812], [-4.002, 18.691],
    [-3.623, 16.42]];
  k.island(apron);
  // Keep the gutter continuous round the bend at both streets.
  const bend = apron.slice(2, 8);
  const edge = (d: number) => bend.map((_, i) => offsetPoint(bend, i, d));
  k.island([...edge(-.123), ...edge(.124).reverse()], .189, roof);
  k.island([...edge(-.338), ...edge(-.111).reverse()], .013, dark);
  const east = shift(f, 35.178, 12.468, -1.434);
  for (let i = 0; i < 36; i++) {
    const u = (i - 17.5) * 1.668;
    box(east, roof, u, .151, -1.981, .025, .015, 3.867);
    if (i % 7 === 1) {
      box(east, dark, u, .165, -.281, .586, .028, .286);
      for (let j = -3; j <= 3; j++)
        box(east, frame, u + j * .074, .185, -.281, .024, .023, .308);
    }
  }
  const street = shift(f, 3.666, 39.077, .576);
  for (let i = 0; i < 16; i++)
    box(street, roof, (i - 7.5) * 1.852, .15, -1.827, .026, .017, 3.434);
}

export const dadongmenCourt = street(north.key, 'shiliupuDadongmenCourt', [north.way, south.way], north.pin,
  k => {
    corners(k);
    dadongmenCorner(k);
    const { f, pier, frame } = k;
    for (const [x, d, h] of [[31.82, -14.625, 6.533], [30.397, -.349, 6.124], [28.695, 10.061, 6.918],
      [23.119, 35.239, 6.921], [8.036, 36.303, 5.323],
      [2.364, 6.583, 5.539], [16.527, 7.162, 6.218]]) k.tree(x, d, 2.797, 2.466, h);
    for (let i = 0; i < 3; i++)
      scooter(k, shift(f, 13.147 + i * .958, 1.822, 1.028 + .054 * i), i === 2 ? frame : pier, i === 1);
    notice(k, 27.539, 13.299, -1.586);
    k.lamp(32.854, 18.434, -1.456);
    k.lamp(17.717, 46.286, .701);
    k.lamp(31.698, -7.482, -1.411);
  }, [-470.9, 3322.2, Math.atan2(-5.8, 17.9)]);
