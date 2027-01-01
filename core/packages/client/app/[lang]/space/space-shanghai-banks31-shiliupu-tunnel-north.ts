import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { metalBlock, panels, ribbon, type MetalBlock } from './space-shanghai-banks31-shiliupu-tunnel-kit';

const eaves = 17.557;

function serviceBay(k: MetalBlock, f: Face, w: number) {
  const opening = Math.min(w * .716, 4.431);
  box(f, k.dark, 0, 2.628, .064, opening + .237, 4.994, .163);
  for (let j = 0; j < 31; j++)
    box(f, k.frame, 0, .324 + .151 * j, .172, opening, .124, .126);
  for (const s of [-1, 1])
    box(f, k.silver, s * (opening / 2 + .123), 2.571, .113, .247, 4.907, .257);
  box(f, k.oxide, 0, 5.022, .257, opening + .68, .491, .586);
  box(f, k.warm, 0, 4.799, .496, opening / 2, .061, .073);
}

function elevation(k: MetalBlock, f: Face, w: number, side: number) {
  const { plant, dark, silver, oxide } = k;
  panels(k, f, w, eaves, 9);
  const bays = Math.max(2, Math.round(w / 6.663)), step = w / bays;
  for (let j = 0; j < bays; j++) {
    const u = (j + .5 - bays / 2) * step;
    const vent = (j + 2 * side) % 3 === 0;
    if (side === 0 && j === 4) {
      k.entrance(f, u, .134, 4.194);
      box(f, k.oxide, u, 4.063, 1.069, 5.366, .293, 2.241);
      box(f, silver, u, 4.149, 2.155, 5.491, .167, .212);
    } else if ((side === 0 && j < 3) || (side === 1 && j === 0))
      serviceBay(k, shift(f, u, 0), step);
    else if (side === 2) {
      box(f, dark, u, 2.963, .038, step * .786, 2.645, .154);
      sheet(plant, f, 1.733, 4.206, u - step * .379, u + step * .379, .145);
    } else ribbon(k, f, u, 1.238, step * .614, 2.562);
    for (let i = 0; i < 3; i++) {
      const y = 5.991 + i * 3.688;
      if (vent) {
        box(f, oxide, u, y + .907, .099, step * .719, 2.184, .221);
        sheet(plant, f, y, y + 1.876, u - step * .324, u + step * .324, .267);
        for (let t = 0; t < 7; t++) box(f, k.frame, u, y + .109 + .287 * t, .299, .678 * step, .105, .171);
      } else ribbon(k, f, u, y, .665 * step, 2.067, side === 2);
    }
    if (j > 0) box(f, k.silver, u - step / 2, 8.783, .074, .286, 17.548, .309);
  }
  for (const y of [5.257, eaves - .093]) {
    box(f, oxide, 0, y, .117, w + .315, .298, .411);
    box(f, silver, 0, y + .185, .07, w + .292, .175, .575);
  }
}

// Preserve the long shallow ridge, corner chamfer and plain dark slopes.
// The building's tenant and equipment are not legible in the aerial.
function roof(k: MetalBlock, p: Plan) {
  const f = front(p[1], p[0]);
  const at = (i: number) => [p[i][0], eaves, p[i][1]] as [number, number, number];
  const left = f(-17.722, eaves + 1.65, -12.973);
  const right = f(19.942, eaves + 1.65, -12.973);
  k.oxide.quad(at(0), at(1), right, left, 0, 0, 39.791, 13.134);
  k.oxide.quad(at(2), at(3), left, right, 0, 0, 35.556, 8.158);
  k.oxide.triangle(at(4), at(0), left);
  k.oxide.triangle(at(3), at(4), left);
  k.silver.triangle(at(1), at(2), right);
  const mid = shift(f, 1.12, -12.973);
  box(mid, k.silver, 0, eaves + 1.657, 0, 37.812, .282, .484);
  for (let j = 0; j <= 28; j++) {
    const a = -17.618 + 37.284 * j / 28;
    k.dark.strut(f(a, eaves + 1.687, -12.972), f(a, eaves + .075, 0), .046);
    if (j >= 2) k.dark.strut(f(a, eaves + 1.687, -12.972), f(a, eaves + .095, -20.811), .048);
  }
}

export const tunnelNorth: ShanghaiSite = {
  key: 'shiliupuYanmatouNorth', ways: [505641150],
  build(lots, material, font) {
    const k = metalBlock('shiliupuYanmatouNorth', [-387.4, 3296], lots, material, font);
    const p = k.outline(505641150);
    k.foundation(p, eaves, k.pier);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      elevation(k, front(b, a), length(a, b), i);
    });
    roof(k, p);
    return k.complete();
  },
};
