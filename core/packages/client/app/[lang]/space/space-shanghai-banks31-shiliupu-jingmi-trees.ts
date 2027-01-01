import { box, shift } from './space-shanghai-bund-bfc-kit';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';
import type { Jingmi } from './space-shanghai-banks31-shiliupu-jingmi-kit';

// Individual trunks for the five planted areas. Leave the two entrance
// roofs and the curved path up to the river lookout unobstructed.
const grove = [
  [14.604, 9.823], [21.435, 11.299], [26.332, 16.753], [17.369, 22.513], [21.431, 25.993],
  [13.435, 28.137], [15.445, 34.261], [22.958, 34.044], [27.815, 40.017], [19.409, 39.948],
  [12.768, 42.064], [16.772, 46.797], [23.733, 46.939], [14.021, 51.062], [18.724, 54.834],
  [24.163, 55.193], [28.508, 54.002], [21.732, 61.179], [12.539, 67.604], [17.612, 69.335],
  [38.966, 12.475], [44.036, 8.693], [49.123, 12.556], [41.783, 16.414], [36.943, 21.881],
  [37.389, 28.205], [42.644, 27.281], [42.183, 40.111], [47.279, 37.248], [59.655, 36.382],
  [64.159, 9.791], [60.123, 15.427], [68.235, 17.712], [76.937, 22.869], [66.807, 23.115],
  [71.569, 30.693], [77.919, 28.732], [70.395, 39.864], [74.015, 42.928], [86.452, 35.724],
  [85.592, 29.993], [98.921, 21.882], [83.111, 16.123], [87.221, 14.677], [62.571, 52.991],
  [57.393, 49.734], [49.876, 50.098], [43.833, 55.037], [40.573, 59.462], [42.253, 69.177],
  [42.851, 76.262], [52.321, 75.572], [57.181, 68.145], [62.772, 64.637], [59.852, 76.994],
];

function mound(k: Jingmi, u: number, d: number, a: number, b: number, h: number) {
  const { f, grass, hedge } = k;
  const p = (i: number, t: number) => {
    const angle = i * Math.PI / 8, radius = t * (.952 + .106 * Math.cos(3 * angle));
    return f(u + a * Math.cos(angle) * radius, .354 + h * (1 - t * t), d + b * Math.sin(angle) * radius);
  };
  for (let i = 0; i < 16; i++) {
    grass.quad(p(i, 1), p(i, .604), p(i + 1, .604), p(i + 1, 1));
    grass.triangle(p(i, .604), p(0, 0), p(i + 1, .604));
  }
  for (let i = 0; i < 3; i++) {
    const x = u + a * .491 * Math.cos(i + .119), z = d + b * .496 * Math.sin(i + .119);
    topiary(f, hedge, x, .324 + h * .826, z, .536 + .152 * Math.cos(i * 2.43));
  }
}

export function planting(k: Jingmi) {
  const { f, timber, dark } = k;
  for (const [i, [x, z]] of grove.entries()) {
    const h = 6.264 + 1.236 * Math.sin(i * 1.721) + .818 * Math.cos(i * 5.374);
    k.groveTree(x, z, h, i * 2.399, .315 * h);
    if (i % 3) continue;
    const g = shift(f, x, z, i * 2.399);
    for (let j = 0; j < 3; j++) {
      const a = j * 2 * Math.PI / 3;
      const p = (r: number, y: number) => g(r * Math.cos(a), y, r * Math.sin(a));
      timber.strut(p(.854, .193), p(.118, 2.253), .063);
    }
    box(g, dark, 0, 2.137, 0, .373, .111, .382);
  }
  for (const [x, z, a, b, h] of [[22.23, 14.361, 5.133, 4.465, .815], [17.156, 31.344, 5.623, 9.16, 1.017],
    [22.458, 40.882, 6.66, 7.347, .713], [17.238, 52.547, 6.131, 5.644, 1.121],
    [39.185, 15.011, 4.318, 6.376, .953], [37.884, 26.443, 5.689, 4.721, .771],
    [64.89, 14.571, 6.052, 4.638, .762], [70.113, 38.436, 3.796, 4.036, 1.106],
    [49.927, 52.118, 7.716, 4.816, .863], [57.616, 71.284, 4.184, 7.658, 1.067]]) mound(k, x, z, a, b, h);
}
