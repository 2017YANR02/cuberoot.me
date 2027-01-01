import { length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { jingmi, path, strip, type Jingmi } from './space-shanghai-banks31-shiliupu-jingmi-kit';
import { jingmiApron as apron, jingmiFloor as foot } from './space-shanghai-banks31-shiliupu-jingmi-plan';
import { planting } from './space-shanghai-banks31-shiliupu-jingmi-trees';

function paving(k: Jingmi) {
  const { f, roof, dark } = k;
  // The southern notch clears the rotated Waterhouse pavement, its
  // service alley and the two-storey houses attached to the hotel.
  k.island(apron, foot);
  k.island(strip(apron.slice(0, 5), -.187, .112), foot + .034, roof);
  k.island(strip([...apron.slice(-5), apron[0]], -.177, .106), foot + .033, roof);
  k.pavingBlock(f, k.bronze, 55.655, foot + .017, 4.598, 94.971, 1.912);
  for (let i = 0; i < 81; i++)
    box(f, dark, 8.417 + 1.172 * i, foot + .024, 4.584, .028, .024, 1.884);
  for (let i = 0; i < 39; i++)
    box(f, roof, 104.29 + i * .039, foot + .007, 4.669 + .996 * i, 6.457 + .038 * i, .018, .031);
  const curb = shift(f, 34.18, 84.177, .1335);
  for (let i = -18; i <= 18; i++) box(curb, roof, i * 1.491, foot + .004, -1.426, .035, .031, 2.613);
}

function lawns(k: Jingmi) {
  const lawn = (p: Plan, h = .403) => k.island(path(p, 1.721, true), h, k.grass);
  lawn([[10.74, 9.58], [14.901, 7.071], [23.864, 8.594], [29.163, 13.524], [28.587, 18.643],
    [22.417, 28.163], [24.088, 31.864], [30.324, 38.643], [30.773, 43.052], [27.495, 49.446],
    [29.187, 52.57], [33.421, 54.101], [26.329, 61.947], [18.161, 73.272], [10.246, 70.176],
    [9.768, 49.251], [10.284, 31.666]]);
  lawn([[33.292, 8.314], [38.324, 6.516], [50.148, 6.874], [66.521, 6.787], [70.537, 11.353], [74.792, 18.772],
    [80.749, 23.175], [79.642, 30.484], [76.125, 43.966], [71.975, 45.117], [66.197, 36.676],
    [61.193, 28.117], [56.072, 27.167], [49.196, 28.965], [42.309, 31.447], [37.294, 33.895],
    [31.096, 28.825], [35.526, 20.383], [36.273, 14.663]]);
  lawn([[29.814, 75.623], [34.816, 62.962], [41.256, 53.755], [45.17, 48.327], [58.591, 47.243],
    [65.813, 50.568], [71.199, 53.087], [79.689, 50.113], [85.413, 46.932], [85.61, 61.847],
    [67.269, 61.147], [64.213, 66.321], [63.293, 69.729], [60.963, 81.493], [52.537, 81.378], [41.547, 79.574]]);
  lawn([[76.228, 9.833], [84.123, 9.294], [99.241, 7.449], [100.797, 15.384],
    [91.124, 14.607], [83.766, 18.136], [78.281, 16.542]]);
  lawn([[85.425, 23.729], [91.723, 20.684], [98.372, 22.338], [97.193, 26.452],
    [93.176, 30.863], [86.842, 38.985], [83.512, 38.163], [83.791, 33.659]]);
  // Shallow pools of planting punctuate the main hardscape. Keep the
  // branches between them clear of full-height shrubs.
  for (const [x, d, a, b, w] of [[45.538, 37.644, 6.64, 3.431, -.587],
    [59.007, 35.538, 3.472, 2.093, .313], [60.479, 41.287, 5.226, 1.732, .264]]) {
    const p = Array.from({ length: 24 }, (_, i): Point => {
      const u = a * Math.cos(i * Math.PI / 12), v = b * Math.sin(i * Math.PI / 12);
      return [x + u * Math.cos(w) - v * Math.sin(w), d + u * Math.sin(w) + v * Math.cos(w)];
    });
    k.island(p, .548, k.hedge);
  }
}

function ribbon(k: Jingmi, pins: Plan, rise: number, slats: boolean) {
  const { f, white, warm, timber } = k;
  const p = path(pins, 1.094);
  const h = foot + rise;
  k.cap(strip(p, -.137, .137), h - .134, .134, white);
  k.cap(strip(p, -.084, .084), h - .188, .057, warm);
  if (!slats) {
    k.island(strip(p, -.074, .074), h - .163, k.pier);
    return;
  }
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.ceil(length(a, b) / .277);
    const pt = (t: number, y: number) => f(a[0] + t * (b[0] - a[0]), y, a[1] + t * (b[1] - a[1]));
    for (let j = 0; j < n; j += 2) {
      for (const s of [-1, 1]) timber.strut(pt((j + .751) / n, h - .137),
        pt((j + .751 + s * .966) / n, foot - .053), .078);
    }
  }
}

