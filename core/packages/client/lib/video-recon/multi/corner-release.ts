import type { Observation } from './pixels';
import { cornerMap, localize, type Spot } from './corner-observation';
import { proposals, type CornerPose, puzzle } from './corner-pose';
import { rotations, type FrameProposals } from './corner-search';
import { applyTurn } from './geometry';

const solvedViews = rotations.map((r) => {
  const state = applyTurn(puzzle.solved, r);
  return Uint8Array.from({ length: 6 }, (_, i) => state[4 * i]);
});
/** Does a single orientation of the solved cube explain all visible faces?
 * Only use this test for finding the object and the release, never to infer
 * the turns. Require a sizeable patch on a second visible face. */
function solvedCandidate(poses: CornerPose[]) {
  if (!poses.length) return;
  let best: { quality: number; pose: CornerPose; ratio: number; mass: number; second: number } | undefined;
  const faceColors = new Float64Array(36);
  for (const p of poses) {
    for (let f = 0; f < 6; f++)
      for (let c = 0; c < 6; c++) {
        const j = 24 * f + c;
        const a = p.appearance;
        faceColors[6 * f + c] = a[j] + a[j + 6] + a[j + 12] + a[j + 18];
      }
    let mass = 0,
      second = 0;
    for (const colors of solvedViews) {
      let total = 0,
        largest = 0,
        runner = 0;
      for (let f = 0; f < 6; f++) {
        const value = faceColors[6 * f + colors[f]];
        total += value;
        if (value > largest) {
          runner = largest;
          largest = value;
        } else if (value > runner) runner = value;
      }
      if (total > mass) {
        mass = total;
        second = runner;
      }
    }
    const ratio = mass / Math.max(0.001, p.strength);
    const quality =
      0.02 * mass + ratio + 0.025 * p.score + 0.05 * Math.min(1, second) + 0.2 * (p.score - poses[0].score);
    if (!best || quality > best.quality) best = { quality, pose: p, ratio, mass, second };
  }
  return best;
}

function releasePose(poses: CornerPose[]) {
  const hit = solvedCandidate(poses);
  if (hit && hit.ratio > 0.88 && hit.second > 0.55 && hit.mass > 3.2 && hit.pose.score > 1.21) return hit.pose;
}

/** A moving solved cube can be lost as it lands, e.g. to a second cube
 * or a cube printed on a shirt. Keep the last corroborated solve and
 * ignore a broken track after a visible release. */
export function releaseEnd(input: FrameProposals[]) {
  let count = 0,
    first: CornerPose | undefined;
  for (let i = 0; i < input.length; i++) {
    const pose = releasePose(input[i].poses);
    if (!pose) {
      first = undefined;
      count = 0;
      continue;
    }
    first ??= pose;
    const start = i - count;
    count++;
    if (count < 3 || input[i].time - input[start].time < 0.055) continue;
    const drift = Math.hypot(pose.x - first.x, pose.y - first.y) / (3 * first.scale);
    if (drift < 0.42) continue;
    let end = i + 1;
    while (end < input.length && input[end].time - input[start].time < 0.22) {
      if (!releasePose(input[end].poses)) break;
      end++;
    }
    if (end < input.length - 1) return end;
    break;
  }
  return input.length;
}

function movingPixels(views: Observation[], i: number, spot: Spot, side: number) {
  const v = views[i],
    a = views[Math.max(0, i - 2)],
    b = views[Math.min(views.length - 1, i + 2)];
  let moving = 0,
    colored = 0,
    area = 0;
  const radius = side * 0.57;
  const x0 = Math.max(0, Math.floor(spot.x - radius)),
    x1 = Math.min(v.width, Math.ceil(spot.x + radius));
  const y0 = Math.max(0, Math.floor(spot.y - radius)),
    y1 = Math.min(v.height, Math.ceil(spot.y + radius));
  for (let y = y0; y < y1; y += 2)
    for (let x = x0; x < x1; x += 2) {
      const j = y * v.width + x,
        h = v.ink[j] & 15;
      if (h > 0 && h < 6) {
        const confidence = (v.ink[j] >>> 4) / 15;
        if (h !== (a.ink[j] & 15) || h !== (b.ink[j] & 15)) moving += confidence;
        colored += confidence;
      }
      area++;
    }
  return (1.3 * moving) / Math.max(1, area) + (0.16 * moving) / (colored + 6);
}

/** A tightly sampled stream uses motion to find the target independently.
 * An interrupted coarse track also needs help finding it after release. */
export function recoverLocation(views: Observation[], tight = false) {
  return localize(views, {
    tight,
    rescore(i, side, options) {
      const v = views[i];
      if (!tight && views.at(-1)!.time - v.time < 0.6) {
        const checks: Spot[] = [];
        for (const p of options.slice().sort((a, b) => b.score - a.score)) {
          if (checks.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.44 * side)) continue;
          const hit = solvedCandidate(proposals(cornerMap(v, p, side)));
          checks.push(p);
          if (hit && hit.mass > 3.3 && hit.second > 0.6 && hit.ratio > 0.88 && hit.pose.score > 1.25) {
            for (const q of options)
              if (Math.hypot(q.x - hit.pose.x, q.y - hit.pose.y) < side * 0.51) q.score += 0.9 * hit.quality;
            break;
          }
          if (checks.length >= 4) break;
        }
      }
      for (const spot of options) spot.score += movingPixels(views, i, spot, side);
    },
  });
}
