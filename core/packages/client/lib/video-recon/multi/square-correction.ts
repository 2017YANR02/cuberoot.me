import type { SquareProjector } from './square-camera';
import type { SquareMotion } from './square-motion';
import type { SquareSample } from './square-observation';
import type { SquarePath } from './square-path';
import { expand, ringMask, shift, shifts, tuple, units } from './square-state';
import type { verifySquare } from './square-verify';

const { min, max, abs } = Math;

interface Correction {
  attempt: string;
  undo: number;
  adjust: string;
  retry: number;
  gain: number;
  agreement: number;
}

function caps({ frame, pose }: SquareSample) {
  const { width, height, ink, light } = frame;
  const radius = pose.s * 1.83;
  let bright = 0, dark = 0, count = 0;
  for (let y = max(0, Math.floor(pose.y - radius)); y < min(height, pose.y + radius); y++) {
    for (let x = max(0, Math.floor(pose.x - radius)); x < min(width, pose.x + radius); x++) {
      if ((x - pose.x) ** 2 + (y - pose.y) ** 2 > radius ** 2) continue;
      const i = y * width + x;
      if ((ink[i] & 15) === 3 && light[i] > 152) bright++;
      if ((ink[i] & 15) === 0) dark++;
      count++;
    }
  }
  return { bright: bright / max(1, count), dark: dark / max(1, count) };
}

/** A cancelled slice leaves no trace in a search between two fixed
 * endpoints. Look for a failed orientation followed by a reverse slice,
 * a one-unit adjustment and a retry. Require all three independently:
 * motion, a temporary return of the light cap, and a better projection
 * of an alternative, legally sliceable intermediate sticker layout. */
export function squareCorrections(
  motion: SquareMotion, path: SquarePath, audit: ReturnType<typeof verifySquare>, projector: SquareProjector,
) {
  const { samples, peaks, end } = motion;
  const result = new Map<number, Correction>();
  if (!audit.clear) return result;
  for (const [j, cut] of path.cuts.entries()) {
    const next = min((path.cuts[j + 1] ?? end) - 1, audit.support[j + 1].at - 2);
    const { a, b, before, after } = path.steps[j];
    const accepted = shift(after, 0, 0, true);
    // Only consider a fully dark top after a substantial cap change.
    if (next - cut < 10 || ringMask(accepted, 0, 4) || !(ringMask(after, 0, 4) & 4032)) continue;
    const fit = (i: number, stickers: Uint8Array) =>
      projector.fit(samples[i].frame, samples[i].pose, stickers, false, true);
    const candidates: Correction[] = [];
    for (let undo = cut + 5; undo <= min(cut + 21, next - 4); undo++) {
      const { weight, direction } = peaks[undo];
      if (weight < 1.65 || abs(direction) < .48 ||
        peaks[undo - 1].weight > weight || peaks[undo + 1].weight > weight) continue;
      for (let retry = undo + 3; retry <= min(next - 1, undo + 5); retry++) {
        if (peaks[retry].weight < .93 || samples[retry].alignment > .35) continue;
        const burst = samples.slice(undo + 1, retry).map(caps);
        const resumed = caps(samples[retry + 1]);
        if (burst.filter(s => s.bright > .11 && s.dark < .12).length < 2 ||
          resumed.bright > .07 || resumed.dark < .12 || caps(samples[undo - 1]).bright > .07) continue;
        const wanted = expand(accepted);
        const baseline = samples.slice(cut + 1, undo).map((_, t) => fit(t + cut + 1, wanted).score);
        const restored = fit(retry + 1, wanted);
        for (const u of shifts[ringMask(before, 0)]) for (const v of shifts[ringMask(before, 12)]) {
          const da = units(12 + a - u), db = units(12 + b - v);
          if (abs(da) + abs(db) !== 1 || (!u && !v)) continue;
          const attempt = shift(before, u, v, true);
          if (!ringMask(attempt, 0, 4)) continue;
          const stickers = expand(attempt);
          let gain = 0, good = 0, agreement = 0;
          for (let i = cut + 1; i < undo; i++) {
            const value = fit(i, stickers);
            const excess = value.score - baseline[i - cut - 1];
            gain += excess;
            if (value.agreement >= .78 && value.mass >= 5 && excess > .7) {
              good++;
              agreement += value.agreement;
            }
          }
          if (gain < max(6, .72 * baseline.length) || good < 3 || restored.agreement < .82 ||
            restored.score - fit(retry + 1, stickers).score < .85) continue;
          candidates.push({
            attempt: tuple(u, v), undo, adjust: tuple(da, db), retry, gain, agreement: agreement / good,
          });
        }
      }
    }
    if (candidates.length === 1) result.set(j, candidates[0]);
  }
  return result;
}
