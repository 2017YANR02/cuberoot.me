import { pitch, podium, roof, stories, type Shaft } from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

export type Paint = Record<'pink' | 'grey' | 'white' | 'sill' | 'dark' | 'steel' |
  'roof' | 'vent' | 'window' | 'bay' | 'door' | 'light', Members>;

export function cooler(m: Paint, f: Face, u: number, y: number, d: number) {
  box(m.sill, u, y, d + .206, .812, .544, .433, f);
  panel(m.vent, u + .062, y, d + .433, .584, .434, f);
  box(m.white, u, y - .329, d + .175, .931, .095, .584, f);
}

function shaft(m: Paint, f: Face, x: number, w: number, d = 0) {
  const a = turn(f, x, 0, 0);
  const n = Math.max(2, Math.round(w / .68));
  if (d) jamb(m.pink, a, 0, podium, roof, w + .318, d);
  sheet(m.window, a, podium + .031, roof, -w / 2, w / 2, d + .049, 0, 0, n, stories);
  for (const s of both) panel(m.white, s * (w / 2 + .042), (roof + podium) / 2,
    d + .078, .093, roof - podium, a);
  for (let i = 0; i < stories; i++) {
    const y = podium + pitch * i;
    panel(m.pink, 0, y + .302, d + .086, w + .203, 1.156, a);
    if (i % 3 === 2) panel(m.white, 0, y + .027, d + .113, w + .209, .281, a);
    panel(m.white, 0, y + .859, d + .103, w + .211, .095, a);
    if (d > .103) box(m.sill, 0, y + .772, d + .092, w + .377, .119, .274, a);
  }
}

// Four enclosed, shallowly curved bays face the garden. Their paired
// air conditioners sit on narrow shelves offset from the glazing.
// https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg
function roundedBay(m: Paint, face: Face, x: number, w: number, d: number, variant: number) {
  const f = turn(face, x, 0, 0);
  const arc = [-1, -1, -.513, 0, .513, 1, 1];
  const span = [0, .626, .927, 1, .927, .626, 0];
  const p = (v: number, y: number, r = 1) => f(arc[v] * w * r / 2, y, span[v] * d * r);
  for (let i = 0; i < stories; i++) {
    const y = podium + pitch * i, sill = y + .853;
    const tint = (variant + i * 7) % 5 === 0 ? m.bay : m.window;
    for (let j = 0; j < span.length - 1; j++) {
      const strip = (wall: Members, y0: number, y1: number, r: number) =>
        wall.quad(p(j + 1, y0, r), p(j + 1, y1, r), p(j, y1, r), p(j, y0, r), j + 1, i, j, i + 1);
      strip(m.pink, y - .149, sill, 1);
      strip(tint, sill - .039, y + pitch - .136, .976);
      strip(m.white, sill - .047, sill + .039, 1.012);
      if ((i + 1) % 3 === 0) strip(m.white, y - .056, y + .298, 1.009);
      if (!i) m.sill.triangle(f(0, y - .149, -.036), p(j + 1, y - .149), p(j, y - .149));
      if (i === stories - 1) {
        strip(m.white, roof - .176, roof + .182, 1.042);
        m.roof.triangle(f(0, roof + .182, -.032), p(j, roof + .182, 1.042), p(j + 1, roof + .182, 1.042));
      }
    }
  }
}

function south(m: Paint, f: Face, w: number, offset: number) {
  const r = w / 2;
  shaft(m, f, 0, w * .119, .153);
  for (const s of both) {
    roundedBay(m, f, s * r * .393, w * .177, 1.159, s + offset);
    roundedBay(m, f, s * r * .811, w * .165, 1.076, 3 - s + offset);
    for (let i = 0; i < stories; i++) {
      if ((i * 3 + offset + s) % 11 > 8) continue;
      const y = podium + i * pitch + .511;
      cooler(m, f, s * r * .586, y, .016);
    }
    const x = s * r * .956;
    box(m.white, x, (roof + podium) / 2, .077, .107, roof - podium, .103, f);
  }
}

export function flats(m: Paint, b: Shaft, i: number, f: Face, w: number) {
  if (i === b.south) return south(m, f, w, b.south);
  if (i === b.end) {
    for (const s of both) {
      roundedBay(m, f, w * .289 * s, Math.min(4.166, w * .203), 1.089, i + s);
      shaft(m, f, w * .132 * s, 1.946);
    }
    shaft(m, f, 0, 1.238, .18);
    return;
  }
  if (i === b.inner) {
    for (const s of both) {
      shaft(m, f, w * .412 * s, 1.857);
      shaft(m, f, w * .195 * s, 1.59, .214);
      box(m.white, w * .311 * s, (roof + podium) / 2, .091, .094, roof - podium, .116, f);
    }
    return;
  }
  if (i === b.rear || i === b.side) {
    if (w < 5.2) shaft(m, f, 0, w * .607, .355);
    else for (const s of both) shaft(m, f, w * .253 * s, w * .319, .326);
    return;
  }
  if (i === b.notch) {
    const a = w * .351;
    sheet(m.window, f, podium, roof, -a, a, .053, 0, 0, 4, stories * 2);
    for (let j = 1; j < stories * 2; j++) panel(m.grey, 0, podium + j * pitch / 2, .097, w * .771, .344, f);
    for (const s of both) box(m.white, s * a, (roof + podium) / 2, .138, .122, roof - podium, .193, f);
    return;
  }
  if (b.returns.includes(i) || w < 2.317) return;
  shaft(m, f, 0, Math.min(2.126, w * .534));
  for (let j = 2; j < stories; j += 3)
    panel(m.white, 0, podium + pitch * j + .018, .121, w, .273, f);
}
