import { FrameSelector } from '../engine/frame-stream';
import type { VideoEvent } from './types';

export interface ReviewSampling {
  denseFps: 60 | 120;
}

/** Shared by the browser analyzer and the offline decoder. The duration
 * is the selected interval, in seconds, not the source movie length. */
export function supportsExtraFrames(event: VideoEvent, duration: number, fps: ReviewSampling['denseFps'] = 60) {
  if (!(duration > 0)) return false;
  if (event === 'sq1') return fps === 60 && duration <= 12;
  // The tetrahedron tracker keeps up to 216 samples. Leave room for
  // presentation timestamp jitter without dropping any intermediate turn.
  if (event === 'pyram') return fps === 60 && duration <= 3.5;
  if (event === 'skewb') return fps === 60 && duration <= 6;
  return event === '222' && duration <= 6;
}

/** Pass each in-range presentation timestamp once, in movie order. Both
 * clocks see the same samples, and the original 30 Hz clock always wins. */
export function createReviewSampler(start: number, tick: number, options?: ReviewSampling) {
  const tolerance = Math.min(.001, tick);
  const main = new FrameSelector(0, 30, start, tolerance);
  const dense = options && new FrameSelector(0, options.denseFps, start, tolerance);
  let previous = -Infinity;
  return (time: number): 'main' | 'extra' | undefined => {
    const primary = main.accept(time);
    if (dense) {
      const selected = dense.accept(time);
      const interval = time - previous;
      if (time > previous) previous = time;
      // Allow high-rate bursts in variable-rate clips. Require at least
      // 45 fps locally, since even a 44 fps WebM can have some 22 ms gaps.
      const fast = interval + tolerance <= 1 / 45 || Math.abs(interval - 1 / 45) < 1e-9;
      if (!primary && selected && fast) return 'extra';
    }
    if (primary) return 'main';
  };
}
