import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { bedding } from './space-shanghai-garden';
import { landscape, ring } from './space-shanghai-banks31-shiliupu-gucheng-planting';
import { qianyeAxis, qianyeKey, qianyeWay } from './space-shanghai-banks31-shiliupu-qianye-plan';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';

type Park = ReturnType<typeof landscape>;
const centre = 25.316;

// The paired dark margins turn out just before reaching the plaza, then
// return on the far side. Keep the older diagonal park paths continuous.
function approach(k: Park) {
  const { f, paving, roof, dark, pier } = k;
  k.pavingBlock(f, paving, 0, -.046, 1.853, 18.551, 3.701);
  k.pavingBlock(f, roof, 0, -.012, 25.073, 5.412, 42.958);
  k.pavingBlock(f, pier, 0, -.004, 25.074, 5.151, 42.904);
  k.pavingBlock(f, paving, 0, .004, 25.054, 4.518, 42.706);
  for (const z of [6.247, 13.522, 20.483, 30.027, 36.954, 44.041]) {
    box(f, pier, 0, .004, z, 4.52, .015, .239);
  }
  k.island(ring(0, centre, 4.289, 50), .014, roof);
  k.island(ring(0, centre, 4.073, 50), .022, pier);
  k.island(ring(0, centre, 3.897, 50), .029, paving);
  const g = shift(f, 0, centre);
  box(g, dark, 0, .03, 0, 2.537, .011, 5.008);
  for (const s of [-1, 0, 1]) {
    for (let j = 0; j < 6; j++) {
      box(g, pier, s * .826, .035, (j - 2.5) * .823, .816, .014, .808);
    }
  }
  // Low posts along the two sides of the engraved flags. Leave the
  // centre clear even when entering from the south park path.
  for (const s of [-1, 1]) {
    for (const z of [-2.362, 0, 2.362]) {
      dark.strut(g(s * 1.184, .042, z), g(s * 1.184, .443, z), .047, 5);
      box(g, dark, s * 1.184, .053, z, .105, .042, .105);
    }
    dark.strut(g(s * 1.184, .399, -2.371), g(s * 1.184, .399, 2.371), .021, 4);
  }
}

// The south path crosses a broad light-coloured inscription. Suggest
// incised strokes without inferring a text from the foreshortened view.
function rubbing(k: Park) {
  for (let i = 0; i < 6; i++) {
    const f = shift(k.f, 0, centre + (i - 2.5) * .823, Math.sin(i * 2.21) * .263);
    for (let j = 0; j < 5 + i % 3; j++) {
      const a = i * 2.533 + j * 1.811;
      const x = Math.sin(a * 1.236) * .238, v = Math.cos(a * 2.7) * .263;
      const r = j % 2 ? .029 : .013;
      const dx = .168 + .094 * Math.cos(a), dz = -.103 + .137 * Math.sin(a * .82);
      k.dark.quad(f(x, .048, v - r), f(x, .048, v + r),
        f(x + dx, .048, v + dz + .46 * r), f(x + dx, .048, v + dz - .46 * r));
    }
  }
}

function borders(k: Park) {
  const { f, dark } = k;
  const grass = k.add(bedding(k.finish('Museum lawn', 0x6f8549, .015, .936, .038)));
  for (const s of [-1, 1]) {
    k.island([[s * 2.639, 3.657], [s * 9.281, 3.657], [s * 13.03, 1.009],
      [s * 13.713, 18.203], [s * 16.152, 36.491], [s * 9.521, 44.788],
      [s * 5.793, 46.416], [s * 3.103, 45.871], [s * 2.662, 44.817]], -.029, grass);
    for (let i = 0; i < 9; i++) {
      const x = s * (5.103 + Math.sin(i * 3.791) * .334);
      k.stone(x, 17.586 + .263 * i, .227 + .083 * Math.sin(i * 2.388), .184 + i * .019, i);
    }
  }
  // Small composition of overlapping grey roof tiles by the path.
  const g = shift(f, 8.217, 37.289, -.349);
  for (let i = 0; i < 6; i++) {
    const x = i - 2.5;
    for (let j = 0; j < 13; j++) {
      const h = .053 + .059 * (6 - Math.abs(j - 6)) + .112 * Math.cos(x * .734);
      box(g, j % 4 ? dark : k.roof, x * .313, h * .5 - .064, (j - 6) * .169,
        .31, h + .196, .156);
    }
  }
}

