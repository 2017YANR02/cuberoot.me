import { buildSurfaces, camera, locateSolved } from './camera-fit';
import type { PuzzleGeometry } from './geometry';
import type { Interval, Track } from './motion';
import type { Observation } from './pixels';

/** For a stationary Square-1, the dark top can blend into the background.
 * A detector then follows a coloured side wall through a series of slashes.
 * Only retry without that location hint when the video itself separates
 * the movements. Use luminance so a colour calibration update is not a cut. */
export function fixedSquare(puzzle: PuzzleGeometry, frames: Observation[]) {
  if (puzzle.id !== 'sq1' || frames.length < 20) return;
  const motion = [0];
  for (let i = 1; i < frames.length; i++) {
    const dt = frames[i].time - frames[i - 1].time;
    if (dt <= 0 || dt > .15) return;
    const a = frames[i - 1].light, b = frames[i].light;
    let changed = 0;
    for (let k = 0; k < b.length; k += 3) if (Math.abs(a[k] - b[k]) > 19) changed++;
    motion.push(changed / Math.ceil(b.length / 3));
  }
  const intervals: Interval[] = [];
  const floor = .006;
  for (let i = 1; i < frames.length;) {
    if (motion[i] < floor) { i++; continue; }
    const from = i - 1;
    let peak = i;
    while (i < frames.length && motion[i] >= floor) {
      if (motion[i] > motion[peak]) peak = i;
      i++;
    }
    const to = i - 1;
    // An isolated flash, a missing sweep or sustained camera movement
    // invalidate the static model. Do not split a long blob by cadence.
    if (to - from < 2 || frames[to].time - frames[from].time > .65 || motion[peak] < 3 * floor) return;
    intervals.push({ from, to, peak });
  }
  const anchor = frames.length - 1;
  if (intervals.length < 5 || intervals.length > 120 || intervals[0].from < 2 || intervals.at(-1)!.to > anchor - 2) return;
  const { view, score, alignment } = locateSolved(buildSurfaces(puzzle), { ...frames[anchor], region: undefined });
  if (score < .5) return;
  const pose = camera(view);
  // One solved pose, hence one alignment estimate for the entire clip.
  // The per-turn fits are computed independently at both ends in witnesses().
  const track: Track[] = frames.map((frame, i) => ({ frame, pose, view, fit: alignment, motion: motion[i] }));
  return { track, intervals, anchor, finishScore: score };
}
