import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { frontage, rear } from './space-shanghai-banks31-shiliupu-lane-front';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { stoneGate } from './space-shanghai-banks31-shiliupu-lane-stone-gate';
import { casement, closedShop, drain, grille } from './space-shanghai-banks31-shiliupu-lane-windows';
import { edge, renminSite } from './space-shanghai-banks31-shiliupu-renmin-lane-kit';
import { shopKey, shops } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';

function parapet(k: Lane, f: Face, w: number, y: number, stepped: boolean) {
  const { lime, brick, iron } = k;
  box(f, lime, 0, y + .308, -.068, w - .008, .734, .219);
  box(f, brick, 0, y + .691, -.041, w + .142, .118, .312);
  if (!stepped) return;
  const centre = w * .402;
  box(f, lime, 0, y + .882, -.077, centre, .423, .217);
  box(f, brick, 0, y + 1.104, -.038, centre + .223, .158, .331);
  for (const s of [-1, 1]) {
    const x = s * centre / 2;
    box(f, brick, x, y + .516, .046, .236, 1.153, .309);
    box(f, iron, x, y + 1.138, .063, .358, .123, .367);
  }
  for (let i = -3; i <= 3; i++) {
    const u = i * .114 * centre;
    sheet(k.roof, f, y + .125, y + .874, u - .066, u + .066, .095);
  }
}

// Two adjoining double bays at the bend. Keep the paired service
// doors separate from the bricked-up shop openings farther north.
function paired(k: Lane, f: Face, w: number, y: number) {
  for (const t of [-1, 1]) {
    const g = shift(f, w * t / 4, 0);
    stoneGate(k, shift(g, t * w * .115, 0), 2.764, t === 1);
    casement(k, shift(g, -t * w * .109, 0), 1.817, .906, 2.07, 'blank', true);
    for (const s of [-1, 1]) {
      const x = s * w * .123;
      casement(k, shift(g, x, 0), 1.88, 4.749, 1.928, t * s === 1 ? 'glass' : 'board', true);
      for (const side of [-1, 1]) {
        const u = x + side * 1.169;
        cap(g, k.lime, u, 5.63, .033, .151, 2.562, .194);
      }
    }
  }
  for (const s of [-1, 0, 1]) {
    const x = s * (w / 2 - .223);
    k.pavingBlock(f, k.brick, x, 7.065, .058, .393, .231);
    for (const h of [.696, 3.219, 6.849]) box(f, k.lime, x, h, .13, .457, .174, .268);
  }
  parapet(k, f, w, y, true);
  drain(k, f, .368, y, .196);
}

// Whitewashed shop at the chamfered corner. Unpainted lintels,
 // spandrels and a short third-floor attic survive above the shutters.
function corner(k: Lane, f: Face, w: number, y: number, n: number, start: number) {
  const step = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * step;
    const g = shift(f, x, 0);
    closedShop(k, g, step - .531, start + j);
    casement(k, g, step * .597, 4.083, 1.897, j % 2 ? 'glass' : 'blank', true);
    casement(k, g, step * .527, 7.251, 1.611, j === 2 ? 'board' : 'glass');
    if (j === 1) grille(k, g, 0, 4.049, step * .666);
    for (const t of [-1, 1]) cap(g, k.brick, step * .46 * t, 4.527, .042, .124, 9.227, .178);
    for (let l = -2; l <= 2; l++) {
      const a = l * step * .124;
      cap(g, k.lime, a, 6.611, .105, step * .084, .393, .093);
    }
  }
  for (const h of [3.12, 3.551, 6.281, 6.952, y - .204]) {
    const upper = h > 5;
    box(f, upper ? k.lime : k.brick, 0, h, .114, w + .112, .141, .309);
  }
  box(f, k.shutter, 0, 3.353, .179, w - .087, .281, .282);
  box(f, k.roof, 0, 3.056, .324, w + .046, .107, .719);
  drain(k, f, w * .5 - .331, y, .192);
  parapet(k, f, w, y, false);
}

export const renminShops = renminSite(shopKey, 'Renmin Road north shops', shops, [-700.94, 2672.47],
  (k, p, _, i) => {
    const y = [9.464, 6.872, 7.163, 7.392][i];
    k.foundation(p, y, i === 2 ? k.brick : i === 1 ? k.lime : k.shutter);
    if (i === 0) {
      pitch(k, [p[1], p[2], p[5], p[0]], y, 1.099, false);
      pitch(k, [p[2], p[3], p[4], p[5]], y, .93, false);
      for (const j of [0, 1, 2, 4, 5]) {
        const { f, w } = edge(p, j);
        if (j < 3) corner(k, f, w, y, Math.round(w / 3.431), j + 4);
        else {
          const n = Math.round(w / 3.292);
          rear(k, f, w, 6.528, n, j);
          for (let l = 0; l < n; l++) {
            const g = shift(f, w * ((l + .5) / n - .5), 0);
            casement(k, g, 1.49, 7.097, 1.642, l ? 'glass' : 'blank');
          }
        }
      }
    } else {
      pitch(k, p, y, [0, 1.802, 1.957, 1.681][i], true, i === 3 ? 1 : 0);
      const { f, w } = edge(p, 0), yard = edge(p, 2);
      if (i === 3) paired(k, f, w, y);
      else {
        frontage(k, f, w, y, 3, i + 3, i === 1 ? 'white' : 'brick', .246);
        parapet(k, f, w, y, false);
      }
      rear(k, yard.f, yard.w, y, i + 2, i);
    }
  });
