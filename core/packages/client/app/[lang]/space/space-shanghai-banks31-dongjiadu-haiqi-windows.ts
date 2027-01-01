import { arcCount, cornice, curvedRoom, gardenFloor, pitch, type Haiqi } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

export type Paint = Record<'tile' | 'trim' | 'plinth' | 'iron' | 'plant' | 'glass' |
  'sea' | 'rail' | 'door' | 'roof' | 'glow', Members>;

const apron = gardenFloor + pitch * 2;

// A single window grid spans the full stack. The opaque sills hide
// the spandrel at the same height on both sides of a corner.
export function casements(m: Paint, b: Haiqi, f: Face, x: number, w: number,
  deep = 0, secondary = false) {
  const a = x - w / 2, c = x + w / 2, h = cornice(b);
  if (deep) {
    jamb(m.plinth, f, x, gardenFloor, apron, w + .38, deep);
    jamb(m.tile, f, x, apron, h, w + .38, deep);
  }
  sheet(m.glass, f, gardenFloor, h, a, c, deep + .057, 0, 0, w > 2.6 ? 3 : 2, b.levels - 1);
  for (let i = 0; i < b.levels - 1; i++) {
    const y = gardenFloor + i * pitch;
    const eave = i > b.levels - 6 && i % 2 === 1;
    const height = secondary ? 1.319 : eave ? 1.053 : 1.189;
    const back = i < 2 ? m.plinth : m.tile;
    panel(back, x, y + .419, deep + .092, w + .034, height, f);
    if (!secondary || i < 3)
      panel(m.iron, x, y + .423 + height * .5, deep + .118, w + .082, .068, f);
  }
  if (w > 1.582) panel(m.iron, x - .12 * w, (gardenFloor + h) / 2, deep + .086, .044, h - gardenFloor, f);
}

export function balcony(m: Paint, b: Haiqi, f: Face, x: number, width: number, full: boolean) {
  const lo = gardenFloor, hi = cornice(b), depth = full ? 1.163 : .906;
  const face = turn(f, x, 0, 0), l = -width / 2, r = width / 2;
  sheet(m.glass, face, lo, hi, l, r, .103, 0, 0, 3, b.levels - 1);
  for (const s of both) jamb(m.tile, face, s * (r + .078), lo, hi, .198, .335);
  for (let i = 0; i < b.levels - 1; i++) {
    const y = lo + i * pitch;
    const closed = (i + (x < 0 ? 2 : 0)) % 6 === 1 || i === 0;
    m.trim.quad(face(l, y, 0), face(r, y, 0), face(r, y, depth), face(l, y, depth));
    m.roof.quad(face(l, y + .237, depth), face(r, y + .237, depth),
      face(r, y + .237, 0), face(l, y + .237, 0));
    panel(i < 2 ? m.plinth : m.trim, 0, y + .119, depth, width, .24, face);
    sheet(m.rail, face, y + .212, y + 1.281, l + .036, r - .036, depth - .042, 0, 0, 3, 1);
    panel(m.iron, 0, y + 1.305, depth, width, .058, face);
    if (closed) sheet(m.sea, face, y + 1.301, y + pitch, l, r, depth - .026, 0, i, 4, i + 1);
    for (const s of both) {
      panel(m.iron, s * width / 6, y + .771, depth - .016, .043, 1.113, face);
      const end = turn(face, s * (r - .024), depth / 2, -s * Math.PI / 2);
      panel(m.trim, 0, y + .119, .024, depth, .239, end);
      panel(m.iron, 0, y + 1.306, .018, depth, .058, end);
      if (full || closed)
        sheet(m.rail, end, y + .236, y + (closed ? pitch : 1.288), -depth * .49, depth * .49, 0);
    }
  }
}

// The cylindrical rooms terminate below the last row of square windows.
// A smooth green and a darker pane share the same ring, divided into
// full-height strips so that their reflections turn around the room.
export function drum(m: Paint, b: Haiqi, f: Face, x: number, width: number, depth: number,
  low = gardenFloor) {
  const h = cornice(b) - pitch + .179, half = width / 2;
  const n = arcCount;
  const p = (j: number, y: number, d = 0) => {
    const [u, v] = curvedRoom(j, half, depth, d);
    return f(x + u, y, v);
  };
  const step = (y: number) => (y - gardenFloor) / pitch;
  for (let j = 0; j < n; j++) {
    m.sea.quad(p(j + 1, low), p(j + 1, h), p(j, h), p(j, low), j + 1, step(low), j, step(h));
    m.trim.triangle(f(x, h + .074), p(j, h + .074, .071), p(j + 1, h + .074, .071));
    m.roof.triangle(f(x, low), p(j + 1, low), p(j, low));
    if (low < 1) m.plinth.quad(p(j + 1, 2.967, .075), p(j + 1, 3.415, .075),
      p(j, 3.415, .075), p(j, 2.967, .075));
    for (let i = low < 1 ? -1 : 0; i < b.levels - 1; i++) {
      const y = i < 0 ? low : gardenFloor + pitch * i;
      const cap = y < apron ? m.plinth : i % 7 === 0 ? m.trim : m.roof;
      const t = y < apron ? .664 : i === b.levels - 2 ? .253 : .408;
      cap.quad(p(j + 1, y, .069), p(j + 1, y + t, .069), p(j, y + t, .069), p(j, y, .069));
      if (i >= 0 && i < 5) m.iron.quad(p(j + 1, y + t, .078), p(j + 1, y + t + .064, .078),
        p(j, y + t + .064, .078), p(j, y + t, .078));
    }
  }
  for (const i of [1, 3, 5, 7]) m.iron.strut(p(i, low, .048), p(i, h, .047), .046, 3);
  sheet(m.glass, f, h + .502, cornice(b) - .463, x - half * .935, x + half * .935, .088, 0, 0, 3, 1);
}

// Light square tiles give way to darker granite for the bottom three
// storeys. Keep that datum on the back of the wing facing the court.
export function skirt(m: Paint, f: Face, w: number) {
  if (w < 1.09) return;
  sheet(m.plinth, f, -.084, apron, -w / 2, w / 2, .028, 0, 0, w, apron);
  box(m.iron, 0, apron, .061, w + .067, .188, .231, f);
  box(m.roof, 0, .083, .086, w + .058, .374, .247, f);
}
