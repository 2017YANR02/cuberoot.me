import type { Face, Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { type Office } from './space-shanghai-banks31-shiliupu-kit';

export const tread = .121;

export function historic(k: Office, trimColor: number, reliefColor: number) {
  const { add, finish, pier, dark, glass, roof } = k;
  const trim = add(finish('Carved limestone', trimColor, .038, .668, .078));
  const relief = add(finish('Rendered architraves', reliefColor, .047, .682, .086));
  const sash = add(finish('Stained oak', 0x453731, .096, .547, .027));
  const gold = add(finish('Gilded inscriptions', 0xe2bc74, .58, .336, .413));
  const plinth = add(finish('Dressed granite', 0x8d877f, .08, .692, .073));

  function body(p: Plan, y: number) {
    k.foundation(p, y, pier);
    k.slab(p, y - .037, .094, roof);
  }

  // The glazing is set back from the jambs. The sill reaches beyond the
  // relief around the upper lights, even at the small attic windows.
  function window(f: Face, x: number, y: number, w: number, h: number, lights = 2, ornate = true) {
    const g = shift(f, x, 0), half = w / 2;
    sheet(glass, g, y, y + h, -half, half, .033, 0, 0, lights, 1);
    for (let i = 0; i <= lights; i++) {
      const u = i * w / lights - half;
      cap(g, sash, u, y + h / 2, .054, i && i < lights ? .056 : .092, h, .085);
    }
    const head = y + h * .789;
    sheet(sash, g, head - .033, head + .033, -half, half, .104);
    box(g, trim, 0, y - .045, .101, w + .356, .123, .271);
    box(g, ornate ? relief : trim, 0, y + h + .084, .062, w + .293, .196, .219);
    if (!ornate) return;
    for (const s of [-1, 1]) cap(g, relief, s * (half + .117), y + h / 2, .084, .145, h, .148);
    box(g, trim, 0, y + h + .183, .116, w + .531, .104, .337);
  }

  function eaves(f: Face, w: number, y: number, teeth = false) {
    box(f, trim, 0, y - .33, .093, w + .127, .114, .284);
    box(f, relief, 0, y - .078, .181, w + .217, .171, .467);
    box(f, trim, 0, y + .023, .239, w + .266, .069, .592);
    if (!teeth) return;
    const count = Math.floor(w / .41);
    for (let i = 0; i < count; i++) {
      const x = w * ((i + .5) / count - .5);
      box(f, relief, x, y - .23, .176, .191, .146, .369);
    }
  }

  // Rear elevations face sub-four-metre passageways. Leave the road-side
  // setback clear of doorsills and trim, including on the acute corners.
  function party(f: Face, w: number, y: number, rows: number[], count: number) {
    const span = Math.min(1.341, .532 * w / count);
    for (const v of rows) for (let i = 0; i < count; i++) {
      const x = w * ((i + .5) / count - .5), half = span / 2;
      sheet(glass, f, v, v + 1.742, x - half, x + half, .043, 0, 0, 2, 1);
      sheet(dark, f, v, v + 1.742, x - .039, x + .039, .073);
      sheet(sash, f, v + 1.279, v + 1.344, x - half, x + half, .069);
      box(f, plinth, x, v - .054, .068, span + .311, .119, .192);
    }
    box(f, plinth, 0, .21, .044, w - .036, .818, .162);
    box(f, trim, 0, y - .116, .074, w + .075, .238, .277);
    box(f, pier, 0, y + .339, -.092, w, .724, .196);
    box(f, relief, 0, y + .677, -.087, w + .026, .097, .293);
  }

  function doorway(f: Face, w: number, h: number, depth = .441) {
    const half = w / 2;
    k.pavingBlock(f, plinth, 0, tread + .042, depth / 2, w + .338, depth + .051);
    sheet(k.lobby, f, tread, h, -half, half, .078, 0, 0, 3, 1);
    for (let i = -1; i <= 1; i++) cap(f, dark, i * half, h / 2 + .05, .115, .11, h - tread, .127);
    for (const y of [h * .782, .339]) box(f, sash, 0, y, .12, w, .166, .172);
    for (const s of [-1, 1]) {
      dark.strut(f(.159 * s, .998, .246), f(.159 * s, 1.679, .246), .062);
      for (const y of [.998, 1.679]) dark.strut(f(.159 * s, y, .139), f(.159 * s, y, .251), .052);
    }
  }
  return { ...k, trim, relief, sash, gold, plinth, body, window, eaves, party, doorway };
}
export type Historic = ReturnType<typeof historic>;

// Swept elliptical profiles handle the segmental heads, the small round
// windows and the full-width curved parapet without lots of short boxes.
export function arch(f: Face, m: Members, y: number, d: number, w: number, rise: number,
  lip: number, depth: number, n = 14, full = false) {
  const p = (i: number, r: number, t: number) => {
    const a = i / n * Math.PI * (full ? 2 : 1);
    return f((w / 2 + r * lip) * Math.cos(a), y + (rise + r * lip) * Math.sin(a), d + t * depth);
  };
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    m.quad(p(i, 0, 1), p(i, 1, 1), p(j, 1, 1), p(j, 0, 1));
    m.quad(p(i, 1, 0), p(j, 1, 0), p(j, 1, 1), p(i, 1, 1));
    m.quad(p(j, 0, 0), p(i, 0, 0), p(i, 0, 1), p(j, 0, 1));
  }
  if (!full) {
    m.quad(p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1));
    m.quad(p(n, 0, 1), p(n, 1, 1), p(n, 1, 0), p(n, 0, 0));
  }
}

// Fill a segmental gable where the arch projects past the flat skyline.
export function tympanum(f: Face, m: Members, y: number, w: number, rise: number, d: number) {
  const p = (i: number, s: number) => f(w * .5 * Math.cos(i * Math.PI / 14),
    y + rise * Math.sin(i * Math.PI / 14), s * d);
  for (let i = 0; i < 14; i++) {
    m.triangle(f(0, y, d), p(i, 1), p(i + 1, 1));
    m.triangle(f(0, y, -d), p(i + 1, -1), p(i, -1));
    m.quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1));
  }
}

export function disk(f: Face, m: Members, y: number, d: number, radius: number, n = 18) {
  const p = (i: number) => f(radius * Math.cos(i * Math.PI * 2 / n), y + radius * Math.sin(i * Math.PI * 2 / n), d);
  for (let i = 0; i < n; i++) m.triangle(f(0, y, d), p(i), p(i + 1));
}