function terraces(k: Jingmi) {
  ribbon(k, [[29.832, 14.853], [27.671, 21.873], [22.818, 28.927], [24.748, 32.425],
    [29.713, 37.758], [31.197, 42.101], [28.316, 47.421], [27.643, 50.417], [30.797, 52.875]], .689, true);
  ribbon(k, [[32.442, 23.903], [31.273, 29.448], [36.331, 33.902], [41.725, 31.821],
    [48.426, 29.286]], 1.016, true);
  ribbon(k, [[51.472, 35.744], [49.437, 33.978], [45.414, 34.037], [39.927, 37.331],
    [38.899, 41.233], [41.952, 42.163], [46.963, 40.648]], .676, true);
  ribbon(k, [[62.417, 46.807], [68.017, 51.674], [72.283, 52.744], [77.813, 50.857],
    [81.637, 44.856], [85.519, 40.486]], .652, true);
  const curve: Plan = [[51.95, 9.037], [52.313, 13.736], [49.553, 18.164],
    [44.969, 21.321], [44.199, 24.364], [47.966, 26.328], [52.187, 26.816],
    [61.672, 25.068], [65.953, 27.331], [69.744, 31.822]];
  const p = path(curve, .856);
  k.island(strip(p, -.862, .537), .424, k.paving);
  k.island(strip(p, .462, .951), .877, k.white);
  k.island(strip(p.slice(3, 29), 1.484, 2.318), .742, k.pier);
  const steps = path([[60.943, 6.184], [56.577, 9.765], [55.717, 17.305], [60.346, 20.011],
    [69.778, 20.277], [73.768, 23.227], [74.15, 31.686], [77.803, 37.83]], .794);
  k.island(strip(steps, -.601, .601), .386, k.grass);
  for (let i = 0; i < steps.length; i++) {
    const p = steps[i], q = offsetPoint(steps, i, 1);
    const g = shift(k.f, ...p, Math.atan2(q[1] - p[1], q[0] - p[0]));
    k.pavingBlock(g, k.white, 0, .4815, 0, 1.287, .692);
  }
}

function seats(k: Jingmi) {
  const { f, dark, white, warm, timber } = k;
  const bench = (points: Plan) => {
    const p = path(points, .146);
    const support = p.filter((_, i) => i % 4 === 0 || i === p.length - 1);
    k.island(strip(support, -.214, .214), .509, dark);
    k.cap(strip(support, -.382, .382), .477, .095, white);
    k.cap(strip(support, -.304, .304), .431, .053, warm);
    for (let i = 0; i < p.length; i++) {
      const [x, z] = offsetPoint(p, i, .351), [a, b] = offsetPoint(p, i, -.351);
      timber.strut(f(x, .595, z), f(a, .595, b), .132, 4, .066);
    }
  };
  bench([[31.116, 37.584], [32.424, 40.477], [32.249, 43.517], [30.727, 46.482]]);
  bench([[44.177, 45.758], [46.561, 44.893], [48.152, 44.651], [50.171, 44.358]]);
  bench([[26.327, 23.334], [24.772, 25.699], [24.232, 27.462], [24.269, 28.883]]);
  for (const [u, d] of [[10.56, 21.217], [10.314, 38.148], [11.267, 66.43], [25.931, 66.014],
    [38.178, 55.146], [34.561, 35.421], [36.932, 18.467], [57.357, 7.113], [62.346, 31.591],
    [77.175, 44.171], [86.798, 17.252], [99.582, 22.318], [87.451, 40.667], [64.322, 55.162]]) {
    k.pavingBlock(f, dark, u, .914, d, .136, .132);
    box(f, warm, u, .978, d, .158, .169, .151);
    box(f, timber, u, 1.079, d, .193, .053, .182);
  }
}

export const jingmiGarden = jingmi('Garden', k => {
  paving(k);
  lawns(k);
  terraces(k);
  seats(k);
  planting(k);
});
