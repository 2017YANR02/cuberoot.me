import { between, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { stoneGate } from './space-shanghai-banks31-shiliupu-lane-stone-gate';
import { casement, drain, grille } from './space-shanghai-banks31-shiliupu-lane-windows';
import { edge, renminSite } from './space-shanghai-banks31-shiliupu-renmin-lane-kit';
import { courtKey, courts } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';

function balcony(k: Lane, f: Face, w: number, y: number) {
  const a = w / 2;
  box(f, k.shutter, 0, y, .301, w + .186, .153, .774);
  box(f, k.brick, 0, y + .15, .607, w + .136, .263, .163);
  box(f, k.stain, 0, y + 1.095, .629, w + .099, .093, .089);
  for (const s of [-1, 1]) {
    const u = a * s;
    k.iron.strut(f(u, y + .18, .623), f(u, y + 1.116, .623), .072);
    k.iron.strut(f(u, y + 1.08, .641), f(u, y + 1.08), .075);
    k.brick.strut(f(.87 * u, y - .476), f(.87 * u, y - .028, .533), .14);
  }
  const n = Math.ceil(w / .173);
  for (let j = 1; j < n; j++) {
    const u = (j / n - .5) * w;
    sheet(k.iron, f, y + .213, y + 1.073, u - .023, u + .023, .633);
  }
}

function flatTop(k: Lane, p: Plan, y: number) {
  k.slab(p, y - .028, .136, k.slate);
  const { f } = edge(p, 0);
  const deck = shift(f, 0, -3.846);
  for (const s of [-1, 1]) {
    const u = 4.173 * s;
    box(deck, k.shutter, u, y + .378, 0, 4.06, .636, 2.091);
    box(deck, k.slate, u, y + .748, 0, 4.232, .104, 2.219);
    box(deck, k.glass, u, y + .821, 0, 3.912, .059, 1.933);
    for (let t = -2; t <= 2; t++) box(deck, k.roof, u + .726 * t, y + .867, 0, .049, .074, 1.993);
  }
  box(deck, k.shutter, 10.681, y + .879, -8.21, 4.131, 1.722, 5.342);
  box(deck, k.roof, 10.681, y + 1.746, -8.21, 4.448, .173, 5.617);
  box(deck, k.iron, 10.603, y + .842, -5.529, 1.136, 1.549, .061);
}

function tileTop(k: Lane, p: Plan, i: number, y: number) {
  if (i === 0) {
    pitch(k, p, y, 1.314, true);
  } else if (i === 2) {
    // The two legs frame the north lightwell. Only a slim return wall
    // remains between the recess and the four-metre lane on the east.
    const a = between(p[0], p[1], .631);
    pitch(k, [a, p[5], p[6], p[0]], y, 1.251, false);
    pitch(k, [p[1], p[2], p[3], a], y, .621, false);
  } else {
    const a = between(p[1], p[2], .847);
    pitch(k, [p[0], p[1], a, p[9]], y, 1.694, true, 1);
    pitch(k, [p[5], p[6], p[7], p[8]], y, .852, true);
    pitch(k, [p[4], a, p[2], p[3]], y, .397, true);
  }
}

export const southCourts = renminSite(courtKey, 'South of Wutong Road', courts, [-713.76, 2806.83],
  (k, lot, _, i) => {
    const floors = [5, 4, 3, 3][i], top = [16.683, 14.098, 10.158, 11.991][i];
    const step = (top - 3.584) / (floors - 1), main = [2, 0, 3, 0][i];
    let p = lot;
    if (i === 2) {
      const q = between(lot[7], lot[6], .748);
      p = [...lot.slice(0, 5), q, lot[7]];
      const screen = [lot[4], lot[5], lot[6], q];
      k.foundation(screen, 2.451, k.brick);
      k.slab(screen, 2.449, .132, k.slate);
      k.slab(screen, .044, .287, k.roof);
    }
    k.foundation(p, top, i === 1 ? k.lime : i === 2 ? k.shutter : k.brick);
    if (i === 1) flatTop(k, p, top);
    else tileTop(k, p, i, top);
    for (let j = 0; j < p.length; j++) {
      const { f, w } = edge(p, j);
      if (w < .81) continue;
      const n = Math.max(1, Math.round(w / 3.319)), pitch = w / n, feature = j === main;
      const door = feature ? Math.floor(n / 2) : -1;
      box(f, k.roof, 0, .11, .027, w - .03, .889, .101);
      box(f, k.lime, 0, top - .187, .081, w + .071, .137, .192);
      if (i === 1) {
        box(f, k.shutter, 0, top + .377, -.081, w, .756, .229);
        box(f, k.brick, 0, top + .74, -.059, w + .138, .149, .336);
      }
      for (let r = 1; r < floors; r++) {
        const y = 3.584 + step * (r - 1);
        box(f, k.lime, 0, y - .122, .042, w + .038, .134, .147);
      }
      for (let l = 0; l < n; l++) {
        const g = shift(f, pitch * (l + .5 - n / 2), .002);
        const width = Math.min(i === 1 ? 1.989 : 1.472, pitch * .591);
        if (l === door) stoneGate(k, g, Math.min(pitch, 3.008), i !== 0);
        else if (i === 1 && j === 4 && l === 1) {
          k.pavingBlock(g, k.brick, 0, .101, .424, 2.371, 1.106);
          box(g, k.stain, 0, 1.418, .062, 2.113, 2.718, .166);
          for (const s of [-1, 1]) {
            const x = s * .49;
            sheet(k.slate, g, .088, 2.209, x - .457, x + .457, .169);
            sheet(k.glass, g, 2.31, 2.656, x - .449, x + .449, .163);
            cap(g, k.roof, s * .138, 1.079, .199, .063, .487, .073);
            k.iron.strut(g(s * .871, 2.391, .089), g(s * .871, 2.798, .887), .081);
          }
          box(g, k.shutter, 0, 2.931, .498, 2.602, .213, 1.252);
          box(g, k.roof, 0, 3.057, .496, 2.699, .074, 1.348);
        } else casement(k, g, width, 1.023, 1.859, (j + l) % 3 ? 'bars' : 'blank', feature);
        for (let r = 1; r < floors; r++) {
          const y = 3.584 + step * (r - 1);
          const deck = feature && i === 1 && l !== door && r !== 3;
          const raised = r === 1 && l === door;
          const base = deck ? .076 : raised ? 1.064 : .743;
          const cover = (l + r + j) % 5 === 1 ? 'board' : 'glass';
          casement(k, g, width, y + base, step - base - .665, cover, feature);
          if (deck) balcony(k, g, width + .326, y);
          else if (feature && r === 2 && i === 0) grille(k, g, 0, y + .716, width + .164);
        }
      }
      if (w > 4.713 && j % 2 === 0) drain(k, f, w / 2 - .275, top, .12);
      if (feature && i === 1) {
        for (const s of [-1, 1]) cap(f, k.brick, s * (w / 2 - .248), top / 2, .089, .283, top, .275);
      }
    }
  });
