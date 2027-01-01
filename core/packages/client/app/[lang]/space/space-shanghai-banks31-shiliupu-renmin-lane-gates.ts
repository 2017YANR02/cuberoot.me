import { between, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { stoneGate } from './space-shanghai-banks31-shiliupu-lane-stone-gate';
import { casement, drain, grille } from './space-shanghai-banks31-shiliupu-lane-windows';
import { edge, renminSite } from './space-shanghai-banks31-shiliupu-renmin-lane-kit';
import { gate, gateKey } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';
import { arch, disk } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

const y = 7.541;
function masonry(k: Lane, f: Face, w: number) {
  box(f, k.roof, 0, .089, .024, w - .032, .85, .127);
  for (const h of [.543, 3.79, 3.957, 7.137]) {
    const field = h === 3.79 || h === .543;
    box(f, field ? k.lime : k.brick, 0, h, field ? .035 : .073, w + .027, field ? .133 : .091, field ? .136 : .205);
  }
  box(f, k.lime, 0, 7.338, .112, w + .034, .172, .287);
  box(f, k.slate, 0, 7.467, .141, w + .064, .099, .37);
}

function shutters(k: Lane, f: Face, w: number, seed: number) {
  const n = Math.max(1, Math.round(w / 2.97)), step = w / n;
  for (let i = 0; i < n; i++) {
    const j = i + seed, g = shift(f, (i - (n - 1) * .5) * step, 0);
    const width = Math.min(1.739, step * .641);
    casement(k, g, width, 1.027, 1.896, j % 3 ? 'blank' : 'bars', true);
    casement(k, g, width * .971, 4.786, 1.883, j % 3 ? 'glass' : 'board', true);
    const a = Math.min(1.051, step * .418);
    arch(g, k.lime, 2.987, .051, 2 * a - .154, .293, .135, .193, 12);
    box(g, k.brick, 0, 3.331, .213, .166, .241, .118);
    if (j % 4 === 0) grille(k, g, .02, 4.732, width + .186);
    else {
      for (const s of [-1, 1]) {
        const x = width * s * .577;
        cap(g, k.lime, x, 6.85, .146, .117, .214, .218);
      }
      box(g, k.shutter, 0, 6.986, .136, width + .633, .106, .381);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w * .5 - .183);
    for (let i = 0; i < 17; i++) {
      const h = .757 + .382 * i;
      if (h > 3.59 && h < 4.094) continue;
      const width = i % 2 ? .331 : .465;
      cap(f, k.lime, x + (i % 2 ? .014 : -.052) * s, h, .058, width, .349, .147);
    }
  }
  drain(k, f, w / 2 - .563, y, .242);
}

// A pair of turned-in wings flanks each recessed door. The upper
// windows form a pair only on the wider recesses at the bend.
function recess(k: Lane, f: Face, w: number, i: number) {
  stoneGate(k, f, w, i === 2);
  const n = Math.max(1, Math.min(2, Math.floor(w / 2.029)));
  for (let j = 0; j < n; j++) {
    const x = w * ((j + .5) / n - .5);
    const g = shift(f, x, .001);
    casement(k, g, Math.min(1.487, w * .537 / n), 4.864, 1.706, i === 10 ? 'board' : 'glass', true);
    for (const a of [-.164, 0, .164]) sheet(k.iron, g, 4.878, 5.639, a - .017, a + .018, .155);
  }
  if (w < 4.6) return;
  for (const t of [-1, 1]) {
    const x = t * (w * .25 + .654);
    const g = shift(f, x, .046);
    casement(k, g, .473, 1.092, 1.414, 'bars');
  }
}

export const shikumen = renminSite(gateKey, 'Renmin Road shikumen', [gate], [-674.5, 2711.2],
  (k, p) => {
    k.foundation(p, y, k.brick);
    for (let i = 0; i < p.length; i++) {
      if (i === 14) continue;
      const { f, w } = edge(p, i);
      masonry(k, f, w);
      if ([2, 6, 10, 17].includes(i)) recess(k, f, w, i);
      else if ([0, 4, 8, 11, 15].includes(i)) shutters(k, f, w, i);
      else if (i === 12 || i === 13) {
        const n = Math.round(w / 3.135);
        for (let j = 0; j < n; j++) {
          const g = shift(f, w * ((j + .5) / n - .5), 0);
          casement(k, g, 1.438, 1.152, 1.711, j % 3 ? 'bars' : 'blank', true);
          casement(k, g, 1.447, 4.863, 1.799, j % 4 ? 'glass' : 'board');
        }
      } else if (w > 2.281) {
        casement(k, f, .798, 4.946, 1.367, 'glass');
      }
    }
    // Work around all three front gables and the change of direction
    // at the northern end. Each boundary meets the roof of its neighbour.
    pitch(k, [p[18], p[11], p[12], p[13]], y, 1.839, false, 3);
    pitch(k, [p[15], p[18], p[13], p[14]], y, 1.471, false);
    pitch(k, [p[15], p[16], p[17], between(p[15], p[14], .159)], y, .682, false);
    for (const [a, b, c, d] of [[1, 2, 18, 0], [5, 6, 3, 4], [9, 10, 7, 8]]) {
      pitch(k, [p[a], p[b], p[c], p[d]], y, 1.209, false);
      const { f } = edge(p, d);
      disk(f, k.lime, y + .427, .048, .251, 15);
      disk(f, k.iron, y + .427, .075, .167, 15);
      for (const t of [-1, 0, 1]) sheet(k.brick, f, y + .313, y + .551, t * .075 - .018, t * .075 + .018, .096);
    }
  });
