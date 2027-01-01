import { between, front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { highSash, laneDoor, sash } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { casement, drain } from './space-shanghai-banks31-shiliupu-lane-windows';

// Opposite ends of a ridge follow the skewed parcel. Keep the upper
// vents on the gable, even on the two very narrow corner houses.
export function roof(k: Lane, p: Plan, y: number, rise: number, red: boolean, breaks: number, vent: number) {
  const [a, b, c, d] = p;
  pitch(k, p, y, rise, red, breaks);
  for (const [u, v] of [[d, a], [b, c]]) {
    const f = front(u, v), w = length(u, v);
    box(f, k.brick, 0, y - .079, .038, w, .161, .132);
    if (rise < 1.238) continue;
    const g = shift(f, 0, .064);
    box(g, k.stain, 0, y + .469, 0, .654, .551, .154);
    for (let i = 0; i < 5; i++) box(g, red ? k.red : k.roof, 0, y + .277 + i * .087, .078,
      .529, .044, .065);
    box(g, k.brick, 0, y + .797, .029, .813, .134, .246);
  }
  if (!vent) return;
  const back = between(a, b, vent), face = between(d, c, vent);
  const [x, z] = between(back, face, .673);
  const chimney = localFace(x, z, Math.atan2(c[1] - d[1], c[0] - d[0]));
  box(chimney, k.brick, 0, y + .738 * rise, 0, .493, rise + .973, .597);
  box(chimney, k.stain, 0, y + 1.238 * rise + .451, 0, .596, .156, .681);
  for (const s of [-1, 1])
    k.terra.strut(chimney(0, y + 1.238 * rise + .47, s * .127),
      chimney(0, y + 1.238 * rise + .773, s * .127), .193, 7);
}

// A narrow return to the service alley. Blind walls have a single pair
// of lights and a raised brick plinth instead of extra front doors.
export function returnWall(k: Lane, f: Face, w: number, y: number, seed: number, shut = false) {
  box(f, k.brick, 0, .266, .032, w - .026, .854, .093);
  box(f, k.shutter, 0, .714, .053, w - .014, .083, .134);
  box(f, k.stain, 0, 3.275, .018, w, .114, .104);
  const x = seed % 2 ? .221 * w : -.221 * w;
  const g = shift(f, x, 0), h = shift(f, -x, 0);
  if (shut) {
    casement(k, g, 1.256, 1.531, .893, 'blank');
    casement(k, h, 1.431, y - 2.356, 1.424, 'board');
    const u = .384 * w;
    cap(f, k.brick, -u, 1.526, .072, .251, 3.553, .149);
  } else {
    sash(k, g, Math.min(1.483, .241 * w), .936, 1.585, seed + 3);
    highSash(k, h, 1.414, y - 2.301, seed);
    highSash(k, g, 1.372, y - 2.301, seed + 1);
    laneDoor(k, h, Math.min(1.213, .221 * w), seed % 3 === 0);
  }
  drain(k, f, (seed % 2 ? -1 : 1) * (w / 2 - .29), y, .187);
}

export function backLane(k: Lane, f: Face, w: number, y: number, n: number, seed: number) {
  const step = w / n;
  box(f, k.brick, 0, .17, .02, w, .966, .092);
  box(f, k.shutter, 0, .663, .042, w, .064, .128);
  box(f, k.stain, 0, 3.295, .031, w, .094, .148);
  for (let j = 0; j < n; j++) {
    const u = (j + .5 - n / 2) * step, g = shift(f, u, .022);
    const i = j + seed, a = Math.min(1.627, step * .489);
    if (i % 3 === 1) laneDoor(k, g, a * .805, true);
    else casement(k, g, a, .897, 1.601, i % 4 ? 'bars' : 'blank', i % 3 === 0);
    highSash(k, g, a * .917, y - 2.41, i);
    for (const h of [2.699, 5.841]) {
      if ((i + h) % 3 > 1.4) continue;
      const x = u + .378 * step;
      for (let j = 0; j < 3; j++) sheet(k.roof, f, h - .271 + j * .082, h - .226 + j * .082,
        x - .11, x + .111, .021);
    }
  }
}
