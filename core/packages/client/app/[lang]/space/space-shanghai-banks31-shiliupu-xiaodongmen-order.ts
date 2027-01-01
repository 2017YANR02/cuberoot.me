import { type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';

import { arch, disk, tympanum, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

const cornice = 13.449;

// Turn the two-storey shaft, drum and capital as a single connected
// profile. A pair of spirals breaks the silhouette at the impost.
function column(k: Historic, f: Face) {
  const { relief, trim } = k;
  const rings = [[5.103, .388], [5.342, .386], [5.403, .321], [5.522, .37], [5.629, .318],
    [12.517, .283], [12.587, .333], [12.676, .313], [12.936, .427], [13.164, .431]];
  const p = (n: number, i: number) => {
    const [y, r] = rings[n];
    return f(r * Math.cos(i * Math.PI / 6), y, .216 + r * Math.sin(i * Math.PI / 6));
  };
  for (let i = 0; i < 12; i++) for (let n = 1; n < rings.length; n++) {
    const m = n === 5 || n === 8 ? relief : trim;
    m.quad(p(n - 1, i), p(n, i), p(n, i + 1), p(n - 1, i + 1));
  }
  box(f, trim, 0, 5.067, .238, .866, .179, .882);
  box(f, relief, 0, 13.112, .217, .941, .166, .856);
  for (const s of [-1, 1]) {
    const g = shift(f, s * .295, .482);
    disk(g, trim, 12.921, .132, .162, 12);
    arch(g, relief, 12.921, .129, .185, .092, .057, .046, 10, true);
  }
}

// Two bowed iron balconies on each outer bay. Rail positions share the
// same arc as the limestone deck and the brackets below it.
function balcony(k: Historic, f: Face, w: number, y: number) {
  const { dark, relief, trim } = k;
  const n = 16;
  const edge = (i: number, h: number) => {
    const a = i / n * Math.PI;
    return f(w * .5 * Math.cos(a), y + h, .114 + .762 * Math.sin(a));
  };
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    trim.triangle(f(0, y, .107), edge(j, 0), edge(i, 0));
    trim.triangle(f(0, y - .194, .107), edge(i, -.194), edge(j, -.194));
    relief.quad(edge(i, -.194), edge(i, 0), edge(j, 0), edge(j, -.194));
    for (const height of [.089, .809, 1.014])
      dark.strut(edge(i, height), edge(j, height), height === 1.014 ? .069 : .037);
    dark.strut(edge(i, -.025), edge(i, 1.017), i % 4 ? .038 : .063);
  }
  dark.strut(edge(n, -.025), edge(n, 1.017), .063);
  box(f, trim, 0, y - .096, .097, w, .201, .193);
  for (const s of [-1, 1]) relief.strut(f(w * s * .281, y - .721, .081),
    f(w * s * .281, y - .173, .588), .23);
}

function entrance(k: Historic, f: Face, w: number) {
  const { relief, trim, dark } = k;
  const half = w / 2;
  k.doorway(f, w, 3.276, .511);
  for (let i = 0; i < 14; i++) {
    const p = (j: number) => f(half * Math.cos(j * Math.PI / 14), 3.351 + .846 * Math.sin(j * Math.PI / 14), .112);
    dark.triangle(f(0, 3.351, .112), p(i), p(i + 1));
    if (i % 2) trim.strut(f(0, 3.351, .14), p(i), .043);
  }
  arch(f, relief, 3.313, .072, w, .893, .157, .205);
  arch(f, trim, 3.327, .157, w + .238, 1.041, .092, .197);
  for (const s of [-1, 1]) {
    box(f, trim, s * (half + .123), 1.712, .134, .227, 3.294, .321);
    box(f, relief, s * (half + .123), 3.273, .162, .422, .218, .388);
  }
  box(f, relief, 0, 4.312, .28, .311, .421, .319);
  box(f, dark, 0, 3.268, .143, w, .201, .209);
}

function perimeter(k: Historic, f: Face, w: number, alley: boolean) {
  const { trim, relief, plinth } = k;
  const step = w / 5;
  for (let i = -2; i <= 2; i++) {
    const g = shift(f, i * step, 0);
    const h = step * .287;
    if (i === 0) entrance(k, g, 2.07);
    else {
      sheet(k.lobby, g, .613, 3.274, -h, h, .068, 0, 0, 3, 1);
      for (const j of [-1, 0, 1]) cap(g, k.dark, h * j, 1.911, .084, .09, 2.772, .122);
      box(g, plinth, 0, .418, .062, h * 2 + .157, .468, .243);
      box(g, k.sash, 0, 3.288, .09, h * 2 + .153, .158, .219);
      box(g, relief, 0, 3.821, .106, 2 * h + .233, .679, .217);
    }
    for (const s of [-1, 1]) {
      const u = s * (step / 2 - .237);
      cap(g, trim, u, 2.348, .091, .438, 4.597, .248);
      for (let j = 1; j < 8; j++) sheet(plinth, g, j * .549, j * .549 + .025, u - .217, u + .217, .221);
    }
    const outside = Math.abs(i) === 2;
    if (outside) {
      for (const y of [5.769, 10.014]) {
        k.window(g, 0, y, 1.412, 2.228);
        balcony(k, g, 2.167, y - .084);
      }
      arch(g, trim, 12.441, .108, 1.407, .487, .158, .136);
      disk(g, relief, 12.609, .153, .189, 10);
      relief.triangle(g(-step * .491, 13.397, .423), g(step * .491, 13.397, .423), g(0, 14.376, .423));
      for (const s of [-1, 1]) {
        cap(g, relief, s * (step / 2 - .247), 9.202, .1, .437, 8.196, .267);
        trim.strut(g(0, 14.413, .437), g(s * step * .513, 13.487, .437), .203);
        relief.strut(g(0, 14.54, .437), g(s * step * .529, 13.587, .437), .11);
      }
    } else {
      k.window(g, 0, 6.17, 1.526, 2.517, 3);
      arch(g, trim, 8.947, .084, 1.623, .597, .132, .185);
      for (let j = 1; j <= 6; j++) trim.strut(g(0, 8.966, .155),
        g(.79 * Math.cos(j * Math.PI / 7), 8.959 + .592 * Math.sin(j * Math.PI / 7), .174), .056);
      k.window(g, 0, 10.78, 1.229, 1.409, 2, false);
      arch(g, relief, 12.255, .047, 1.232, .433, .146, .217);
      if (alley) k.dark.strut(g(-.79, 6.834, .234), g(.79, 6.834, .234), .046);
    }
  }
  box(f, trim, 0, 4.704, .106, w + .069, .438, .359);
  box(f, relief, 0, 4.971, .163, w + .211, .146, .521);
  for (const i of [-1.5, -.5, .5, 1.5]) column(k, shift(f, step * i, 0));
}

export function order(k: Historic, f: Face, w: number, alley: boolean) {
  perimeter(k, f, w, alley);
  k.eaves(f, w, cornice, true);
  const span = (w - .5) / 3;
  for (let i = -1; i <= 1; i++) {
    const g = shift(f, i * span, 0);
    box(g, k.relief, 0, 14.482, .023, span - .583, 1.494, .136);
    box(g, k.pier, 0, 14.472, .097, span - .879, 1.213, .047);
    box(g, k.trim, 0, 14.965, .104, span - 1.179, .141, .286);
    for (const s of [-1, 1]) box(g, k.trim, s * (span / 2 - .196), 14.826, .081, .282, 2.745, .237);
    if (!i) {
      tympanum(g, k.relief, 15.682, span * .547, .787, .118);
      arch(g, k.trim, 15.682, .057, span * .491, .681, .147, .211);
    }
  }
  box(f, k.relief, 0, 16.094, .072, w + .143, .238, .283);
  box(f, k.trim, 0, 16.234, -.079, w, .11, .306);
  for (let i = -1; i <= 1; i++) {
    const g = shift(f, span * i, -.097);
    for (const s of [-1, 1]) box(g, k.relief, s * (span / 2 - .138), 16.452, 0, .25, .5, .277);
    box(g, k.dark, 0, 16.593, 0, span - .262, .044, .036);
    for (let j = 1; j < 11; j++) {
      const u = span * (j / 11 - .5);
      cap(g, k.dark, u, 16.431, 0, .035, .333, .036);
    }
  }
}
