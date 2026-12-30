import { camera, viewpoint, type Viewpoint } from './camera-fit';
import type { PuzzleGeometry, Turn, Vec3 } from './geometry';
import type { GridPoint } from './grid-continuation';
import type { GridFrame } from './grid-observation';
import { facing, project, rotate } from './projection';
import { sameState } from './search';

/** A layer can catch on the way to 90 degrees and spring back. Both
 * endpoints look exactly like a completed turn followed by its inverse.
 * Fit the rotating and stationary stickers together in each intervening
 * picture. The fixed part constrains the camera independently of the turn. */
function measureArc(puzzle: PuzzleGeometry, state: Uint8Array, turn: Turn, frame: GridFrame, base: Viewpoint) {
  const spin = turn.spins[0], moving = new Set(spin.slots);
  const pitch = base.scale * 3 / Number(puzzle.id[0]);
  // Archived ink can be compressed. Unpack only once for all angles.
  const { width, height, ink } = frame;
  const caps = puzzle.slots.map(({ center, vertices, normal }, i) => {
    const sample = ([x, y, z]: Vec3): Vec3 =>
      [.53 * center[0] + .47 * x, .53 * center[1] + .47 * y, .53 * center[2] + .47 * z];
    return { center, normal, samples: [center, ...vertices.map(sample)], moves: moving.has(i), color: state[i] };
  });
  function fit(fraction: number) {
    const transform = (p: Vec3) => rotate(p, spin.axis, fraction * spin.radians);
    const slots = caps.map(r => r.moves ? {
      ...r, center: transform(r.center), normal: transform(r.normal), samples: r.samples.map(transform),
    } : r);
    function score(view: Viewpoint) {
      const pose = camera(view);
      let hit = 0, miss = 0, moved = 0, contradicted = 0;
      for (const { center, normal, samples, moves, color } of slots) {
        const inclination = facing(pose, center, normal);
        if (inclination < .08) continue;
        const strength = Math.min(1, inclination * 1.5 + .13) / samples.length;
        for (const sample of samples) {
          const [x, y] = project(pose, sample);
          if (x < 0 || x >= width || y < 0 || y >= height) continue;
          const value = ink[Math.floor(y) * width + Math.floor(x)], label = value & 15;
          if (label >= 6) continue;
          const weight = strength * ((value & 240) + 15) / 255;
          if (label === color) {
            hit += weight;
            if (moves) moved += weight;
          } else {
            miss += weight;
            if (moves) contradicted += weight;
          }
        }
      }
      const shift = Math.hypot(view.x - base.x, view.y - base.y) / pitch;
      const tilt = Math.hypot(view.yaw - base.yaw, view.pitch - base.pitch, view.roll - base.roll);
      const value = hit - 1.25 * miss - 2 * shift * shift - 7 * tilt * tilt;
      return { value, hit, miss, moved, contradicted, view };
    }
    let best = score(base);
    for (const delta of [1, 1, .55, .28]) {
      for (const k of ['x', 'y', 'roll', 'pitch', 'yaw', 'scale'] as const) {
        const from = best.view;
        const step = delta * (k === 'x' || k === 'y' ? pitch * .18 : k === 'scale' ? pitch * .034 : .098);
        for (const sign of [-1, 1]) {
          const proposal = score({ ...from, [k]: from[k] + step * sign });
          if (proposal.value > best.value) best = proposal;
        }
      }
    }
    return { fraction, ...best };
  }
  const fits = Array.from({ length: 13 }, (_, i) => fit(i / 10));
  const best = fits.reduce((a, b) => a.value > b.value ? a : b);
  const completed = Math.max(...fits.slice(8).map(f => f.value));
  return { ...best, margin: best.value - completed };
}

/** Keep the measured reversal unless several distinct, sharp pictures
 * show an incomplete arc and a return. Never interpolate a missing frame
 * or cancel a reversal simply because it leaves the same permutation. */
export function stoppedShort(puzzle: PuzzleGeometry, frames: GridFrame[], a: GridPoint, b: GridPoint, c: GridPoint) {
  const turn = a.action;
  if (!turn || turn.rotation || turn.inverse !== b.action?.token || Math.abs(turn.spins[0].radians) > 2 ||
    a.to !== b.index || b.to !== c.index || !sameState(a.state, c.state)) return false;
  const start = frames[a.index].time, duration = frames[c.index].time - start;
  if (duration < .15 || duration > .4 || b.index - a.index < 2 || c.index - b.index < 2) return false;
  const from = viewpoint(a.pose), to = viewpoint(c.pose, from);
  const pitch = from.scale * 3 / Number(puzzle.id[0]);
  if (Math.hypot(to.x - from.x, to.y - from.y) > 1.5 * pitch || Math.abs(to.scale / from.scale - 1) > .15 ||
    Math.hypot(to.yaw - from.yaw, to.pitch - from.pitch, to.roll - from.roll) > .48) return false;
  let stalled = 0, peak = 0;
  for (let i = a.index; i <= c.index; i++) {
    const frame = frames[i];
    const dt = i === a.index ? 0 : frame.time - frames[i - 1].time;
    if (i !== a.index && (dt <= 0 || dt > .05)) return false;
    const amount = (frame.time - start) / duration;
    const estimate = { ...from };
    for (const key of Object.keys(estimate) as (keyof Viewpoint)[]) {
      estimate[key] += amount * (to[key] - from[key]);
    }
    const r = measureArc(puzzle, a.state, turn, frame, estimate);
    if (r.margin < 1.5 || r.hit < 12 || r.hit - r.moved < 5 || r.moved < 3 ||
      r.miss > .23 * r.hit || r.contradicted > .42 * r.moved) return false;
    if (i === c.index && r.fraction > .2) return false;
    if (Math.abs(i - b.index) <= 2 && r.fraction >= .4 && r.fraction <= .7) stalled++;
    peak = Math.max(peak, r.fraction);
  }
  return stalled >= 3 && peak >= .5;
}
