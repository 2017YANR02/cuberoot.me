import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk, tympanum, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { hallTop } from './space-shanghai-banks31-shiliupu-laoqingyun-plan';

// Turned balusters beneath the pairs of second-storey casements.
function rail(k: Historic, f: Face, y: number, w: number) {
  const { relief, trim, plinth } = k;
  box(f, plinth, 0, y + .293, .07, w, .585, .133);
  for (const h of [y, y + .556]) box(f, trim, 0, h, .166, w + .076, .105, .264);
  const n = Math.round(w / .282);
  for (let i = 0; i < n; i++) {
    const u = w * ((i + .5) / n - .5);
    relief.strut(f(u, y + .045, .206), f(u, y + .497, .206), .105, 5);
    trim.strut(f(u, y + .139, .214), f(u, y + .279, .214), .156, 7);
    box(f, relief, u, y + .451, .206, .149, .071, .141);
  }
}

function oculus(k: Historic, f: Face) {
  const h = 11.234;
  disk(f, k.glass, h, .064, .516);
  arch(f, k.relief, h, .024, 1.034, .517, .192, .159, 22, true);
  arch(f, k.trim, h, .169, 1.225, .6125, .081, .074, 22, true);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI / 5;
    const x = Math.cos(a) * .514, v = Math.sin(a) * .514;
    k.dark.strut(f(x, h + v, .115), f(-x, h - v, .115), .041);
  }
  disk(f, k.dark, h, .148, .094, 10);
  for (const s of [-1, 1]) {
    const g = shift(f, s * .706, .053);
    box(g, k.trim, 0, h, .031, .233, .154, .191);
    box(g, k.relief, 0, h, .097, .096, .256, .128);
  }
  for (const [y, w] of [[10.141, 1.914], [10.229, 1.732]]) box(f, k.trim, 0, y, .064, w, .079, .167);
}

function crown(k: Historic, f: Face, w: number) {
  const { trim, relief, pier } = k;
  k.eaves(f, w, hallTop, true);
  box(f, pier, 0, hallTop + .285, -.083, w, .652, .242);
  box(f, trim, 0, hallTop + .593, -.071, w + .054, .081, .342);
  for (const s of [-1, 1]) {
    const g = shift(f, s * 3.818, 0);
    tympanum(g, pier, hallTop + .121, 3.845, .971, .118);
    arch(g, relief, hallTop + .118, .022, 3.622, .835, .148, .222, 19);
    arch(g, trim, hallTop + .128, .169, 3.921, .975, .079, .132, 19);
    for (const t of [-1, 1]) {
      const q = shift(g, t * .243, .187);
      cap(q, relief, 0, hallTop + .556, .033, .206, .696, .245);
      disk(q, trim, hallTop + .818, .182, .217, 12);
      arch(q, relief, hallTop + .818, .183, .207, .1035, .091, .069, 12, true);
    }
  }
  box(f, trim, 0, hallTop + .847, -.017, 2.91, 1.555, .355);
  box(f, relief, 0, hallTop + .836, .146, 2.56, 1.336, .123);
  for (const [y, h, w] of [[1.547, .139, 3.139], [1.718, .188, 3.356], [1.861, .098, 3.425]])
    box(f, trim, 0, hallTop + y, -.051, w, h, .524);
  for (let i = -4; i <= 4; i++) box(f, relief, i * .281, hallTop + 1.483, .176, .164, .14, .197);
}

export function silverOrder(k: Historic, f: Face, w: number) {
  const { trim, relief, pier } = k;
  for (const s of [-1, 0, 1]) {
    const g = shift(f, s * 2.841, 0);
    k.window(f, s * 2.841, s ? 5.933 : 6.019, 1.649, s ? 2.267 : 2.181, 2);
    const guide = 8.539;
    box(g, relief, 0, guide, .17, 1.873, .164, .327);
    for (const t of [-1, 1]) {
      trim.strut(g(t * 1.076, guide + .065, .236), g(0, guide + .349, .236), .293, 4, .103);
      box(g, trim, .818 * t, guide - .051, .193, .141, .224, .251);
    }
    if (s) {
      oculus(k, g);
      rail(k, g, 5.307, 1.651);
    } else {
      box(g, relief, 0, 10.953, .052, 1.573, 2.167, .144);
      box(g, pier, 0, 10.952, .108, 1.348, 1.937, .071);
      for (const h of [9.841, 12.064]) box(g, trim, 0, h, .157, 1.758, .113, .138);
    }
  }
  for (const s of [-1, 1]) {
    const a = s * (w / 2 - .298);
    for (let i = 0; i < 18; i++) {
      const y = .582 + i * .666;
      box(f, i % 2 ? trim : relief, a, y, .097, .664, .636, .301);
    }
    k.window(f, 4.929 * s, 5.898, .838, 2.318, 1, false);
    rail(k, shift(f, s * 4.929, 0), 5.307, .991);
    k.window(f, 4.929 * s, 9.415, .898, 2.393, 1, false);
    const g = shift(f, s * 4.929, .084);
    box(g, trim, 0, 9.323, .166, 1.286, .144, .426);
    for (const y of [9.413, 10.155]) box(g, k.dark, 0, y, .384, 1.216, .049, .062);
    for (let i = -4; i <= 4; i++) cap(g, k.dark, i * .144, 9.755, .384, .029, .811, .041);
    for (const offset of [1.419, 4.207]) {
      const x = s * offset;
      cap(f, trim, x, 10.944, .081, .297, 3.917, .169);
      box(f, relief, x, 12.443, .159, .476, .279, .251);
      for (const j of [-1, 0, 1]) {
        const q = shift(f, x + .128 * j, .253);
        disk(q, trim, 12.426, .067, .089, 8);
      }
      for (const h of [9.155, 12.287, 12.598]) box(f, trim, x, h, .179, .449, .083, .243);
    }
  }
  for (const [y, h] of [[8.942, .102], [9.074, .153], [12.117, .084]])
    box(f, trim, 0, y, .056, w - .842, h, .153);
  sheet(k.plinth, f, 12.704, 12.769, -w / 2, w / 2, .211);
  crown(k, f, w);
}
