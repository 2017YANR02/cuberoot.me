import type { Observation, Region } from './pixels';

const { min, max, round } = Math;

/** A small circular support region limits drift toward the mat, the
 * player's clothing or another puzzle. Near-red fabric and skin tones
 * receive less weight than the cool side colours. */
function cluster({ width, height, ink }: Observation, x: number, y: number, s: number, radius = 2.25) {
  let sx = 0, sy = 0, sum = 0, area = 0, red = 0, cool = 0, orange = 0;
  let otherX = 0, otherY = 0, others = 0;
  for (let j = max(0, round(y - s * radius)); j < min(height, y + s * radius); j += 2) {
    for (let i = max(0, round(x - s * radius)); i < min(width, x + s * radius); i += 2) {
      const bits = ink[j * width + i], color = bits & 15;
      if (color === 0 || color === 3 || color > 5 || (bits & 240) < 160) continue;
      const d = ((i - x) ** 2 + (j - y) ** 2) / s ** 2;
      if (d > radius * radius) continue;
      const w = (color === 5 ? .22 : color === 2 ? .68 : 1) * min(1, max(.15, 1.5 - d / (radius * radius) * 1.15));
      sum += w;
      sx += w * i;
      sy += w * j;
      area += w * (i * i + j * j);
      if (color !== 2) { otherX += w * i; otherY += w * j; others += w; }
      if (color === 1 || color === 4) cool++;
      if (color === 2) red++;
      if (color === 5) orange++;
    }
  }
  const q = 4 / (s * s);
  if (sum * q < .055) return;
  sx /= sum;
  sy /= sum;
  if (others > .08 * sum && red > 1.6 * (cool + orange)) {
    sx = (sx + otherX / others) * .5;
    sy = (sy + otherY / others) * .5;
  }
  const radiusPx = Math.sqrt(max(0, area / sum - sx * sx - sy * sy));
  return { x: sx, y: sy, density: sum * q, cool: cool * q, radiusPx };
}

interface Spot { x: number; y: number; s: number }

/** For clips without an isolated table shot, use colour support twice
 * before each neural pose estimate. Estimate scale with the second moment
 * of the visible side colours only when the area is well supported. */
export function createSquareFocus() {
  let prev: Spot | undefined, vx = 0, vy = 0, s = 0;
  return <T extends Spot>(
    obs: Observation, hint: Region | undefined, predict: (x: number, y: number, s: number) => T,
  ): T => {
    const short = min(obs.width, obs.height), coarse = hint ? hint.size / 4 : 0;
    if (!s) s = min(coarse || short * .065, short * .079);
    let x = prev ? prev.x + vx * .3 : hint?.x ?? obs.width * .5;
    let y = prev ? prev.y + vy * .3 : hint?.y ?? obs.height * .5;
    if (hint && coarse > s * .4 && coarse < s * 1.6) {
      const support = cluster(obs, hint.x, hint.y, coarse);
      if (support && support.density > .25 && support.cool > .15) {
        const here = cluster(obs, x, y, s);
        const weight = here && here.density > .5 ? .34 : .72;
        x += weight * (hint.x - x);
        y += weight * (hint.y - y);
        s = min(s * 1.12, max(s * .87, s * .7 + .3 * coarse));
      }
    }
    let center = cluster(obs, x, y, s, 2.65);
    if (center) {
      x += .85 * (center.x - x);
      y += .85 * (center.y - y);
      center = cluster(obs, x, y, s, 2.22) ?? center;
      x += .68 * (center.x - x);
      y += .68 * (center.y - y);
      const { density, cool, radiusPx } = center;
      if (density > 1.9 && cool > .4 && radiusPx > .6 * s && radiusPx < 1.9 * s) {
        s = .84 * s + .16 * max(.78 * s, min(1.15 * s, radiusPx / 1.2));
      }
    }
    s = max(short * .039, min(short * .093, s));
    const v = predict(x, y, s * .95), mix = center ? .65 : .36;
    v.x = x + mix * (v.x - x);
    v.y = y + mix * (v.y - y);
    v.s = (s * 2 + min(s * 1.22, v.s)) / 3;
    if (prev) {
      vx = .3 * vx + .7 * (v.x - prev.x);
      vy = .3 * vy + .7 * (v.y - prev.y);
    }
    prev = v;
    return v;
  };
}
