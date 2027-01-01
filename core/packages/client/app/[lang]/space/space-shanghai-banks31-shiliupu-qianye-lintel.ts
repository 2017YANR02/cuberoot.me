import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { disk } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { portalRoof } from './space-shanghai-banks31-shiliupu-qianye-eaves';
import type { Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';

function field(k: Hall, f: Face, y: number, w: number, h: number) {
  const { ridge, grey } = k;
  box(f, ridge, 0, y, .091, w + .161, h + .159, .284);
  box(f, grey, 0, y, .219, w, h, .037);
  for (const t of [-1, 1]) {
    box(f, grey, 0, y + t * (h / 2 + .091), .217, w + .211, .053, .086);
    cap(f, grey, t * (w / 2 + .077), y, .224, .051, h + .137, .071);
  }
}

function flower(k: Hall, f: Face, y: number, r: number) {
  disk(f, k.tile, y, .256, r, 10);
  const p = (s: number, t: number) => f(r * s * Math.cos(t), y + r * s * Math.sin(t), .274 + s * .021);
  for (let j = 0; j < 5; j++) {
    const t = Math.PI * 2 * j / 5;
    k.grey.quad(p(.044, t), p(.514, t - .606), p(1, t), p(.511, t + .558));
  }
}

function carvedBeam(k: Hall, f: Face, s: number) {
  const { ridge, tile, grey } = k;
  const w = s ? 3.511 : 5.957;
  const y = s ? 5.381 : 5.814;
  box(f, ridge, 0, s ? 5.695 : 5.958, -.21, w, s ? 1.272 : 2.148, .587);
  field(k, f, y, s ? 3.037 : 2.91, s ? .38 : .587);
  for (const t of [-1, 1]) {
    const a = y + (s ? .373 : .703) * t;
    box(f, grey, 0, a, .09, w, .335, .235);
    box(f, tile, 0, a + t * .184, .139, w, .057, .166);
    box(f, grey, 0, a - t * .174, .121, w, .059, .242);
    const x = 1.93 * t;
    if (s === 0) {
      field(k, shift(f, x * 1.142, 0), y, 1.091, .587);
      for (let j = -1; j <= 1; j++) flower(k, shift(f, x * 1.142 + j * .303, 0), y, .147);
      for (const u of [-1.937, 1.937]) flower(k, shift(f, u, -.039), a, .123);
    }
    sheet(tile, f, a - .105, a + .105, -w * .182, w * .182, .219);
    const count = s ? 7 : 11;
    for (let j = 0; j < count; j++) {
      const u = w * .362 * ((j + .5) / count - .5);
      const b = j % 2 ? 1 : -1;
      ridge.quad(f(u - .103, a, .246), f(u, a - .116, .26),
        f(u + .112, a, .241), f(u - b * .04, a + .106, .26));
    }
  }
  if (s) {
    for (let i = -2; i <= 2; i++) flower(k, shift(f, .567 * i, 0), y, .147);
  }
}

export function lintel(k: Hall) {
  const { f, ridge, tile } = k;
  carvedBeam(k, f, 0);
  for (const s of [-1, 1]) {
    carvedBeam(k, shift(f, s * 4.926, -.039), s);
    for (const x of [2.994, 6.756]) {
      const g = shift(f, x * s, .052);
      box(g, ridge, 0, 5.393, .115, .167, 1.644, .497);
      box(g, tile, 0, 4.586, .169, .229, .18, .486);
      box(g, ridge, 0, 4.451, .213, .162, .126, .211);
      for (const t of [-1, 1]) for (let j = 0; j < 3; j++)
        box(g, ridge, t * (.187 + j * .226), 4.789 + j * .047, .082, .239, .253 - j * .071, .256);
    }
  }
  portalRoof(k);
}
