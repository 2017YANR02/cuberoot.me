import { between, front, length, scaled, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { grade } from './space-shanghai-banks31-shiliupu-kit';
import { forecourt } from './space-shanghai-banks31-shiliupu-xinyuan-garden';
import { plaza, type Plaza } from './space-shanghai-banks31-shiliupu-xinyuan-kit';

const east = 505655119, west = 505655120;
const ground = 4.489, pitch = 2.931, terrace = ground + pitch * 5;

function fan(k: Plaza, f: Face) {
  const { pier, plant, frame, dark } = k;
  const disc = (i: number, r: number, y: number) => f(r * Math.cos(i * Math.PI / 8), y, r * Math.sin(i * Math.PI / 8));
  box(f, plant, 0, terrace + .852, 0, 4.476, 1.653, 4.477);
  box(f, dark, 0, terrace + 1.675, 0, 4.096, .182, 4.132);
  for (let i = 0; i < 16; i++) {
    const p = (r: number, h: number) => disc(i, r, terrace + h);
    const q = (r: number, h: number) => disc(i + 1, r, terrace + h);
    pier.quad(p(1.913, 1.744), p(1.766, 2.787), q(1.766, 2.787), q(1.913, 1.744));
    pier.quad(p(1.766, 2.787), p(1.468, 2.797), q(1.468, 2.797), q(1.766, 2.787));
    dark.triangle(f(0, terrace + 2.472), q(1.489, 2.763), p(1.489, 2.763));
    if (i % 2 === 0) frame.strut(f(0, terrace + 2.787), p(1.488, 2.803), .064);
    frame.strut(p(.649, 2.812), q(.649, 2.812), .036);
  }
}

function westRoof(k: Plaza, anchor: Point) {
  const { frame, plant, dark, roof, pier } = k;
  const [x, z] = anchor;
  // Four circular exhausts in the recessed court between the long
  // screened service wing and the lower rooms nearest Baidu Road.
  const f = front([-104 - x, 3373.8 - z], [-105 - x, 3362.3 - z]);
  for (const u of [-2.524, 2.524]) for (const v of [-11.967, -17.364])
    fan(k, shift(f, u, v));
  box(f, roof, 0, terrace + .506, -4.243, 17.747, .814, 5.172);
  box(f, plant, 0, terrace + 1.414, -4.243, 17.167, 1.527, 4.982);
  for (const d of [-5.318, -3.121]) {
    box(f, dark, 0, terrace + 2.193, d, 16.918, .23, 1.965);
    for (let i = 0; i < 14; i++) box(f, frame, (i - 6.5) * 1.209, terrace + 2.33, d, .086, .151, 2.194);
  }
  const g = shift(f, .374, -30.918, Math.PI / 2);
  box(g, pier, 0, terrace + 1.016, 0, 9.549, 2.034, 8.173);
  box(g, roof, 0, terrace + 2.126, 0, 10.063, .257, 8.591);
  for (const u of [-3.217, 0, 3.217]) {
    sheet(plant, g, terrace + .361, terrace + 1.809, u - 1.108, u + 1.108, 4.095);
    cap(g, frame, u, terrace + 1.097, 4.133, .119, 1.442, .095);
  }
}

function eastRoof(k: Plaza, f: Face) {
  const { pier, plant, frame, roof } = k;
  box(f, roof, 0, terrace + .325, -9.297, 24.163, .562, 12.366);
  box(f, pier, -.58, terrace + 1.164, -14.483, 16.433, 2.097, 5.245);
  box(f, plant, -.58, terrace + 2.242, -14.483, 16.793, .297, 5.583);
  sheet(plant, f, terrace + .813, terrace + 1.743, -7.997, 6.849, -11.849);
  for (let i = 0; i < 8; i++) cap(f, frame, i * 1.986 - 7.547, terrace + 1.461, -11.778, .186, 1.283, .196);
  k.cooling(f, -4.536, -7.474, terrace + .592, 4, 3.192);
  for (const d of [-9.271, -6.061]) {
    box(f, plant, 6.297, terrace + 1.393, d, 6.315, 1.655, 2.532);
    box(f, frame, 6.297, terrace + 2.223, d, 6.449, .139, 2.764);
    box(f, k.dark, 6.297, terrace + 2.286, d, 5.865, .121, 2.165);
  }
}

function gallery(k: Plaza, f: Face, w: number, entry: boolean, court: boolean) {
  const { bronze, frame, glass, pier, lobby, dark } = k;
  const n = Math.max(1, Math.round(w / (court ? 4.27 : 3.452)));
  sheet(lobby, f, grade, ground, -w / 2, w / 2, .026, 0, 0, n * 2, 1);
  sheet(glass, f, ground, terrace, -w / 2, w / 2, .027, 0, 0, n * 3, 5);
  for (let j = 0; j <= 5; j++) {
    const y = ground + j * pitch;
    box(f, bronze, 0, y - .19, .061, w + .046, .413, .242);
    box(f, pier, 0, y + .118, .161, w + .132, .281, .467);
    sheet(frame, f, y - .277, y - .203, -w / 2, w / 2, .206);
  }
  box(f, pier, 0, terrace + .372, -.136, w + .096, .841, .452);
  box(f, frame, 0, terrace + .823, -.075, w + .196, .143, .659);
  for (let i = 0; i < n; i++) {
    const x = w * (i / n - .5);
    const door = entry && Math.abs(x) < 3.08;
    const bottom = door ? ground : .186;
    const a = w / n;
    box(f, pier, x, (bottom + terrace) / 2, .124, .536, terrace - bottom, .638);
    cap(f, bronze, x, (bottom + terrace) / 2, .436, .134, terrace - bottom, .082);
    for (const u of [x + a / 3, x + 2 * a / 3]) cap(f, frame, u, (terrace + ground) / 2, .092, .073, terrace - ground, .141);
    if (!entry || Math.abs(x + a / 2) > 3.181)
      cap(f, frame, x + a / 2, ground / 2, .066, .093, ground - .178, .128);
  }
  if (entry) {
    k.entrance(f, 0, .099, 4.931);
    box(f, bronze, 0, 3.904, 1.625, 7.197, .274, 3.392);
    box(f, dark, 0, 3.749, 1.684, 6.712, .066, 3.071);
    for (let j = -2; j <= 2; j++)
      box(f, k.warm, j * 1.212, 3.699, 1.624, .106, .065, 2.318);
    for (const s of [-1, 1]) {
      box(f, pier, 3.343 * s, 1.942, 2.871, .326, 3.799, .407);
      k.pavingBlock(f, bronze, 3.343 * s, .6285, 2.871, .386, .469);
    }
  }
}

function wing(k: Plaza, way: number, anchor: Point) {
  const plan = k.outline(way);
  const westWing = way === west;
  const centre = between(plan[0], plan[westWing ? 6 : 2], .5);
  k.foundation(plan, .241, k.roof);
  k.slab(scaled(plan, .989, centre), .024, terrace - .076, k.dark);
  k.slab(plan, terrace - .136, .274, k.roof);
  plan.forEach((a, i) => {
    const b = plan[(i + 1) % plan.length], f = front(b, a);
    const entry = westWing ? i === 8 || i === 6 : i === 2;
    gallery(k, f, length(a, b), entry, westWing ? i >= 7 : i === 0 || i === 3);
    if (!westWing && i === 1) eastRoof(k, f);
  });
  if (westWing) westRoof(k, anchor);
}

export const xinyuanCourt: ShanghaiSite = {
  key: 'shiliupuXinyuanCourt', ways: [east, west],
  build(lots, material, font) {
    const anchor: Point = [-65, 3366];
    const k = plaza('Xinyuan Baidu Road court', anchor, lots, material, font);
    wing(k, east, anchor);
    wing(k, west, anchor);
    forecourt(k, anchor);
    return k.complete();
  },
};
