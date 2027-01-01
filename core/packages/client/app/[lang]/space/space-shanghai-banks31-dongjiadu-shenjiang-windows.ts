import { cornice, floors, pitch, plinth } from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

export type Paint = Record<'wall' | 'white' | 'tile' | 'zinc' | 'iron' | 'glass' |
  'green' | 'door' | 'grille' | 'light' | 'soffit', Members>;

const rows = floors - 3;

// Alternate between open loggias and glazed-in ones. The jamb at each
// end also turns the curved parapet back to the face of the building.
// https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780955306_000/1400x1050.jpg
export function roundBay(m: Paint, f: Face, x: number, w: number, seed: number) {
  const a = turn(f, x, 0, 0), d = 1.353;
  const arc = [-1, -1, -.563, 0, .563, 1, 1];
  const radius = [0, .62, .91, 1, .91, .62, 0];
  const p = (j: number, h: number, t = 1) => a(arc[j] * w * t / 2, h, radius[j] * d * t);
  sheet(m.glass, a, plinth, cornice, -.486 * w, .486 * w, .063, 0, 0, 4, rows);
  for (let i = 0; i < rows; i++) {
    const y = plinth + i * pitch, top = y + pitch;
    const shut = (i * 19 + seed * 7) % 11 < 8 || i === rows - 1;
    const shade = (i + seed) % 4 ? m.glass : m.green;
    for (let j = 0; j < arc.length - 1; j++) {
      const strip = (b: Members, lo: number, hi: number, t: number) =>
        b.quad(p(j + 1, lo, t), p(j + 1, hi, t), p(j, hi, t), p(j, lo, t), j + 1, i, j, i + 1);
      strip(m.white, y - .104, y + (shut ? .585 : 1.122), 1);
      strip(m.zinc, y + .149, y + .208, 1.02);
      if (shut) strip(shade, y + .564, top - .073, .977);
      else {
        strip(m.tile, y + 1.115, y + 1.171, 1.016);
        strip(m.white, top - .192, top - .103, 1);
        m.soffit.triangle(a(0, y + .158), p(j, y + .158), p(j + 1, y + .158));
      }
      m.soffit.triangle(a(0, y - .103), p(j + 1, y - .103), p(j, y - .103));
      if (i === rows - 1) {
        strip(m.white, top - .115, top + .168, 1.038);
        m.zinc.triangle(a(0, top + .168), p(j, top + .168, 1.038), p(j + 1, top + .168, 1.038));
      }
    }
  }
}

export function casement(m: Paint, f: Face, x: number, w: number, deep = 0, sill = .951) {
  const n = w > 2.88 ? 4 : w > 1.84 ? 3 : 2;
  if (deep) jamb(m.wall, f, x, plinth, cornice, w + .228, deep);
  sheet(m.glass, f, plinth, cornice, x - w / 2, x + w / 2, deep + .061, 0, 0, n, rows);
  for (let i = 0; i < rows; i++) {
    const y = plinth + pitch * i;
    panel(m.wall, x, y + (sill - .281) / 2, deep + .084, w + .021, sill + .283, f);
    if (deep && i !== 0) {
      box(m.white, x, y + sill, deep + .029, w + .294, .092, .196, f);
      panel(m.iron, x, y + sill + .078, deep + .099, w + .053, .061, f);
    }
  }
  for (const s of both)
    panel(m.iron, x + s * (w / 2 - .013), (plinth + cornice) / 2, deep + .068, .038, cornice - plinth, f);
  panel(m.wall, x, cornice - .132, deep + .087, w + .054, .269, f);
}

export function balcony(m: Paint, f: Face, x: number, w: number, seed: number) {
  const a = turn(f, x, 0, 0), r = w / 2;
  sheet(m.glass, a, plinth, cornice, -r, r, .043, 0, 0, 4, rows);
  for (const s of both)
    jamb(m.wall, a, s * (r + .054), plinth, cornice, .169, .465);
  for (let i = 0; i < rows; i++) {
    const y = plinth + pitch * i;
    const shut = (i * 3 + seed * 7) % 10 < 7;
    box(m.white, 0, y - .061, .6, w + .239, .203, 1.264, a);
    panel(m.zinc, 0, y + .02, 1.243, w + .259, .058, a);
    for (const s of both) {
      const edge = turn(a, s * r, .599, -s * Math.PI / 2);
      sheet(m.green, edge, y + .02, y + (shut ? pitch - .126 : 1.16), -.551, .551, 0, 0, i, 2, i + 1);
      panel(m.white, 0, y + 1.148, .024, 1.194, .091, edge);
    }
    sheet(m.green, a, y + .029, y + 1.123, -r, r, 1.151, 0, i, 4, i + 1);
    panel(m.white, 0, y + 1.148, 1.183, w + .133, .094, a);
    if (shut) sheet(m.glass, a, y + 1.184, y + pitch - .129, -r, r, 1.146, 0, i, 4, i + 1);
    if (!shut || i < 4) for (const s of both) panel(m.iron, s * r / 3, y + .554, 1.176, .039, 1.135, a);
  }
  box(m.white, 0, cornice, .639, w + .338, .212, 1.369, a);
}