function uplight(k: Park, f: Face) {
  k.pavingBlock(f, k.dark, 0, .661, 0, .211, .174);
  box(f, k.warm, 0, .579, .084, .162, .077, .03);
  box(f, k.bronze, 0, .676, .011, .237, .056, .24);
}

function orchard(k: Park) {
  const { f, bronze } = k;
  for (const s of [-1, 1]) {
    for (const [j, z] of [4.521, 15.811, 19.787, s < 0 ? 32.12 : 30.671, 38.066, 43.81].entries()) {
      if ((s > 0 && j === 4) || (s < 0 && j === 5)) continue;
      const u = s < 0 && j === 3 ? -5.951 : s * (4.627 + .283 * Math.sin(j * 12.917 + s));
      k.treeAt(u, z, 4.663 + .404 * Math.sin(s + j), 1.884 + Math.cos(j * 3.726) * .311, 2);
      const stem = shift(f, u, z, .743 * j);
      for (const d of [-1, 1]) bronze.strut(stem(d * .379, -.193), stem(d * .122, 1.031), .05, 4);
      bronze.strut(stem(-.152, .96), stem(.152, .96), .064, 4);
    }
    for (const z of [5.212, 17.526, s < 0 ? 34.143 : 31.131]) uplight(k, shift(f, 3.292 * s, z));
  }
  const lights = [-8.661, -6.183, -2.196, 2.196, 6.183, 8.661];
  for (const u of lights) {
    box(f, k.dark, u, .031, .237, 1.001, .124, .168);
    box(f, k.warm, u, .094, .241, .96, .031, .095);
    box(f, k.warm, u, 4.842, .098, 1.938, .057, .085);
  }
}

// The collection of upright canes is denser on the perimeter than
// beside the public paths. Offsets leave the crossing walks permeable.
function bamboo(k: Park, x: number, z: number, n: number, step: number) {
  const { f, bronze } = k;
  for (let j = 0; j < n; j++) {
    const p = 19.194 * j + 2.957 * z + .636 * x;
    const u = x + .789 * Math.sin(p * 1.981), d = z + j * step;
    const h = 8.562 + 2.748 * Math.cos(p * 1.393);
    k.treeAt(u, d, h, 1.81 + .416 * Math.sin(p), 3);
    for (let t = 0; t < 3; t++) {
      const a = Math.cos(p + t * 1.871), b = Math.sin(p + t * 1.871);
      const m = t === 2 ? k.hedge : bronze;
      m.strut(f(u + a * .344, -.392, d + b * .43), f(u + a * .993, h * .732, d + b * .961), .046, 4);
    }
  }
}

function grove(k: Park) {
  bamboo(k, -14.831, -32.083, 9, 4.067);
  bamboo(k, 14.417, -32.117, 9, 3.947);
  bamboo(k, -16.133, 4.156, 12, 3.566);
  bamboo(k, 15.528, 1.911, 4, 2.995);
  bamboo(k, 14.457, 30.679, 5, 2.737);
  bamboo(k, 8.278, 16.081, 6, 2.207);
  bamboo(k, -10.674, 27.117, 6, 2.588);
  k.treeAt(-12.727, -35.842, 10.788, 4.012, 8);
  k.treeAt(11.869, -34.454, 9.968, 3.161, 5);
  k.treeAt(-14.763, 17.051, 11.258, 4.475);
  k.treeAt(16.392, 8.619, 10.323, 4.022, 8);
  k.treeAt(14.323, 39.351, 11.746, 4.361);
}

export const qianyeGarden = street(qianyeKey, 'shiliupuQianyeGarden', [qianyeWay],
  [-1019.85, 2562.8], streetKit => {
    const k = landscape(streetKit);
    approach(k);
    rubbing(k);
    borders(k);
    orchard(k);
    grove(k);
  }, qianyeAxis);
