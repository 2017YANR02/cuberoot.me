import { localFace, ribbon, type Face } from './space-shanghai-block';
import { east, level, north, pi, sides, south, west, type Exchange } from './space-shanghai-sse-tower-kit';

// One continuous folded sheet per flight gives each tread an upward
// support face. The handrails and well sit beyond, not across, this path.
function escalators(k: Exchange, face: Face, low: number, high: number, start: number, end: number) {
  const { g, m, rect, strip } = k;
  const count = Math.ceil((high - low) / .177);
  const run = (end - start) / count, step = (high - low) / count;
  const inset = low === level[0] ? .326 : 0;
  const rise = inset * step / run;
  strip(m.trim, face, start + inset, low + rise - .284, end, high - .284, 0, .502, 2.994);
  strip(m.dark, face, start + inset, low + rise - .562, end, high - .562, 0, .095, 2.738);
  for (const d of sides) {
    const lane = d * .754;
    const edge = (v: number) => Array.from({ length: 2 * count + 1 }, (_, i) =>
      face(start + run * Math.floor(i / 2), low + step * Math.ceil(i / 2), v + lane));
    ribbon(g, edge(-.578), edge(.578), m.black);
    for (let j = 0; j < count; j++) {
      const x = start + j * run, y = low + (j + 1) * step + .004;
      ribbon(g, [face(x, y, lane - .572), face(x + .026, y, lane - .572)],
        [face(x, y, lane + .572), face(x + .026, y, lane + .572)], m.trim);
    }
    for (const s of sides) {
      const v = lane + s * .64;
      strip(m.trim, face, start, low + .082, end, high + .082, v, .29, .162);
      strip(m.light, face, start, low + .207, end, high + .207, v, .042, .174);
    }
    for (const [x, y] of [[start - .57, low], [end + .57, high]]) {
      rect(m.trim, face, x, y + .007, lane, 1.128, .018, 1.139);
      rect(m.brass, face, x, y + .022, lane, .057, .015, 1.14);
    }
  }
  for (const v of [-1.395, 0, 1.395]) {
    const rail = (dy: number) => [
      face(start - .68, low + dy, v), face(start, low + dy, v),
      face(end, high + dy, v), face(end + .68, high + dy, v),
    ];
    ribbon(g, rail(.04), rail(.969), m.clear);
    strip(m.dark, face, start, low + .974, end, high + .974, v, .093, .118);
    for (const [x, y, d] of [[start, low, -1], [end, high, 1]]) {
      rect(m.dark, face, x + d * .34, y + .975, v, .696, .091, .117);
      strip(m.dark, face, x + d * .659, y + .965, x + d * .796, y + .771, v, .094, .117);
      rect(m.trim, face, x + d * .75, y + .411, v, .122, .802, .127);
    }
  }
}

function balcony(k: Exchange, f: Face, y: number, u: number, out: number, w: number) {
  const { m, rect, pane } = k;
  rect(m.trim, f, u, y + .115, out, w, .234, .146);
  pane(m.clear, f, u, y + .606, out, w, .865);
  rect(m.dark, f, u, y + 1.069, out, w, .085, .131);
  const n = Math.ceil(w / 2.2);
  for (let i = 0; i <= n; i++) rect(m.trim, f, u + w * (i / n - .5), y + .557, out, .053, 1.01, .077);
}

export function exchangeStairs(k: Exchange) {
  const { m, box, sign, rect } = k;
  const landing = 25.26;
  for (const d of sides) {
    const face = localFace(0, 2.35, d < 0 ? pi : 0);
    escalators(k, face, level[0], level[1], 16.6, landing);
    box(m.marble, d * 28.04, 5.325, .201, 5.56, .31, 32.959);
    box(m.white, d * 28.04, 5.15, .21, 5.558, .087, 32.946);
    const f = d < 0 ? south : north;
    for (const [a, b] of [[-16.24, .773], [3.927, 16.6]]) {
      balcony(k, f, level[1], d * (a + b) / 2, -landing, b - a);
      rect(m.trim, f, d * (a + b) / 2, 5.314, -landing + .062, b - a, .349, .188);
      rect(m.light, f, d * (a + b) / 2, 5.195, -landing + .168, b - a, .038, .071);
    }
    // A smaller check-in counter at each landing leaves a clear route
    // towards the gallery. The north bank continues to the trading floor.
    box(m.wood, 28.648 * d, 5.977, 8.748, 1.042, .991, 3.54);
    box(m.white, 28.64 * d, 6.501, 8.748, 1.12, .107, 3.711);
    box(m.dark, 28.79 * d, 6.694, 9.57, .075, .353, .54);
    box(m.wood, d * 29.86, 6.87, -6.46, 1.167, 2.8, .835);
    rect(m.dark, f, -6.46 * d, 6.94, -29.239, .757, 2.38, .085);
    sign(m.light, f, '2F', [-6.46 * d, 7.617, -29.186], .56, .31);
  }
  box(m.tile, 30.937, 7.294, .2, .407, 3.683, 33.03);

  // Alternating pairs of stairs in the north wing. The four landings are
  // full depth on either side of an open well, with usable crossover space.
  const x0 = -43.49, x1 = -30.82, floor = level[1];
  const left = -41.41, right = -34.23, halfRun = 4.05;
  box(m.tile, x0, 15.45, 0, .36, 20.72, 32.5);
  box(m.tile, x1, 13.393, 0, .34, 8.912, 32.56);
  box(m.marble, (x0 + x1) / 2, floor - .148, 0, x1 - x0, .296, 32.67);
  for (const d of sides) box(m.stone, (x0 + x1) / 2, 15.48, 16.282 * d, x1 - x0, 20.742, .274);
  box(m.white, (x0 + x1) / 2, 25.737, 0, x1 - x0, .26, 32.42);
  for (let i = 1; i <= 5; i++) {
    const y = level[i], d = i % 2 ? 1 : -1;
    if (i > 1) {
      for (const dir of sides) {
        box(m.marble, (x0 + x1) / 2, y - .144, dir * 10.19, x1 - x0, .288, 12.28);
      }
      for (const [a, b] of [[x0, left], [right, x1]]) {
        box(m.marble, (a + b) / 2, y - .151, 0, b - a, .302, halfRun * 2);
      }
      for (const x of [left, right]) balcony(k, north, y, 0, -x, halfRun * 2);
      if (i === 5) {
        balcony(k, east, y, -(left + right) / 2, -halfRun, right - left);
        balcony(k, west, y, -39.58, -halfRun, 3.63);
      }
    }
    if (i < 5) {
      const x = d > 0 ? -39.605 : -36.04;
      escalators(k, localFace(x, 0, d * pi / 2), y, level[i + 1], -halfRun, halfRun);
    }
    const wall = d > 0 ? west : east;
    rect(m.wood, wall, -37.53 * d, y + 1.61, -16.068, 9.857, 3.23, .186);
    rect(m.dark, wall, -37.53 * d, y + 1.77, -15.944, 5.704, 1.855, .118);
    sign(m.light, wall, String(i + 1) + 'F', [-37.53 * d, y + 1.817, -15.859], 1.44, .75);
    for (const dir of sides) {
      box(m.light, -37.613, y + 3.491, 11.18 * dir, 9.73, .084, .241);
    }
  }
}
